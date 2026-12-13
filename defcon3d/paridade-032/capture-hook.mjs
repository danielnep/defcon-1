// Braços de captura exclusivos para o laboratório. Isole localmente e adicione a importação:
// import {frameFromGame} from './frame-v1.mjs'; no app.mjs copiado da revisão 031.
// Depois anexe este arquivo no final de app.mjs. Nunca embutir no oficial.
window.captureReplayFrame=()=>{
 if(game?.state!=='playing'&&game?.state!=='paused')throw Error('Sem partida em andamento');
 const read=id=>{const el=$(id);return el&&!el.hidden?el.textContent:'';};
 return frameFromGame(game,renderer,{alert:read('operational-alert'),wave:read('reform-rank'),radar:read('orbital-minimap'),controls:data.controls,hull:Math.ceil(game.player.hp)+' / '+game.player.maxHp,shield:Math.ceil(game.player.shield)+' / '+game.player.maxShield});
};
window.holdReplayFrame=()=>{if(game?.state!=='playing')throw Error('Captura precisa de um voo em andamento');game.state='paused';renderer.draw(game,0);return window.captureReplayFrame();};
window.continueReplayFrame=()=>{if(game?.state==='paused')game.state='playing';};
window.measureReplaySubmission=()=>{
 if(game?.state!=='paused')throw Error('A prova não pode avançar a simulação');
 const times=[];
 for(let i=0;i<12;i++){const t=performance.now();renderer.draw(game,0);times.push(performance.now()-t);}
 return times;
};
