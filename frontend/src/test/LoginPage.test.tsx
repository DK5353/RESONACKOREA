import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../stores/authStore'
import LoginPage from '../pages/LoginPage'

describe('LoginPage', () => {
  it('renders login form', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByText('RESONAC')).toBeInTheDocument()
    expect(screen.getByText('평택공장 통합 포털')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '로그인' })).toBeInTheDocument()
    expect(screen.getByText('회원가입')).toBeInTheDocument()
  })
})
