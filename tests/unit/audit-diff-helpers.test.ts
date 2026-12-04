import assert from 'node:assert/strict'
import test from 'node:test'

import { REDACTED_VALUE } from '../../src/audit/constants'
import { redactValue } from '../../src/audit/diff/redactValue'
import { SensitiveFieldPolicy } from '../../src/audit/diff/SensitiveFieldPolicy'
import { normalizeEmpty, stableStringify, valuesEqual } from '../../src/audit/diff/stableValue'

const policy = new SensitiveFieldPolicy([
  {
    isSensitive: (path: string) =>
      path === 'password' || path.endsWith('.password') || path.endsWith('.token'),
  },
])

test('redactValue normalizes nullish values to null and returns safe primitives unchanged', () => {
  assert.equal(redactValue('name', null, policy), null)
  assert.equal(redactValue('name', undefined, policy), null)
  assert.equal(redactValue('name', 'alice', policy), 'alice')
  assert.equal(redactValue('count', 42, policy), 42)
  assert.equal(redactValue('active', true, policy), true)
})

test('redactValue masks sensitive paths without leaking the original secret anywhere in the result', () => {
  const secret = 'super-secret-value-987654'
  const direct = redactValue('password', secret, policy)
  assert.equal(direct, REDACTED_VALUE)
  assert.equal(JSON.stringify(direct).includes(secret), false)

  const nested = redactValue(
    '',
    {
      password: secret,
      user: { name: 'bob', token: `${secret}-tok` },
      items: [
        { password: `${secret}-item0`, label: 'keep' },
        { label: 'plain', nested: { token: `${secret}-item1` } },
      ],
    },
    policy,
  )

  assert.deepEqual(nested, {
    password: REDACTED_VALUE,
    user: { name: 'bob', token: REDACTED_VALUE },
    items: [
      { password: REDACTED_VALUE, label: 'keep' },
      { label: 'plain', nested: { token: REDACTED_VALUE } },
    ],
  })
  assert.equal(JSON.stringify(nested).includes(secret), false)
})

test('stableStringify and valuesEqual ignore object key order at any depth', () => {
  const left = { b: 2, a: { z: 'last', m: 1, nested: { y: true, x: false } } }
  const right = { a: { nested: { x: false, y: true }, m: 1, z: 'last' }, b: 2 }

  assert.equal(stableStringify(left), stableStringify(right))
  assert.equal(valuesEqual(left, right), true)
  assert.equal(valuesEqual({ a: 1 }, { a: 2 }), false)
})

test('normalizeEmpty, stableStringify, and valuesEqual equate undefined with null and preserve array order', () => {
  assert.equal(normalizeEmpty(undefined), null)
  assert.equal(normalizeEmpty(null), null)
  assert.equal(normalizeEmpty('ok'), 'ok')
  assert.equal(valuesEqual(undefined, null), true)
  assert.equal(stableStringify(undefined), 'null')

  assert.equal(valuesEqual([1, 2], [1, 2]), true)
  assert.equal(valuesEqual([1, 2], [2, 1]), false)
  assert.equal(valuesEqual([{ b: 1, a: 2 }, { d: 3, c: 4 }], [{ a: 2, b: 1 }, { c: 4, d: 3 }]), true)
})
