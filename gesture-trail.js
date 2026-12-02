// A mirrored camera-space trail; it never touches or records the video pixels.
export function createPetalTrail(canvas){
 const ctx=canvas.getContext('2d');let petals=[],path=[],burst=0,lastPoint=null,lastSpawn=0;
 function clear(){petals=[];path=[];lastPoint=null;ctx.clearRect(0,0,canvas.width,canvas.height);}
 function point(p,now){
  if(!p){lastPoint=null;return;}
  path.push({...p,time:now});if(now-lastSpawn>40){
   petals.push({...p,time:now,seed:Math.random(),life:1200});lastSpawn=now;
  }lastPoint=p;
 }
 function trigger(){burst=performance.now();if(lastPoint)for(let i=0;i<20;i++)petals.push({...lastPoint,time:burst,seed:i/20,life:1000,burst:true});}
 function draw(now){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*2)||canvas.height!==Math.round(h*2)){canvas.width=Math.round(w*2);canvas.height=Math.round(h*2);}
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);path=path.filter(p=>now-p.time<1100);petals=petals.filter(p=>now-p.time<p.life);
  if(w&&h){
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];if(b.time-a.time>300)continue;ctx.strokeStyle=`rgba(255,224,167,${.7*(1-(now-b.time)/1100)})`;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke();}
   for(const p of petals){const age=(now-p.time)/p.life,theta=p.seed*Math.PI*2,drift=p.burst?age*36:age*9;ctx.save();ctx.translate(p.x*w+Math.cos(theta)*drift,p.y*h+Math.sin(theta)*drift+age*7);ctx.rotate(theta+age*1.7);ctx.globalAlpha=(1-age)*.95;ctx.fillStyle=p.seed>.5?'#ffd894':'#ffc6da';ctx.shadowColor='#fff1cc';ctx.shadowBlur=4;ctx.beginPath();ctx.moveTo(0,-4);ctx.bezierCurveTo(5,-2,5,3,0,5);ctx.bezierCurveTo(-4,2,-3,-2,0,-4);ctx.fill();ctx.restore();}
   if(lastPoint){ctx.fillStyle='#fff3cf';ctx.beginPath();ctx.arc(lastPoint.x*w,lastPoint.y*h,2.6,0,Math.PI*2);ctx.fill();}
  }
  requestAnimationFrame(draw);
 }requestAnimationFrame(draw);return {point,trigger,clear};
}
