import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSound} from '../public/js/sound.js';
test('music silences ambience without losing the visitor sound preference',()=>{
  const oldAudio=globalThis.AudioContext, oldTimeout=globalThis.setTimeout;
  const gains=[],oscillators=[];
  const param=()=>({value:0,setTargetAtTime(v){this.value=v;},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  globalThis.AudioContext=class {
    currentTime=0;state='running';destination={};
    createGain(){const node={gain:param(),connect(){return this;},disconnect(){}};gains.push(node);return node;}
    createOscillator(){const node={frequency:param(),connect(){return this;},start(){},stop(){},disconnect(){}};oscillators.push(node);return node;}
  };
  globalThis.setTimeout=()=>0;
  try {
    const sound=createSound();
    sound.setMusicActive(true);sound.toggle('birds');
    assert.equal(gains[0].gain.value,0);assert.equal(sound.on,true);
    sound.setMusicActive(false);assert.equal(gains[0].gain.value,.8);
    sound.toggle('birds');sound.setMusicActive(true);sound.setMusicActive(false);
    assert.equal(gains[0].gain.value,0);assert.equal(sound.on,false);
    const birds=createSound();birds.toggle('birds');assert.equal(oscillators.length,3);
  } finally {globalThis.AudioContext=oldAudio;globalThis.setTimeout=oldTimeout;}
});
