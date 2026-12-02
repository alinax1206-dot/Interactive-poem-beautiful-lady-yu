import {clickBloom} from './click-bloom.js?v=2.4.0';
export function createCover({onStart,onReturn,isReady,onCamera}){
 const cover=document.getElementById('cover'),button=document.getElementById('cover-start'),scroll=document.getElementById('scroll-opening');
 let opening=false;
 const bypass=new URLSearchParams(location.search).has('at');
 if(bypass){cover.hidden=true;document.body.classList.add('exploring');}
 function ready(){button.disabled=false;button.querySelector('.start-label').textContent='Start';}
 if(isReady())ready();else addEventListener('world-ready',ready,{once:true});
 function enter(){
  if(opening||!isReady())return;opening=true;button.disabled=true;
  cover.classList.add('departing');scroll.hidden=false;
  // Two paper leaves separate from the central seam, revealing the landscape.
  requestAnimationFrame(()=>requestAnimationFrame(()=>scroll.classList.add('unroll')));
  setTimeout(()=>{cover.hidden=true;document.body.classList.add('exploring');onStart();},180);
  setTimeout(()=>{scroll.hidden=true;scroll.classList.remove('unroll');opening=false;button.disabled=false;},2100);
 };
 button.onclick=e=>{if(!isReady())return;clickBloom(e);setTimeout(()=>{document.getElementById('gesture-intro').hidden=false;},260);};
 document.getElementById('intro-camera').onclick=async()=>{const b=document.getElementById('intro-camera');b.disabled=true;b.textContent='Preparing camera…';try{await onCamera();}finally{b.disabled=false;b.textContent='Enable camera & enter';document.getElementById('gesture-intro').hidden=true;enter();}};
 document.getElementById('intro-keyboard').onclick=()=>{document.getElementById('gesture-intro').hidden=true;enter();};
 function show(){
  if(opening)return;onReturn();cover.hidden=false;cover.classList.remove('departing');document.body.classList.remove('exploring');button.disabled=!isReady();
 }
 return {show,bypass};
}
