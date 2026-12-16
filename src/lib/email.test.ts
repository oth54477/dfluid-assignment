import { expect, test } from 'vitest'
import { isValidEmail } from './email'

test.each(['email@domain.com', 'first.last+tag@sub.domain.co.kr', ' email@domain.com '])(
  '유효: %s',
  (value) => {
    expect(isValidEmail(value)).toBe(true)
  },
)

test.each([
  'emaildomaincom',
  'email@domain',
  'email@.com',
  '@domain.com',
  'email@domain.',
  'em ail@domain.com',
  'email@@domain.com',
  '',
  '   ',
])('무효: "%s"', (value) => {
  expect(isValidEmail(value)).toBe(false)
})
