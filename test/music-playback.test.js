import {test} from 'node:test';
import assert from 'node:assert/strict';
import {updatePlayback,pauseDepartingConductor} from '../server/music-playback.js';
import {playbackPosition} from '../public/shared/music.js';
const video='dQw4w9WgXcQ';
const room=()=>({music:[{key:`video:${video}`,video},{key:'playlist:PLabcdefghijk',playlist:'PLabcdefghijk'}]});
const message=(extra={})=>({key:`video:${video}`,videoId:video,playing:true,position:10,revision:0,...extra});
test('room playback advances with server time, pauses and resumes',()=>{
  const r=room();const start=updatePlayback(r,1,message(),1000);
  assert.equal(playbackPosition(start,6000),15);
  const paused=updatePlayback(r,2,message({playing:false,position:15,revision:1}),6000);
  assert.equal(playbackPosition(paused,20000),15);
  const resumed=updatePlayback(r,2,message({position:15,revision:2}),20000);
  assert.equal(playbackPosition(resumed,23000),18);
});
test('stale updates and non-conductor sync cannot overwrite newer selections',()=>{
  const r=room();updatePlayback(r,1,message(),1000);
  assert.equal(updatePlayback(r,2,message({revision:1,sync:true}),2000),null);
  assert.equal(updatePlayback(r,1,message({sync:true}),2000),null);
  assert.equal(updatePlayback(r,1,message({revision:1,position:11,sync:true}),2000).position,11);
});
test('invalid positions, unknown tracks and spoofed video IDs are rejected',()=>{
  for(const extra of [{position:-1},{position:Infinity},{playing:'yes'},{key:'missing'},{videoId:'bad'},{videoId:'abcdefghijk'}]) assert.equal(updatePlayback(room(),1,message(extra)),null);
});
test('playlist conductor shares the actual video for followers and late arrivals',()=>{
  const r=room();
  updatePlayback(r,1,message({key:'playlist:PLabcdefghijk',videoId:null,position:0}),1000);
  const state=updatePlayback(r,1,message({key:'playlist:PLabcdefghijk',videoId:video,position:2,revision:1,sync:true}),3000);
  assert.equal(state.videoId,video);
  assert.equal(playbackPosition(state,5000),4);
  const paused=pauseDepartingConductor(r,1,5000);
  assert.equal(paused.position,4);assert.equal(paused.playing,false);
  assert.equal(pauseDepartingConductor(r,9),null);
});

test('shared playback reaches other listeners and late arrivals; departure pauses it', async()=>{
  const {Hub}=await import('../server/hub.js');
  const h=new Hub();
  const client=()=>({out:[],send(text){this.out.push(JSON.parse(text));},close(){}});
  const join=c=>h.handle(c,JSON.stringify({t:'join',place:'office',name:'Visitor'}));
  const a=client(),b=client(),late=client();join(a);join(b);
  h.handle(a,JSON.stringify({t:'musicAdd',url:`https://youtu.be/${video}`}));
  h.handle(a,JSON.stringify({t:'musicControl',...message()}));
  assert.equal(b.out.at(-1).t,'playback');
  assert.equal(b.out.at(-1).state.playing,true);
  join(late);assert.equal(late.out[0].playback.videoId,video);
  h.leave(a);assert.equal(b.out.at(-2).t,'playback');
  assert.equal(b.out.at(-2).state.playing,false);
});
