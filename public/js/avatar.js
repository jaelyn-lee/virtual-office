// Blender-authored character: shared geometry, individual shirt colours and joint poses.
import * as THREE from 'three';
import { sampleGesture } from './gesture-sampling.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
let template;
export async function loadAvatarModel(data) {
  const loader = new GLTFLoader();
  const gltf = data ? await loader.parseAsync(data, '') : await loader.loadAsync('/models/office-character.glb');
  template = gltf.scene.getObjectByName('OfficeCharacter');
  for (const name of ['Body', 'ArmLeft', 'ArmRight', 'LegLeft', 'LegRight', 'KneeLeft', 'KneeRight']) {
    if (!template?.getObjectByName(name)) throw new Error(`Character model is missing ${name}`);
  }
}
const mugGeometry = new THREE.CylinderGeometry(.06,.045,.11,16);
const handleGeometry = new THREE.TorusGeometry(.04,.012,6,12);
const mugMaterial = new THREE.MeshStandardMaterial({color:'#f5eee0'});

export function makeAvatar(look) {
  if (!template) throw new Error('Load the character model before creating avatars');
  const root = template.clone(true);
  const body = root.getObjectByName('Body');
  const arms = ['Left','Right'].map(side => root.getObjectByName('Arm'+side));
  const legs = ['Left','Right'].map(side => root.getObjectByName('Leg'+side));
  const knees = ['Left','Right'].map(side => root.getObjectByName('Knee'+side));
  const shoulderY = arms[1].position.y, hipY = legs[0].position.y;
  const shirt = root.getObjectByName('Body_Shirt').material.clone();
  shirt.color.set(look.robe || '#f5f5ed');
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.name === 'Shirt') o.material = shirt;
    o.castShadow = true;
  });
  const cup = new THREE.Group();
  const mug = new THREE.Mesh(mugGeometry,mugMaterial);
  const handle = new THREE.Mesh(handleGeometry,mugMaterial);
  handle.position.x=.065;cup.add(mug,handle);cup.position.set(0,-.35,.065);cup.visible=false;arms[1].add(cup);

  const state = { phase: Math.random() * 10, gesture: null, bowAt: null, hitAt: null };

  // pose: stand | walk | kneel | sit | beads, t: 초
  function animate(t, dt, pose) {
    state.phase += dt * (pose === 'walk' ? 9 : 1.6);
    const s = Math.sin(state.phase);
    const [aL, aR] = arms, [lL, lR] = legs;
    let bodyY = 0, bodyPitch = 0, armX = 0, armZ = 0.12, legX = [0, 0];

    if (pose === 'walk') {
      bodyY = Math.abs(s) * 0.04;
      legX = [s * 0.6, -s * 0.6];
      aL.rotation.x = -s * 0.5; aR.rotation.x = s * 0.5;
    } else if (pose === 'kneel' || pose === 'sit' || pose === 'beads') {
      bodyY = pose === 'sit' ? -0.28 : -0.24;
      legX = [-1.45, -1.45];
    } else {
      bodyY = Math.sin(t * 1.4 + state.phase) * 0.008;
    }

    if (pose !== 'walk') {
      armX = -0.1; armZ = 0.12;
      if (pose === 'kneel') { armX = -0.9; armZ = 0.45; }
      if (pose === 'sit') { armX = -0.5; armZ = 0.15; }
      if (pose === 'beads') { armX = -1.1 + Math.sin(t * 3) * 0.05; armZ = 0.5; }
    }

    // 절: bowAt 부터 3초 동안 숙였다가 일어난다
    if (state.bowAt != null) {
      const k = (t - state.bowAt) / 3;
      if (k >= 1) state.bowAt = null;
      else { const w = Math.sin(Math.PI * k); bodyPitch = w * 1.05; armX = -0.9 - w * 0.9; armZ = 0.45 - w * 0.3; }
    }
    const gesture = state.gesture == null ? null : sampleGesture(state.kind, t-state.gesture);
    if (!gesture) state.gesture = null;
    cup.visible = Boolean(gesture && state.kind === 'coffee');
    if (state.hitAt != null) {
      const elapsed=t-state.hitAt;
      if(elapsed>=.5) state.hitAt=null;
      else if(elapsed>=0) {bodyY-=Math.sin(elapsed/.5*Math.PI)*.16;bodyPitch+=Math.sin(elapsed/.5*Math.PI)*.25;}
    }

    body.position.y = bodyY;
    body.rotation.set(bodyPitch,0,0);
    aL.rotation.y = aR.rotation.y = 0;
    if (pose !== 'walk' || state.gesture != null) {
      aL.rotation.x = armX; aR.rotation.x = armX;
    }
    aL.rotation.z = -armZ; aR.rotation.z = armZ;
    aR.position.y = shoulderY; aR.position.z = 0;
    if (gesture) {
      const [lx,lz,rx,rz,bx,lift,forward]=gesture;
      aL.rotation.set(lx,0,lz);aR.rotation.set(rx,0,rz);
      aR.position.y += lift; aR.position.z = forward;
      body.rotation.x += bx;
    }
    lL.rotation.x = legX[0]; lR.rotation.x = legX[1];
    for (const knee of knees) knee.rotation.x = legX[0] < -1 ? 1.45 : 0;
    lL.position.y = lR.position.y = hipY + bodyY;
    if (state.stageAction) {
      cup.visible = false;
      const beat = (t - (state.stageStart ??= t));
      if (state.stageAction === 'dance') {
        const rhythm=Math.sin(beat*5), alternate=Math.sin(beat*5+Math.PI/2);
        body.position.y=.035+.035*Math.sin(beat*10);
        body.rotation.set(.06,alternate*.16,rhythm*.08);
        aL.rotation.set(-.7+alternate*.45,0,-1.0-rhythm*.45);
        aR.rotation.set(-.7-alternate*.45,0,1.0-rhythm*.45);
        lL.rotation.x=Math.max(0,rhythm)*-.35;
        lR.rotation.x=Math.max(0,-rhythm)*-.35;
        knees[0].rotation.x=Math.max(0,rhythm)*.45;
        knees[1].rotation.x=Math.max(0,-rhythm)*.45;
      } else {
        // Alternating open-handed explanations, with a small torso turn/nod.
        const phrase=Math.sin(beat*2.2), emphasis=Math.sin(beat*4.4);
        body.rotation.set(.025+.025*emphasis,phrase*.07,0);
        aL.rotation.set(-.85-.30*phrase,-.18,-.45-.15*emphasis);
        aR.rotation.set(-.85+.30*phrase,.18,.45-.15*emphasis);
      }
    }
  }

  return {
    root,
    animate,
    setStageAction(action) {
      if (state.stageAction === action) return;
      state.stageAction = action;
      state.stageStart = null;
      state.gesture = null;
    },
    setColor(color) { shirt.color.set(color); },
    gesture(t, kind) { state.gesture = t; state.kind = kind; },
    reactToHit(t) { state.hitAt = t; },
    bow(t) { state.bowAt = t; },
    // 도형·재질은 다른 캐릭터와 나눠 쓰므로 지우지 않는다. 장면에서 빼기만 하면 된다
    dispose() { root.removeFromParent(); shirt.dispose(); },
  };
}
