import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('앱이 main 랜드마크를 렌더한다', () => {
  render(<App />)
  expect(screen.getByRole('main')).toBeInTheDocument()
})
