export interface LoginRequest {
  username: string;
  password: string;
}

export interface UserApiResponse {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  roles: string[];
  isActive: boolean;
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: UserApiResponse;
}

export interface RegisterRequest {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface RoleResponse {
  id: string;
  name: string;
}

export type UserRole = 'Vendedor' | 'OperadorBodega' | 'Administrador';

export interface AuthUser {
  name: string;
  username: string;
  role: UserRole;
  sub: string;
}
