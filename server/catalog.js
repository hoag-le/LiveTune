export const songs = [
  { id: 'mua-dau-mua', title: 'Mưa đầu mùa', genre: 'Lo-fi', duration: 23.4 },
  { id: 'gio-bien', title: 'Gió biển', genre: 'Bossa nova', duration: 23.6 },
  { id: 'pho-dem', title: 'Phố đêm', genre: 'Synthwave', duration: 21.6 },
  { id: 'mien-yen-tinh', title: 'Miền yên tĩnh', genre: 'Piano', duration: 23.5 },
  { id: 'nang-san-thuong', title: 'Nắng sân thượng', genre: 'Funk', duration: 22.9 },
];

export const sources = ['Studio', 'YouTube', 'TikTok', 'Khác'];

export function normalize(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('đ', 'd').trim().replace(/\s+/g, ' ');
}

export class InputError extends Error {}

export function parseRequest(body) {
  const { eventId, source, viewer, comment } = body ?? {};
  if (typeof eventId !== 'string' || !/^[\w-]{1,64}$/.test(eventId)
      || !sources.includes(source) || typeof viewer !== 'string'
      || !viewer.trim() || viewer.length > 40 || typeof comment !== 'string'
      || comment.length > 150) {
    throw new InputError('Kiểm tra nguồn, tên người gửi và nội dung bình luận.');
  }
  const match = /^!p\s+(.+)$/i.exec(comment.trim());
  if (!match) throw new InputError('Nhập !p và tên bài, ví dụ !p Gió biển.');
  const title = normalize(match[1]);
  const song = songs.find(item => normalize(item.title) === title);
  if (!song) throw new InputError('Không tìm thấy bài này trong thư viện.');
  return { eventId, source, viewer: viewer.trim(), songId: song.id };
}
