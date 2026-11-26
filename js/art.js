// Illustrations vectorielles maison (aucune image externe) : motif de gélule, ondes et pictogrammes.
// Les couleurs viennent de classes CSS (.a-*), donc le mode sombre suit automatiquement.
const NS = 'http://www.w3.org/2000/svg';

const GLYPHS = {
  definition: '<g transform="rotate(-35 160 90)"><rect x="104" y="64" width="112" height="52" rx="26"/><path d="M160 64v52"/></g><path d="M222 44v18M213 53h18M96 134v12M90 140h12"/>',
  'placebo-nocebo': '<path d="M110 128V58M94 76l16-18 16 18"/><path d="M210 58v70M194 110l16 18 16-18"/><circle cx="160" cy="92" r="14"/>',
  'possible-ou-non': '<path d="M92 94l20 20 36-44"/><path d="M190 68l40 44M230 68l-40 44"/>',
  mecanismes: '<circle cx="104" cy="104" r="12"/><circle cx="160" cy="62" r="12"/><circle cx="218" cy="98" r="12"/><circle cx="170" cy="130" r="12"/><path d="M114 96l36-24M172 70l36 22M110 114l50 14M180 124l30-18"/>',
  preuves: '<path d="M96 134h132"/><rect x="108" y="96" width="24" height="38" rx="4"/><rect x="146" y="70" width="24" height="64" rx="4"/><rect x="184" y="84" width="24" height="50" rx="4"/>',
  'placebos-ouverts': '<g transform="rotate(-30 160 90)"><path d="M92 90a26 26 0 0 1 26-26h22v52h-22a26 26 0 0 1-26-26z"/><path d="M178 64h22a26 26 0 0 1 0 52h-22z"/></g><path d="M214 128h30M214 140h20"/>',
  'limites-ethique': '<path d="M160 52v78M122 130h76M118 72h84"/><path d="M118 72l-20 38h40zM202 72l-20 38h40z"/>',
  resume: '<rect x="112" y="52" width="96" height="84" rx="10"/><path d="M130 80l8 8 14-16M162 82h30M130 108l8 8 14-16M162 110h30"/>',
  lexique: '<path d="M96 134l30-76h8l30 76"/><path d="M110 108h40"/><path d="M196 62v72M196 62h28a16 16 0 0 1 0 34h-28"/>',
  quiz: '<circle cx="160" cy="90" r="40"/><path d="M146 80c0-18 28-18 28 0 0 12-14 12-14 26"/><path d="M160 124v.5"/>',
  sources: '<path d="M118 54h60l24 24v62h-84z"/><path d="M178 54v24h24"/><path d="M134 100h52M134 116h52"/>',
  favoris: '<path d="M160 52l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z"/>',
};

export function art(id) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); svg.setAttribute('class', 'art-svg');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  if (id === 'hero') {
    svg.setAttribute('viewBox', '0 0 360 190');
    svg.innerHTML = `<rect width="360" height="190" class="a-bg"/>
      <g class="a-ring"><circle cx="236" cy="96" r="34"/><circle cx="236" cy="96" r="62"/><circle cx="236" cy="96" r="92"/><circle cx="236" cy="96" r="124"/></g>
      <g class="a-dots"><circle cx="48" cy="42" r="5"/><circle cx="84" cy="130" r="7"/><circle cx="120" cy="60" r="4"/><circle cx="326" cy="40" r="6"/><circle cx="318" cy="156" r="4"/></g>
      <g transform="rotate(-32 236 96)"><rect x="168" y="68" width="136" height="56" rx="28" class="a-cap-l"/><path d="M236 68h40a28 28 0 0 1 0 56h-40z" class="a-cap-r"/><path d="M186 82h34" class="a-hi"/></g>`;
  } else {
    svg.setAttribute('viewBox', '0 0 320 180');
    svg.innerHTML = `<rect width="320" height="180" class="a-bg"/><circle cx="52" cy="36" r="44" class="a-sun"/><circle cx="278" cy="152" r="62" class="a-ring-fill"/><g class="a-line">${GLYPHS[id] || GLYPHS.definition}</g>`;
  }
  return svg;
}
