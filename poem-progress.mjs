export const phraseByCue=[0,0,1,1,2,2,3,3,4,4,4,5,5,5,6,6,7,7,7,7];
export const phraseNames=['Spring & moon','Memories','East wind','Lost kingdom','Carved jade','Changed faces','Sorrow','Flowing river'];
export function progressAt(route,endingAge=-1){
 const r=Math.max(0,Math.min(19,route)),a=Math.floor(r),b=Math.min(19,a+1),phrase=phraseByCue[a]+(phraseByCue[b]-phraseByCue[a])*(r-a);
 return Math.max(0,Math.min(1,endingAge>=0?Math.max(phrase/7,.92+endingAge*.005):phrase/7));
}
export function setupPoemProgress(root){
 const fill=root.querySelector('#journey-progress'),label=root.querySelector('#progress-verse-label'),marks=[...root.querySelectorAll('.verse-mark')],roman=['I','II','III','IV','V','VI','VII','VIII'];let last=-1;
 return (route,shownCue,endingAge)=>{const value=progressAt(route,endingAge),phrase=phraseByCue[Math.max(0,Math.min(19,shownCue))];fill.style.width=(value*100)+'%';root.style.setProperty('--poem-progress',String(value));root.setAttribute('aria-valuenow',String(phrase+1));root.setAttribute('aria-valuetext',`${phrase+1} of 8 · ${phraseNames[phrase]}`);if(phrase!==last){last=phrase;label.textContent=`${roman[phrase]} · ${phraseNames[phrase]}`;marks.forEach((m,i)=>{m.classList.toggle('reached',i<=phrase);m.classList.toggle('current',i===phrase);});}};
}
