import * as THREE from 'three';
export function createSpeaker(scene) {
  const speaker = new THREE.Group();
  speaker.position.set(-6.5,1.04,-7);
  function box(w,h,d,color,x,y,z) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.8}));
    mesh.position.set(x,y,z); mesh.castShadow=true; speaker.add(mesh); return mesh;
  }
  box(1.05,.65,.42,'#40272a',0,.36,0);
  box(.94,.53,.025,'#c3ad7c',0,.36,.225);
  // Woven grille, warm brass trim and top knobs inspired by the reference.
  for(let i=0;i<19;i++) box(.012,.48,.008,'#665e46',-.44+i*.049,.36,.242);
  for(let i=0;i<10;i++) box(.9,.009,.008,'#786b4d',0,.13+i*.05,.248);
  box(.3,.065,.02,'#f0d7a1',0,.36,.265);
  for(const x of [-.35,.35]) box(.12,.05,.26,'#232724',x,.025,0);
  for(const x of [-.25,0,.25]) {
    const knob=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.045,12),new THREE.MeshStandardMaterial({color:'#d6bc86',metalness:.5,roughness:.4}));
    knob.position.set(x,.71,0); speaker.add(knob);
  }
  speaker.traverse(o=>{o.userData.interaction='music';});
  scene.add(speaker);
  return speaker;
}
