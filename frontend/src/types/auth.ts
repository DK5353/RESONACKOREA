export interface User {
  id: string
  email: string
  username: string
  display_name: string | null
  department: string | null
  role: string
  avatar_url: string | null
  is_active: boolean
  created_at: string
}

export interface LoginRequest {
  email_or_username: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  username: string
  department?: string
}

export interface AuthResponse {
  user: User
  access_token: string
  refresh_token: string
}
