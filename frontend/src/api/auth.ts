import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth'
import type { ResponseEnvelope } from '../types/common'
import client from './client'

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await client.post<ResponseEnvelope<AuthResponse>>(
    '/auth/login',
    data
  )
  return res.data.data!
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  const res = await client.post<ResponseEnvelope<AuthResponse>>(
    '/auth/register',
    data
  )
  return res.data.data!
}

export async function logout(): Promise<void> {
  const refreshToken = localStorage.getItem('refresh_token')
  if (refreshToken) {
    await client
      .post('/auth/logout', { refresh_token: refreshToken })
      .catch(() => {})
  }
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}
