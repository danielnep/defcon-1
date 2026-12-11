// Installation is offered only when the browser exposes a native prompt.
const button=document.getElementById('install-game');
let prompt=null;
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();prompt=event;
 if(button)button.hidden=false;
});
window.addEventListener('appinstalled',()=>{prompt=null;if(button)button.hidden=true;});
if(button)button.addEventListener('click',async()=>{
 const pending=prompt;if(!pending)return;
 prompt=null;button.hidden=true;
 try{await pending.prompt();await pending.userChoice;}catch{}
});
