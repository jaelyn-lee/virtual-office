import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ko,t} from '../public/js/i18n.js';
test('English default and Korean catalogue cover entry, actions, status and music',async()=>{
  assert.equal(t('Wave'),'Wave');
  const old=globalThis.localStorage;
  globalThis.localStorage={getItem:()=> 'ko'};
  try {
    const korean=await import('../public/js/i18n.js?korean-test');
    for(const key of ['Language','Your name','Your colour','Enter the office','Wave','Cheers','High-five','Clap','Hit','Available','Focus','Away','Music corner','Play for room']) assert.ok(ko[key]);
    assert.equal(korean.t('Wave'),'손 흔들기');
    assert.equal(korean.t('See 3 people here'),'함께 있는 사람 3명 보기');
  } finally {if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});
