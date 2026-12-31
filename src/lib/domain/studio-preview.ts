import { studioStateSchema } from './studio-state';
import { invitationSchema, type InvitationViewModel } from './invitations';
import { localToIso } from './local-time';
import { z } from 'zod';
import { eventSchema } from './events';
import { editorDetailsSchema } from './editor-details';

// Public invitations require an event. An editor can have none yet.
const previewSchema = invitationSchema.extend({ events: z.array(eventSchema) });

export function emptyStudioPreview(slug: string): InvitationViewModel {
  return {
    slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : 'pratinjau',
    title: 'Undangan pernikahan',
    guestDisplayName: 'Tamu undangan',
    couple: [{ displayName: 'Mempelai 1' }, { displayName: 'Mempelai 2' }],
    events: [], gallery: [], stories: [], gifts: [],
    rsvp: { enabled: false }, wishes: { enabled: false, approved: [] }
  };
}

export function studioPreview(base: InvitationViewModel, input: unknown): InvitationViewModel {
  const parsed = studioStateSchema.safeParse(input);
  if (!parsed.success) return base;
  const c = parsed.data.content;
  const next = structuredClone(base);
  const photo = (src?: string | null, alt = 'Foto pernikahan') => src && /^(\/media\/[0-9a-f-]{36}|\/themes\/art-sunda\/photo-[1-9]\.jpg)$/.test(src)
    ? { src, alt: alt.slice(0, 240) || 'Foto pernikahan', width: 1000, height: 1000 } : undefined;
  next.couple = [c.couple.partner1, c.couple.partner2].map((p, i) => ({
    displayName: p.name.trim() || 'Mempelai ' + (i + 1), fullName: p.fullName?.trim() || undefined,
    familyText: p.childOf?.trim() || undefined, profile: p.profile?.trim() || undefined, photo: photo(p.photoUrl)
  })) as InvitationViewModel['couple'];
  next.title = c.hero.headline.trim() || 'Undangan pernikahan';
  next.cover = photo(c.hero.coverUrl);
  next.editorDetails = { headline: c.hero.headline, subheadline: c.hero.subheadline ?? '', dateBadge: c.hero.dateBadge ?? '',
    greeting: c.opening.greeting ?? '', quote: c.opening.quote ?? '', quoteSource: c.opening.quoteSource ?? '',
    countdownTarget: editorDetailsSchema.shape.countdownTarget.safeParse(c.countdown.targetDate).data ?? '',
    rsvpDeadline: editorDetailsSchema.shape.rsvpDeadline.safeParse(c.rsvp.deadline ?? '').data ?? '', allowGuestCount: c.rsvp.allowGuestCount,
    giftEnabled: c.gift.enabled };
  const events = c.events.flatMap(e => {
    const timeZone = e.timeZone || 'Asia/Jakarta';
    const startsAt = localToIso(e.date, e.startTime, timeZone);
    const endsAt = e.endTime ? localToIso(e.endDate || e.date, e.endTime, timeZone) : undefined;
    if (!startsAt) return [];
    const event = eventSchema.safeParse({
      kind: ({ ceremony: 'akad', reception: 'resepsi', 'unduh-mantu': 'unduh-mantu', other: 'other' } as const)[e.type],
      title: e.title.trim() || 'Nama acara', startsAt,
      endsAt: endsAt && endsAt > startsAt ? endsAt : undefined, timeZone,
      venue: e.venue.trim() || 'Nama tempat', address: e.address.trim() || 'Alamat acara'
    });
    if (!event.success) return [];
    const map = eventSchema.shape.mapUrl.safeParse(e.mapsUrl);
    return [{ ...event.data, mapUrl: map.success && map.data ? map.data : undefined }];
  });
  next.events = events;
  next.stories = c.stories.filter(s => s.title.trim() && s.body.trim()).map(s => ({
    title: s.title.trim(), body: s.body.trim(),
    occurredOn: z.iso.date().safeParse(s.occurredOn).data,
    photo: photo(s.photoUrl, s.title || 'Foto cerita')
  }));
  next.gallery = c.gallery.flatMap(g => { const p = photo(g.url, g.caption || 'Foto galeri'); return p ? [p] : []; });
  next.gifts = c.gift.enabled ? c.gift.items.filter(g => g.label.trim() && g.accountNumber.trim() && g.accountName.trim())
    .map(g => ({ type: g.type, provider: g.label, accountNumber: g.accountNumber, accountName: g.accountName })) : [];
  next.rsvp.enabled = c.rsvp.enabled;
  next.wishes.enabled = c.guestbook.enabled;
  next.audio = parsed.data.music?.url?.match(/^\/media\/[0-9a-f-]{36}$/) ? parsed.data.music.url : undefined;
  const result = previewSchema.safeParse(next);
  return result.success ? result.data : base;
}
