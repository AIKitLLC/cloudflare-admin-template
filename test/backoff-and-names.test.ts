import { describe, it, expect } from 'vitest'
import { backoffMs } from '../src/jobs/delivery/backoff.js'
import { isWellFormedJobName } from '../src/jobs/validation/job-name.js'
import { BACKOFF_BASE_MS, BACKOFF_CAP_MS } from '../src/jobs/constants.js'

describe('backoffMs', () => {
  it('doubles the delay starting from the default base', () => {
    expect(backoffMs(1)).toBe(1_000)
    expect(backoffMs(2)).toBe(2_000)
    expect(backoffMs(3)).toBe(4_000)
  })

  it('respects a custom base', () => {
    expect(backoffMs(1, 500)).toBe(500)
    expect(backoffMs(2, 500)).toBe(1_000)
    expect(backoffMs(3, 500)).toBe(2_000)
  })

  it('treats 0 and negative attempts like attempt 1', () => {
    expect(backoffMs(0)).toBe(backoffMs(1))
    expect(backoffMs(-3)).toBe(backoffMs(1))
  })

  it('caps at BACKOFF_CAP_MS', () => {
    expect(backoffMs(100)).toBe(BACKOFF_CAP_MS)
    expect(backoffMs(20, BACKOFF_BASE_MS * 1_000)).toBe(BACKOFF_CAP_MS)
  })

  it('never exceeds the cap even with a large base', () => {
    expect(backoffMs(1, BACKOFF_CAP_MS * 2)).toBe(BACKOFF_CAP_MS)
  })
})

describe('isWellFormedJobName', () => {
  it('accepts dotted lowercase names', () => {
    expect(isWellFormedJobName('email.send')).toBe(true)
    expect(isWellFormedJobName('a1.b2.c3')).toBe(true)
  })

  it('rejects names without a dot', () => {
    expect(isWellFormedJobName('email')).toBe(false)
  })

  it('rejects leading digit or uppercase', () => {
    expect(isWellFormedJobName('1email.send')).toBe(false)
    expect(isWellFormedJobName('Email.send')).toBe(false)
  })

  it('rejects empty segments and trailing dot', () => {
    expect(isWellFormedJobName('a..b')).toBe(false)
    expect(isWellFormedJobName('a.')).toBe(false)
    expect(isWellFormedJobName('.a')).toBe(false)
  })

  it('rejects spaces and names longer than 80 chars', () => {
    expect(isWellFormedJobName('has space.dot')).toBe(false)
    expect(isWellFormedJobName('a'.repeat(81) + '.b')).toBe(false)
  })
})
