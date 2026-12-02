import {createPetalTrail} from './gesture-trail.js?v=2.0.0';
import {GestureLogic,handShape} from './gesture-logic.mjs?v=2.5.0';
const MODEL='./gesture-model/';
const script=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error('Could not load gesture tracking. Please retry.'));document.head.append(s);});
let libraries,preparation;
export function setupGestures({move,look,memory,stop,available,canRemember=()=>true}){
 const $=id=>document.getElementById(id),logic=new GestureLogic();let active=false,starting=false,session=0,stream,tracker,model,timer,lastFrame=-1,lastGood=0;
 const trail=createPetalTrail($('gesture-trail'));let messageUntil=0,pointSeen=0;
 const status=s=>{const brief=s.startsWith('Walking')?'Walking':s.includes('Following')?'Tracing…':s.includes('Past revealed')||s.includes('past awakens')?'Past revealed':s.includes('Returned')||s.includes('complete')?'Complete':s.startsWith('No hand')?'No hand':s.startsWith('Ready')?'Ready':s.startsWith('Move one')||s==='Looking around'?'Pointing':s.startsWith('Open your')?'Open palm':s.startsWith('Standing')?'Paused':s;$('gesture-status').textContent=brief;};
 function halt(){trail.point(null,performance.now());logic.reset();move(false);stop();}
 function disable(){session++;active=false;clearTimeout(timer);halt();stream?.getTracks().forEach(t=>t.stop());stream=null;$('gesture-video').srcObject=null;trail.clear();$('gesture-enable').textContent='Enable gestures';$('gesture-toggle').setAttribute('aria-pressed','false');status('Camera off');}
 async function prepare(){
  if(preparation)return preparation;
  preparation=prepareOnce().catch(error=>{preparation=null;throw error;});return preparation;
 }
 async function prepareOnce(){
   libraries??=(async()=>{await script('./gesture-vendor/tf.min.js');await script('./gesture-vendor/teachablemachine-image.min.js');return import('./gesture-vendor/vision_bundle.mjs');})();
   const {FilesetResolver,HandLandmarker}=await libraries;
   model??=await window.tmImage.load(MODEL+'model.json',MODEL+'metadata.json');
   if(!tracker){const vision=await FilesetResolver.forVisionTasks('./gesture-vendor/wasm');tracker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'./gesture-vendor/hand_landmarker.task'},runningMode:'VIDEO',numHands:1});}
   const labels=model.getClassLabels();if(!['OPEN','FIST','POINT','NEUTRAL'].every(x=>labels.includes(x)))throw new Error('Gesture model labels do not match');
   const sample=document.createElement('canvas');sample.width=sample.height=224;await model.predict(sample);
 }
 $('gesture-toggle').onclick=()=>{$('gesture-panel').hidden=!$('gesture-panel').hidden;if(!$('gesture-panel').hidden&&!active&&!starting){status('Preparing gestures…');prepare().then(()=>{if(!active&&!starting)status('Ready · Enable gestures to begin');}).catch(error=>{libraries=undefined;status('Could not load the model. Please retry.');console.error(error);});}};
 $('gesture-demo').onclick=()=>{
  if(active){status('Trace a circle with the fingertip petals');return;}
  status('Demo only · Clockwise: past · Counterclockwise: present');trail.clear();
  const began=performance.now();function demo(now){if(active)return;const t=(now-began)/2400;if(t>1.08){trail.trigger();return;}const angle=Math.min(t,1)*Math.PI*2-Math.PI/2;trail.point({x:.5+.25*Math.cos(angle),y:.5+.30*Math.sin(angle)},now);requestAnimationFrame(demo);}requestAnimationFrame(demo);
 };
 $('gesture-close').onclick=()=>{$('gesture-panel').hidden=true;};
 $('gesture-enable').onclick=async()=>{
  if(active){disable();return;}if(starting)return;starting=true;const token=++session;$('gesture-enable').disabled=true;status('Preparing hand tracking…');
  try{
   await prepare();
   if(token!==session)return;
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false});
   if(token!==session){stream.getTracks().forEach(t=>t.stop());return;}
   const video=$('gesture-video');video.srcObject=stream;await video.play();video.style.aspectRatio=`${video.videoWidth}/${video.videoHeight}`;active=true;lastFrame=-1;lastGood=performance.now();$('gesture-enable').textContent='Turn camera off';$('gesture-toggle').setAttribute('aria-pressed','true');
   const canvas=document.createElement('canvas');canvas.width=canvas.height=224;const ctx=canvas.getContext('2d');
   async function tick(){
    if(!active||token!==session)return;
    try{
     if(!available()||document.hidden||!document.hasFocus()){halt();status('Paused · Return to the scene to continue');}
     else if(video.readyState>=2&&video.currentTime!==lastFrame){
      lastFrame=video.currentTime;const now=performance.now(),hands=tracker.detectForVideo(video,now).landmarks;
      if(hands.length!==1){halt();status('No hand · Standing still');}
      else{
       const s=Math.min(video.videoWidth,video.videoHeight);ctx.save();ctx.translate(224,0);ctx.scale(-1,1);ctx.drawImage(video,(video.videoWidth-s)/2,(video.videoHeight-s)/2,s,s,0,0,224,224);ctx.restore();
       const predictions=await model.predict(canvas);if(!active||token!==session)return;
       const best=predictions.reduce((a,b)=>a.probability>b.probability?a:b),lm=hands[0];
       const dist=(a,b)=>Math.hypot(lm[a].x-lm[b].x,lm[a].y-lm[b].y);
       const extended=[8,12,16,20].map((tip,i)=>dist(tip,0)>dist([6,10,14,18][i],0)*1.15);
       let label=best.className,confidence=best.probability;
       // A physically closed hand always stops, even when the image model is unsure.
       const shape=handShape(lm);
       if(shape==='POINT')pointSeen=now;
       if(shape===null&&extended.filter(Boolean).length>=3){label='OPEN';confidence=1;}
       if(shape==='FIST'||shape==='POINT'){label=shape;confidence=1;}
       else if(logic.label==='POINT'&&now-pointSeen<650){label='POINT';confidence=1;}
       if(label==='OPEN'&&extended.filter(Boolean).length<3){label='NEUTRAL';confidence=1;}
       trail.point(label==='POINT'?{x:1-lm[8].x,y:lm[8].y}:null,now);
       const result=logic.step({allowCircle:canRemember(),time:now,label,confidence,point:{x:1-lm[8].x,y:lm[8].y},scale:dist(0,9)});
       lastGood=performance.now();move(result.walk);if(label==='FIST')stop();if(result.pan)look(result.pan);const feedback=result.memory?memory(result.memory):null;if(result.memory){trail.trigger();messageUntil=performance.now()+2200;status(feedback||result.status);}else if(performance.now()>messageUntil)status(result.status);$('gesture-prediction').textContent=`${label==='POINT'?'Pointing':label==='FIST'?'Fist':label} · Model ${best.className} ${Math.round(best.probability*100)}%`;
      }
     }
    }catch(error){disable();status('Tracking paused. Please enable gestures again.');console.error(error);return;}
    if(active&&token===session)timer=setTimeout(tick,85);
   }tick();
  }catch(error){disable();libraries=undefined;status(error.name==='NotAllowedError'?'Allow camera access in your browser, then retry.':error.message||'Could not start gestures. Please retry.');console.error(error);}
  finally{starting=false;$('gesture-enable').disabled=false;}
 };
 // A stalled inference must never leave the visitor walking.
 setInterval(()=>{if(active&&performance.now()-lastGood>650)halt();},150);
 addEventListener('pagehide',disable);addEventListener('blur',halt);document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
 return {reset:halt,disable,enable:()=>$('gesture-enable').onclick(),isActive:()=>active};
}
