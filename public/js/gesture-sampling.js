import {gestures} from '../animations/gestures.js';
export function sampleGesture(kind,elapsed) {
  const clip=gestures[kind];
  if(!clip || elapsed<0 || elapsed>=clip.duration) return null;
  const frame=elapsed*clip.fps, index=Math.floor(frame), fraction=frame-index;
  const a=clip.frames[index],b=clip.frames[Math.min(index+1,clip.frames.length-1)];
  return a.map((value,i)=>value+(b[i]-value)*fraction);
}
