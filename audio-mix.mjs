const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function mixForScene({exploring=false,world=0,memory=0,endingAge=-1,motion=true}={}){
 const past=(world===1||world===2)?clamp(memory):0,east=exploring&&world===1?1:0;
 const mix={guqin:exploring?.34:.24,river:exploring?.13:0,breeze:exploring?.055:0,wind:east*.065,fabric:east*.065,leaves:east*.038,voices:past*.07};
 if(!motion){mix.breeze*=.35;mix.wind*=.35;mix.fabric=0;mix.leaves=0;}
 if(endingAge>=0){const wash=smooth(endingAge,4.5,15),silence=smooth(endingAge,18,25);mix.guqin*=1-wash;mix.river=(.13+.12*smooth(endingAge,1,8))*(1-silence);mix.breeze*=1-wash;mix.wind=mix.fabric=mix.leaves=mix.voices=0;}
 return mix;
}
