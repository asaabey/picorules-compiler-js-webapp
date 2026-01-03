import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-helpers';
import { getWorkspacesByUserId, createWorkspace, getRulesByUserId } from '@/lib/db';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaces = await getWorkspacesByUserId(user.id);
    const rules = await getRulesByUserId(user.id);

    return NextResponse.json({ workspaces, rules });
  } catch (error) {
    console.error('Get workspaces error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get workspaces' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const workspace = await createWorkspace(user.id, name, description);

    return NextResponse.json({ workspace });
  } catch (error) {
    console.error('Create workspace error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create workspace' },
      { status: 500 }
    );
  }
}
