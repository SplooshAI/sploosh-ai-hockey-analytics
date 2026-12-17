import { describe, expect, it } from 'vitest'
import { FEEDBACK_KINDS, feedbackLabels, parseFeedback } from './feedback'

describe('parseFeedback', () => {
  it('knows the four kinds, each with a label', () => {
    expect(FEEDBACK_KINDS).toEqual(['bug', 'feature', 'feedback', 'other'])
    expect(feedbackLabels.other).toBe('Other')
  })

  it('keeps a name and subject on one line, and drops ones that are too long', () => {
    expect(parseFeedback({ kind: 'other', message: 'Hi', name: 'Pat\nLee', subject: 'A\r\nB' })).toMatchObject({ name: 'Pat Lee', subject: 'A B' })
    const long = parseFeedback({ kind: 'other', message: 'Hi', name: 'x'.repeat(121), subject: 'y'.repeat(201) })
    expect(long).not.toHaveProperty('name')
    expect(long).not.toHaveProperty('subject')
  })

  it('does not require them', () => {
    expect(parseFeedback({ kind: 'feedback', message: 'Hi' })).toEqual({ kind: 'feedback', message: 'Hi' })
  })
})
