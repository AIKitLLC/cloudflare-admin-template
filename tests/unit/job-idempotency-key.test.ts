import assert from 'node:assert/strict'
import test from 'node:test'

import { isScopedIdempotencyKey, sameJobPayload, scopeIdempotencyKey } from '../../src/jobs/delivery/idempotency-key'

test('scopeIdempotencyKey returns a readable key and normalizes numeric user ids', () => {
  const key = scopeIdempotencyKey(1, 'send-email', 'client-1')
  assert.equal(key, 'job:1:send-email:client-1')
  assert.equal(scopeIdempotencyKey('1', 'send-email', 'client-1'), key)
  assert.equal(isScopedIdempotencyKey(key), true)
  assert.equal(isScopedIdempotencyKey('other:key'), false)
  assert.notEqual(
    scopeIdempotencyKey(1, 'send-email', 'client-1'),
    scopeIdempotencyKey(2, 'send-email', 'client-1'),
  )
})

test('scopeIdempotencyKey hashes only keys longer than 200 characters', () => {
  const prefixLength = 'job:1:job:'.length
  const exact = scopeIdempotencyKey(1, 'job', 'x'.repeat(200 - prefixLength))
  assert.equal(exact.length, 200)
  assert.equal(exact, `job:1:job:${'x'.repeat(200 - prefixLength)}`)

  const tooLong = scopeIdempotencyKey(1, 'job', 'x'.repeat(201 - prefixLength))
  assert.match(tooLong, /^job:[a-f0-9]{64}$/)
  assert.equal(tooLong, scopeIdempotencyKey(1, 'job', 'x'.repeat(201 - prefixLength)))
})

test('hashed keys are deterministic and include every scoping part', () => {
  const base = { userId: 1, jobName: 'job', clientKey: 'x'.repeat(200) }
  const key = scopeIdempotencyKey(base.userId, base.jobName, base.clientKey)
  assert.match(key, /^job:[a-f0-9]{64}$/)
  assert.equal(key, scopeIdempotencyKey(base.userId, base.jobName, base.clientKey))
  assert.notEqual(key, scopeIdempotencyKey(2, base.jobName, base.clientKey))
  assert.notEqual(key, scopeIdempotencyKey(base.userId, 'other', base.clientKey))
  assert.notEqual(key, scopeIdempotencyKey(base.userId, base.jobName, `${base.clientKey}y`))
})

test('sameJobPayload ignores object key order at every depth but keeps arrays ordered', () => {
  assert.equal(sameJobPayload({ b: 1, a: { d: 4, c: 3 } }, { a: { c: 3, d: 4 }, b: 1 }), true)
  assert.equal(sameJobPayload([1, 2], [2, 1]), false)
  assert.equal(sameJobPayload([{ b: 2, a: 1 }], [{ a: 1, b: 2 }]), true)
})

test('sameJobPayload distinguishes a missing key but normalizes undefined to null', () => {
  assert.equal(sameJobPayload({ value: undefined }, {}), false)
  assert.equal(sameJobPayload({ value: undefined }, { value: null }), true)
})
