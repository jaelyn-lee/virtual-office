import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Hub} from '../server/hub.js';
const client = () => ({out:[],closed:false,send(s){this.out.push(JSON.parse(s));},close(){this.closed=true;}});
const join = (hub,c,room) => hub.handle(c,JSON.stringify({t:'join',place:'office',room,name:'Visitor'}));

test('requested office room numbers all join the same shared room', () => {
  const hub=new Hub();
  const clients=[1,2,999,-5,'invalid',null].map(room=>{const c=client();join(hub,c,room);return c;});
  for(const c of clients) assert.equal(c.out[0].room,1);
  assert.equal(clients.at(-1).out[0].peers.length,5);
  assert.deepEqual(hub.listRooms('office'),[{room:1,count:6}]);
});
test('a full office rejects entry rather than creating an overflow room', () => {
  const hub=new Hub({capacity:1});
  const a=client(),b=client();join(hub,a,2);join(hub,b,3);
  assert.equal(b.closed,true);
  assert.deepEqual(b.out,[{t:'full'}]);
  assert.deepEqual(hub.listRooms('office'),[{room:1,count:1}]);
  hub.leave(a);
  const c=client();join(hub,c,99);
  assert.equal(c.out[0].room,1);
  assert.equal(c.out[0].peers.length,0);
});
