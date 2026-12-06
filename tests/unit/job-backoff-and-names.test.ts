import assert from 'node:assert/strict'
import test from 'node:test'

import { BACKOFF_BASE_MS, BACKOFF_CAP_MS } from '../../src/jobs/constants'
import { backoffMs } from '../../src/jobs/delivery/backoff'
import { isWellFormedJobName } from '../../src/jobs/validation/job-name'

test('backoffMs doubles the delay starting from the default base', () => {
  assert.equal(backoffMs(1), 1_000)
  assert.equal(backoffMs(2), 2_000)
  assert.equal(backoffMs(3), 4_000)
})

test('backoffMs respects a custom base', () => {
  assert.equal(backoffMs(1, 500), 500)
  assert.equal(backoffMs(2, 500), 1_000)
  assert.equal(backoffMs(3, 500), 2_000)
})

test('backoffMs treats 0 and negative attempts like attempt 1', () => {
  assert.equal(backoffMs(0), backoffMs(1))
  assert.equal(backoffMs(-3), backoffMs(1))
})

test('backoffMs caps at BACKOFF_CAP_MS', () => {
  assert.equal(backoffMs(100), BACKOFF_CAP_MS)
  assert.equal(backoffMs(20, BACKOFF_BASE_MS * 1_000), BACKOFF_CAP_MS)
})

test('backoffMs never exceeds the cap even with a large base', () => {
  assert.equal(backoffMs(1, BACKOFF_CAP_MS * 2), BACKOFF_CAP_MS)
})

test('isWellFormedJobName accepts dotted lowercase names', () => {
  assert.equal(isWellFormedJobName('email.send'), true)
  assert.equal(isWellFormedJobName('a1.b2.c3'), true)
})

test('isWellFormedJobName rejects names without a dot', () => {
  assert.equal(isWellFormedJobName('email'), false)
})

test('isWellFormedJobName rejects leading digit or uppercase', () => {
  assert.equal(isWellFormedJobName('1email.send'), false)
  assert.equal(isWellFormedJobName('Email.send'), false)
})

test('isWellFormedJobName rejects empty segments and trailing dot', () => {
  assert.equal(isWellFormedJobName('a..b'), false)
  assert.equal(isWellFormedJobName('a.'), false)
  assert.equal(isWellFormedJobName('.a'), false)
})

test('isWellFormedJobName rejects spaces', () => {
  assert.equal(isWellFormedJobName('has space.dot'), false)
})

test('isWellFormedJobName accepts 80 characters and rejects 81', () => {
  assert.equal(isWellFormedJobName('a'.repeat(78) + '.b'), true)
  assert.equal(isWellFormedJobName('a'.repeat(79) + '.b'), false)
})
