import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Hub} from '../server/hub.js';
import {createOfficeLights} from '../public/places/office-lights.js';
const client = () => ({out:[], send(s) {this.out.push(JSON.parse(s));}, close() {}});
const join = (hub,c,room=1,place='office') => hub.handle(c,JSON.stringify({t:'join',place,room,name:'Visitor'}));
const send = (hub,c,on) => hub.handle(c,JSON.stringify({t:'lights',on}));

test('lights are shared only within the room and included for new arrivals', () => {
  const hub = new Hub();
  const a=client(),b=client(),other=client(),newcomer=client();
  join(hub,a); join(hub,b); join(hub,other,1,'temple');
  assert.equal(a.out[0].lightsOn,false);
  const otherCount=other.out.length;
  send(hub,a,true);
  assert.deepEqual(a.out.at(-1),{t:'lights',on:true});
  assert.deepEqual(b.out.at(-1),{t:'lights',on:true});
  assert.equal(other.out.length,otherCount);
  join(hub,newcomer);
  assert.equal(newcomer.out[0].lightsOn,true);
  send(hub,b,false);
  assert.deepEqual(newcomer.out.at(-1),{t:'lights',on:false});
});

test('invalid or unjoined requests cannot change lights; empty rooms reset', () => {
  const hub=new Hub(),a=client(),stranger=client();
  join(hub,a); send(hub,a,true);
  const n=a.out.length;
  send(hub,a,'false'); send(hub,stranger,false);
  assert.equal(a.out.length,n);
  assert.equal(hub.roomOf(hub.peers.get(a)).lightsOn,true);
  hub.leave(a);
  join(hub,a);
  assert.equal(a.out.at(-1).lightsOn,false);
});

test('the wall switch is raycastable and toggles only indoor lights', () => {
  const scene=new THREE.Scene();
  const daylight=new THREE.DirectionalLight('#ffffff',.5);
  scene.add(daylight);
  const {switchPanel,setLights}=createOfficeLights(scene);
  scene.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(new THREE.Vector3(-10,.7,9),new THREE.Vector3(-1,0,0));
  const hit=ray.intersectObject(switchPanel,true)[0];
  assert.equal(hit.object.userData.interaction,'lights');
  const lamps=scene.children.filter(o=>o.isPointLight);
  assert.equal(lamps.length,6);
  assert.ok(lamps.every(l=>l.intensity===0));
  setLights(true);
  assert.ok(lamps.every(l=>l.intensity>0));
  setLights(false);
  assert.ok(lamps.every(l=>l.intensity===0));
  assert.equal(daylight.intensity,.5);
});
