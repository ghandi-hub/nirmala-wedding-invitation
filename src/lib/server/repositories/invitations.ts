import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { invitations, memberships, users } from '../db/schema';

// userId must be supplied by the authenticated server session.
export async function findMemberInvitation(
	db: NodePgDatabase,
	userId: string,
	workspaceId: string,
	invitationId: string
) {
	const [result] = await db
		.select({ invitation: invitations })
		.from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(
			eq(users.id, userId),
			isNull(users.disabledAt),
			eq(invitations.workspaceId, workspaceId),
			eq(invitations.id, invitationId),
			isNull(invitations.deletedAt)
		));
	return result?.invitation ?? null;
}

export async function findPublishedSummary(db: NodePgDatabase, slug: string) {
	const [result] = await db
		.select({ slug: invitations.slug, title: invitations.title })
		.from(invitations)
		.where(and(
			eq(invitations.slug, slug),
			eq(invitations.status, 'published'),
			isNull(invitations.deletedAt)
		));
	return result ?? null;
}
