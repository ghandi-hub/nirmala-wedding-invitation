import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { invitationPartners, invitations, memberships, users } from '../db/schema';

export const editorInput = z.strictObject({
  title: z.string().trim().min(1).max(160),
  closingText: z.string().trim().max(2000),
  rsvpEnabled: z.boolean().optional(), wishesEnabled: z.boolean().optional(), revision: z.coerce.number().int().positive(),
  partnerOne: z.string().trim().min(1).max(80).optional(), partnerTwo: z.string().trim().min(1).max(80).optional()
});
export type EditorInput = z.infer<typeof editorInput>;
export type EditorResult = { ok: true; revision: number } | { ok: false; status: 400|403|404|409; message: string };

export async function updateInvitation(
  db: NodePgDatabase, userId: string, workspaceId: string, invitationId: string, input: unknown
): Promise<EditorResult> {
  const parsed = editorInput.safeParse(input);
  if (!parsed.success) return { ok:false, status:400, message:'Periksa kembali isian undangan.' };
  return db.transaction(async tx => {
    const [member] = await tx.select({ id: memberships.userId }).from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(and(eq(memberships.userId,userId), eq(memberships.workspaceId,workspaceId), isNull(users.disabledAt)));
    if (!member) return { ok:false, status:403, message:'Akses dashboard ditolak.' } as const;
    const [invite] = await tx.select({ id: invitations.id, revision: invitations.revision })
      .from(invitations).where(and(eq(invitations.id,invitationId),eq(invitations.workspaceId,workspaceId),isNull(invitations.deletedAt))).for('update');
    if (!invite) return { ok:false, status:404, message:'Undangan tidak ditemukan.' } as const;
    if (invite.revision !== parsed.data.revision) return { ok:false, status:409, message:'Data telah berubah. Muat ulang halaman.' } as const;
    const next = invite.revision + 1;
    await tx.update(invitations).set({ title:parsed.data.title, closingText:parsed.data.closingText || null,
      ...(parsed.data.rsvpEnabled !== undefined ? { rsvpEnabled: parsed.data.rsvpEnabled } : {}),
      ...(parsed.data.wishesEnabled !== undefined ? { wishesEnabled: parsed.data.wishesEnabled } : {}),
      revision:next, updatedAt:new Date() }).where(eq(invitations.id, invitationId));
    const partners = await tx.select({id:invitationPartners.id,position:invitationPartners.position}).from(invitationPartners).where(eq(invitationPartners.invitationId, invitationId));
    for (const p of partners) {
      const displayName = p.position === 1 ? parsed.data.partnerOne : parsed.data.partnerTwo;
      if (displayName) await tx.update(invitationPartners).set({displayName}).where(eq(invitationPartners.id,p.id));
    }
    return {ok:true, revision:next} as const;
  });
}
