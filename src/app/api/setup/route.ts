import { NextResponse } from 'next/server';
import { setupAppSchema, getOrCreateUser } from '@/lib/db';

export async function POST() {
  try {
    // Setup database schema
    await setupAppSchema();

    // Create default user from environment
    const username = process.env.AUTH_USERNAME || 'picouser';
    const user = await getOrCreateUser(username, `${username}@picorules.local`);

    return NextResponse.json({
      success: true,
      message: 'Database schema initialized',
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Setup failed' },
      { status: 500 }
    );
  }
}
