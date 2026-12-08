import * as THREE from 'three';

// Separate from daylight: switching these off leaves the Auckland sky unchanged.
export function createOfficeLights(scene) {
  const lights = [];
  const bulbs = [];
  for (const x of [-7, 7]) for (const z of [-8, 1, 10]) {
    const light = new THREE.PointLight('#fff1d5', 0, 24, 2);
    light.position.set(x, 5, z);
    scene.add(light);
    lights.push(light);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(2, .08, .65),
      new THREE.MeshStandardMaterial({color:'#fff6df', emissive:'#ffe7b0', emissiveIntensity:0}));
    bulb.position.set(x, 4.8, z);
    scene.add(bulb);
    bulbs.push(bulb);
  }

  // Inside face of the left wall, beside the entrance.
  const panel = new THREE.Group();
  panel.position.set(-13.78, .7, 9);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.15, .65, .55),
    new THREE.MeshStandardMaterial({color:'#f5eee0', emissive:'#f5eee0', emissiveIntensity:.15}));
  panel.add(plate);
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(.1, .32, .3),
    new THREE.MeshStandardMaterial({color:'#364d42'}));
  rocker.position.x = .12;
  panel.add(rocker);
  const indicator = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 8),
    new THREE.MeshBasicMaterial({color:'#e5a666'}));
  indicator.position.set(.14, .23, 0);
  panel.add(indicator);
  panel.traverse(object => { object.userData.interaction = 'lights'; });
  scene.add(panel);

  function setLights(on) {
    for (const light of lights) light.intensity = on ? 100 : 0;
    for (const bulb of bulbs) bulb.material.emissiveIntensity = on ? 2 : 0;
    indicator.material.color.set(on ? '#bbef89' : '#e5a666');
    rocker.rotation.z = on ? -.18 : .18;
  }
  setLights(false);
  return { switchPanel: panel, setLights };
}
