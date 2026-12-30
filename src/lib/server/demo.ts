import { guestDisplayName } from '../domain/guests';
import { invitationSchema, type InvitationViewModel } from '../domain/invitations';

function photo(index: number) {
	return {
		src: `/themes/art-sunda/photo-${index}.jpg`,
		alt: index === 2 ? 'Potret Embun' : index === 3 ? 'Potret Awan' : `Awan dan Embun, foto ${index}`,
		width: 412,
		height: 412
	};
}

function ceremony(kind: 'akad' | 'resepsi', title: string, start: string, end: string) {
	const location = 'Bandung, Jawa Barat';
	const calendar = new URLSearchParams({
		action: 'TEMPLATE',
		text: `[Demo] ${title} Awan & Embun`,
		location,
		ctz: 'Asia/Jakarta',
		dates: `20280520T${start}0000/20280520T${end}0000`
	});
	return {
		kind,
		title,
		startsAt: `2028-05-20T${start}:00:00+07:00`,
		endsAt: `2028-05-20T${end}:00:00+07:00`,
		timeZone: 'Asia/Jakarta',
		venue: 'Pendopo Taman Seroja',
		address: location,
		mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
		calendarUrl: `https://calendar.google.com/calendar/render?${calendar}`
	};
}

export function createDemo(guest: string | null): InvitationViewModel {
	return invitationSchema.parse({
		slug: 'awan-dan-embun',
		title: 'Awan & Embun',
		guestDisplayName: guestDisplayName(new URLSearchParams({ to: guest ?? '' })),
		cover: photo(1),
		couple: [
			{
				displayName: 'Embun',
				fullName: 'Embun Kirana',
				familyText: 'Putri pertama dari Bapak Damar dan Ibu Ratih',
				photo: photo(2)
			},
			{
				displayName: 'Awan',
				fullName: 'Awan Pradipta',
				familyText: 'Putra kedua dari Bapak Surya dan Ibu Ningsih',
				photo: photo(3)
			}
		],
		events: [
			ceremony('akad', 'Akad Nikah', '08', '10'),
			ceremony('resepsi', 'Resepsi Pernikahan', '11', '14')
		],
		gallery: Array.from({ length: 9 }, (_, i) => photo(i + 1)),
		stories: [
			{
				title: 'Awal Bertemu',
				occurredOn: '2024-07-13',
				body: 'Di sebuah toko buku kecil di Bandung, kami meraih buku yang sama. Sambil menunggu hujan reda, kami bertukar cerita dan judul bacaan favorit.',
				photo: photo(7)
			},
			{
				title: 'Lamaran',
				occurredOn: '2027-09-19',
				body: 'Di teras rumah Embun, kedua keluarga akhirnya bertemu. Di antara tawa dan hangatnya teh, kami meminta restu untuk menikah.',
				photo: photo(8)
			},
			{
				title: 'Hari Pernikahan',
				occurredOn: '2028-05-20',
				body: 'Kini kami bersiap mengucap janji di hadapan keluarga dan sahabat. Kami berharap Anda dapat hadir dan ikut merayakan hari ini bersama kami.',
				photo: photo(9)
			}
		],
		gifts: [{ provider: 'Bank Contoh (Demo)', accountName: 'Awan Pradipta', accountNumber: '0000000000' }],
		rsvp: { enabled: true, maxAttendees: 2 },
		wishes: {
			enabled: true,
			approved: [
				{ displayName: 'Raras', body: 'Selamat, Awan dan Embun! Semoga rumah kalian selalu penuh tawa.' },
				{ displayName: 'Bayu', body: 'Semoga setiap langkah kalian bersama diberkahi Allah.' }
			]
		},
		closingText: 'Terima kasih atas kehadiran dan doa restu Bapak, Ibu, serta sahabat sekalian.'
	});
}
