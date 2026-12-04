import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'

import {
  isScopedIdempotencyKey,
  sameJobPayload,
  scopeIdempotencyKey,
} from '../../src/jobs/delivery/idempotency-key'

test('scopeIdempotencyKey returns readable form for short inputs and treats numeric/string userId identically', () => {
  const fromNumber = scopeIdempotencyKey(42, 'sendEmail', 'req-123')
  const fromString = scopeIdempotencyKey('42', 'sendEmail', 'req-123')
  assert.equal(fromNumber, 'job:42:sendEmail:req-123')
  assert.equal(fromNumber, fromString)
  assert.equal(isScopedIdempotencyKey(fromNumber), true)
  assert.equal(isScopedIdempotencyKey('req-123'), false)
})

test('scopeIdempotencyKey preserves readable form at 200 chars and hashes at 201 chars', () => {
  const prefix = 'job:7:sync:'
  const exactClientKey = 'a'.repeat(200 - prefix.length)
  const exact = scopeIdempotencyKey(7, 'sync', exactClientKey)
  assert.equal(exact.length, 200)
  assert.equal(exact, `${prefix}${exactClientKey}`)

  const overClientKey = 'a'.repeat(201 - prefix.length)
  const over = scopeIdempotencyKey(7, 'sync', overClientKey)
  const expectedHash = createHash('sha256').update(`${prefix}${overClientKey}`).digest('hex')
  assert.equal(over, `job:${expectedHash}`)
  assert.match(over, /^job:[0-9a-f]{64}$/)
  assert.equal(isScopedIdempotencyKey(over), true)
})

test('scopeIdempotencyKey hashed form is deterministic and sensitive to all three inputs', () => {
  const longKey = 'k'.repeat(220)
  const base = scopeIdempotencyKey('u1', 'export', longKey)
  assert.equal(scopeIdempotencyKey('u1', 'export', longKey), base)
  assert.notEqual(scopeIdempotencyKey('u2', 'export', longKey), base)
  assert.notEqual(scopeIdempotencyKey('u1', 'import', longKey), base)
  assert.notEqual(scopeIdempotencyKey('u1', 'export', `${longKey}x`), base)
})

test('scopeIdempotencyKey isolates different users sharing the same clientKey', () => {
  assert.notEqual(
    scopeIdempotencyKey(1, 'notify', 'same-key'),
    scopeIdempotencyKey(2, 'notify', 'same-key'),
  )
})

test('sameJobPayload ignores object key order at any depth, preserves array order, and distinguishes undefined vs missing keys', () => {
  assert.equal(
    sameJobPayload(
      { b: 1, a: { y: true, x: 'hi' } },
      { a: { x: 'hi', y: true }, b: 1 },
    ),
    true,
  )
  assert.equal(sameJobPayload([1, 2], [2, 1]), false)
  assert.equal(sameJobPayload({ items: [1, 2] }, { items: [1, 2] }), true)
  // canonical() includes explicit undefined keys as `"k":null` while omitted keys are absent.
  assert.equal(sameJobPayload({ a: 1, b: undefined }, { a: 1 }), false)
  assert.equal(sameJobPayload({ a: 1, b: undefined }, { a: 1, b: null }), true)
})
