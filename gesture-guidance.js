export function guidanceFor({exploring,index,state,walking,door,pending,ending,reading}){
 if(!exploring)return {key:'walk',label:'Open · Walk'};
 if(ending||pending)return {key:'pause',label:'Watch'};
 if(state&&!state.done)return state.mode==='past'?{key:'return',label:'Circle ↶ · Return'}:{key:'remember',label:'Circle ↻ · Reveal'};
 if(state?.done)return {key:'walk',label:'Open · Continue'};
 if(door)return walking?{key:'pause',label:'Fist · Pause'}:{key:'walk',label:'Open · Enter'};
 if(walking)return {key:'pause',label:'Fist · Pause'};
 if(reading&&index>0)return {key:'look',label:'Point · Look'};
 return {key:'walk',label:'Open · Walk'};
}
export function setupGestureGuidance(){
 const root=document.getElementById('gesture-guidance'),icon=document.getElementById('gesture-hint-icon'),label=document.getElementById('gesture-hint-label');let last='';
 const templates=new Map();for(const key of ['walk','pause','look','remember'])templates.set(key,document.querySelector(`.instruction-${key} svg`));
 return state=>{const hint=guidanceFor(state),identity=hint.key+hint.label;if(identity===last)return;last=identity;root.dataset.gesture=hint.key;label.textContent=hint.label;icon.replaceChildren(templates.get(hint.key==='return'?'remember':hint.key).cloneNode(true));};
}
