const KEY='defcon3d.controles.v1';
export const readControls=(storage)=>{try{return storage.getItem(KEY)==='lateral'?'lateral':'joystick';}catch{return 'joystick';}};
export const saveControls=(storage,mode)=>{if(mode!=='joystick'&&mode!=='lateral')return false;try{storage.setItem(KEY,mode);}catch{}return true;};
export function axis(x,dead=.16){const a=Math.min(1,Math.abs(x));return a<=dead?0:Math.sign(x)*(a-dead)/(1-dead);}
export function mountControls(openers,onChange=()=>{}){
 const dialog=document.createElement('dialog');dialog.className='deck-settings';
 dialog.setAttribute('aria-labelledby','deck-settings-title');
 dialog.innerHTML='<form method="dialog"><p class="deck-id">CABINE / PILOTAGEM</p><h2 id="deck-settings-title">Controles</h2><fieldset><legend>Modo de toque</legend><label><input type="radio" name="toque" value="joystick" aria-label="Joystick"><span>Joystick<small>Arraste o manche para virar e empurre para cima para acelerar.</small></span></label><label><input type="radio" name="toque" value="lateral" aria-label="Teclas laterais"><span>Teclas laterais<small>Segure ◀ ou ▶ para virar. Freio e Impulso continuam separados.</small></span></label></fieldset><button class="deck-close">Voltar</button></form>';
 document.body.append(dialog);
 const sync=mode=>{for(const option of dialog.querySelectorAll('input'))option.checked=mode===option.value;};
 let mode=readControls(localStorage);sync(mode);
 dialog.addEventListener('change',e=>{if(saveControls(localStorage,e.target.value)){mode=e.target.value;onChange(mode);}});
 for(const opener of openers)opener?.addEventListener('click',()=>{sync(mode);dialog.showModal();});
 onChange(mode);
 return {dialog,read:()=>mode};
}

