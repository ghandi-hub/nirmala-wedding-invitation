import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { imageSize } from 'image-size';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { invitationMedia, invitationPartners, invitationStories, invitations, mediaAssets, memberships, users } from '../db/schema';
import { getObjectStorage } from '../storage/minio';

const MAX_BYTES = 8 * 1024 * 1024;
const images = new Set(['image/jpeg', 'image/png', 'image/webp']);
const audio = new Set(['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav']);
const roles = new Set(['cover', 'profile', 'gallery', 'story', 'audio', 'social', 'asset']);
export type MediaUploadResult = { ok: true; assetId: string; key: string } | { ok: false; status: 400 | 403 | 404 | 409; message: string };

// Only used for a newly uploaded asset when attaching it to the draft fails.
export async function discardUnlinkedUpload(db: NodePgDatabase, invitationId: string, assetId: string) {
	const key = await db.transaction(async tx => {
		const [link] = await tx.select({ id: invitationMedia.id }).from(invitationMedia)
			.where(eq(invitationMedia.assetId, assetId)).limit(1);
		if (link) return null;
		const [asset] = await tx.delete(mediaAssets)
			.where(and(eq(mediaAssets.id, assetId), eq(mediaAssets.invitationId, invitationId)))
			.returning({ key: mediaAssets.objectKey });
		return asset?.key ?? null;
	});
	if (key) await getObjectStorage().remove(key);
}

// Detach the file from the invitation. Keep the object for recovery and audit.
export async function detachInvitationMedia(db: NodePgDatabase, userId: string, invitationId: string, mediaId: string) {
	if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mediaId)) return false;
	const [scope] = await db.select({ id: invitations.id }).from(invitations)
		.innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
		.innerJoin(users, eq(users.id, memberships.userId))
		.where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId), isNull(users.disabledAt), isNull(invitations.deletedAt)));
	if (!scope) return false;
	const removed = await db.delete(invitationMedia)
		.where(and(eq(invitationMedia.id, mediaId), eq(invitationMedia.invitationId, invitationId)))
		.returning({ id: invitationMedia.id });
	return removed.length > 0;
}

export async function uploadInvitationMedia(db: NodePgDatabase, userId: string, invitationId: string, file: File, role: string, position: number, altText?: string, targetId?: string): Promise<MediaUploadResult> {
	if (!roles.has(role) || !Number.isInteger(position) || position < 0 || position > 999) return { ok: false, status: 400, message: 'Peran media atau posisi tidak valid.' };
	if (!(file instanceof File) || file.size < 1 || file.size > MAX_BYTES) return { ok: false, status: 400, message: 'Ukuran berkas harus antara 1 byte dan 8 MB.' };
	if ((!images.has(file.type) && !audio.has(file.type)) || (role !== 'asset' && (role === 'audio' ? !audio.has(file.type) : !images.has(file.type)))) return { ok: false, status: 400, message: 'Jenis berkas tidak sesuai dengan peran media.' };
	const body = new Uint8Array(await file.arrayBuffer());
	let width = 1, height = 1;
	if (images.has(file.type)) {
		try { const dimensions = imageSize(body); const expected = file.type === 'image/jpeg' ? 'jpg' : file.type.slice(6); if (dimensions.type !== expected || !dimensions.width || !dimensions.height || dimensions.width > 8000 || dimensions.height > 8000) throw Error(); width = dimensions.width; height = dimensions.height; } catch { return { ok: false, status: 400, message: 'Isi atau dimensi gambar tidak valid.' }; }
	}
	if (audio.has(file.type)) {
		const header = Buffer.from(body.subarray(0, 12));
		const valid = file.type === 'audio/mpeg'
			? header.toString('ascii', 0, 3) === 'ID3' || (header[0] === 0xff && (header[1]! & 0xe0) === 0xe0)
			: file.type === 'audio/ogg' ? header.toString('ascii', 0, 4) === 'OggS'
			: header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WAVE';
		if (!valid) return { ok: false, status: 400, message: 'Isi berkas audio tidak valid.' };
	}
	const scope = await db.select({ id: invitations.id }).from(invitations).innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId)).innerJoin(users, eq(users.id, memberships.userId)).where(and(eq(invitations.id, invitationId), eq(memberships.userId, userId), isNull(users.disabledAt), isNull(invitations.deletedAt)));
	if (!scope[0]) return { ok: false, status: 404, message: 'Undangan tidak ditemukan.' };
	if (role === 'profile' || role === 'story') {
		if (!targetId || !/^[0-9a-f-]{36}$/i.test(targetId)) return { ok: false, status: 400, message: 'Pilih data tujuan media.' };
		const target = role === 'profile'
			? await db.select({ id: invitationPartners.id }).from(invitationPartners).where(and(eq(invitationPartners.invitationId, invitationId), eq(invitationPartners.id, targetId)))
			: await db.select({ id: invitationStories.id }).from(invitationStories).where(and(eq(invitationStories.invitationId, invitationId), eq(invitationStories.id, targetId)));
		if (!target[0]) return { ok: false, status: 404, message: 'Data tujuan media tidak ditemukan.' };
	}
	const existing = await db.select({ id: invitationMedia.id }).from(invitationMedia).where(and(eq(invitationMedia.invitationId, invitationId), eq(invitationMedia.role, role as 'cover'), eq(invitationMedia.position, position))).limit(1);
	if (existing[0] && role === 'gallery') return { ok: false, status: 409, message: 'Posisi media sudah digunakan.' };
	const extension = file.type === 'image/jpeg' ? 'jpg' : (file.type.split('/')[1] ?? 'bin').replace('x-', '');
	const key = `invitations/${invitationId}/${randomUUID()}.${extension}`;
	const storage = getObjectStorage();
	await storage.put({ key, contentType: file.type, body });
	try {
		const assetId = randomUUID();
		await db.transaction(async tx => {
			if (role === 'cover' || role === 'audio' || role === 'social') {
				await tx.delete(invitationMedia).where(and(eq(invitationMedia.invitationId, invitationId), eq(invitationMedia.role, role)));
			} else if (role === 'profile' || role === 'story') {
				await tx.delete(invitationMedia).where(and(eq(invitationMedia.invitationId, invitationId),
					eq(invitationMedia.role, role), role === 'profile' ? eq(invitationMedia.partnerId, targetId!) : eq(invitationMedia.storyId, targetId!)));
			}
			await tx.insert(mediaAssets).values({ id: assetId, invitationId, objectKey: key, originalName: file.name.slice(0, 160), mimeType: file.type, sizeBytes: file.size, width, height, status: 'ready' });
			if (role !== 'asset') await tx.insert(invitationMedia).values({ id: randomUUID(), invitationId, assetId, role: role as 'cover', position,
				partnerId: role === 'profile' ? targetId : null, storyId: role === 'story' ? targetId : null,
				altText: altText?.trim().slice(0, 240) || null });
		});
		return { ok: true, assetId, key };
	} catch (error) {
		await storage.remove(key).catch(() => undefined);
		if ((error as { code?: string }).code === '23505') return { ok: false, status: 409, message: 'Posisi media sudah digunakan.' };
		throw error;
	}
}
