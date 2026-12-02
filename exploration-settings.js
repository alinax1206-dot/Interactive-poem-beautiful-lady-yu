// Editable route pacing and framing. Angles are radians, independent of FOV.
export const WALK_SPEED=1.0;
export const MIN_PHRASE_SECONDS=1.05;
export const DOOR_SECONDS=4.6;
const profile=world=>world===0?{yaw:.064,pitch:.022}:world===1?{yaw:.048,pitch:.019}:{yaw:.073,pitch:.025};
export function viewEnvelope(world,doorProgress=null){
 const normal=profile(world);if(doorProgress===null)return normal;
 const p=Math.max(0,Math.min(1,doorProgress)),constriction=Math.sin(p*Math.PI)**2,t=p*p*(3-2*p),far=profile(world+1);
 return {yaw:(normal.yaw*(1-t)+far.yaw*t)*(1-constriction)+.027*constriction,pitch:(normal.pitch*(1-t)+far.pitch*t)*(1-constriction)+.017*constriction};
}
export function boundedLook(value){return Math.tanh(Math.max(-1,Math.min(1,value))*1.15)/Math.tanh(1.15);}
