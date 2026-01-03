import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-helpers';
import { truncateEadv } from '@/lib/db';

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await truncateEadv();

    return NextResponse.json({ success: true, message: 'EADV table truncated' });
  } catch (error) {
    console.error('Cleanup error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to cleanup' },
      { status: 500 }
    );
  }
}
