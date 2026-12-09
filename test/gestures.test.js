import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sampleGesture} from '../public/js/gesture-sampling.js';
import {readFile} from 'node:fs/promises';
import {makeAvatar, loadAvatarModel} from '../public/js/avatar.js';
import {gestures} from '../public/animations/gestures.js';
import {Hub} from '../server/hub.js';

const model = await readFile(new URL('../public/models/office-character.glb', import.meta.url));
await loadAvatarModel(model.buffer.slice(model.byteOffset, model.byteOffset + model.byteLength));

test('Blender exports five distinct clips with finite frames and a neutral ending',()=>{
  const poses=[];
  for(const kind of ['wave','coffee','highfive','clap','hit']){
    const clip=gestures[kind];
    assert.ok(clip.frames.flat().every(Number.isFinite));
    assert.equal(sampleGesture(kind,clip.duration),null);
    poses.push(JSON.stringify(sampleGesture(kind,.45)));
    assert.deepEqual(clip.frames.at(-1),[-.1,-.12,-.1,.12,0,0,0]);
  }
  assert.equal(new Set(poses).size,5);
});
test('avatar plays and finishes every gesture and a delayed head reaction',()=>{
  const a=makeAvatar({skin:'#e9b38a',robe:'#688b72',hair:'#302725'});
  for(const kind of Object.keys(gestures)){
    a.gesture(0,kind);a.animate(.45,.016,'stand');
    a.root.traverse(o=>assert.ok([...o.position,...o.rotation.toArray().slice(0,3)].every(Number.isFinite)));
    a.animate(3,.016,'stand');
  }
  a.reactToHit(5);a.animate(5.25,.016,'stand');assert.ok(a.root.getObjectByName('Body').position.y<-.1);
  a.animate(6,.016,'stand');assert.ok(Math.abs(a.root.getObjectByName('Body').position.y)<.02);
});
const fake=()=>({out:[],send(s){this.out.push(JSON.parse(s));},close(){}});
const join=(h,c,x,place='office')=>h.handle(c,JSON.stringify({t:'join',place,x,z:0,name:'Visitor'}));
test('Hit is targeted, same-room, distance-limited and cooldown protected',()=>{
  const h=new Hub(),a=fake(),b=fake(),far=fake(),other=fake();
  join(h,a,0);join(h,b,.7);join(h,far,5);join(h,other,.3,'temple');
  const hit=id=>h.handle(a,JSON.stringify({t:'hit',targetId:id}));
  hit(1);assert.equal(a.out.at(-1).t,'hitError');
  hit(3);assert.equal(a.out.at(-1).t,'hitError');
  hit(4);assert.equal(a.out.at(-1).t,'hitError');
  hit(2);assert.equal(b.out.at(-1).t,'hit');assert.equal(b.out.at(-1).targetId,2);
  assert.equal(a.out.at(-1).t,'hit');
  hit(2);assert.equal(a.out.at(-1).t,'hitError');
});

test('exported character has usable dimensions, independent shirts and shared geometry',async()=>{
  const {Box3,Vector3}=await import('three');
  const a=makeAvatar({robe:'#f5f5ed'}),b=makeAvatar({robe:'#709cc3'});
  const shirtA=a.root.getObjectByName('Body_Shirt'),shirtB=b.root.getObjectByName('Body_Shirt');
  assert.equal(shirtA.geometry,shirtB.geometry);
  assert.notEqual(shirtA.material,shirtB.material);
  a.setColor('#ff0000');assert.equal(b.root.getObjectByName('Body_Shirt').material.color.getHexString(),'709cc3');
  const box=new Box3().setFromObject(a.root),size=box.getSize(new Vector3());
  assert.ok(size.y>1.5 && size.y<1.8,`height ${size.y}`);
  assert.ok(Math.abs(box.min.y)<.02,`feet at ${box.min.y}`);
  let triangles=0,meshes=0;
  a.root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3;}});
  assert.ok(meshes<50,`draw calls ${meshes}`);
  assert.ok(triangles<40000,`triangles ${triangles}`);
  a.animate(0,.016,'sit');
  assert.equal(a.root.getObjectByName('KneeLeft').rotation.x,1.45);
  a.animate(1,.016,'walk');
  assert.equal(a.root.getObjectByName('KneeLeft').rotation.x,0);
  a.dispose();b.animate(2,.016,'stand');b.dispose();
});

test('dance and speech animate distinctly and reset cleanly when stopped',()=>{
  const a=makeAvatar({});
  const body=a.root.getObjectByName('Body'),arm=a.root.getObjectByName('ArmLeft');
  a.setStageAction('dance');a.animate(0,.016,'stand');a.animate(.3,.016,'stand');
  const dancing=arm.rotation.toArray().slice(0,3);
  assert.notEqual(body.rotation.z,0);
  a.setStageAction('speech');a.animate(.4,.016,'stand');a.animate(.7,.016,'stand');
  assert.notDeepEqual(arm.rotation.toArray().slice(0,3),dancing);
  assert.equal(body.rotation.z,0);
  a.setStageAction(null);a.animate(1,.016,'stand');
  assert.equal(body.rotation.y,0);assert.equal(arm.rotation.y,0);
  assert.equal(a.root.getObjectByName('KneeLeft').rotation.x,0);
  a.dispose();
});
