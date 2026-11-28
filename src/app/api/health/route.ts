
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const start = Date.now();
    await query('SELECT 1 AS ok');
    const latencyMs = Date.now() - start;

    return NextResponse.json(
      {
        status: 'ok',
        database: 'connected',
        latencyMs,
        timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      `[${timestamp}] Health check failed:`,
      error instanceof Error ? error.message : error
    );

    return NextResponse.json(
      {
        status: 'error',
        database: 'unreachable',
        message: 'Service is unable to connect to the database.',
        timestamp,
      },
      { status: 503 }
    );
  }
}
