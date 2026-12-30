import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { imageSize } from 'image-size';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { invitationMedia, invitations, mediaAssets, memberships, users } from '../db/schema';
import { getObjectStorage } from '../storage/minio';

const MAX_BYTES = 8 * 1024 * 1024;
const images = new Set(['image/jpeg', 'image/png', 'image/webp']);
const audio = new Set(['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav']);
const roles = new Set(['cover', 'profile', 'gallery', 'story', 'audio', 'social']);
export type MediaUploadResult = { ok: true; assetId: string; key: string } | { ok: false; status: 400 | 403 | 404 | 409; message: string };

export async function uploadInvitationMedia(db: NodePgDatabase, userId: string, invitationId: string, file: File, role: string, position: number, altText?: string): Promise<MediaUploadResult> {
	if (!roles.has(role) || !Number.isInteger(position) || position < 0 || position > 999) return { ok: false, status: 400, message: 'Peran media atau posisi tidak valid.' };
	if (!(file instanceof File) || file.size < 1 || file.size > MAX_BYTES) return { ok: false, status: 400, message: 'Ukuran berkas harus antara 1 byte dan 8 MB.' };
	if ((!images.has(file.type) && !audio.has(file.type)) || (role === 'audio' ? !audio.has(file.type) : !images.has(file.type))) return { ok: false, status: 400, message: 'Jenis berkas tidak sesuai dengan peran media.' };
	const body = new Uint8Array(await file.arrayBuffer());
	let width = 1, height = 1;
	if (images.has(file.type)) {
		try { const dimensions = imageSize(body); if (!dimensions.width || !dimensions.height || dimensions.width > 8000 || dimensions.height > 8000) throw Error(); width = dimensions.width; height = dimensions.height; } catch { return { ok: false, status: 400, message: 'Isi atau dimensi gambar tidak valid.' }; }
	}
	const scope = await db.select({ id: invitations.id }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).innerJoin(users, eq(users.id, memberships.userId)).where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId), isNull(users.disabledAt), isNull(invitations.deletedAt)));
	if (!scope[0]) return { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
	const existing = await db.select({ id: invitationMedia.id }).from(invitationMedia).where(and(eq(invitationMedia.invitationId, invitationId), eq(invitationMedia.role, role as 'cover'), eq(invitationMedia.position, position))).limit(1);
	if (existing[0]) return { ok: false, status: 409, message: 'Posisi media sudah digunakan.' };
	const extension = file.type === 'image/jpeg' ? 'jpg' : (file.type.split('/')[1] ?? 'bin').replace('x-', '');
	const key = `invitations/${invitationId}/${randomUUID()}.${extension}`;
	const storage = getObjectStorage();
	await storage.put({ key, contentType: file.type, body });
	try {
		const assetId = randomUUID();
		await db.transaction(async tx => {
			await tx.insert(mediaAssets).values({ id: assetId, invitationId, objectKey: key, mimeType: file.type, sizeBytes: file.size, width, height, status: 'ready' });
			await tx.insert(invitationMedia).values({ id: randomUUID(), invitationId, assetId, role: role as 'cover', position, altText: altText?.trim().slice(0, 240) || null });
		});
		return { ok: true, assetId, key };
	} catch (error) {
		await storage.remove(key).catch(() => undefined);
		if ((error as { code?: string }).code === '23505') return { ok: false, status: 409, message: 'Posisi media sudah digunakan.' };
		throw error;
	}
}
