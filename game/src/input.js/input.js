import { resetPlayerCar } from './car.js';

const keyAliases=new Map([
  ['ArrowUp','accelerate'],['KeyW','accelerate'],['ArrowDown','brake'],['KeyS','brake'],
  ['ArrowLeft','left'],['KeyA','left'],['ArrowRight','right'],['KeyD','right'],
  ['Space','handbrake']
]);

export function attachInput(canvas,state,audio,game) {
  const held=new Set();
  const keyDown=event=>{
    const action=keyAliases.get(event.code);
    if(action||['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))event.preventDefault();
    if(event.repeat)return;
    held.add(event.code);
    if(event.code==='Enter'&&(state.mode==='menu'||state.mode==='results'))game.startRace();
    if(event.code==='Space'&&state.mode==='menu')game.startRace();
    if(event.code==='KeyM'){audio.toggleMute();state.muted=audio.muted;}
    if(event.code==='KeyR'&&(state.mode==='racing'||state.mode==='countdown')) {
      resetPlayerCar(state.player);state.toast='BACK ON THE LINE';state.toastTimer=1.5;audio.start();
    }
    if(event.code==='KeyF')toggleFullscreen(canvas);
    if(event.code==='KeyP'||event.code==='Escape') {
      if(document.fullscreenElement){document.exitFullscreen?.();}
      else if(state.mode==='racing'||state.mode==='countdown'){state.pauseReturnMode=state.mode;state.mode='paused';}
      else if(state.mode==='paused')game.resume();
    }
    if(state.mode==='menu'&&audio.context)audio.start();
  };
  const keyUp=event=>held.delete(event.code);
  const blur=()=>held.clear();
  const click=event=>{
    audio.start();const box=canvas.getBoundingClientRect();
    const x=(event.clientX-box.left)*1280/box.width,y=(event.clientY-box.top)*800/box.height;
    const item=[...state.uiRects].reverse().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
    if(item?.id==='mute'){audio.toggleMute();state.muted=audio.muted;return;}
    if(item?.id==='start'||item?.id==='restart'){game.startRace();return;}
    if(item?.id==='resume'){game.resume();return;}
    if(item?.id==='menu'){state.mode='menu';return;}
    if(state.mode==='menu')game.startRace();
  };
  window.addEventListener('keydown',keyDown,{passive:false});
  window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',blur);
  document.addEventListener('fullscreenchange',game.resize);
  canvas.addEventListener('click',click);
  return {
    controls(){
      if(state.mode!=='racing')return {throttle:0,brake:0,steer:0,handbrake:false};
      return {throttle:Number(held.has('ArrowUp')||held.has('KeyW')),
        brake:Number(held.has('ArrowDown')||held.has('KeyS')),
        steer:Number(held.has('ArrowLeft')||held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA')),
        handbrake:held.has('Space')};
    },
    set(keys){held.clear();for(const code of keys)held.add(code);},
    clear(){held.clear();}
  };
}

async function toggleFullscreen(canvas) {
  try {
    if(!document.fullscreenElement)await canvas.requestFullscreen?.({navigationUI:'hide'});
    else await document.exitFullscreen?.();
  } catch {}
}
