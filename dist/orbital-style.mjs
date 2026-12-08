export const visualControls = [
  {key:'nebula', title:'Nebulosa', label:'Intensidade', initial:65},
  {key:'stars', title:'Estrelas', label:'Densidade', initial:52},
  {key:'wake', title:'Propulsores', label:'Comprimento do rastro', initial:40},
  {key:'impacts', title:'Impactos', label:'Brilho', initial:75}
];

export function visualSettings(saved) {
  return Object.fromEntries(visualControls.map(({key, initial}) => {
    const value = saved?.[key];
    return [key, Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : initial];
  }));
}

const instruments = {
  campaign:'Campanha · Integridade do cargueiro, ordens da ala e objetivo do setor.',
  endless:'Infinito · Pontuação, combo e evolução durante a sobrevivência.',
  flight:'Voo Livre · Navegação orbital e registro dos planetas visitados.',
  duel:'Duelo · Identificação do piloto adversário e resultado do confronto.'
};

export function visualCards(mode, values) {
  const cards = visualControls.map(({key,title,label}) => `<label class="orbital-card" for="visual-${key}"><strong>${title}</strong><span>${label}</span><input id="visual-${key}" type="range" min="0" max="100" value="${values[key]}" aria-label="${title} — ${label}"><output for="visual-${key}" id="visual-${key}-value">${values[key]}%</output></label>`);
  return `<section class="orbital-settings" aria-label="Ajustes visuais"><h3>Ajustes visuais</h3><div class="orbital-cards">${cards.join('')}</div><p>${instruments[mode]}</p><button type="button" class="toggle" id="apply-visual">Aplicar</button><output id="visual-status" role="status"></output></section>`;
}
