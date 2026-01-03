import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-helpers';
import { getRulesByUserId, getRulesByWorkspaceId, createRule, getWorkspaceById } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspaceId');

    let rules;
    if (workspaceId) {
      rules = await getRulesByWorkspaceId(workspaceId, user.id);
    } else {
      rules = await getRulesByUserId(user.id);
    }

    return NextResponse.json({ rules });
  } catch (error) {
    console.error('Get rules error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get rules' },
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
    const { workspaceId, name, code, isActive } = body;

    if (!workspaceId || typeof workspaceId !== 'string') {
      return NextResponse.json({ error: 'workspaceId is required' }, { status: 400 });
    }

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'name is required' }, { status: 400 });
    }

    // Verify workspace exists and belongs to user
    const workspace = await getWorkspaceById(workspaceId, user.id);
    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const rule = await createRule(
      workspaceId,
      user.id,
      name,
      code || '',
      isActive !== false
    );

    return NextResponse.json({ rule });
  } catch (error) {
    console.error('Create rule error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create rule' },
      { status: 500 }
    );
  }
}
