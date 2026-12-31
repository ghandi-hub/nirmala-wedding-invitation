import { randomUUID } from 'node:crypto';
import { and, eq, isNull, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { studioStateSchema, type StudioState } from '../../domain/studio-state';
import { editorDetailsSchema } from '../../domain/editor-details';
import { localParts, localToIso } from '../../domain/local-time';
import { slugSchema } from '../../domain/invitations';
import { invitations, memberships, users, invitationPartners, invitationEvents, invitationStories,
  invitationMedia, mediaAssets, giftAccounts, themes, themeVersions, invitationThemeSettings } from '../db/schema';
import { listThemes, resolveTheme } from '../../themes/registry';

type Db = NodePgDatabase;
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const audioTypes = new Set(['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav']);
function validMapUrl(value: string | null) {
  if (!value) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}
function assetUrl(id: string, key: string) {
  const fixture = /^fixtures\/(photo-[1-9]\.jpg)$/.exec(key);
  return fixture ? '/themes/art-sunda/' + fixture[1] : '/media/' + id;
}
const eventTypes = { akad: 'ceremony', resepsi: 'reception', 'unduh-mantu': 'unduh-mantu', other: 'other' } as const;

export async function loadStudio(db: Db, id: string) {
  const [invite] = await db.select().from(invitations).where(eq(invitations.id, id));
  if (!invite) return null;
  const [selectedTheme] = await db.select({ slug: themes.slug }).from(themeVersions)
    .innerJoin(themes, eq(themes.id, themeVersions.themeId)).where(eq(themeVersions.id, invite.themeVersionId));
  const [partners, events, stories, gifts, links, assets] = await Promise.all([
    db.select().from(invitationPartners).where(eq(invitationPartners.invitationId, id)).orderBy(invitationPartners.position),
    db.select().from(invitationEvents).where(eq(invitationEvents.invitationId, id)).orderBy(invitationEvents.startsAt),
    db.select().from(invitationStories).where(eq(invitationStories.invitationId, id)).orderBy(invitationStories.position),
    db.select().from(giftAccounts).where(eq(giftAccounts.invitationId, id)).orderBy(giftAccounts.position),
    db.select().from(invitationMedia).where(eq(invitationMedia.invitationId, id)).orderBy(invitationMedia.position),
    db.select().from(mediaAssets).where(and(eq(mediaAssets.invitationId, id), eq(mediaAssets.status, 'ready')))
  ]);
  const byId = new Map(assets.map(a => [a.id, a]));
  const url = (assetId?: string | null) => {
    const a = assetId ? byId.get(assetId) : undefined;
    return a ? assetUrl(a.id, a.objectKey) : null;
  };
  const link = (role: string, partnerId?: string) => links.find(l => l.role === role && (!partnerId || l.partnerId === partnerId))?.assetId;
  const person = (position: number) => {
    const p = partners.find(x => x.position === position);
    const photo = p ? link('profile', p.id) : null;
    return { name: p?.displayName ?? '', fullName: p?.fullName ?? '', childOf: p?.familyText ?? '',
      profile: p?.profile ?? '', photoMediaId: photo ?? null, photoUrl: url(photo) };
  };
  const d = editorDetailsSchema.parse(invite.editorDetails);
  const cover = link('cover');
  const music = link('audio');
  const state = studioStateSchema.parse({
    slug: invite.slug, theme: selectedTheme?.slug ?? 'art-sunda',
    content: {
      couple: { partner1: person(1), partner2: person(2) },
      hero: { headline: d.headline || invite.title, subheadline: d.subheadline || null, dateBadge: d.dateBadge,
        coverMediaId: cover ?? null, coverUrl: url(cover) },
      opening: { greeting: d.greeting, quote: d.quote, quoteSource: d.quoteSource },
      stories: stories.map(s => {
        const photo = links.find(l => l.role === 'story' && l.storyId === s.id)?.assetId;
        return { id: s.id, title: s.title, body: s.body, occurredOn: s.occurredOn ?? '',
          photoMediaId: photo ?? null, photoUrl: url(photo) };
      }),
      events: events.map(e => {
        const start = localParts(e.startsAt.toISOString(), e.timeZone);
        const end = e.endsAt ? localParts(e.endsAt.toISOString(), e.timeZone) : null;
        return { id: e.id, type: eventTypes[e.kind], title: e.title, date: start.date, startTime: start.time,
          endTime: end?.time ?? '', endDate: end?.date, venue: e.venue, address: e.address, mapsUrl: e.mapUrl, timeZone: e.timeZone };
      }),
      countdown: { targetDate: d.countdownTarget },
      gallery: links.filter(l => l.role === 'gallery').map(l => ({ mediaId: l.assetId, url: url(l.assetId) ?? undefined,
        sortOrder: l.position, caption: l.altText })),
      rsvp: { enabled: invite.rsvpEnabled, deadline: d.rsvpDeadline, allowGuestCount: d.allowGuestCount },
      guestbook: { enabled: invite.wishesEnabled },
      gift: { enabled: d.giftEnabled, items: gifts.map(g => ({ id: g.id, visible: g.visible, type: g.type, label: g.provider,
        accountNumber: g.accountNumber, accountName: g.accountName })) }
    },
    music: music ? { type: 'library', musicId: music, url: url(music) ?? undefined, title: byId.get(music)?.originalName ?? 'Musik tersimpan' } : null
  });
  const saved = studioStateSchema.safeParse(invite.studioDraft);
  const result = saved.success ? saved.data : state;
  result.theme = state.theme;
  const rawContent = (invite.studioDraft as { content?: { stories?: unknown } } | null)?.content;
  if (saved.success && !Array.isArray(rawContent?.stories)) {
    const first = state.content.stories[0];
    if (result.content.stories[0]) result.content.stories[0].id = first?.id ?? id;
    if (result.content.stories[0] && first) {
      Object.assign(result.content.stories[0], { id: first.id, photoMediaId: first.photoMediaId, photoUrl: first.photoUrl,
        occurredOn: first.occurredOn });
    }
    result.content.stories.push(...state.content.stories.slice(result.content.stories.length ? 1 : 0));
  }
  for (const story of result.content.stories) {
    story.id ??= randomUUID();
    story.photoUrl = url(story.photoMediaId);
  }
  // Resolve URLs from owned assets on every load.
  result.content.hero.coverUrl = url(result.content.hero.coverMediaId);
  for (const p of [result.content.couple.partner1, result.content.couple.partner2]) p.photoUrl = url(p.photoMediaId);
  for (const g of result.content.gallery) g.url = url(g.mediaId) ?? undefined;
  if (result.music) result.music.url = url(result.music.musicId) ?? undefined;
  return { state: result, revision: invite.revision, status: invite.status,
    tracks: assets.filter(a => audioTypes.has(a.mimeType)).map(a => ({
      id: a.id, name: a.originalName || 'Musik tersimpan', url: url(a.id)!
    })) };
}

export function studioReady(state: StudioState): string | null {
  const c = state.content;
  if (!c.couple.partner1.name.trim() || !c.couple.partner2.name.trim()) return 'Lengkapi nama kedua mempelai.';
  if (!c.events.length || c.events.some(e => !e.title.trim() || !e.date || !e.startTime || !e.venue.trim() || !e.address.trim())) return 'Lengkapi data acara.';
  for (const e of c.events) {
    const zone = e.timeZone || 'Asia/Jakarta';
    const start = localToIso(e.date, e.startTime, zone);
    const end = e.endTime ? localToIso(e.endDate || e.date, e.endTime, zone) : null;
    if (!start || (e.endTime && (!end || end <= start)) || !validMapUrl(e.mapsUrl)) return 'Periksa waktu dan tautan acara.';
  }
  if (c.stories.some(s => (Boolean(s.title.trim()) !== Boolean(s.body.trim())) ||
    (s.photoMediaId && (!s.title.trim() || !s.body.trim())) ||
    (s.occurredOn && !/^\d{4}-\d{2}-\d{2}$/.test(s.occurredOn)))) return 'Lengkapi judul, isi, dan tanggal cerita yang valid.';
  if (c.gift.enabled && c.gift.items.some(g => !g.label.trim() || !g.accountNumber.trim() || !g.accountName.trim())) return 'Lengkapi data hadiah.';
  return null;
}

export async function saveStudio(db: Db, userId: string, id: string, revision: number, input: unknown) {
  const parsed = studioStateSchema.safeParse(input);
  const registered = parsed.success ? listThemes().find(t => t.slug === parsed.data.theme && t.available) : undefined;
  if (!parsed.success || !slugSchema.safeParse(parsed.data?.slug).success || !registered) {
    return { ok: false, message: 'Periksa isian editor dan URL.' } as const;
  }
  const state = parsed.data;
  try {
    return await db.transaction(async tx => {
      const [invite] = await tx.select().from(invitations).where(and(eq(invitations.id, id), isNull(invitations.deletedAt))).for('update');
      if (!invite) return { ok: false, message: 'Undangan tidak ditemukan.' } as const;
      const [member] = await tx.select({ id: memberships.userId }).from(memberships).innerJoin(users, eq(users.id, memberships.userId))
        .where(and(eq(memberships.workspaceId, invite.workspaceId), eq(memberships.userId, userId), isNull(users.disabledAt)));
      if (!member) return { ok: false, message: 'Akses ditolak.' } as const;
      if (invite.revision !== revision) return { ok: false, message: 'Data berubah. Muat ulang sebelum menyimpan.' } as const;
      const [selectedTheme] = await tx.select({ id: themeVersions.id }).from(themeVersions)
        .innerJoin(themes, eq(themes.id, themeVersions.themeId))
        .where(and(eq(themes.slug, registered.slug), eq(themes.enabled, true),
          eq(themeVersions.version, registered.version), eq(themeVersions.selectable, true)));
      if (!selectedTheme) return { ok: false, message: 'Tema tidak tersedia.' } as const;
      const ready = studioReady(state);
      if (invite.status === 'published' && ready) return { ok: false, message: ready } as const;
      const c = state.content;
      for (const story of c.stories) story.id ??= randomUUID();
      if (new Set(c.stories.map(s => s.id)).size !== c.stories.length) return { ok: false, message: 'Cerita duplikat.' } as const;
      const imageIds = [c.hero.coverMediaId, c.couple.partner1.photoMediaId, c.couple.partner2.photoMediaId,
        ...c.gallery.map(g => g.mediaId), ...c.stories.map(s => s.photoMediaId)].filter((v): v is string => !!v);
      const ids = [...new Set([...imageIds, ...(state.music ? [state.music.musicId] : [])])];
      const assets = ids.length ? await tx.select().from(mediaAssets).where(and(eq(mediaAssets.invitationId, id), eq(mediaAssets.status, 'ready'), inArray(mediaAssets.id, ids))) : [];
      if (assets.length !== ids.length || imageIds.some(a => !imageTypes.has(assets.find(x => x.id === a)?.mimeType ?? '')) ||
        (state.music && !audioTypes.has(assets.find(x => x.id === state.music?.musicId)?.mimeType ?? ''))) {
        return { ok: false, message: 'Media tidak tersedia untuk undangan ini.' } as const;
      }
      if (new Set(c.gallery.map(g => g.mediaId)).size !== c.gallery.length) return { ok: false, message: 'Foto galeri duplikat.' } as const;
      const ownedUrl = (assetId?: string | null) => {
        const asset = assets.find(a => a.id === assetId);
        return asset ? assetUrl(asset.id, asset.objectKey) : null;
      };
      c.hero.coverUrl = ownedUrl(c.hero.coverMediaId);
      c.couple.partner1.photoUrl = ownedUrl(c.couple.partner1.photoMediaId);
      c.couple.partner2.photoUrl = ownedUrl(c.couple.partner2.photoMediaId);
      for (const g of c.gallery) g.url = ownedUrl(g.mediaId) ?? undefined;
      for (const story of c.stories) story.photoUrl = ownedUrl(story.photoMediaId);
      if (state.music) state.music.url = ownedUrl(state.music.musicId) ?? undefined;
      const existingPartners = await tx.select().from(invitationPartners).where(eq(invitationPartners.invitationId, id));
      const existingEvents = await tx.select().from(invitationEvents).where(eq(invitationEvents.invitationId, id));
      const existingGifts = await tx.select().from(giftAccounts).where(eq(giftAccounts.invitationId, id));
      const oldEventIds = new Set(existingEvents.map(e => e.id));
      const oldGiftIds = new Set(existingGifts.map(g => g.id));
      if (c.events.some(e => e.id && !e.id.startsWith('event-') && !oldEventIds.has(e.id)) ||
        c.gift.items.some(g => g.id && !oldGiftIds.has(g.id))) return { ok: false, message: 'Data acara atau hadiah tidak valid.' } as const;
      const eventRows = c.events.map(e => {
        const zone = e.timeZone || 'Asia/Jakarta';
        const start = localToIso(e.date, e.startTime, zone);
        const end = e.endTime ? localToIso(e.endDate || e.date, e.endTime, zone) : null;
        if (!start || (e.endTime && (!end || end <= start)) || !e.title.trim() || !e.venue.trim() || !e.address.trim() ||
          !validMapUrl(e.mapsUrl)) return null;
        return { id: e.id && oldEventIds.has(e.id) ? e.id : randomUUID(), invitationId: id,
          kind: ({ ceremony: 'akad', reception: 'resepsi', 'unduh-mantu': 'unduh-mantu', other: 'other' } as const)[e.type],
          title: e.title.trim(), startsAt: new Date(start), endsAt: end ? new Date(end) : null,
          timeZone: zone, venue: e.venue.trim(), address: e.address.trim(), mapUrl: e.mapsUrl || null };
      });
      if (invite.status === 'published' && eventRows.some(e => !e)) return { ok: false, message: 'Periksa waktu dan alamat acara.' } as const;
      const details = editorDetailsSchema.safeParse({ ...invite.editorDetails, headline: c.hero.headline,
        subheadline: c.hero.subheadline ?? '', dateBadge: c.hero.dateBadge ?? '', ...c.opening,
        countdownTarget: c.countdown.targetDate, rsvpDeadline: c.rsvp.deadline ?? '',
        allowGuestCount: c.rsvp.allowGuestCount, giftEnabled: c.gift.enabled });
      if (!details.success) return { ok: false, message: 'Periksa tanggal countdown dan batas RSVP.' } as const;
      const d = details.data;
      await tx.delete(invitationMedia).where(and(eq(invitationMedia.invitationId, id), inArray(invitationMedia.role, ['cover','profile','gallery','audio'])));
      const addMedia = async (assetId: string | null | undefined, role: 'cover'|'profile'|'gallery'|'audio'|'story', position: number, partnerId?: string, caption?: string | null, storyId?: string) => {
        if (assetId) await tx.insert(invitationMedia).values({ id: randomUUID(), invitationId: id, assetId, role, position,
          partnerId: partnerId ?? null, storyId: storyId ?? null, altText: caption ?? null });
      };
      for (const [position, p] of [[1, c.couple.partner1], [2, c.couple.partner2]] as const) {
        if (!p.name.trim()) continue;
        const old = existingPartners.find(x => x.position === position);
        const values = { displayName: p.name.trim(), fullName: p.fullName?.trim() || null, familyText: p.childOf?.trim() || null, profile: p.profile?.trim() || null };
        const partnerId = old?.id ?? randomUUID();
        if (old) await tx.update(invitationPartners).set(values).where(eq(invitationPartners.id, partnerId));
        else await tx.insert(invitationPartners).values({ id: partnerId, invitationId: id, position, ...values });
        await addMedia(p.photoMediaId, 'profile', position, partnerId);
      }
      await addMedia(c.hero.coverMediaId, 'cover', 0);
      await addMedia(state.music?.musicId, 'audio', 0);
      for (const [index, g] of c.gallery.entries()) await addMedia(g.mediaId, 'gallery', index, undefined, g.caption);
      // Keep incomplete drafts in studioDraft. Only complete records enter the public projection.
      await tx.delete(invitationEvents).where(eq(invitationEvents.invitationId, id));
      const validEvents = eventRows.filter((e): e is NonNullable<typeof e> => e !== null);
      if (validEvents.length) await tx.insert(invitationEvents).values(validEvents);
      await tx.delete(invitationMedia).where(and(eq(invitationMedia.invitationId, id), eq(invitationMedia.role, 'story')));
      await tx.delete(invitationStories).where(eq(invitationStories.invitationId, id));
      for (const [position, story] of c.stories.entries()) {
        if (!story.title.trim() || !story.body.trim()) continue;
        await tx.insert(invitationStories).values({ id: story.id!, invitationId: id, position,
          title: story.title.trim(), body: story.body.trim(), occurredOn: story.occurredOn || null });
        await addMedia(story.photoMediaId, 'story', position, undefined, null, story.id);
      }
      await tx.delete(giftAccounts).where(eq(giftAccounts.invitationId, id));
      const validGifts = c.gift.items.filter(g => g.label.trim() && g.accountNumber.trim() && g.accountName.trim());
      if (validGifts.length) await tx.insert(giftAccounts).values(validGifts.map((g, position) => ({
        id: g.id ?? randomUUID(), invitationId: id, position, type: g.type, provider: g.label.trim(),
        accountNumber: g.accountNumber.trim(), accountName: g.accountName.trim(), visible: c.gift.enabled && (g.visible ?? true)
      })));
      const next = revision + 1;
      if (invite.themeVersionId !== selectedTheme.id) {
        await tx.insert(invitationThemeSettings).values({ invitationId: id, themeVersionId: selectedTheme.id,
          settings: resolveTheme(registered.slug, registered.version).defaults as Record<string, unknown> })
          .onConflictDoNothing();
      }
      await tx.update(invitations).set({ slug: state.slug, title: c.hero.headline.trim() || invite.title, editorDetails: d,
        themeVersionId: selectedTheme.id, studioDraft: state, rsvpEnabled: c.rsvp.enabled, wishesEnabled: c.guestbook.enabled, revision: next })
        .where(eq(invitations.id, id));
      return { ok: true, revision: next } as const;
    });
  } catch (error) {
    const e = error as { code?: string; cause?: { code?: string } };
    if ((e.code ?? e.cause?.code) === '23505') return { ok: false, message: 'URL atau data sudah digunakan.' } as const;
    throw error;
  }
}
