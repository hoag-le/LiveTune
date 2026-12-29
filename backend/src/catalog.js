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

function matchComment(comment, library) {
  if (typeof comment !== 'string' || comment.length > 150) throw new InputError('Bình luận không hợp lệ.');
  const match = /^!p\s+(.+)$/i.exec(comment.trim());
  if (!match) throw new InputError('Nhập !p và tên bài, ví dụ !p ' + library[0].title + '.');
  const title = normalize(match[1]);
  const matches = library.filter(item => normalize(item.title) === title);
  if (matches.length <= 1) return matches[0];
  const exact = matches.filter(item => item.title === match[1]);
  if (exact.length === 1) return exact[0];
  throw new InputError('Có nhiều bài trùng tên. Hãy chọn bài bằng nút + trong thư viện.');
}

export function parseRequest(body, library = songs) {
  const { eventId, source, viewer, comment, songId } = body ?? {};
  if (typeof eventId !== 'string' || !/^[\w-]{1,64}$/.test(eventId)
      || !sources.includes(source) || typeof viewer !== 'string'
      || !viewer.trim() || viewer.length > 40) {
    throw new InputError('Kiểm tra nguồn và tên người gửi.');
  }
  if (!library.length) throw new InputError('Thư viện chưa có bài hát.');
  if (songId !== undefined && (source !== 'Studio' || comment !== undefined || typeof songId !== 'string')) {
    throw new InputError('Yêu cầu bài hát không hợp lệ.');
  }
  const song = songId === undefined ? matchComment(comment, library) : library.find(item => item.id === songId);
  if (!song) throw new InputError('Không tìm thấy bài này trong thư viện.');
  return { eventId, source, viewer: viewer.trim(), songId: song.id };
}
