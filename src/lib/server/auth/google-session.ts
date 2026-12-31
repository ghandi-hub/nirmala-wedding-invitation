import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { users, memberships, workspaces } from '../db/schema';
import { createSession } from './session';

export function googleSession(db: NodePgDatabase, subject: string, email: string) {
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(users).values({
      googleSubject: subject, emailNormalized: email
    }).onConflictDoNothing().returning({ id: users.id });

    if (created) {
      const [workspace] = await tx.insert(workspaces).values({ name: 'Undangan saya' }).returning();
      if (!workspace) throw new Error('Workspace tidak dapat dibuat.');
      await tx.insert(memberships).values({
        userId: created.id, workspaceId: workspace.id, role: 'owner'
      });
      return createSession(tx, created.id);
    }

    // A matching email alone never grants access to an existing workspace.
    const [account] = await tx.select({ id: users.id, disabledAt: users.disabledAt })
      .from(users).where(eq(users.googleSubject, subject));
    if (!account || account.disabledAt) return null;
    return createSession(tx, account.id);
  });
}
