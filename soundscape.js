import {mixForScene} from './audio-mix.mjs?v=2.4.0';
const names=['guqin','river','breeze','wind','fabric','leaves','voices','bell','clink','pluck','teacups'];
const loops=['guqin','river','breeze','wind','fabric','leaves','voices'];
const cutoff={guqin:11000,river:6500,breeze:4200,wind:3000,fabric:3800,leaves:4800,voices:1550};
export function createSoundscape(){
 let context,master,analyser,samples,loading,muted=false,lastState={},lastTick=0,lastMemory=0,lastCup=-100,lastPluck=-100,lastBell=-100,driftPlayed=false,hiddenTimer;
 const buffers=new Map(),channels=new Map();let activeShots=0;
 const button=document.getElementById('sound-toggle');
 try{muted=localStorage.getItem('yu-sound-muted')==='true';}catch{}
 const pending=new Map();
 function paint(){button.textContent=muted?'Sound off':'Sound on';button.setAttribute('aria-pressed',String(!muted));button.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');button.dataset.audioState=context?(context.state==='running'?'ready':context.state):'waiting';}
 function gain(node,value,seconds=.8){if(!context)return;node.gain.setTargetAtTime(value,context.currentTime,seconds);}
 // Blend the tail into the start; the music gets a longer, soft crossfade.
 function seamless(buffer,fadeSeconds){
  const fade=Math.min(Math.floor(context.sampleRate*fadeSeconds),Math.floor(buffer.length/5)),length=buffer.length-fade;
  const result=context.createBuffer(buffer.numberOfChannels,length,buffer.sampleRate);
  for(let c=0;c<buffer.numberOfChannels;c++){const src=buffer.getChannelData(c),dst=result.getChannelData(c);dst.set(src.subarray(fade));for(let i=0;i<fade;i++){const t=i/fade;dst[length-fade+i]=src[buffer.length-fade+i]*(1-t)+src[i]*t;}}
  return result;
 }
 async function unlock(){
  if(!context){context=new AudioContext({latencyHint:'interactive'});master=context.createGain();master.gain.value=muted?0:.8;const safety=context.createDynamicsCompressor();safety.threshold.value=-9;safety.knee.value=9;safety.ratio.value=3;analyser=context.createAnalyser();analyser.fftSize=256;samples=new Float32Array(256);master.connect(analyser).connect(safety).connect(context.destination);}
  if(context.state==='suspended'&&!document.hidden)await context.resume();
  loading??=Promise.all(names.map(async name=>{try{const response=await fetch(`./assets/audio/${name}.mp3`);if(!response.ok)throw new Error(`Audio ${name}: ${response.status}`);const data=await context.decodeAudioData(await response.arrayBuffer());buffers.set(name,loops.includes(name)?seamless(data,name==='guqin'?3:.8):data);button.dataset.audioLoaded=String(buffers.size);
   if(loops.includes(name)){const source=context.createBufferSource(),volume=context.createGain(),filter=context.createBiquadFilter();source.buffer=buffers.get(name);source.loop=true;volume.gain.value=0;filter.type='lowpass';filter.frequency.value=cutoff[name];source.connect(filter).connect(volume).connect(master);source.start();channels.set(name,{volume,last:-1});applyMix();}
   const request=pending.get(name);if(request&&performance.now()-request.time<1800){pending.delete(name);shot(name,request.volume,request.options);}
  }catch(error){console.warn('Sound layer unavailable:',name,error.message);}}));
  paint();return loading;
 }
 function shot(name,volume,{duration,pan=0,rate=1,offset=0}={}){
  if(muted||!context||context.state!=='running'||document.hidden||activeShots>=4)return;
  const buffer=buffers.get(name);if(!buffer){pending.set(name,{time:performance.now(),volume,options:{duration,pan,rate,offset}});return;}
  const source=context.createBufferSource(),volumeNode=context.createGain(),panner=context.createStereoPanner();source.buffer=buffer;source.playbackRate.value=rate;panner.pan.value=pan;
  const now=context.currentTime,length=Math.min(duration??buffer.duration,buffer.duration-offset)/rate;
  volumeNode.gain.setValueAtTime(0,now);volumeNode.gain.linearRampToValueAtTime(volume,now+.015);volumeNode.gain.setValueAtTime(volume,now+Math.max(.02,length-.35));volumeNode.gain.linearRampToValueAtTime(0,now+length);source.connect(volumeNode).connect(panner).connect(master);source.start(now,offset);source.stop(now+length);button.dataset.audioLastEvent=name;activeShots++;source.onended=()=>{activeShots--;source.disconnect();volumeNode.disconnect();panner.disconnect();};
 }
 function applyMix(){const mix=mixForScene(lastState);for(const [name,channel] of channels){const value=mix[name]||0;if(Math.abs(value-channel.last)>.001){channel.last=value;gain(channel.volume,value,name==='guqin'?2.0:name==='voices'?1.1:.75);}}}
 function click(){const now=performance.now();if(now-lastPluck<350)return;lastPluck=now;void unlock().catch(()=>{});shot('pluck',.085,{duration:1.4});}
 function remember(mode){const now=performance.now();if(now-lastBell<950)return;lastBell=now;shot('bell',mode==='past'?.095:.065,{duration:5,offset:.35,pan:mode==='past'?-.12:.12,rate:mode==='past'?1:.89});}
 function update(state){lastState=state;const now=performance.now();if(now-lastTick<120)return;lastTick=now;applyMix();if(analyser){analyser.getFloatTimeDomainData(samples);let energy=0;for(const v of samples)energy+=v*v;button.dataset.audioSignal=Math.sqrt(energy/samples.length).toFixed(6);}
  const past=(state.world===1||state.world===2)?state.memory:0;
  if(past>.55&&lastMemory<=.55&&now-lastCup>10000){lastCup=now;shot('clink',.115,{pan:-.2});setTimeout(()=>{if(lastState.memory>.5&&lastState.exploring)shot('teacups',.055,{duration:3.5,offset:16.8,pan:.15});},1700);}
  lastMemory=past;if(state.endingAge>=4.5&&!driftPlayed){driftPlayed=true;shot('leaves',.07,{duration:4.5,offset:9.2,pan:.1});}if(state.endingAge<0)driftPlayed=false;
 }
 document.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target.closest('#sound-toggle'))void unlock().catch(()=>{});},{capture:true});
 document.addEventListener('keydown',e=>{if(e.isTrusted&&['Space','Enter'].includes(e.code))void unlock().catch(()=>{});},{capture:true});
 document.addEventListener('yu-click',click);
 button.onclick=()=>{muted=!muted;try{localStorage.setItem('yu-sound-muted',String(muted));}catch{}void unlock().catch(()=>{});if(master)gain(master,muted?0:.8,.15);paint();};
 document.addEventListener('visibilitychange',()=>{clearTimeout(hiddenTimer);if(!context)return;if(document.hidden){gain(master,0,.08);hiddenTimer=setTimeout(()=>{if(document.hidden)void context.suspend();},350);}else{void context.resume().then(()=>{gain(master,muted?0:.8,.3);paint();});}});
 paint();return {update,remember,unlock};
}
