import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('render loop translates the zone and renders/reschedules with numeric elapsed time',()=>{
  const source=readFileSync(new URL('../public/js/main.js',import.meta.url),'utf8');
  const start=source.indexOf('function frame() {');
  const end=source.indexOf('\nrequestAnimationFrame(frame);',start);
  const label={textContent:''};let renders=0,scheduled=0;
  const context={
    clock:{update(){},getDelta:()=>.016,getElapsed:()=>1.5},
    player:{update:()=>null},keyboard:{axis:()=>[0,0]},
    world:{cam:{yaw:0},follow(){},render(){renders++;}},
    me:{x:0,z:0,yaw:0,pose:'stand',avatar:{root:{position:{}}}},
    stage:{update(){}},crowd:{update(){}},net:null,zoneAt:()=> 'Entrance',
    translate:()=> '입구',$:()=>label,
    matchMedia:()=>({matches:false}),
    requestAnimationFrame(){scheduled++;},
  };
  vm.runInNewContext(source.slice(start,end)+'\nframe();',context);
  assert.equal(label.textContent,'입구');
  assert.equal(renders,1);assert.equal(scheduled,1);
});
