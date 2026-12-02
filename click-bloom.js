export function clickBloom(event){
 document.dispatchEvent(new Event('yu-click'));
 const r=event.currentTarget.getBoundingClientRect(),x=event.detail?event.clientX:r.left+r.width/2,y=event.detail?event.clientY:r.top+r.height/2;
 const ring=document.createElement('i');ring.className='click-bloom';ring.style.left=x+'px';ring.style.top=y+'px';document.body.append(ring);ring.addEventListener('animationend',()=>ring.remove(),{once:true});
}
