import {t,locale} from '../i18n.js';
import {parseMusicLink, playbackPosition} from '../../shared/music.js';
import {loadYouTube} from './youtube.js';

export function createMusic({send, onAudio = () => {}}) {
  const $ = selector => document.querySelector(selector);
  const panel=$('#music-panel'), form=$('#music-form'), input=$('#music-link');
  const title=$('#music-title-input'), list=$('#music-list'), container=$('#music-player');
  let online=false, myId=null, state=null, items=[], offset=0;
  let listening=false, player=null, ready=false, generation=0, loaded=null, blocked=false;
  let applyingUntil=0, actualVideo=null, wantListen=false;
  const tell=text=>{$('#music-message').textContent=t(text);};
  const now=()=>Date.now()+offset;
  const position=()=>playbackPosition(state,now());
  function audio() {
    const status=ready ? player.getPlayerState() : -1;
    onAudio(listening && (status===1 || status===3 || (state?.playing && !blocked)));
  }
  function stop() {
    wantListen=false; listening=false; ready=false; generation++; loaded=null;actualVideo=null;
    player?.destroy();player=null;container.replaceChildren();onAudio(false);
    $('#music-stop').disabled=true;
    $('#music-listen').textContent=t('Listen to room');
    if(panel.classList.contains('compact')) {panel.hidden=true;panel.classList.remove('compact');}
  }
  function open() {panel.classList.remove('compact');panel.hidden=false;input.focus();}
  function collapse() {
    if(listening) {panel.classList.add('compact');panel.scrollTop=0;} else panel.hidden=true;
    $('#music-btn').focus();
  }
  function command(playing, item=items.find(item=>item.key===state?.key), restart=false) {
    if(!online || !item) return;
    send({t:'musicControl',key:item.key,videoId:restart ? item.video || null : state?.videoId,
      playing,position:restart ? 0 : position(),revision:state?.revision || 0});
  }
  function apply() {
    if(!ready || !listening || !state) return;
    const item=items.find(item=>item.key===state.key);
    if(!item) return;
    const target=state.videoId || item.video;
    const token=target ? `video:${target}` : item.key;
    // A playlist initially loads on the conductor; its resolved video ID is then shared.
    const sameActual=target && player.getVideoData?.().video_id===target;
    applyingUntil=Date.now()+1200;
    if(loaded!==token && !sameActual) {
      loaded=token;
      if(target) {
        const method=state.playing&&!blocked ? 'loadVideoById' : 'cueVideoById';
        player[method]({videoId:target,startSeconds:position()});
      } else {
        const method=state.playing&&!blocked ? 'loadPlaylist' : 'cuePlaylist';
        player[method]({list:item.playlist,listType:'playlist',index:0,startSeconds:position()});
      }
    } else {
      loaded=token;
      if(Math.abs(player.getCurrentTime()-position())>3) player.seekTo(position(),true);
      if(!state.playing) player.pauseVideo();
      else if(!blocked && player.getPlayerState()!==1 && player.getPlayerState()!==3) player.playVideo();
    }
    audio();
  }
  async function listen() {
    if(!state) return tell('Choose Play for room on a track first.');
    if(!online) return tell('Reconnect to the office before listening.');
    panel.hidden=false;
    if(listening && !ready) return;
    if(listening && ready) {blocked=false;apply();player.playVideo();return;}
    listening=true;blocked=false;
    const request=++generation;
    $('#music-stop').disabled=false;
    $('#music-listen').textContent=t('Resume listening');
    tell('Loading YouTube. If playback is blocked, press Play in the player.');
    try {
      const YT=await loadYouTube();
      if(request!==generation || !listening) return;
      const mount=document.createElement('div');container.replaceChildren(mount);
      player=new YT.Player(mount,{
        width:'100%',height:'250',
        playerVars:{playsinline:1,origin:location.origin,autoplay:0},
        events:{
          onReady() {if(request!==generation)return;ready=true;apply();},
          onStateChange(event) {
            if(request!==generation)return;
            if(event.data===1) blocked=false;
            audio();
            // Native controls on the conductor's player also update the room.
            if(Date.now()>applyingUntil && [0,1,2].includes(event.data)) publish();
          },
          onAutoplayBlocked() {blocked=true;onAudio(false);tell('Press Play in YouTube to join the room audio.');},
          onError() {blocked=true;onAudio(false);tell('This track cannot play here. Try another track or open it on YouTube.');},
        },
      });
    } catch(error) {if(request===generation){stop();tell(error.message);}}
  }
  function publish() {
    if(!online || !ready || !listening || !state || state.conductor!==myId || blocked || Date.now()<applyingUntil) return;
    const status=player.getPlayerState(), videoId=player.getVideoData?.().video_id;
    if(![0,1,2].includes(status) || !/^[\w-]{11}$/.test(videoId || '')) return;
    // Ignore the old video's events while a new shared selection is loading.
    const item=items.find(item=>item.key===state.key);
    if(item?.video && item.video!==videoId) return;
    actualVideo=videoId;
    send({t:'musicControl',key:state.key,videoId,position:player.getCurrentTime(),playing:status===1,revision:state.revision,sync:true});
  }
  setInterval(()=>{
    if(state?.conductor===myId) publish();
    else if(ready && online && listening && state?.playing && !blocked) apply();
  },2000);
  $('#music-btn').addEventListener('click',open);
  $('#music-close').addEventListener('click',collapse);
  $('#music-expand').addEventListener('click',open);
  $('#music-stop').addEventListener('click',stop);
  $('#music-listen').addEventListener('click',listen);
  $('#music-room-play').addEventListener('click',()=>command(true));
  $('#music-room-pause').addEventListener('click',()=>command(false));
  panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')collapse();});
  panel.addEventListener('dragover',e=>e.preventDefault());
  panel.addEventListener('drop',e=>{
    e.preventDefault();const raw=e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain');
    input.value=raw.split('\n').find(line=>line&&!line.startsWith('#'))||'';tell('Choose Add to playlist to share this link.');
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!online)return tell('Connect to the office before adding music.');
    const item=parseMusicLink(input.value);if(!item)return tell('Use a YouTube or YouTube Music video or playlist link.');
    send({t:'musicAdd',url:item.url,title:title.value});tell('Adding to the shared playlist…');
  });
  return {
    open,stop,
    identify(id){myId=id;},
    connected(value){online=value;form.querySelector('button').disabled=!value;if(!value)stop();},
    error:tell,
    added(){input.value='';title.value='';tell('Added for everyone in the office.');},
    playback(next,serverTime){
      if(Number.isFinite(serverTime))offset=serverTime-Date.now();
      state=next;
      if(wantListen && state?.conductor===myId) {wantListen=false;listen();}
      const item=items.find(item=>item.key===state?.key);
      $('#music-now').textContent=item ? `${locale==='ko' ? (state.playing?'재생 중':'일시정지') : (state.playing?'Playing':'Paused')}: ${item.title}` : t('No room music selected');
      $('#music-room-play').disabled=!online||!state;
      $('#music-room-pause').disabled=!online||!state;
      $('#music-listen').disabled=!online||!state;
      // The conductor already has this exact playback; don't seek it on its own echoes.
      if(state?.conductor===myId && actualVideo===state.videoId && ready && Math.abs(player.getCurrentTime()-position())<3 && (player.getPlayerState()===1)===state.playing) {audio();return;}
      apply();
    },
    update(next){
      items=next;list.replaceChildren();
      if(!items.length){const li=document.createElement('li');li.textContent=t('No music yet. Share the first track.');list.append(li);}
      for(const item of items){
        const li=document.createElement('li'),details=document.createElement('span');details.textContent=`${item.title} · ${locale==='ko'?'추가한 사람:':'added by'} ${item.addedBy}`;
        const play=document.createElement('button');play.type='button';play.textContent=t('Play for room');
        play.addEventListener('click',()=>{if(!online)return tell('Connect to the office first.');wantListen=!listening;command(true,item,true);tell('Room selection shared. Use Listen to room if you have not enabled audio yet.');});
        const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=t('YouTube');li.append(details,play,link);list.append(li);
      }
    },
  };
}
