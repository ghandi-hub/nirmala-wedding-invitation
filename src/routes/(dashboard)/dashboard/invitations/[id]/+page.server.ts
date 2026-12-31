import { error, fail } from '@sveltejs/kit';
import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '$lib/server/db/client';
import { invitations, memberships, users } from '$lib/server/db/schema';
import { loadStudio, saveStudio, studioReady } from '$lib/server/services/studio';
import { discardUnlinkedUpload, uploadInvitationMedia } from '$lib/server/services/media';
import { publishInvitation, unpublishInvitation } from '$lib/server/services/lifecycle';
import { studioStateSchema, storySchema } from '$lib/domain/studio-state';
import type { Actions, PageServerLoad } from './$types';

async function owned(db: ReturnType<typeof getDatabase>, userId: string, id: string) {
  const [row] = await db.select({ id: invitations.id, status: invitations.status,
    revision: invitations.revision, draft: invitations.studioDraft }).from(invitations)
    .innerJoin(memberships, eq(memberships.workspaceId, invitations.workspaceId))
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(and(eq(invitations.id, id), eq(memberships.userId, userId), isNull(users.disabledAt), isNull(invitations.deletedAt)));
  return row;
}

export const load: PageServerLoad = async ({ locals, params }) => {
  if (!locals.user) error(403, 'Akses ditolak.');
  const db = getDatabase();
  const row = await owned(db, locals.user.id, params.id);
  if (!row) error(404, 'Undangan tidak ditemukan.');
  return { invitation: { id: row.id }, studio: await loadStudio(db, row.id) };
};

export const actions: Actions = {
  save_studio: async ({ locals, params, request }) => {
    if (!locals.user) return fail(403, { message: 'Akses ditolak.' });
    const form = await request.formData();
    let input: unknown;
    try { input = JSON.parse(String(form.get('state') ?? '')); }
    catch { return fail(400, { message: 'Data editor tidak valid.' }); }
    const result = await saveStudio(getDatabase(), locals.user.id, params.id, Number(form.get('revision')), input);
    return result.ok ? result : fail(409, { message: result.message });
  },
  asset: async ({ locals, params, request }) => {
    if (!locals.user) return fail(403, { message: 'Akses ditolak.' });
    const form = await request.formData();
    try {
      const result = await uploadInvitationMedia(getDatabase(), locals.user.id, params.id, form.get('file') as File, 'asset', 0);
      return result.ok ? { id: result.assetId, url: '/media/' + result.assetId } : fail(result.status, { message: result.message });
    } catch {
      return fail(500, { message: 'Media gagal diunggah ke MinIO.' });
    }
  },
  image_asset: async ({ locals, params, request }) => {
    if (!locals.user) return fail(403, { message: 'Akses ditolak.' });
    const db = getDatabase();
    const owner = await owned(db, locals.user.id, params.id);
    if (!owner) return fail(404, { message: 'Undangan tidak ditemukan.' });
    const form = await request.formData();
    const file = form.get('file');
    const slot = String(form.get('slot') ?? '');
    const revision = Number(form.get('revision'));
    if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
          !['cover', 'partner1', 'partner2', 'gallery', 'story'].includes(slot)) {
      return fail(400, { message: 'Foto atau tujuan unggahan tidak valid.' });
    }
    if (!Number.isInteger(revision) || owner.revision !== revision) {
      return fail(409, { message: 'Undangan berubah. Muat ulang editor sebelum mengunggah.' });
    }
    const draft = await loadStudio(db, params.id);
    if (!draft || (slot === 'gallery' && draft.state.content.gallery.length >= 100)) {
      return fail(400, { message: 'Galeri penuh atau undangan tidak tersedia.' });
    }
      let storyInput: ReturnType<typeof storySchema.parse> | undefined;
      if (slot === 'story') {
        try { storyInput = storySchema.parse(JSON.parse(String(form.get('story') ?? ''))); }
        catch { return fail(400, { message: 'Cerita tidak valid.' }); }
        if (!storyInput.id || (!draft.state.content.stories.some(s => s.id === storyInput?.id) &&
          draft.state.content.stories.length >= 100)) return fail(400, { message: 'Cerita tidak valid atau sudah penuh.' });
      }
    let uploaded: { assetId: string } | undefined;
    try {
      const result = await uploadInvitationMedia(db, locals.user.id, params.id, file, 'asset', 0);
      if (!result.ok) return fail(result.status, { message: result.message });
      uploaded = result;
      const url = '/media/' + result.assetId;
      const content = draft.state.content;
      if (slot === 'cover') {
        content.hero.coverMediaId = result.assetId; content.hero.coverUrl = url;
      } else if (slot === 'partner1' || slot === 'partner2') {
        content.couple[slot].photoMediaId = result.assetId; content.couple[slot].photoUrl = url;
        } else if (slot === 'story' && storyInput) {
          let story = content.stories.find(s => s.id === storyInput!.id);
          if (!story) {
            story = { id: storyInput.id, title: storyInput.title, body: storyInput.body, occurredOn: storyInput.occurredOn };
            content.stories.push(story);
          }
          story.photoMediaId = result.assetId; story.photoUrl = url;
        } else {
        content.gallery.push({ mediaId: result.assetId, url, sortOrder: content.gallery.length + 1, caption: '' });
      }
      const saved = await saveStudio(db, locals.user.id, params.id, revision, draft.state);
      if (!saved.ok) {
        await discardUnlinkedUpload(db, params.id, result.assetId).catch(() => undefined);
        return fail(409, { message: saved.message });
      }
      return { id: result.assetId, url, revision: saved.revision };
    } catch {
      if (uploaded) await discardUnlinkedUpload(db, params.id, uploaded.assetId).catch(() => undefined);
      return fail(500, { message: 'Foto gagal diunggah atau disimpan. Silakan coba lagi.' });
    }
  },
  publish_studio: async ({ locals, params }) => {
    if (!locals.user) return fail(403, { message: 'Akses ditolak.' });
    const db = getDatabase();
    const row = await owned(db, locals.user.id, params.id);
    if (!row) return fail(404, { message: 'Undangan tidak ditemukan.' });
    if (row.status !== 'published') {
      const parsed = studioStateSchema.safeParse(row.draft);
      const problem = parsed.success ? studioReady(parsed.data) : 'Simpan editor terlebih dahulu.';
      if (problem) return fail(422, { message: problem });
    }
    const result = row.status === 'published'
      ? await unpublishInvitation(db, locals.user.id, params.id, row.revision)
      : await publishInvitation(db, locals.user.id, params.id, row.revision);
    return result.ok ? result : fail(result.status, { message: result.message });
  }
};
