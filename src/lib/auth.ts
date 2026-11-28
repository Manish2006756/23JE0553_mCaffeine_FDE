
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'po_session';
const SESSION_DURATION = 8 * 60 * 60; // 8 hours

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  isCreator: boolean;
  isApprover: boolean;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: AuthUser): Promise<string> {
  return new SignJWT({
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    isCreator: user.isCreator,
    isApprover: user.isApprover,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(getJwtSecret());
}

export async function setAuthCookie(user: AuthUser): Promise<void> {
  const token = await createSessionToken(user);

  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION,
  });
}

export function clearAuthCookie(): void {
  cookies().set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = cookies().get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());

    if (
      !payload.sub ||
      typeof payload.username !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.fullName !== 'string' ||
      typeof payload.isCreator !== 'boolean' ||
      typeof payload.isApprover !== 'boolean'
    ) {
      return null;
    }

    return {
      id: payload.sub,
      username: payload.username,
      email: payload.email,
      fullName: payload.fullName,
      isCreator: payload.isCreator,
      isApprover: payload.isApprover,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('UNAUTHORIZED');
  }

  return user;
}

export async function requireCreator(): Promise<AuthUser> {
  const user = await requireUser();

  if (!user.isCreator) {
    throw new Error('FORBIDDEN');
  }

  return user;
}

export async function requireApprover(): Promise<AuthUser> {
  const user = await requireUser();

  if (!user.isApprover) {
    throw new Error('FORBIDDEN');
  }

  return user;
}
