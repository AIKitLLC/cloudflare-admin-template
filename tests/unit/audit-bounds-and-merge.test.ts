import assert from 'node:assert/strict'
import test from 'node:test'

import { MAX_LOGGED_VALUE_CHARS, REDACTED_VALUE } from '../../src/audit/constants'
import { boundLoggedValue } from '../../src/audit/diff/boundLoggedValue'
import { mergeFieldChanges } from '../../src/audit/diff/mergeFieldChanges'
import type { FieldChange } from '../../src/audit/types'

test('boundLoggedValue returns small values, null, undefined, and REDACTED_VALUE unchanged', () => {
  assert.equal(boundLoggedValue(null), null)
  assert.equal(boundLoggedValue(undefined), undefined)
  assert.equal(boundLoggedValue(REDACTED_VALUE), REDACTED_VALUE)
  assert.equal(boundLoggedValue('hello'), 'hello')
  assert.equal(boundLoggedValue(42), 42)

  const obj = { role: 'editor', active: true }
  assert.strictEqual(boundLoggedValue(obj), obj)
})

test('boundLoggedValue keeps JSON at exact MAX_LOGGED_VALUE_CHARS and truncates at +1 char', () => {
  // JSON.stringify(str) adds 2 quote characters around the string contents
  const exactStr = 'a'.repeat(MAX_LOGGED_VALUE_CHARS - 2)
  assert.equal(JSON.stringify(exactStr).length, MAX_LOGGED_VALUE_CHARS)
  assert.equal(boundLoggedValue(exactStr), exactStr)

  const overStr = 'a'.repeat(MAX_LOGGED_VALUE_CHARS - 1)
  const serializedOver = JSON.stringify(overStr)
  assert.equal(serializedOver.length, MAX_LOGGED_VALUE_CHARS + 1)

  const bounded = boundLoggedValue(overStr) as { truncated: boolean; preview: string }
  assert.deepEqual(bounded, {
    truncated: true,
    preview: serializedOver.slice(0, MAX_LOGGED_VALUE_CHARS),
  })
  assert.equal(bounded.preview.length, MAX_LOGGED_VALUE_CHARS)
})

test('mergeFieldChanges keeps primary entry on duplicate path, adds extra-only paths, sorts by path, and does not mutate inputs', () => {
  const primary: FieldChange[] = [
    { path: 'z.field', oldValue: 1, newValue: 2 },
    { path: 'a.shared', oldValue: 'old-primary', newValue: 'new-primary' },
  ]
  const extra: FieldChange[] = [
    { path: 'a.shared', oldValue: 'old-extra', newValue: 'new-extra' },
    { path: 'm.extra', oldValue: null, newValue: 'added' },
  ]
  const primarySnapshot = structuredClone(primary)
  const extraSnapshot = structuredClone(extra)

  const merged = mergeFieldChanges(primary, extra)

  assert.deepEqual(merged, [
    { path: 'a.shared', oldValue: 'old-primary', newValue: 'new-primary' },
    { path: 'm.extra', oldValue: null, newValue: 'added' },
    { path: 'z.field', oldValue: 1, newValue: 2 },
  ])
  assert.deepEqual(primary, primarySnapshot)
  assert.deepEqual(extra, extraSnapshot)
})

test('mergeFieldChanges returns an empty array for two empty inputs', () => {
  assert.deepEqual(mergeFieldChanges([], []), [])
})
