import assert from 'node:assert/strict'
import test from 'node:test'

import { REDACTED } from '../../src/jobs/constants'
import { findSecretKey, isSecretKey } from '../../src/jobs/redaction/secret-key'
import { redactSensitive, redactText } from '../../src/jobs/redaction/redact-sensitive'

test('isSecretKey flags known secret segments and pairs while allowing counts and neutral words', () => {
  const secretKeys = [
    'password',
    'userPassword',
    'db_password',
    'api_key',
    'apiKey',
    'access-key',
    'accessKey',
    'privateKey',
    'Authorization',
    'access_token',
    'clientSecret',
    'sessionId',
    'authCookie',
    'X-Api-Key',
  ]
  for (const key of secretKeys) {
    assert.equal(isSecretKey(key), true, `expected ${JSON.stringify(key)} to be secret`)
  }

  const allowedKeys = [
    'username',
    'author',
    'tokenCount',
    '',
    '   ',
    'passengerCount',
  ]
  for (const key of allowedKeys) {
    assert.equal(isSecretKey(key), false, `expected ${JSON.stringify(key)} NOT to be secret`)
  }

  // Surprising but intentional current behaviour (documented, not changed):
  // - `token_count` (snake_case) IS treated as secret: splitting on separators
  //   yields the `token` segment, and the `tokenCount` allow-list entry only
  //   matches the exact camelCase key. The same applies to any key containing
  //   a `token` segment, e.g. `token_count_is_not_a_count`.
  // - `passengerCount` stays allowed because `passenger` is not a secret segment.
  assert.equal(isSecretKey('token_count'), true)
  assert.equal(isSecretKey('token-count'), true)
  assert.equal(isSecretKey('token_count_is_not_a_count'), true)
})

test('findSecretKey returns the first secret key inside objects/arrays or null', () => {
  assert.equal(findSecretKey({ username: 'ada', password: 'hunter2' }), 'password')
  assert.equal(findSecretKey({ user: { profile: { api_key: 'k' } } }), 'api_key')
  assert.equal(findSecretKey({ list: [{ name: 'a' }, { token: 't' }] }), 'token')
  assert.equal(findSecretKey({ author: 'ada', passenger: 1, tokenCount: 2 }), null)
  assert.equal(findSecretKey(null), null)
  assert.equal(findSecretKey('password'), null) // a bare string value is not a key
  assert.equal(findSecretKey(42), null)

  // First match wins, in property order.
  assert.equal(findSecretKey({ first: 1, cookie: 'c', password: 'p' }), 'cookie')

  // Search stops at depth 8: 8 wrappers still reach the secret, 9 do not.
  let shallow: unknown = { secret: 'x' }
  for (let i = 0; i < 8; i += 1) shallow = { wrap: shallow }
  assert.equal(findSecretKey(shallow), 'secret')

  let deep: unknown = { secret: 'x' }
  for (let i = 0; i < 9; i += 1) deep = { wrap: deep }
  assert.equal(findSecretKey(deep), null)
})

test('redactText masks key=value assignments and Bearer tokens, leaving plain text alone', () => {
  const cases: Array<[string, string]> = [
    ['password=hunter2', 'password=[redacted]'],
    ['token: abc', 'token=[redacted]'],
    ['Bearer abc.def', 'Bearer [redacted]'],
    ['Authorization: Bearer xyz', 'Authorization=[redacted]'],
    ['Authorization: Basic dXNlcjpwYXNz', 'Authorization=[redacted]'],
    ['api-key=somekey', 'api-key=[redacted]'],
    ['api_key: hunter2', 'api_key=[redacted]'],
    // Word boundaries protect camelCase words that merely contain a secret
    // word (e.g. `MyToken`) — no mask is applied.
    ['MyToken=123', 'MyToken=123'],
    ['Hello world, nothing sensitive here.', 'Hello world, nothing sensitive here.'],
    ['cost: 12 dollars', 'cost: 12 dollars'],
  ]
  for (const [input, expected] of cases) {
    assert.equal(redactText(input), expected, `redactText(${JSON.stringify(input)})`)
  }
})

test('redactSensitive replaces secret values, bounds arrays/objects and caps depth', () => {
  assert.deepEqual(
    redactSensitive({ password: 'hunter2', note: 'hi', nested: { api_key: 'k' } }),
    { password: REDACTED, note: 'hi', nested: { api_key: REDACTED } },
  )
  // Strings inside plain keys are still scanned for assignments.
  assert.deepEqual(
    redactSensitive({ note: 'password=hunter2', plain: 'hello' }),
    { note: 'password=[redacted]', plain: 'hello' },
  )
  // `tokenCount` survives: it is an allowed key.
  assert.deepEqual(
    redactSensitive({ tokenCount: 2, token: 't' }),
    { tokenCount: 2, token: REDACTED },
  )

  // Arrays are cut at 40 entries.
  const longArray = Array.from({ length: 45 }, (_, i) => ({ i, token: `t${i}` }))
  const cappedArray = redactSensitive(longArray) as Array<Record<string, unknown>>
  assert.equal(cappedArray.length, 40)
  assert.deepEqual(cappedArray[0], { i: 0, token: REDACTED })

  // Objects are cut at 40 keys.
  const longObject: Record<string, number> = {}
  for (let i = 0; i < 45; i += 1) longObject[`k${i}`] = i
  assert.equal(Object.keys(redactSensitive(longObject) as object).length, 40)

  // Values deeper than 8 levels are replaced wholesale.
  let shallow: unknown = { secret: 'x' }
  for (let i = 0; i < 8; i += 1) shallow = { wrap: shallow }
  assert.deepEqual(redactSensitive(shallow), { wrap: { wrap: { wrap: { wrap: { wrap: { wrap: { wrap: { wrap: { secret: REDACTED } } } } } } } } })

  let deep: unknown = { secret: 'x' }
  for (let i = 0; i < 9; i += 1) deep = { wrap: deep }
  let deepOut: unknown = redactSensitive(deep)
  for (let i = 0; i < 9; i += 1) deepOut = (deepOut as Record<string, unknown>).wrap
  assert.equal(deepOut, REDACTED)

  // Primitives pass through.
  assert.equal(redactSensitive(42), 42)
  assert.equal(redactSensitive(true), true)
  assert.equal(redactSensitive(null), null)
})
