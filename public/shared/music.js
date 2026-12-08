export const MUSIC_LIMIT = 50;
export function parseMusicLink(value) {
  if (typeof value !== 'string' || value.length > 500) return null;
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host)) return null;
  let video = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
  if (!video && /^\/(shorts|embed|live)\//.test(url.pathname)) video = url.pathname.split('/')[2];
  if (video && /^[\w-]{11}$/.test(video)) return {key:`video:${video}`,video,url:`https://www.youtube.com/watch?v=${video}`};
  const playlist = url.searchParams.get('list');
  if (playlist && /^[\w-]{10,100}$/.test(playlist)) return {key:`playlist:${playlist}`,playlist,url:`https://www.youtube.com/playlist?list=${playlist}`};
  return null;
}
export function musicEmbedUrl(item) {
  const parsed = parseMusicLink(item.url);
  if (!parsed) return null;
  const url = new URL(parsed.video ? `https://www.youtube.com/embed/${parsed.video}` : 'https://www.youtube.com/embed/videoseries');
  if (parsed.playlist) url.searchParams.set('list',parsed.playlist);
  url.searchParams.set('autoplay','0');
  url.searchParams.set('playsinline','1');
  return url.href;
}

export function playbackPosition(state, now = Date.now()) {
  if (!state) return 0;
  return state.position + (state.playing ? Math.max(0, now - state.updatedAt) / 1000 : 0);
}
