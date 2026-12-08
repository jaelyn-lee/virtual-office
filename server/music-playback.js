import { playbackPosition } from '../public/shared/music.js';

export function updatePlayback(room, peerId, message, now = Date.now()) {
  const previous = room.playback;
  const track = room.music?.find(item => item.key === message.key);
  if (!track || typeof message.playing !== 'boolean' || !Number.isFinite(message.position) || message.position < 0 || message.position > 86400) return null;
  if (message.revision !== (previous?.revision || 0)) return null;
  if (message.sync && previous?.conductor !== peerId) return null;
  if (message.videoId != null && !/^[\w-]{11}$/.test(message.videoId)) return null;
  if (track.video && message.videoId && track.video !== message.videoId) return null;
  room.playback = {
    key:track.key, videoId:track.video || message.videoId || null,
    position:message.position, playing:message.playing,
    updatedAt:now, conductor:peerId, revision:(previous?.revision || 0)+1,
  };
  return room.playback;
}
export function pauseDepartingConductor(room, peerId, now = Date.now()) {
  if (room?.playback?.conductor !== peerId) return null;
  room.playback = {...room.playback, position:playbackPosition(room.playback,now),playing:false,conductor:null,updatedAt:now,revision:room.playback.revision+1};
  return room.playback;
}
