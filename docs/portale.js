'use strict';

// Nell’anteprima locale i pacchetti sono nella cartella sorella "release".
// Su Pages usa l’account e il nome effettivo del sito di progetto.
const pages = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
const progetto = location.pathname.split('/')[1];
// Le due edizioni condividono i crediti. Cambia soltanto il profilo che ospita la pagina.
const autori = new Map([
  ['francescoromano1407-stack', 'Francesco Romano'],
  ['matteobonin-trying', 'Matteo Bonin']
]);
const ospite = pages?.[1].toLowerCase();
const profilo = document.querySelector('.pubblicazione');
if (autori.has(ospite)) {
  profilo.href = 'https://github.com/' + ospite;
  document.getElementById('editore').textContent = autori.get(ospite);
} else if (pages) {
  profilo.hidden = true;
}

if (pages && /^[a-z0-9_.-]+$/i.test(progetto) && progetto !== 'index.html') {
  for (const link of document.querySelectorAll('a[download]')) {
    const file = link.getAttribute('href').split('/').pop();
    link.href =
      'https://github.com/' + pages[1] + '/' + progetto + '/releases/latest/download/' + file;
  }
}

// Il grafico usa 96 unità SVG per ogni unità cartesiana su entrambi gli assi.
const input = document.getElementById('ascissa');
const numero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
function disegna() {
  const x = input.valueAsNumber;
  const h = 96 * x * x;
  const angolo = (-Math.atan(2 * x) * 180) / Math.PI;
  document
    .getElementById('punto')
    .setAttribute('transform', 'translate(' + (240 + 96 * x) + ' ' + (208 - h) + ')');
  document.getElementById('tangente').setAttribute('transform', 'rotate(' + angolo + ')');
  document.getElementById('proiezione').setAttribute('d', 'M0 0V' + h);
  document.getElementById('valori').value =
    'x = ' + numero.format(x) + ' · pendenza = ' + numero.format(2 * x);
}
input.addEventListener('input', disegna);
disegna();
