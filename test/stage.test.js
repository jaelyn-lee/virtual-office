import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Hub} from '../server/hub.js';
import {STAGE,nearStage,onStage} from '../public/shared/stage.js';
const connection=()=>({messages:[],send(raw){this.messages.push(JSON.parse(raw));},close(){}});
const send=(hub,c,m)=>hub.handle(c,JSON.stringify(m));
const join=(hub,x=3.3,z=12,place='office')=>{const c=connection();send(hub,c,{t:'join',place,name:'Guest',x,z});return c;};
const take=(h,c)=>send(h,c,{t:'stage',action:'take'});
const leave=(h,c)=>send(h,c,{t:'stage',action:'leave'});

test('stage proximity and platform height boundaries agree with geometry',()=>{
  assert.ok(nearStage(3.3,12));assert.ok(nearStage(7,10.5));
  assert.ok(!nearStage(0,0));assert.ok(onStage(7,12));
  assert.ok(!onStage(STAGE.exit.x,STAGE.exit.z));
});
test('only one nearby visitor wins the stage; others cannot release or move the speaker',()=>{
  const h=new Hub(),a=join(h),b=join(h);
  take(h,a);take(h,b);
  const p=h.peers.get(a),q=h.peers.get(b),room=h.roomOf(p);
  assert.equal(room.stageOwner,p.id);
  assert.equal(b.messages.at(-1).t,'stageError');
  assert.equal(b.messages.at(-1).owner,p.id);
  assert.deepEqual([p.x,p.z,p.yaw],[7,12,Math.PI]);
  leave(h,b);assert.equal(room.stageOwner,p.id);
  send(h,a,{t:'move',x:0,z:0,yaw:0,pose:'sit'});
  assert.deepEqual([p.x,p.z,p.pose],[7,12,'stand']);
  leave(h,a);assert.equal(room.stageOwner,null);
  assert.deepEqual([p.x,p.z],[STAGE.exit.x,STAGE.exit.z]);
  take(h,b);assert.equal(room.stageOwner,q.id);
});
test('late arrivals learn the owner, disconnect releases it, and an empty room resets',()=>{
  const h=new Hub(),a=join(h);take(h,a);
  const b=join(h),owner=h.peers.get(a).id;
  assert.equal(b.messages[0].stageOwner,owner);
  assert.equal(b.messages[0].peers[0].x,STAGE.x);
  h.leave(a);assert.ok(b.messages.some(m=>m.t==='stage' && m.owner===null));
  take(h,b);assert.equal(h.roomOf(h.peers.get(b)).stageOwner,h.peers.get(b).id);
  h.leave(b);assert.equal(join(h).messages[0].stageOwner,null);
});
test('distant or other-place claims fail and ordinary movement cannot bypass the stage',()=>{
  const h=new Hub(),far=join(h,0,0),temple=join(h,3.3,12,'temple');
  take(h,far);assert.equal(far.messages.at(-1).t,'stageError');
  take(h,temple);assert.equal(h.roomOf(h.peers.get(temple)).stageOwner,undefined);
  send(h,far,{t:'move',x:7,z:12,yaw:0});
  assert.ok(!onStage(h.peers.get(far).x,h.peers.get(far).z));
  const reconnect=join(h,7,12);
  assert.deepEqual([reconnect.messages[0].self.x,reconnect.messages[0].self.z],[STAGE.exit.x,STAGE.exit.z]);
});

test('stage performances are owner-only, shared, toggled off and reset on leaving',()=>{
  const h=new Hub(),a=join(h),b=join(h);
  const perform=(c,action)=>send(h,c,{t:'stagePerform',action});
  perform(a,'dance');assert.equal(h.peers.get(a).stageAction,undefined);
  take(h,a);perform(b,'speech');assert.equal(h.peers.get(b).stageAction,undefined);
  perform(a,'dance');assert.equal(b.messages.at(-1).action,'dance');
  assert.equal(b.messages.at(-1).t,'stagePerformance');
  const late=join(h);assert.equal(late.messages[0].peers.find(p=>p.id===h.peers.get(a).id).stageAction,'dance');
  perform(a,'speech');assert.equal(h.peers.get(a).stageAction,'speech');
  perform(a,'invalid');assert.equal(h.peers.get(a).stageAction,'speech');
  perform(a,null);assert.equal(h.peers.get(a).stageAction,null);
  perform(a,'dance');leave(h,a);assert.equal(h.peers.get(a).stageAction,null);
  assert.equal(b.messages.at(-1).peer.stageAction,null);
  perform(a,'speech');assert.equal(h.peers.get(a).stageAction,null);
});
