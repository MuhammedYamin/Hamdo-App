export type UserRole = 'USER' | 'SCHOLAR' | 'ADMIN';
export type ScholarStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type Gender = 'male' | 'female' | 'other';
export type AuthProvider = 'email' | 'google' | 'apple';

export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: AuthProvider;
  emailVerified: boolean;
  bio: string | null;          // ← add
  isPremium: boolean;          // ← add
  role: UserRole;
  scholarStatus: ScholarStatus;
  gender: Gender | null;
  dob: string | null;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

// ── Request payloads ──
export type RegisterRequest = {
  email: string;
  password: string;
  name: string;
  phone: string;
  gender?: Gender;
  dob?: string;
  turnstileToken: string;
};

export type LoginRequest = {
  email: string;
  password: string;
  turnstileToken: string;
};

export type RefreshRequest = { refreshToken: string };
export type LogoutRequest = { refreshToken: string };
export type VerifyEmailRequest = { otp: string };

export type UpdateMeRequest = {
  name?: string;
  gender?: Gender | null;
  dob?: string | null;
  phone?: string | null;
  bio?: string | null;         // ← add
};

export type ForgotPasswordRequest = {
  email: string;
  turnstileToken: string;
};

export type ResetPasswordRequest = {
  token: string;
  newPassword: string;
};

// ── Response payloads (post-envelope-unwrap) ──
export type RegisterResponse = AuthSession;
export type LoginResponse = AuthSession;
export type RefreshResponse = AuthSession;
export type VerifyEmailResponse = { user: User; accessToken: string };
export type LogoutResponse = { success: true };
export type ResendVerificationResponse = { success: true };
export type LogoutAllResponse = { revoked: number };
export type ForgotPasswordResponse = { success: true };
export type ResetPasswordResponse = { success: true };
export type MeResponse = User;
export type UpdateMeResponse = User;
