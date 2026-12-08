import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hub } from '../server/hub.js';
import { nightAmount } from '../public/js/world/daylight.js';
import { zoneAt } from '../public/places/office.js';
const client = () => ({ messages: [], send(s) { this.messages.push(JSON.parse(s)); }, close() {} });

test('office availability reaches peers, survives a new join and rejects unknown values', () => {
  const hub = new Hub();
  const a = client(), b = client(), c = client();
  hub.handle(a, JSON.stringify({t:'join',place:'office',name:'Jaelyn',availability:'Focus'}));
  hub.handle(b, JSON.stringify({t:'join',place:'office',name:'Alex'}));
  assert.equal(b.messages[0].peers[0].availability, 'Focus');
  hub.handle(a, JSON.stringify({t:'presence',availability:'Away'}));
  assert.equal(b.messages.at(-1).availability, 'Away');
  hub.handle(a, JSON.stringify({t:'presence',availability:'<script>'}));
  hub.handle(c, JSON.stringify({t:'join',place:'office',name:'Sam'}));
  assert.equal(c.messages[0].peers[0].availability, 'Away');
  hub.leave(a);
  assert.equal(hub.peers.size, 2);
  assert.equal(c.messages.at(-1).t, 'leave');
});
test('office daylight follows Auckland independently of host timezone', () => {
  assert.equal(nightAmount(new Date('2026-12-08T00:00:00Z'), 'Pacific/Auckland'), 0);
  assert.equal(nightAmount(new Date('2026-12-08T10:00:00Z'), 'Pacific/Auckland'), 1);
});
test('office zone labels distinguish gathering and working areas', () => {
  assert.equal(zoneAt(-8,-7), 'Lounge');
  assert.equal(zoneAt(7,-7), 'Kitchen');
  assert.equal(zoneAt(-7,2), 'Desks');
});
