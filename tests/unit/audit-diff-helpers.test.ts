import assert from 'node:assert/strict'
import test from 'node:test'

import { REDACTED_VALUE } from '../../src/audit/constants'
import { redactValue } from '../../src/audit/diff/redactValue'
import { SensitiveFieldPolicy } from '../../src/audit/diff/SensitiveFieldPolicy'
import { stableStringify, valuesEqual } from '../../src/audit/diff/stableValue'

const policy = new SensitiveFieldPolicy([
  { isSensitive: (path) => path === 'password' || path.endsWith('.password') || path.endsWith('.token') },
])

test('redactValue maps null and undefined to null', () => {
  assert.equal(redactValue('', null, policy), null)
  assert.equal(redactValue('note', undefined, policy), null)
})

test('redactValue replaces sensitive root and nested paths without retaining secrets', () => {
  const rootSecret = redactValue('password', 'root-secret', policy)
  assert.equal(rootSecret, REDACTED_VALUE)

  const value = {
    user: { token: 'token-secret', name: 'Ada' },
    items: [{ password: 'item-secret' }, { note: 'visible' }],
  }
  const redacted = redactValue('', value, policy)
  assert.equal(JSON.stringify(redacted).includes('token-secret'), false)
  assert.equal(JSON.stringify(redacted).includes('item-secret'), false)
  assert.deepEqual(redacted, {
    user: { token: REDACTED_VALUE, name: 'Ada' },
    items: [{ password: REDACTED_VALUE }, { note: 'visible' }],
  })
})

test('redactValue leaves non-sensitive primitives unchanged', () => {
  for (const value of ['text', 42, true, false]) {
    assert.equal(redactValue('other', value, policy), value)
  }
})

test('stableStringify sorts object keys at every depth', () => {
  const left = { b: 1, a: { d: 4, c: 3 } }
  const right = { a: { c: 3, d: 4 }, b: 1 }
  assert.equal(stableStringify(left), '{"a":{"c":3,"d":4},"b":1}')
  assert.equal(valuesEqual(left, right), true)
})

test('valuesEqual normalizes undefined and null but keeps arrays order-sensitive', () => {
  assert.equal(valuesEqual(undefined, null), true)
  assert.equal(valuesEqual([1, 2], [2, 1]), false)
  assert.equal(valuesEqual([{ b: 2, a: 1 }], [{ a: 1, b: 2 }]), true)
})
