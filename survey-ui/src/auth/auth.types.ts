export type UserRole = 'Admin' | 'User';

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
};

export type AuthState = {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
};
