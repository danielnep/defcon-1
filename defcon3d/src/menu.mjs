import {mountControls} from './comandos.mjs';
import './comandos.css';
import {loadProfile} from './perfil.mjs';
import {readCampaign} from './checkpoint.mjs';
const p=loadProfile(localStorage);
document.getElementById('recorde').textContent='RECORDE '+p.best+' · INTERCEPTAÇÕES '+p.intercepted;

document.getElementById('campaign-resume').hidden=!readCampaign(localStorage);

mountControls([document.querySelector('#settings-open')]);
