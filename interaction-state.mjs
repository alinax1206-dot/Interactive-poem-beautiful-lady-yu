export class MemoryEncounter{
 constructor(){this.reset();}
 reset(){this.states=new Map();}
 node(index){return index>=6&&index<=7?'moon':index>=10&&index<=11?'terrace':null;}
 state(index){const key=this.node(index);if(!key)return null;if(!this.states.has(key))this.states.set(key,{past:false,done:false,mode:'present'});return this.states.get(key);}
 apply(index,mode){const s=this.state(index);if(!s)return false;s.mode=mode;if(mode==='past')s.past=true;if(mode==='present'&&s.past)s.done=true;return true;}
 blocked(index){const s=this.state(index);return !!s&&!s.done;}
}
