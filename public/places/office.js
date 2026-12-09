import { STAGE, onStage } from '../shared/stage.js';
import {t} from '../js/i18n.js';
import { createSpeaker } from './speaker.js';
import { kit } from './kit.js';
import { createOfficeLights } from './office-lights.js';

export const zones = [
  { name: 'Lounge', x: -8, z: -7 }, { name: 'Kitchen', x: 7, z: -7 },
  { name: 'Desks', x: -7, z: 2 }, { name: 'Meeting room', x: 7, z: 2 },
  { name: 'Event room', x: 7, z: 10 }, { name: 'Entrance', x: -4, z: 11 },
];
export function zoneAt(x, z) {
  return zones.reduce((a, b) => Math.hypot(x - a.x, z - a.z) < Math.hypot(x - b.x, z - b.z) ? a : b).name;
}

export default {
  id: 'office', title: 'Common Ground',
  tagline: 'A little closer, wherever you work. Pull up a chair.',
  timeZone: 'Pacific/Auckland',
  sky: { day: { top: '#b8d7df', fog: '#dce8e3', ground: '#aab5ad' }, night: { top: '#24334b', fog: '#33475a', ground: '#718078' } },
  spawn: { x: -4, z: 11, yaw: 0 },
  bounds: { minX: -13.5, maxX: 13.5, minZ: -12, maxZ: 13.5 },
  avatar: { skin: '#e9b38a', sash: null, hair: '#302725', robes: ['#f5f5ed', '#688b72', '#d88a6f', '#709cc3', '#b794c7', '#d5b356'] },
  names: { a: ['Happy', 'Quiet', 'Sunny'], b: ['Visitor', 'Neighbour', 'Friend'] },
  ambient: 'birds', residents: [],
  actions: [
    { id: 'wave', label: t('Wave'), icon: '👋', key: '1', type: 'gesture' },
    { id: 'coffee', label: t('Cheers'), icon: '☕', key: '2', type: 'gesture', counter: t('{n} coffee cheers together') },
    { id: 'highfive', label: t('High-five'), icon: '🙌', key: '3', type: 'gesture', counter: t('{n} high-fives together') },
    { id: 'clap', label: t('Clap'), icon: '👏', key: '4', type: 'gesture' },
    { id: 'hit', label: t('Hit'), icon: '🫳', key: '6', type: 'gesture' },
    { id: 'sit', label: t('Sit / stand'), icon: '🪑', key: '5', type: 'pose', pose: 'sit' },
  ],
  build({ scene }) {
    const k = kit(scene), colliders = [], seats = [];
    const ground = k.ground(100, '#a5b7a2');
    // Keep the outdoor ground below the office floor to prevent z-fighting.
    ground.position.y = -0.1;
    k.box(28, .08, 27, '#e0dfd4', 0, -.08, .5);
    const solid = (w, h, d, color, x, z) => {
      k.box(w, h, d, color, x, 0, z);
      colliders.push({ box: [x-w/2, z-d/2, x+w/2, z+d/2] });
    };
    solid(28, 2.5, .25, '#f0eee6', 0, -13);
    solid(.25, 1.1, 27, '#f0eee6', -14, .5);
    solid(.25, 1.1, 27, '#f0eee6', 14, .5);
    for (let x = -12; x <= 12; x += 3) {
      k.box(.07, 2.7, .07, '#52695f', x, 0, -12.8);
      k.box(2.9, 1.7, .05, k.mat('#a1d4dc', { transparent: true, opacity: .35 }), x + 1.5, .8, -12.8);
    }
    const chair = (x,z,yaw=0) => {
      k.box(.7,.4,.7,'#6d8276',x,0,z);
      k.box(.7,.55,.12,'#6d8276',x,.4,z-.3);
      seats.push({x,z,yaw});
    };
    const table = (x,z,w=4,d=1.6) => {
      k.box(w,.12,d,'#f2eee3',x,.92,z);
      for (const dx of [-w/2+.2,w/2-.2]) for (const dz of [-d/2+.2,d/2-.2]) k.box(.1,.92,.1,'#52635d',x+dx,0,z+dz);
      colliders.push({box:[x-w/2,z-d/2,x+w/2,z+d/2]});
    };
    // Invented public layout; no employer floor plan is bundled here.
    for (const z of [-1,3,7]) {
      table(-7,z,8);
      for (const x of [-10,-7,-4]) {
        k.box(1,.6,.08,'#374e56',x,1.08,z);
        k.box(.7,.03,.35,'#899a91',x,1.05,z+.45);
        chair(x,z+1.5,Math.PI); chair(x,z-1.5);
      }
    }
    k.box(9,.025,6,'#a5bca5',-7,0,-8);
    solid(6,.6,1.1,'#54745a',-7,-10);
    solid(1.1,.6,3,'#54745a',-10,-8.5);
    table(-6.5,-7,2.5,1.3);
    for (const x of [-8,-5]) chair(x,-5.2,Math.PI);
    k.box(10,.025,7,'#d4b995',7,0,-8.5);
    solid(8,1.1,1,'#5e796c',7,-11.5);
    k.box(.8,.6,.7,'#343e3a',6,1.1,-11.5);
    table(7,-7,5,1.6);
    for (const x of [5,7,9]) { chair(x,-5.5,Math.PI); chair(x,-8.5); }
    k.box(10,.025,6,'#bccbd0',7,0,1);
    table(7,1,5,2);
    for (const x of [5,7,9]) { chair(x,-.8); chair(x,2.8,Math.PI); }
    solid(.2,1,5,'#8da8aa',12.5,1);
    k.box(.15,1.2,2.4,'#304853',12.3,1.2,1);
    k.box(10,.025,6,'#ceb18b',7,0,10);
    solid(STAGE.width,STAGE.height,STAGE.depth,'#8f7862',STAGE.x,STAGE.z);
    for (const z of [8,10]) for (const x of [5,7,9]) chair(x,z);
    for (const zone of zones) k.sign(t(zone.name),{ x:zone.x,y:2.6,z:zone.z-2,w:3.2,h:.65,bg:'#f2eee3',fg:'#355648',font:'600 140px sans-serif' });
    for (const [x,z] of [[-12,-11],[12,-11],[1,-3],[1,6],[-12,12],[12,13]]) {
      k.cyl(.45,.65,'#bb8767',x,0,z);
      k.sphere(.75,'#688b57',x,1.2,z);
      colliders.push({x,z,r:.5});
    }
    const lighting = createOfficeLights(scene);
    return { heightAt:(x,z)=>onStage(x,z)?STAGE.height:0, ground:[ground], colliders, seats, glows:[], interactables:[lighting.switchPanel, createSpeaker(scene)], setLights:lighting.setLights };
  },
};
