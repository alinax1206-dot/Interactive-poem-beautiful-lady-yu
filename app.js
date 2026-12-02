import {RETURN_SECONDS} from './pigment-front.mjs?v=2.7.0';
import {createMemorySand} from './memory-sand.js?v=2.7.0';
import {setupGestureGuidance} from './gesture-guidance.js?v=2.5.0';
import {createSoundscape} from './soundscape.js?v=2.4.0';
import {setupPoemProgress} from './poem-progress.mjs?v=2.3.0';
import {VersePacing} from './verse-pacing.mjs?v=2.2.0';
import {clickBloom} from './click-bloom.js?v=2.4.0';
import {createVersePetals} from './verse-petals.js?v=2.1.0';
import {createCover} from './cover.js?v=2.4.0';
import {MemoryEncounter} from './interaction-state.mjs?v=1.7.0';
import {setupGestures} from './gestures.js?v=2.5.0';
import * as THREE from 'three';
import {createWorlds} from './worlds.js?v=2.8.0';
import {cues} from './cues.js?v=2.0.0';
import {repairSpatialEdges} from './spatial-repair.js?v=2.8.0';
import {WALK_SPEED,MIN_PHRASE_SECONDS,DOOR_SECONDS,viewEnvelope,boundedLook} from './exploration-settings.js?v=2.5.0';
const soundscape=createSoundscape();
const versePetals=createVersePetals();const updatePoemProgress=setupPoemProgress(document.getElementById('poem-progress'));
const updateGestureGuidance=setupGestureGuidance();
const versePacing=new VersePacing(4.5);let pendingReveal=null;let memoryReturn=null;let memorySand=null;let sandAge=-1;
const encounter=new MemoryEncounter();let questionAge=0;let memoryUnfoldUntil=0;let endingAge=-1;let feedbackUntil=0;
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let motion=!reduced,ready=false,held=false,worlds=[],index=0,current=0,transition=null,ambient=0,globalTime=0,last=performance.now(),lockUntil=0,paper=0,paperTarget=0,verseTimer=0,drag=false,lastX=0,lastY=0;
// Walking is driven only by held input; scenery keeps breathing while stopped.
let exploring=new URLSearchParams(location.search).has('at');
let walkLeg=null,keyTravel=0,buttonTravel=0,gestureTravel=0;
const travelDirection=()=>buttonTravel||keyTravel||gestureTravel;
function stopWalking(){keyTravel=buttonTravel=gestureTravel=0;document.body.classList.remove('is-walking');}
const gestureControls=setupGestures({
 move:value=>{gestureTravel=value?1:0;},
 look:dx=>{aim.x=THREE.MathUtils.clamp(aim.x-dx,-1,1);},
 stop:stopWalking,
 canRemember:()=>!!encounter.node(index)&&!transition&&!walkLeg,
 available:()=>ready&&exploring&&!$('poem-dialog').open,
 memory:interactMemory
});
function interactMemory(mode){
 if(memoryReturn)return 'Let the old colours drift away';
 if(performance.now()<memoryUnfoldUntil)return 'The past is unfolding…';
 if(transition||walkLeg)return 'Pause at the moon seal to remember';
 if(!encounter.node(index))return 'Follow the moon seal to a memory';
 stopWalking();const world=worlds[current];world.gestureMemory=mode==='past'?1:0;world.comparisonAge=-1;
 soundscape.remember(mode);encounter.apply(index,mode);
 if(current===2&&mode==='past'){pendingReveal=null;memoryReturn=null;world.shared.returnAge.value=-1;memoryUnfoldUntil=0;}
 if(current===2&&mode==='present'&&encounter.state(index).past){
  world.gestureMemory=1;memoryReturn={age:0,cue:index};sandAge=0;memoryUnfoldUntil=performance.now()+RETURN_SECONDS*1000;
 }

 feedbackUntil=performance.now()+2400;
 const text=mode==='past'?'Past revealed · Circle counterclockwise to return':memoryReturn?'Let the old colours drift away':encounter.state(index).done?'Memory complete · Your journey continues':'Circle clockwise to reveal the past';
 $('interact-feedback').textContent=text;$('interact-feedback').classList.remove('bloom');void $('interact-feedback').offsetWidth;$('interact-feedback').classList.add('bloom');updateEncounter();return text;
}
function updateEncounter(){
 const state=encounter.state(index),visible=!!state&&!transition&&!walkLeg&&!memoryReturn;
 $('encounter').hidden=!visible;
 if(!state)return;
 $('encounter').dataset.complete=String(state.done);$('encounter-action').disabled=!!memoryReturn||performance.now()<memoryUnfoldUntil;
 if(visible){$('advance').textContent=state.done?'Memory complete · Continue →':'A memory awaits';$('hint').textContent=state.done?'Memory complete · Continue to the next verse':'Clockwise: remember · Counterclockwise: return';$('remember').textContent=state.mode==='past'?'Return to the present ↶':'Reveal the past ↻';}
 $('encounter-title').textContent=state.done?'Memory complete':state.mode==='past'?'The past awakens':'A memory beneath the moon';
 $('encounter-instruction').textContent=state.done?'Open your palm or hold Space to continue':state.mode==='past'?'↶ Circle counterclockwise to return':'↻ Circle clockwise to remember';
 $('encounter-action').textContent=state.mode==='past'?'Return to the present ↶':'Reveal the past ↻';if(memoryReturn){$('encounter-title').textContent='Returning to the present';$('encounter-instruction').textContent='Watch the colours drift';$('encounter-action').textContent='Returning…';}
}
$('encounter-action').onclick=()=>interactMemory(encounter.state(index)?.mode==='past'?'present':'past');
const physical=c=>c.world===3?2:c.world;
const aim=new THREE.Vector2(),pointer=new THREE.Vector2();
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.SRGBColorSpace;$('stage').append(renderer.domElement);
const a=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true}),b=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true});
const post=new THREE.ShaderMaterial({uniforms:{a:{value:a.texture},b:{value:b.texture},phase:{value:0},time:{value:0},direction:{value:1},paper:{value:0}},vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;uniform sampler2D a,b;uniform float phase,time,direction,paper;varying vec2 st;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){float t=phase;vec3 c=mix(texture2D(a,st).rgb,texture2D(b,st).rgb,t*t*(3.-2.*t));
float l=dot(c,vec3(.2126,.7152,.0722));vec3 wash=vec3(.86,.84,.79)-vec3(1.-l)*.115;c=mix(c,wash,paper*.94);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,depthWrite:false,depthTest:false,toneMapped:false});
const screen=new THREE.Scene();screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));const screenCamera=new THREE.Camera();
function addRouteGuides(list){
 for(const world of list.slice(0,3)){
  const x=world.id===0?8.79:world.id===1?6.9:.35,z=world.id===0?-20.1:world.id===1?-18.2:-4.5;
  const start=new THREE.Vector3(world.id===1?.1846:0,-1.985,world.id===1?-1.42:.3),end=new THREE.Vector3(x,-1.985,z),dist=start.distanceTo(end);
  const dir=new THREE.Vector3(world.id===0?.7:world.id===1?3:.13,0,-16).normalize();
  const path=new THREE.CubicBezierCurve3(start,start.clone().addScaledVector(dir,dist*.28),end.clone().add(new THREE.Vector3(0,0,dist*.3)),end);
  const line=new THREE.Mesh(new THREE.TubeGeometry(path,100,.012,5,false),new THREE.MeshBasicMaterial({color:0xd9bd78,transparent:true,opacity:.32,depthWrite:false}));line.name='Quiet gold path';world.scene.add(line);
  const dots=[];for(let i=0;i<14;i++){const petal=new THREE.Mesh(new THREE.CircleGeometry(.035,5),new THREE.MeshBasicMaterial({color:i%3?0xe8c785:0xeebbbd,side:THREE.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));petal.rotation.x=-Math.PI/2;world.scene.add(petal);dots.push(petal);}world.routeGuide={path,line,dots};
 }
}
function resize(){const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(7500000/(w*h)));renderer.setPixelRatio(ratio);renderer.setSize(w,h);const size=renderer.getDrawingBufferSize(new THREE.Vector2());a.setSize(size.x,size.y);b.setSize(size.x,size.y);for(const world of worlds)world.resize(w,h,size.x,size.y);}addEventListener('resize',()=>{resize();fitTypography();});resize();
const files=['garden','garden-clean','corridor','corridor-past','corridor-past-architecture','corridor-clean','corridor-architecture','corridor-railing','present','present-clean','past','past-clean','river','river-clean','distance'];let loaded=0;const loader=new THREE.TextureLoader();
Promise.all(files.map(async name=>{const texture=await loader.loadAsync('./assets/'+name+'.png');texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();$('load-bar').style.width=(++loaded/files.length*100)+'%';return [name,texture];})).then(entries=>{
 worlds=createWorlds(Object.fromEntries(entries));repairSpatialEdges(worlds);memorySand=createMemorySand(worlds[2]);addRouteGuides(worlds);resize();for(let i=0;i<4;i++)worlds[i].configure(cues.find(c=>c.world===i),true);const at=Number(new URLSearchParams(location.search).get('at')||0);index=Number.isInteger(at)&&at>=0&&at<cues.length?at:0;current=physical(cues[index]);worlds[current].configure(cues[index],true);paper=paperTarget=cues[index].paper||0;ready=true;dispatchEvent(new Event('world-ready'));showVerse(index,true);$('loading').style.opacity='0';setTimeout(()=>{$('loading').hidden=true;},850);
}).catch(error=>{console.error(error);$('load-status').textContent='Could not load the painted world. Please refresh.';$('load-bar').style.background='#a87969';});
function showVerse(n,instant=false){const c=cues[n];updateEncounter();clearTimeout(verseTimer);const apply=()=>{versePacing.show(c.line);if(n===14&&document.body.dataset.cue!=='14')questionAge=0;$('chinese').textContent=c.line;$('english').textContent=c.en;$('chapter').textContent=c.chapter;$('afterword').textContent='';document.body.dataset.world=String(c.world);document.body.dataset.cue=String(n);$('verse').classList.remove('changing');fitTypography();};if(instant)apply();else{$('verse').classList.add('changing');verseTimer=setTimeout(apply,450);}updateControls();}
function fitTypography(){
 const fit=(el,size)=>{if(!el)return;el.style.fontSize=size+'px';const available=el.clientWidth||innerWidth*(innerWidth<750?.88:.76);if(el.scrollWidth>available)el.style.fontSize=Math.max(7,size*(available-5)/el.scrollWidth)+'px';};
 fit($('english'),Math.min(31,Math.max(22,innerWidth*.024)));fit($('chinese'),Math.min(27,Math.max(20,innerWidth*.021)));
 for(const el of document.querySelectorAll('.poem-row span'))fit(el,innerWidth<750?12:16);
 for(const el of document.querySelectorAll('.poem-row p'))fit(el,innerWidth<750?14:18);
}
function updateControls(){const c=cues[index],waiting=waitingForMemory(),busy=waiting;$('progress').textContent=String(index+1).padStart(2,'0')+' / '+cues.length;$('back').disabled=index===0&&!walkLeg&&!transition;$('advance').disabled=busy;$('advance').textContent=waiting?'往事正散去 · 稍驻片刻':c.end?'旅程已尽 · R 重走':'按住 SPACE · 前行 →';$('remember').hidden=![1,2].includes(c.world);$('remember').textContent=c.world===1?'重映 · 昔盛今衰':'按住 · 忆往';$('hint').textContent=c.end?'江水仍向东流 · R 重走':c.world===2?'按住前行 · 松开驻足 · 拖动环顾':c.world===1&&index>=6?'昔盛今衰 · 叠影散尽，仍是故国':c.world===3&&index>=16?'景成花瓣 · 随水东流 · 稍驻片刻':'按住前行 · 松开驻足 · 拖动环顾';for(const el of document.querySelectorAll('nav button')){const selected=cues[Number(el.dataset.jump)].world===c.world;if(selected)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');}}
// Doorways are genuine planes in the source set. Their screen-projected texture
// shows the next space with a stable, aligned incoming view and shared look input.
const passages=new Map();
function passage(earlier,later){
 const key=earlier+':'+later;if(passages.has(key))return passages.get(key);
 const d=earlier===0?20.1:18.2,u=earlier===0?.852:.805;
 const origin=new THREE.Vector3((u-.5)*1.242640687*d,0,-d);
 const material=new THREE.ShaderMaterial({uniforms:{view:{value:b.texture},size:{value:renderer.getDrawingBufferSize(new THREE.Vector2())}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D view;uniform vec2 size;void main(){gl_FragColor=texture2D(view,gl_FragCoord.xy/size);}',side:THREE.DoubleSide,depthWrite:true,toneMapped:false});
 const height=earlier===0?2.58:5.3,width=earlier===0?2.34:4.8;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);mesh.position.copy(origin);mesh.position.y=earlier===0?-.74:.37;mesh.visible=false;mesh.name='Walk-through view into the next space';worlds[earlier].scene.add(mesh);
 worlds[earlier].addThreshold(origin,width,height,mesh.position.y);
 const entry={earlier,later,origin,mesh,material};passages.set(key,entry);return entry;
}
function goTo(n,{force=false}={}){
 if(!ready||(!force&&(transition||performance.now()<lockUntil)))return;
 if(transition){for(const p of passages.values())p.mesh.visible=false;current=physical(cues[index]);transition=null;}
 if(force){stopWalking();walkLeg=null;aim.set(0,0);}n=THREE.MathUtils.clamp(n,0,cues.length-1);if(!force&&!versePacing.canLeave(cues[n].line))return;if(n===index&&!force)return;
 hold(false);if(force&&n===0){encounter.reset();versePacing.reset();pendingReveal=null;memoryReturn=null;sandAge=-1;if(worlds[2])worlds[2].shared.returnAge.value=-1;memoryUnfoldUntil=0;endingAge=-1;document.body.classList.remove('ending');$('verse').removeAttribute('aria-hidden');}const next=cues[n],previous=index,from=current,to=physical(next);index=n;paperTarget=next.paper||0;lockUntil=performance.now()+700;
 if(force){current=to;transition=null;worlds[to].configure(next,true);showVerse(n,true);updateControls();return;}
 if(to!==from){
  const adjacent=Math.abs(to-from)===1,forward=to>from;
  if(adjacent&&!force){
   const earlier=Math.min(from,to),later=Math.max(from,to),door=passage(earlier,later);
   const earlyCue=forward?cues[previous]:next,lateCue=forward?next:cues[previous];
   worlds[earlier].configure(earlyCue,true);worlds[later].configure(lateCue,true);
   if(forward||!door.path){worlds[earlier].update(0,ambient,new THREE.Vector2(),false,motion,globalTime);const cam=worlds[earlier].camera;
    const start=cam.position.clone(),end=door.origin.clone(),distance=start.distanceTo(end),heading=new THREE.Vector3();cam.getWorldDirection(heading);
    door.path=new THREE.CubicBezierCurve3(start,start.clone().addScaledVector(heading,distance*.28),end.clone().add(new THREE.Vector3(0,0,distance*.30)),end);
    door.rotation=cam.quaternion.clone();
   }
   worlds[later].update(0,ambient,new THREE.Vector2(),false,motion,globalTime);const entry=worlds[later].camera.position.clone(),endRotation=worlds[later].camera.quaternion.clone();
   transition={from,to,t:0,duration:DOOR_SECONDS,fromIndex:previous,toIndex:n,forward,door,entry,endRotation,swapped:false};door.mesh.visible=true;
  }else{worlds[to].configure(next,true);transition={from,to,t:0,duration:reduced?.4:1.3,forward,swapped:false};}
  if(!transition.door)$('verse').classList.add('changing');updateControls();
 }else{const world=worlds[current],start=world.state.walk;world.configure(next,force);
  if(force){showVerse(n,true);}else{walkLeg={fromIndex:previous,toIndex:n,from:start,to:next.walk||0,t:0,duration:Math.max(MIN_PHRASE_SECONDS,Math.abs((next.walk||0)-start)/WALK_SPEED),forward:n>previous,swapped:false};world.target.walk=start;}
 }
}
function waitingForMemory(){return false;}
for(const [id,direction] of [['advance',1],['back',-1]]){const control=$(id);
 control.onpointerdown=e=>{e.preventDefault();if(!control.disabled){control.setPointerCapture(e.pointerId);buttonTravel=direction;}};
 control.onpointerup=control.onpointercancel=control.onlostpointercapture=()=>{buttonTravel=0;};
 control.onclick=e=>e.preventDefault();
 // Accessible keyboard activation follows the same hold/release semantics.
 control.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();buttonTravel=direction;}};
 control.onkeyup=e=>{if(e.code==='Enter')buttonTravel=0;};
}
function hold(value){if(value&&encounter.node(index)){interactMemory(encounter.state(index).mode==='past'?'present':'past');return;}held=value&&ready&&[1,2].includes(cues[index].world)&&!transition;$('remember').classList.toggle('active',held);$('remember').setAttribute('aria-pressed',String(held));}
$('remember').onpointerdown=e=>{e.preventDefault();$('remember').setPointerCapture(e.pointerId);hold(true);};$('remember').onpointerup=()=>hold(false);$('remember').onpointercancel=()=>hold(false);
$('poem-open').onclick=()=>{stopWalking();hold(false);$('poem-dialog').showModal();};$('close').onclick=()=>$('poem-dialog').close();$('restart').onclick=()=>{$('poem-dialog').close();goTo(0,{force:true});};
for(const button of document.querySelectorAll('[data-jump]'))button.onclick=()=>{$('poem-dialog').close();goTo(Number(button.dataset.jump),{force:true});};
const cover=createCover({onCamera:async()=>{if(!gestureControls.isActive())await gestureControls.enable();$('gesture-panel').hidden=false;},isReady:()=>ready,onStart:()=>{exploring=true;stopWalking();aim.set(0,0);},onReturn:()=>{exploring=false;stopWalking();hold(false);goTo(0,{force:true});}});
$('restart-quiet').onclick=e=>{clickBloom(e);setTimeout(()=>cover.show(),220);};
$('motion').onclick=()=>{motion=!motion;$('motion').textContent=motion?'风起':'风歇';$('motion').setAttribute('aria-pressed',String(motion));};if(!motion){$('motion').textContent='风歇';$('motion').setAttribute('aria-pressed','false');}
addEventListener('keydown',e=>{if(!exploring||$('poem-dialog').open)return;if(e.code==='Space'){e.preventDefault();keyTravel=e.shiftKey?-1:1;}if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(keyTravel)keyTravel=-1;}if(e.key.toLowerCase()==='h'){e.preventDefault();if(!e.repeat)hold(true);}if(e.key.toLowerCase()==='r')goTo(0,{force:true});if(e.code==='Escape')aim.set(0,0);});
addEventListener('keyup',e=>{if(e.code==='Space')keyTravel=0;if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&keyTravel)keyTravel=1;if(e.key.toLowerCase()==='h')hold(false);});
addEventListener('blur',()=>{stopWalking();hold(false);drag=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWalking();hold(false);drag=false;}});
renderer.domElement.onpointerdown=e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};renderer.domElement.onpointerup=()=>drag=false;renderer.domElement.onpointercancel=()=>drag=false;
addEventListener('pointermove',e=>{if(e.target.closest('header,footer,dialog'))return;if(drag){aim.x=THREE.MathUtils.clamp(aim.x+(e.clientX-lastX)/innerWidth*3.7,-1,1);aim.y=THREE.MathUtils.clamp(aim.y-(e.clientY-lastY)/innerHeight*2.6,-1,1);lastX=e.clientX;lastY=e.clientY;}});
let lastWaiting=false;$('notice').textContent='已驻足 · 拖动环顾 · 按住空格继续';
// Wheel does not launch an uninterruptible journey. Space or the held buttons walk.
renderer.domElement.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
function driveWalk(dt){
 const direction=travelDirection();document.body.classList.toggle('is-walking',!!direction);
 if(!direction||$('poem-dialog').open||endingAge>=0||!!memoryReturn||performance.now()<memoryUnfoldUntil)return;
 if(!transition&&!walkLeg&&direction>0&&index===14&&questionAge<4.5)return;
 if(!transition&&!walkLeg&&direction>0&&encounter.blocked(index)){stopWalking();updateEncounter();return;}
 if(!transition&&!walkLeg){if(direction>0&&index<cues.length-1&&!waitingForMemory())goTo(index===6&&encounter.state(index)?.done?8:index===10?12:index===12?14:index===14?16:index+1);else if(direction<0&&index>0)goTo(index-1);}
 if(walkLeg){const leg=walkLeg,world=worlds[current],sign=direction===(leg.forward?1:-1)?1:-1;leg.t=THREE.MathUtils.clamp(leg.t+sign*dt/leg.duration,0,1);
  world.target.walk=world.state.walk=THREE.MathUtils.lerp(leg.from,leg.to,leg.t);
  if(leg.t>.35&&!leg.swapped){leg.swapped=true;showVerse(leg.toIndex,true);}else if(leg.t<.30&&leg.swapped){leg.swapped=false;showVerse(leg.fromIndex,true);}
  if(leg.t===1||leg.t===0&&sign<0){const finished=leg.t===1;index=finished?leg.toIndex:leg.fromIndex;const walk=world.state.walk;world.configure(cues[index],false);world.state.walk=world.target.walk=walk;paperTarget=cues[index].paper||0;walkLeg=null;showVerse(index,true);}
 }
}
function draw(world,target){renderer.setRenderTarget(target);renderer.clear();renderer.render(world.scene,world.camera);}
renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;if(!ready||document.hidden)return;globalTime+=dt;for(const w of worlds){if(!w.routeGuide)continue;const {path,line,dots}=w.routeGuide;line.visible=!document.body.classList.contains('ending');for(let i=0;i<dots.length;i++){const t=(i/dots.length+globalTime*.028)%1;dots[i].position.copy(path.getPoint(t));dots[i].position.y+=.015+Math.sin(globalTime+i)*.025;dots[i].visible=line.visible;}}const paused=!exploring||$('poem-dialog').open;if(!paused){versePacing.tick(dt);if(pendingReveal){if(index!==pendingReveal.cue)pendingReveal=null;else{pendingReveal.age+=dt;if(pendingReveal.age>=3&&versePacing.canLeave(cues[12].line)){pendingReveal=null;memoryUnfoldUntil=0;encounter.apply(index,'present');const m=worlds[2].state.memory;goTo(12,{force:true});worlds[2].state.memory=m;}}}}if(!paused&&document.body.dataset.cue==='14')questionAge+=dt;if(!paused)driveWalk(dt);if(exploring&&index>=16&&!walkLeg&&!transition&&document.body.dataset.cue==='16'&&endingAge<0){endingAge=0;stopWalking();document.body.classList.add('ending');fitTypography();}if(memoryReturn){document.body.dataset.memoryReturnPhase=memoryReturn.age<2?'starting':memoryReturn.age<3.8?'drifting':memoryReturn.age<8.5?'dissolving':'settling';if(!paused)memoryReturn.age+=dt;worlds[2].shared.returnAge.value=memoryReturn.age;if(memoryReturn.age>=RETURN_SECONDS){document.body.dataset.memoryReturnPhase='complete';const age=memoryReturn.age;memoryReturn=null;memoryUnfoldUntil=0;worlds[2].gestureMemory=0;worlds[2].state.memory=0;worlds[2].shared.returnAge.value=-1;if(exploring&&[10,11].includes(index)&&!transition)goTo(12,{force:true});}}if(sandAge>=0&&!paused)sandAge+=dt;if(memorySand)memorySand.update(sandAge);
 versePetals.update(endingAge);if(endingAge>=0&&!paused){endingAge+=dt;$('verse').setAttribute('aria-hidden',String(endingAge>8.5));document.body.style.setProperty('--end-heading',String(THREE.MathUtils.smoothstep(endingAge,9,10)));document.body.style.setProperty('--end-fade',String(THREE.MathUtils.smoothstep(endingAge,5,11)));document.body.style.setProperty('--end-title',String(1-THREE.MathUtils.smoothstep(endingAge,4.5,6.5)));for(const [i,row] of [...document.querySelectorAll('#ending-poem .poem-row')].entries())row.classList.toggle('revealed',endingAge>9+i*.8);}if(!paused&&motion)ambient+=dt;pointer.lerp(aim,1-Math.exp(-dt*8.5));const settling=worlds[2].collapseAge>=0&&worlds[2].collapseAge<9.5,resolvedPaper=cues[index].world===3&&settling?Math.min(paperTarget,.12):paperTarget;paper=THREE.MathUtils.lerp(paper,resolvedPaper,1-Math.exp(-dt*.7));
 if(transition){const tr=transition;const sign=travelDirection()===(tr.forward?1:-1)?1:-1;if(!paused&&(!tr.door||travelDirection()))tr.t=THREE.MathUtils.clamp(tr.t+(tr.door?sign:1)*dt/tr.duration,0,1);
  worlds[tr.from].update(paused?0:dt,ambient,pointer,false,motion,globalTime);worlds[tr.to].update(paused?0:dt,ambient,pointer,false,motion,globalTime);
  if(tr.door){const door=tr.door,source=worlds[door.earlier],dest=worlds[door.later];
   const progress=tr.forward?tr.t:1-tr.t;
   // Gentle acceleration; the doorway expands through perspective, never a wipe.
   const travel=progress,pos=door.path.getPointAt(travel);
   source.shared.passage.value=progress;source.camera.position.copy(pos);source.camera.fov*=1.-Math.sin(progress*Math.PI)**2*.07;source.camera.updateProjectionMatrix();dest.camera.fov=source.camera.fov;dest.camera.updateProjectionMatrix();
   source.camera.lookAt(door.origin.clone().add(new THREE.Vector3(0,0,-.5)));const toward=source.camera.quaternion.clone();source.camera.quaternion.copy(door.rotation).slerp(toward,THREE.MathUtils.smoothstep(progress,0,.20));source.camera.quaternion.slerp(tr.endRotation,THREE.MathUtils.smoothstep(progress,.80,1));
   const envelope=viewEnvelope(door.earlier,progress),look=new THREE.Quaternion().setFromEuler(new THREE.Euler(boundedLook(pointer.y)*envelope.pitch,boundedLook(pointer.x)*envelope.yaw,0,'YXZ'));source.camera.quaternion.multiply(look);source.camera.updateMatrixWorld();
   dest.camera.position.copy(pos).sub(door.origin).multiplyScalar(.035).add(tr.entry);dest.camera.quaternion.copy(tr.endRotation).multiply(look);dest.shared.pavingOrigin.value.set(source.camera.position.x-dest.camera.position.x,source.camera.position.z-dest.camera.position.z).add(source.pavingOffset);dest.camera.updateMatrixWorld();dest.shared.moonOpacity.value=THREE.MathUtils.smoothstep(progress,.82,1);
   door.material.uniforms.size.value.copy(renderer.getDrawingBufferSize(new THREE.Vector2()));
   draw(dest,b);
   if(pos.z-door.origin.z<.22){draw(dest,a);}else draw(source,a);
   post.uniforms.phase.value=0;
  }else{draw(worlds[tr.from],a);draw(worlds[tr.to],b);post.uniforms.phase.value=tr.t;}
  if(tr.t>.82&&!tr.swapped){tr.swapped=true;showVerse(index,true);}else if(tr.door&&tr.t<.75&&tr.swapped){tr.swapped=false;showVerse(tr.fromIndex,true);}
  if(tr.t===1||tr.door&&tr.t===0&&travelDirection()&&sign<0){const arrived=tr.t===1;current=arrived?tr.to:tr.from;if(tr.door){if(arrived&&tr.forward)worlds[tr.to].pavingOffset.copy(worlds[tr.to].shared.pavingOrigin.value);tr.door.mesh.visible=false;index=arrived?tr.toIndex:tr.fromIndex;worlds[current].configure(cues[index],true);paperTarget=cues[index].paper||0;}transition=null;showVerse(index,true);updateControls();}
 }else{worlds[current].update(paused?0:dt,ambient,pointer,held,motion,globalTime);
  // The next space is already visible before pressing Space: a place to discover.
  for(const p of passages.values())p.mesh.visible=false;
  if(current<2){const door=passage(current,current+1),dest=worlds[current+1];
   dest.configure(cues.find(c=>physical(c)===current+1),true);dest.update(0,ambient,pointer,false,motion,globalTime);
   const entry=dest.camera.position.clone();dest.camera.position.copy(worlds[current].camera.position).sub(door.origin).multiplyScalar(.035).add(entry);dest.shared.pavingOrigin.value.set(worlds[current].camera.position.x-dest.camera.position.x,worlds[current].camera.position.z-dest.camera.position.z).add(worlds[current].pavingOffset);dest.camera.updateMatrixWorld();dest.shared.moonOpacity.value=0;
   door.material.uniforms.size.value.copy(renderer.getDrawingBufferSize(new THREE.Vector2()));draw(dest,b);door.mesh.visible=true;
  }
  draw(worlds[current],a);post.uniforms.phase.value=0;}


 updateEncounter();if(encounter.node(index)){const state=encounter.state(index);worlds[current].gestureMemory=memoryReturn&&current===2?1:state.mode==='past'?1:0;}else if(worlds[current])worlds[current].gestureMemory=null;
 const route=transition&&transition.door?transition.fromIndex+(transition.toIndex-transition.fromIndex)*transition.t:walkLeg?walkLeg.fromIndex+(walkLeg.toIndex-walkLeg.fromIndex)*walkLeg.t:index;updatePoemProgress(route,Number(document.body.dataset.cue||index),endingAge);
 const stoppedLeg=!travelDirection()&&!!(walkLeg||transition&&transition.door);$('notice').classList.toggle('visible',stoppedLeg);$('notice').setAttribute('aria-hidden',String(!stoppedLeg));document.body.dataset.travelState=travelDirection()?'walking':'stopped';document.body.dataset.routePosition=String(transition&&transition.door?transition.fromIndex+(transition.toIndex-transition.fromIndex)*transition.t:walkLeg?walkLeg.fromIndex+(walkLeg.toIndex-walkLeg.fromIndex)*walkLeg.t:index);
 post.uniforms.time.value=globalTime;post.uniforms.paper.value=paper;renderer.setRenderTarget(null);renderer.render(screen,screenCamera);
 const shown=transition?(transition.t>.5?transition.to:transition.from):current;updateGestureGuidance({exploring,index,state:encounter.state(index),walking:!!travelDirection(),door:!!transition,pending:!!pendingReveal||!!memoryReturn,ending:endingAge>=0,reading:versePacing.age<4.5});soundscape.update({exploring,world:shown,memory:worlds[shown].state.memory*(memoryReturn&&shown===2?1-Math.min(1,Math.max(0,memoryReturn.age-1.5)/(RETURN_SECONDS-1.5)):1),endingAge,motion});document.body.classList.toggle('is-memory',shown===2&&worlds[2].state.memory>.54&&paper<.3);document.body.classList.toggle('is-paper',paper>.55);const compareAge=worlds[1].comparisonAge;document.body.classList.toggle('is-comparing',shown===1&&compareAge>=0&&compareAge<8.8);$('comparison-labels').hidden=!(shown===1&&compareAge>.6&&compareAge<4.2);const waiting=waitingForMemory();if(waiting!==lastWaiting){lastWaiting=waiting;updateControls();}
});
