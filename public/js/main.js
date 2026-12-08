// 입장 → 3D 공간 → 내 캐릭터 조작 → 서버로 위치·동작 공유 → 다른 사람 그리기
// 각 부분은 모듈로 나뉘어 있고, 여기서는 그것들을 잇기만 한다.
import * as THREE from 'three';
import { PLACES, DEFAULT_PLACE } from '../places/index.js';
import { createWorld } from './world.js';
import { Net } from './net.js';
import { createSound } from './sound.js';
import { createPlayer } from './player.js';
import { createCrowd } from './crowd.js';
import { createKeyboard } from './input.js';
import { createMusic } from './ui/music.js';
import { createHud } from './ui/hud.js';
import { createLabels } from './ui/labels.js';
import { $, fmt, pick } from './ui/dom.js';
import { zoneAt } from '../places/office.js';
import { cleanName } from '../shared/protocol.js';

const officeUrl = new URL(location.href);
if (officeUrl.searchParams.has('room')) {
  officeUrl.searchParams.delete('room');
  history.replaceState(null, '', officeUrl);
}
const params = new URLSearchParams(location.search);
const placeId = PLACES.some((p) => p.id === params.get('place')) ? params.get('place') : DEFAULT_PLACE;
const place = (await import(`../places/${placeId}.js`)).default;

// 지난번 이름과 옷 색을 기억한다
let saved = {};
try { saved = JSON.parse(localStorage.getItem('visitor') || '{}'); } catch {}
const myName = saved.name || `${pick(place.names.a)} ${pick(place.names.b)}`;
let myColor = place.avatar.robes.includes(saved.color) ? saved.color : pick(place.avatar.robes);

$('#gate-color').value = myColor;
const hud = createHud(place, placeId);
const world = createWorld($('#view'), place, { time: params.get('time') });
world.cam.yaw = place.spawn.yaw ?? 0;
const labels = createLabels($('#labels'), world.camera);
const player = createPlayer({ world, place, color: myColor, name: myName, labels });
const { me } = player;
const crowd = createCrowd({ world, place, labels, onChange: (n) => hud.setPeopleCount(n + 1) });
const sound = createSound();
const clock = new THREE.Timer();
clock.connect(document);

const totals = {};
let net = null;
let connected = false;
let lightsOn = false;
function applyLights(on) {
  lightsOn = on === true;
  world.built.setLights?.(lightsOn);
  $('#lights-btn').setAttribute('aria-pressed', String(lightsOn));
  $('#lights-btn').textContent = `Lights ${lightsOn ? 'on' : 'off'} · L`;
}
function toggleLights() {
  if (!connected) return;
  net?.send({t:'lights', on:!lightsOn});
}
$('#lights-btn').addEventListener('click', toggleLights);
const music = createMusic({send: message => net?.send(message), onAudio: active => sound.setMusicActive(active)});
world.onInteract(id => { if (id === 'lights') toggleLights(); if (id === 'music' && connected) music.open(); });


// ── 동작 ──
function doAction(id) {
  if (!net) return;
  if (id === 'sit' && me.mode !== 'sit') {
    const seat = world.built.seats?.find(s => Math.hypot(me.x-s.x,me.z-s.z) < 1.5);
    if (!seat) { hud.toast('Walk close to a chair to sit down'); return; }
    me.x = seat.x; me.z = seat.z; me.yaw = seat.yaw;
  }
  const a = player.trigger(id, clock.getElapsed());
  if (a) { sound.play(a.sound); net.act(a.id); }
}
player.onModeChange((id) => hud.setMode(id));
hud.onAction(doAction);
const keyboard = createKeyboard((key) => {
  if (key.toLowerCase() === 'l') { toggleLights(); return true; }
  const a = place.actions.find((x) => x.key === key);
  if (a) doAction(a.id);
  return Boolean(a);
});
world.onGroundClick((p) => { if (net) player.walkTo(p.x, p.z); });

// ── 서버 연결 ──
const wsUrl = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
const handlers = {
  welcome(m) {
    me.id = m.id;
    applyLights(m.lightsOn);
    music.identify(m.id);
    music.update(m.music || []);
    music.playback(m.playback, m.serverTime);
    crowd.clear();
    m.peers.forEach(crowd.add);
    Object.assign(totals, m.stats);
    hud.showTotals(totals);
    hud.setPeopleCount(crowd.remotes.size + 1);
  },
  playback(m) { music.playback(m.state, m.serverTime); },
  music(m) { music.update(m.items); },
  musicError(m) { music.error(m.message); },
  musicAdded() { music.added(); },
  lights(m) { applyLights(m.on); hud.toast(`Office lights ${m.on ? 'on' : 'off'}`); },
  join: (m) => crowd.add(m.peer),
  leave: (m) => crowd.remove(m.id),
  moves: (m) => crowd.moves(m.list),
  act(m) {
    totals[m.kind] = m.total;
    hud.showTotals(totals);
    world.built.onAct?.(m.kind);
    if (m.id !== me.id) hud.toast(`${crowd.remotes.get(m.id)?.name || 'Someone'}: ${player.actions.get(m.kind)?.label || m.kind}`);
    const a = player.actions.get(m.kind);
    if (m.id === me.id) { if (a?.counter) hud.toast(a.counter.replace('{n}', fmt(m.total))); return; }
    crowd.perform(m.id, a, clock.getElapsed());
  },
  presence(m) { const r = crowd.remotes.get(m.id); if (r) r.availability = m.availability; },
  name(m) { if (m.id === me.id) me.name = m.name; else crowd.rename(m.id, m.name); },
  status(s) {
    connected = s === 'online';
    music.connected(connected);
    $('#lights-btn').disabled = !connected;
    $('#connection-state').textContent = ({online:'Connected', connecting:'Connecting…',offline:'Reconnecting…',full:'Office full'})[s];
    if (s !== 'online') crowd.clear();
    if (s === 'offline') hud.toast('Connection lost. Reconnecting…');
    if (s === 'full') hud.toast('The office is full. Please try again later.');
  },
};
const joinMessage = () => ({ place: place.id, name: me.name, color: myColor, x: me.x, z: me.z, yaw: me.yaw, availability: $('#availability').value });

// ── 화면 ──
hud.onSound(() => sound.toggle(place.ambient));
hud.gate(myName, (name) => {
  me.name = cleanName(name);
  myColor = $('#gate-color').value;
  me.avatar.setColor(myColor);
  me.color = myColor;
  try { localStorage.setItem('visitor', JSON.stringify({ name: me.name, color: myColor })); } catch {}

  net = new Net({ url: wsUrl(), join: joinMessage, on: handlers });
});
hud.onPeople(() => [[`${me.name} (you) · ${zoneAt(me.x, me.z)} · ${$('#availability').value}`, myColor], ...[...crowd.remotes.values()].map((r) => [`${r.name} · ${zoneAt(r.tx, r.tz)} · ${r.availability || 'Available'}`, r.color])]);
$('#availability').addEventListener('change', () => net?.send({t:'presence', availability:$('#availability').value}));
// Close the previous connection when navigating away, including URL edits.
addEventListener('pagehide', () => { net?.disconnect(); music.stop(); });
addEventListener('pageshow', (event) => { if (event.persisted && net) net.reconnect(wsUrl()); });

// ── 매 프레임 ──
function frame() {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.getElapsed();
  const fired = player.update(t, dt, keyboard.axis(), world.cam.yaw, Boolean(net));
  if (fired) { sound.play(fired.sound); net?.act(fired.id); }
  net?.move(me.x, me.z, me.yaw, me.pose);
  crowd.update(t, dt);
  $('#current-zone').textContent = zoneAt(me.x, me.z);
  if (!net && !matchMedia('(prefers-reduced-motion: reduce)').matches) world.cam.yaw += dt * 0.05; // 들어가기 전에는 천천히 돌며 둘러본다
  world.follow(me.avatar.root.position, dt);
  world.render(t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__place = { world, me, remotes: crowd.remotes, doAction }; // 자동 테스트용
