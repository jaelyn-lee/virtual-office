import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {parseMusicLink,musicEmbedUrl,MUSIC_LIMIT} from '../public/shared/music.js';
import {createSpeaker} from '../public/places/speaker.js';
import {Hub} from '../server/hub.js';
const video='dQw4w9WgXcQ';
const client=()=>({out:[],send(s){this.out.push(JSON.parse(s));},close(){}});
const join=(h,c,place='office')=>h.handle(c,JSON.stringify({t:'join',place,name:'Jaelyn'}));
const add=(h,c,url=`https://youtu.be/${video}`,title='Afternoon music',now=1000)=>h.handle(c,JSON.stringify({t:'musicAdd',url,title}),now);

test('YouTube variants normalize to one canonical track; playlist-only links work',()=>{
  for(const url of [`https://youtu.be/${video}?si=abc`,`https://music.youtube.com/watch?v=${video}&list=PLabcdefghijk`,`https://www.youtube.com/shorts/${video}`]) {
    assert.equal(parseMusicLink(url).key,`video:${video}`);
  }
  const p=parseMusicLink('https://music.youtube.com/playlist?list=PLabcdefghijk');
  assert.equal(p.playlist,'PLabcdefghijk');
  assert.equal(new URL(musicEmbedUrl(p)).searchParams.get('autoplay'),'0');
});
test('untrusted hosts, credentials, invalid IDs and script URLs are rejected',()=>{
  for(const url of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v='+video,'https://youtube.com@evil.test/watch?v='+video,'https://user@youtube.com/watch?v='+video,'https://youtube.com/watch?v=bad','https://example.com/a.mp3',null]) assert.equal(parseMusicLink(url),null);
});
test('playlist updates reach everyone in the office and new arrivals without playback commands',()=>{
  const h=new Hub(),a=client(),b=client(),other=client(),late=client();
  join(h,a);join(h,b);join(h,other,'temple');
  const n=other.out.length;
  add(h,a);
  assert.equal(b.out.at(-1).t,'music');
  assert.equal(b.out.at(-1).items[0].title,'Afternoon music');
  assert.equal(other.out.length,n);
  assert.equal(a.out.at(-1).t,'musicAdded');
  join(h,late);
  assert.equal(late.out[0].music[0].key,`video:${video}`);
  add(h,a,`https://www.youtube.com/watch?v=${video}`);
  assert.equal(a.out.at(-1).t,'musicError');
  assert.equal(h.roomOf(h.peers.get(a)).music.length,1);
  add(h,b,'https://example.com/music');
  assert.equal(b.out.at(-1).t,'musicError');
});
test('playlist has a server-enforced cap and clears when the room empties',()=>{
  const h=new Hub(),a=client();join(h,a);
  for(let i=0;i<MUSIC_LIMIT;i++) add(h,a,`https://youtu.be/${String(i).padStart(11,'0')}`,'Track',1000+i*1000);
  add(h,a,`https://youtu.be/${video}`,'One more',100000);
  assert.equal(a.out.at(-1).t,'musicError');
  assert.equal(h.roomOf(h.peers.get(a)).music.length,MUSIC_LIMIT);
  h.leave(a);const b=client();join(h,b);
  assert.deepEqual(b.out[0].music,[]);
});
test('speaker sits on the lounge table and exposes a clickable surface',()=>{
  const scene=new THREE.Scene(),speaker=createSpeaker(scene);
  scene.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(new THREE.Vector3(-6.5,1.4,-4),new THREE.Vector3(0,0,-1));
  assert.equal(ray.intersectObject(speaker,true)[0].object.userData.interaction,'music');
  const bounds=new THREE.Box3().setFromObject(speaker);
  assert.ok(Math.abs(bounds.min.y-1.04)<.001);
});
