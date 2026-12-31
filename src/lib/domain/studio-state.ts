import { z } from 'zod';

const text = (max: number) => z.string().max(max);
const assetId = z.string().uuid().nullable().optional();
export const storySchema = z.object({
  id: z.string().uuid().optional(), title: text(240), body: text(10000), occurredOn: z.iso.date().or(z.literal('')).optional(),
  photoMediaId: assetId, photoUrl: text(240).nullable().optional()
});
const partner = z.object({
  name: text(80), fullName: text(160).optional(), childOf: text(500).optional(),
  profile: text(2000).optional(), photoMediaId: assetId, photoUrl: text(240).nullable().optional()
});
export const studioStateSchema = z.object({
  slug: text(80),
  content: z.preprocess((input) => {
    if (!input || typeof input !== 'object') return input;
    const content = input as Record<string, unknown>;
    if (Array.isArray(content.stories)) return content;
    const story = content.story as { title?: string; body?: string } | undefined;
    return { ...content, stories: story && (story.title || story.body) ? [story] : [] };
  }, z.object({
    couple: z.object({ partner1: partner, partner2: partner }),
    hero: z.object({ headline: text(160), subheadline: text(500).nullable(), dateBadge: text(80).optional(),
      coverMediaId: assetId, coverUrl: text(240).nullable().optional() }),
    opening: z.object({ greeting: text(160).optional(), quote: text(2000).optional(), quoteSource: text(160).optional() }),
    stories: z.array(storySchema).max(100),
    events: z.array(z.object({ id: text(80).optional(), type: z.enum(['ceremony','reception','unduh-mantu','other']),
      title: text(160), date: text(10), startTime: text(5), endTime: text(5), venue: text(240), address: text(500),
      mapsUrl: text(2048).nullable(), timeZone: text(80).optional(), endDate: text(10).optional() })).max(100),
    countdown: z.object({ targetDate: text(40) }),
    gallery: z.array(z.object({ mediaId: z.string().uuid(), url: text(240).optional(), sortOrder: z.number().int().min(0),
      caption: text(240).nullable() })).max(100),
    rsvp: z.object({ enabled: z.boolean(), deadline: text(10).optional(), allowGuestCount: z.boolean() }),
    guestbook: z.object({ enabled: z.boolean() }),
    gift: z.object({ enabled: z.boolean(), items: z.array(z.object({
      id: z.string().uuid().optional(), visible: z.boolean().optional(), type: z.enum(['bank','ewallet','address']), label: text(120),
      accountNumber: text(500), accountName: text(160)
    })).max(100) })
  })),
  music: z.object({ type: z.literal('library'), musicId: z.string().uuid(), url: text(240).optional(), title: text(160).optional() }).nullable().optional(),
  theme: text(80)
});
export type StudioState = z.infer<typeof studioStateSchema>;
