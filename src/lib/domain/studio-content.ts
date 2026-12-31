export type InvitationStatus = 'draft' | 'published' | 'unpublished';

export type InvitationTheme =
	| 'editorial'
	| 'cinematic'
	| 'minimal'
	| 'botanical'
	| 'romantic-classic'
	| 'modern-mono'
	| 'brutalist'
	| 'contemporary-color'
	| 'javanese-heritage';

export interface Partner {
	name: string;
	fullName?: string;
	childOf?: string;
	photoMediaId?: string | null;
	photoUrl?: string | null;
}

export interface CoupleContent {
	partner1: Partner;
	partner2: Partner;
}

export interface HeroContent {
	headline: string;
	subheadline: string | null;
	coverMediaId?: string | null;
	coverUrl?: string | null;
	dateBadge?: string;
}

export interface OpeningContent {
	greeting?: string;
	quote?: string;
	quoteSource?: string;
}

export interface StoryContent {
	id?: string;
	title: string;
	body: string;
	occurredOn?: string;
	photoMediaId?: string | null;
	photoUrl?: string | null;
}

export interface WeddingEvent {
	id?: string;
	timeZone?: string;
	endDate?: string;
	type: 'ceremony' | 'reception' | string;
	title: string;
	date: string;
	startTime: string;
	endTime: string;
	venue: string;
	address: string;
	mapsUrl: string | null;
}

export interface CountdownContent {
	targetDate: string; // e.g. "2026-12-12T08:00:00"
}

export interface GalleryItem {
	mediaId: string;
	url?: string;
	sortOrder: number;
	caption: string | null;
}

export interface RsvpSettings {
	enabled: boolean;
	deadline?: string;
	allowGuestCount: boolean;
}

export interface GuestbookSettings {
	enabled: boolean;
}

export interface GiftItem {
	type: 'bank' | 'ewallet' | 'address';
	label: string;
	accountNumber: string;
	accountName: string;
}

export interface GiftContent {
	enabled: boolean;
	items: GiftItem[];
}

export interface InvitationContent {
	opening: OpeningContent;
	couple: CoupleContent;
	hero: HeroContent;
	stories: StoryContent[];
	events: WeddingEvent[];
	countdown: CountdownContent;
	gallery: GalleryItem[];
	rsvp: RsvpSettings;
	guestbook: GuestbookSettings;
	gift: GiftContent;
}

export interface InvitationMusic {
	type: 'library';
	musicId: string;
	url?: string;
	title?: string;
}
