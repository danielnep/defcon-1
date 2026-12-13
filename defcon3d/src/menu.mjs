import {loadProfile} from './perfil.mjs';
const p=loadProfile(localStorage);
document.getElementById('recorde').textContent='RECORDE '+p.best+' · INTERCEPTAÇÕES '+p.intercepted;
