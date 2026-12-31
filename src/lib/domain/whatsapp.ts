export function normalizePhone(value: string): string | null {
  const raw = value.trim();
  if (!raw) return '';
  if (!/^[+\d\s().-]+$/.test(raw) || (raw.includes('+') && !raw.startsWith('+')) ||
    (raw.match(/\+/g)?.length ?? 0) > 1) return null;
  const number = raw.replace(/[\s()+.-]/g, '').replace(/^0/, '62');
  return /^[1-9]\d{7,14}$/.test(number) ? number : null;
}

export function invitationMessage(recipient: string, coupleName: string, link: string) {
  return `Yth. ${recipient || 'Bapak/Ibu/Saudara/i'}

Assalamualaikum Warahmatullahi Wabarakatuh

Dengan memohon Rahmat dan Ridho Allah SWT, dan tanpa mengurangi rasa hormat melalui pesan ini kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:

${coupleName}

Berikut link undangan kami, untuk info lengkap dari acara bisa kunjungi:
${link}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu.

Mohon maaf perihal undangan hanya dibagikan melalui pesan ini.

Terima kasih banyak atas perhatiannya.
Wassalamualaikum Warahmatullahi Wabarakatuh

Hormat kami,
${coupleName}`;
}

export function whatsappLink(phone: string, message: string) {
  const number = normalizePhone(phone);
  return number === null ? null : `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
