import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { backoffMs } from '../../src/jobs/delivery/backoff'
import { isWellFormedJobName } from '../../src/jobs/validation/job-name'
import { BACKOFF_BASE_MS, BACKOFF_CAP_MS } from '../../src/jobs/constants'

describe('backoffMs', () => {
  test('doubles the delay starting from the default base', () => {
    assert.equal(backoffMs(1), 1_000)
    assert.equal(backoffMs(2), 2_000)
    assert.equal(backoffMs(3), 4_000)
  })

  test('respects a custom base', () => {
    assert.equal(backoffMs(1, 500), 500)
    assert.equal(backoffMs(2, 500), 1_000)
    assert.equal(backoffMs(3, 500), 2_000)
  })

  test('treats 0 and negative attempts like attempt 1', () => {
    assert.equal(backoffMs(0), backoffMs(1))
    assert.equal(backoffMs(-3), backoffMs(1))
  })

  test('caps at BACKOFF_CAP_MS', () => {
    assert.equal(backoffMs(100), BACKOFF_CAP_MS)
    assert.equal(backoffMs(20, BACKOFF_BASE_MS * 1_000), BACKOFF_CAP_MS)
  })

  test('never exceeds the cap even with a large base', () => {
    assert.equal(backoffMs(1, BACKOFF_CAP_MS * 2), BACKOFF_CAP_MS)
  })
})

describe('isWellFormedJobName', () => {
  test('accepts dotted lowercase names', () => {
    assert.equal(isWellFormedJobName('email.send'), true)
    assert.equal(isWellFormedJobName('a1.b2.c3'), true)
  })

  test('rejects names without a dot', () => {
    assert.equal(isWellFormedJobName('email'), false)
  })

  test('rejects leading digit or uppercase', () => {
    assert.equal(isWellFormedJobName('1email.send'), false)
    assert.equal(isWellFormedJobName('Email.send'), false)
  })

  test('rejects empty segments and trailing dot', () => {
    assert.equal(isWellFormedJobName('a..b'), false)
    assert.equal(isWellFormedJobName('a.'), false)
    assert.equal(isWellFormedJobName('.a'), false)
  })

  test('rejects spaces', () => {
    assert.equal(isWellFormedJobName('has space.dot'), false)
  })

  test('accepts 80 characters and rejects 81', () => {
    assert.equal(isWellFormedJobName('a.' + 'b'.repeat(78)), true)
    assert.equal(isWellFormedJobName('a.' + 'b'.repeat(79)), false)
  })
})
