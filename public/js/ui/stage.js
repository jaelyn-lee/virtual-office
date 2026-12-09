import {STAGE,nearStage} from '../../shared/stage.js';
import {t} from '../i18n.js';

export function createStageControl({placeId,me,player,crowd,world,labels,send,isConnected}) {
  const button=document.createElement('button');
  button.className='tag stage-action';button.type='button';button.hidden=true;
  document.querySelector('#labels').append(button);
  const anchor={position:{x:STAGE.x-STAGE.width/2,y:0,z:STAGE.z}};
  let owner=null,pending=false;
  const performances=['dance','speech'].map(action=>{
    const el=document.createElement('button');
    el.className='act';el.type='button';el.hidden=true;
    el.textContent=`${action==='dance'?'🕺':'🗣️'} ${t(action==='dance'?'Dance':'Speech')}`;
    el.title=t('Click again to stop');el.setAttribute('aria-pressed','false');
    el.addEventListener('click',()=>{
      if(me.onStage && isConnected()) send({t:'stagePerform',action:me.stageAction===action?null:action});
    });
    document.querySelector('#actions').append(el);
    return {action,el};
  });
  function performance(id,action) {
    const person=id===me.id?me:crowd.remotes.get(id);
    if(person) {person.stageAction=action;person.avatar.setStageAction(action);}
  }
  button.addEventListener('click',()=>{
    if (!isConnected() || pending || (owner!=null && owner!==me.id)) return;
    pending=true;button.disabled=true;
    // Flush our latest position before the proximity-checked claim.
    send({t:'move',x:me.x,z:me.z,yaw:me.yaw,pose:me.pose});
    send({t:'stage',action:owner===me.id?'leave':'take'});
  });
  function setOwner(id) {
    if(owner!=null && owner!==id) performance(owner,null);
    owner=id ?? null;pending=false;me.onStage=owner!=null && owner===me.id;
  }
  return {
    setOwner,
    performance,
    apply(message) {
      setOwner(message.owner);
      const p=message.peer;
      if (!p) return;
      performance(p.id,p.stageAction ?? null);
      if(p.id===me.id) player.teleport(p);
      else {
        const remote=crowd.remotes.get(p.id);
        if(remote) {
          Object.assign(remote,p,{tx:p.x,tz:p.z,tyaw:p.yaw});
          remote.avatar.root.position.set(p.x,world.heightAt(p.x,p.z),p.z);
          remote.avatar.root.rotation.y=p.yaw;
        }
      }
    },
    update() {
      for(const {action,el} of performances) {
        el.hidden=placeId!=='office' || !isConnected() || !me.onStage;
        el.setAttribute('aria-pressed',String(me.stageAction===action));
      }
      if(placeId!=='office' || !isConnected() || (!me.onStage && !nearStage(me.x,me.z))) {
        button.hidden=true;return;
      }
      labels.place(button,anchor,1.1);
      button.textContent=t(me.onStage?'Leave the stage':owner!=null?'Stage in use':'Take the stage');
      button.disabled=pending || (owner!=null && !me.onStage);
    },
  };
}
