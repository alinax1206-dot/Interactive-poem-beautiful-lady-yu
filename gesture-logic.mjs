// Coordinates are mirrored screen coordinates: positive winding is clockwise.
export function handShape(lm){
 const distance=(a,b)=>Math.hypot(lm[a].x-lm[b].x,lm[a].y-lm[b].y,(lm[a].z||0)-(lm[b].z||0));
 const fingers=[[8,6,5],[12,10,9],[16,14,13],[20,18,17]];
 const straight=(tip,pip,mcp)=>{
  const v=(a,b)=>[lm[a].x-lm[b].x,lm[a].y-lm[b].y,(lm[a].z||0)-(lm[b].z||0)];
  const a=v(tip,pip),b=v(mcp,pip);return a.reduce((sum,x,i)=>sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)||1)<-.50;
 };
 const raised=fingers.map(([tip,pip,mcp])=>distance(tip,0)>distance(pip,0)*1.08&&distance(tip,mcp)>distance(pip,mcp)*1.35);
 const towardCamera=(lm[8].z||0)<(lm[6].z||0)-.025&&distance(8,5)>distance(6,5)*1.2;
 if((raised[0]||straight(8,6,5)||towardCamera)&&!raised[1]&&!raised[2]&&!raised[3])return 'POINT';
 if(raised.every(x=>!x))return 'FIST';
 return null;
}
export class GestureLogic {
 constructor(){this.reset();this.cooldown=0;this.lastCircle=null;this.lastCircleAt=-9999;}
 reset(){this.lastCircle=null;this.label='';this.since=0;this.points=[];this.openScale=0;this.walk=false;this.last=0;}
 step({time,label,confidence,point,scale=0,hand=true,allowCircle=true}){
  const out={walk:false,pan:0,memory:null,status:'Standing still'};
  if(!hand||confidence<.78||label==='NEUTRAL'||label==='FIST'){this.reset();return out;}
  if(time-this.last>(label==='POINT'?650:350))this.reset();this.last=time;
  if(label!==this.label){this.label=label;this.since=time;this.points=[];this.openScale=scale;this.walk=false;}
  if(label==='OPEN'){
   if(scale<this.openScale)this.openScale=scale;
   if(time-this.since>180)this.walk=true;
   out.walk=this.walk;out.status=this.walk?'Walking · Make a fist to stop':'Open your palm to walk';return out;
  }
  if(label!=='POINT'||!point)return out;
  out.status='Move one finger to look · Trace a circle to remember';
  this.points.push({...point,time});this.points=this.points.filter(p=>time-p.time<5200);
  const p=this.points;
  if(time<this.cooldown){this.points=[];return out;}
  if(p.length<2)return out;
  const xs=p.map(q=>q.x),ys=p.map(q=>q.y),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
  // Keep the complete stroke for circles; panning never discards its start.
  if(allowCircle&&p.length>=10){
   for(let start=0;start<p.length-8;start++){
    const stroke=p.slice(start),duration=time-stroke[0].time;if(duration<260)continue;
    const xx=stroke.map(q=>q.x),yy=stroke.map(q=>q.y),width=Math.max(...xx)-Math.min(...xx),height=Math.max(...yy)-Math.min(...yy);
    if(width<.020||height<.020||Math.min(width,height)/Math.max(width,height)<.18)continue;
    let area=0;for(let j=0;j<stroke.length;j++){const a=stroke[j],b=stroke[(j+1)%stroke.length];area+=a.x*b.y-b.x*a.y;}
    if(Math.abs(area)*.5/(width*height)<.14)continue;
    const cx=(Math.max(...xx)+Math.min(...xx))/2,cy=(Math.max(...yy)+Math.min(...yy))/2;
    let turn=0,absolute=0;for(let i=1;i<stroke.length;i++){const a=Math.atan2(stroke[i].y-cy,stroke[i].x-cx)-Math.atan2(stroke[i-1].y-cy,stroke[i-1].x-cx),delta=Math.atan2(Math.sin(a),Math.cos(a));turn+=delta;absolute+=Math.abs(delta);}
    const close=Math.hypot(stroke[0].x-point.x,stroke[0].y-point.y)<Math.max(width,height)*.95;
    if(Math.abs(turn)>2.45&&Math.abs(turn)/absolute>.62&&(this.lastCircle!==(turn>0?'past':'present'))){out.memory=turn>0?'past':'present';this.lastCircle=out.memory;this.lastCircleAt=time;out.status=turn>0?'The past awakens':'Returned to the present';this.cooldown=time+650;this.points=[];return out;}
   }
  }
  // Respond after a small horizontal movement; diagonal natural hand motion is
  // accepted outside memory scenes. Keep the complete stroke for circle input.
  const recent=p.filter(q=>time-q.time<260),first=recent[0];
  if(recent.length>=2){
   const dx=point.x-p[p.length-2].x,dy=point.y-p[p.length-2].y;
   const width=Math.max(...recent.map(q=>q.x))-Math.min(...recent.map(q=>q.x));
   const height=Math.max(...recent.map(q=>q.y))-Math.min(...recent.map(q=>q.y));
   const flat=!allowCircle||height<Math.max(.022,width*.70);
   if(flat&&Math.abs(dx)>.0014&&Math.abs(dx)<.14&&Math.abs(dy)<Math.max(.025,Math.abs(dx)*1.6)){
    out.pan=Math.max(-.35,Math.min(.35,dx*18));out.status='Looking around';
   }else if(allowCircle&&h>.025&&w>.025)out.status='Following your circle…';
  }
  return out;
 }
}
