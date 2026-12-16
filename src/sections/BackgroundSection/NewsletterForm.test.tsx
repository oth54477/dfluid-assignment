import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { NewsletterForm } from './NewsletterForm'

const ERROR = 'Please enter a valid email!'

function setup() {
  const user = userEvent.setup()
  render(<NewsletterForm />)
  const input = screen.getByLabelText('Subscribe to our newsletter')
  const form = input.closest('form')!
  const submit = screen.getByRole('button', { name: /subscribe/i })
  return { user, input, form, submit }
}

test('기본 상태: placeholder, 오류 없음, 상태 idle', () => {
  const { input, form } = setup()
  expect(input).toHaveAttribute('placeholder', 'Enter your email')
  expect(input).toHaveAttribute('type', 'email')
  expect(input).not.toHaveAttribute('aria-invalid', 'true')
  expect(form).toHaveAttribute('data-status', 'idle')
  expect(screen.queryByText(ERROR)).not.toBeInTheDocument()
})

test('입력 중에는 오류를 보이지 않고, blur 때 처음 검증한다', async () => {
  const { user, input, form } = setup()
  await user.type(input, 'emaildomaincom')
  expect(screen.queryByText(ERROR)).not.toBeInTheDocument()
  expect(form).toHaveAttribute('data-status', 'idle')

  await user.tab()
  expect(screen.getByText(ERROR)).toBeInTheDocument()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription(ERROR)
  expect(form).toHaveAttribute('data-status', 'invalid')
})

test('한 번 검증된 뒤에는 입력마다 다시 검증한다 (invalid → valid)', async () => {
  const { user, input, form } = setup()
  await user.type(input, 'email')
  await user.tab()
  expect(form).toHaveAttribute('data-status', 'invalid')

  await user.click(input)
  await user.type(input, '@domain.com')
  expect(form).toHaveAttribute('data-status', 'valid')
  expect(screen.queryByText(ERROR)).not.toBeInTheDocument()
  expect(input).toHaveAttribute('aria-invalid', 'false')
})

test('빈 칸에서 blur 해도 오류를 띄우지 않는다', async () => {
  const { user, input, form } = setup()
  await user.click(input)
  await user.tab()
  expect(form).toHaveAttribute('data-status', 'idle')
})

test('빈 칸이나 무효 값으로 제출하면 오류를 보이고 입력창에 포커스한다', async () => {
  const { user, input, form, submit } = setup()
  await user.click(submit)
  expect(form).toHaveAttribute('data-status', 'invalid')
  expect(screen.getByText(ERROR)).toBeInTheDocument()
  expect(input).toHaveFocus()
})

test('유효 값을 제출하면 구독 완료를 알린다 (실제 전송 없음)', async () => {
  const { user, input, form } = setup()
  await user.type(input, 'email@domain.com{Enter}')
  expect(form).toHaveAttribute('data-status', 'valid')
  expect(screen.getByRole('status')).toHaveTextContent(/subscribed/i)
})

test('구독 완료 뒤 값을 고치면 완료 문구가 사라진다', async () => {
  const { user, input } = setup()
  await user.type(input, 'email@domain.com{Enter}')
  await user.type(input, 'x')
  expect(screen.getByRole('status')).toHaveTextContent('')
})
