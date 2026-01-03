import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { getOrCreateUser, DbUser } from './db';

export async function getCurrentUser(): Promise<DbUser | null> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.name) {
    return null;
  }

  // Get or create user in database
  const user = await getOrCreateUser(
    session.user.name,
    session.user.email || undefined
  );

  return user;
}
