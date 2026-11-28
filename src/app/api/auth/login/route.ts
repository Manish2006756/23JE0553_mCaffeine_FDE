
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { setAuthCookie, AuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username =
      typeof body.username === 'string' ? body.username.trim() : '';
    const password =
      typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const result = await query(
      `SELECT id, username, email, full_name, password_hash,
              is_creator, is_approver
       FROM users
       WHERE username = $1`,
      [username]
    );

    const dbUser = result.rows[0];

    if (!dbUser || !(await bcrypt.compare(password, dbUser.password_hash))) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const user: AuthUser = {
      id: dbUser.id,
      username: dbUser.username,
      email: dbUser.email,
      fullName: dbUser.full_name,
      isCreator: dbUser.is_creator,
      isApprover: dbUser.is_approver,
    };

    await setAuthCookie(user);

    return NextResponse.json({
      message: 'Login successful',
      user,
    });
  } catch (error) {
    console.error('Login error:', error);

    return NextResponse.json(
      { error: 'An unexpected error occurred during login' },
      { status: 500 }
    );
  }
}
