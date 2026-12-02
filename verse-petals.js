// Sample the existing DOM typography so the verse dissolves from its own strokes.
export function createVersePetals(){
 const canvas=document.getElementById('verse-petals'),ctx=canvas.getContext('2d');let petals=null,oldWidth=0,oldHeight=0;
 function capture(){
  const w=innerWidth,h=innerHeight;canvas.width=w;canvas.height=h;oldWidth=w;oldHeight=h;
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;const c=mask.getContext('2d');
  for(const id of ['chinese','english']){const element=document.getElementById(id),style=getComputedStyle(element),node=element.firstChild;if(!node)continue;c.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;c.textBaseline='top';c.fillStyle='#fff';c.letterSpacing='0px';for(let i=0;i<node.textContent.length;i++){const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);const r=range.getBoundingClientRect();c.fillText(node.textContent[i],r.left,r.top);}}

  const pixels=c.getImageData(0,0,w,h).data;petals=[];
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4)if(pixels[(y*w+x)*4+3]>70){const seed=Math.random();petals.push({x,y,seed,delay:seed*.6,size:1.7+Math.random()*2.3});}
 }
 return {update(age){
  if(age<0){petals=null;ctx.clearRect(0,0,canvas.width,canvas.height);return;}
  if(!petals||oldWidth!==innerWidth||oldHeight!==innerHeight)capture();
  ctx.clearRect(0,0,canvas.width,canvas.height);const t=(age-4.5)/4.5;if(t<=0||t>1.9)return;
  for(const p of petals){const u=Math.max(0,(t-p.delay*.25));if(u<=0)continue;const fall=Math.min(1,u*1.35),s=fall*fall*(3-2*fall),waterY=innerHeight*(.77+p.seed*.17);const x=p.x+u*u*innerWidth*.65+Math.sin(u*9+p.seed*50)*u*15,y=p.y*(1-s)+waterY*s+Math.sin(u*10+p.seed*31)*u*8;
   const alpha=Math.min(1,u*10)*Math.max(0,1-Math.max(0,u-.7)*1.4);ctx.save();ctx.globalAlpha=alpha*.8;ctx.translate(x,y);ctx.rotate(u*4+p.seed*6);ctx.fillStyle=p.seed>.48?'#e7c382':'#efb9c9';ctx.beginPath();ctx.moveTo(0,-p.size);ctx.bezierCurveTo(p.size*1.5,-p.size*.7,p.size*1.2,p.size,0,p.size*1.2);ctx.bezierCurveTo(-p.size,p.size,-p.size,-p.size*.4,0,-p.size);ctx.fill();ctx.restore();
  }
 }};
}
