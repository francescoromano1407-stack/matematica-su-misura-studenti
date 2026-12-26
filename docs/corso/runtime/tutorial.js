/* A short, optional introduction, independent of the student's profile. */
(() => {
  'use strict';
  const KEY = 'mate-tutorial-v1',
    dialog = document.getElementById('tutorial-dialog');
  const title = document.getElementById('tutorial-title'),
    section = document.getElementById('tutorial-section');
  const description = document.getElementById('tutorial-description'),
    tip = document.getElementById('tutorial-tip');
  const count = document.getElementById('tutorial-count'),
    progress = document.getElementById('tutorial-progress');
  const previous = document.getElementById('tutorial-previous'),
    next = document.getElementById('tutorial-next');
  const opener = document.getElementById('tutorial-open');
  const steps = [
    {
      section: 'Le tue preferenze',
      title: 'Benvenuto in Matematica su misura',
      description:
        'Scegli come studiare: il Master A parte dalla regola, il Master B dai casi. Puoi anche usare gli appunti originali del corso e cambiare scelta per ogni modulo.',
      tip: 'L’app funziona offline, senza account. Nella barra superiore puoi cambiare lingua e tema.',
    },
    {
      section: 'I tuoi argomenti',
      title: 'Costruisci il tuo percorso',
      description:
        'Esplora i 20 moduli, scegli quali includere e quale materiale usare. Il modulo 1 è già disponibile; le verifiche sbloccano gli altri e suggeriscono che cosa ripassare.',
      tip: 'Puoi tentare le verifiche anche fuori ordine. I risultati non cambiano la tua scelta del master.',
    },
    {
      section: 'Il tuo quaderno',
      title: 'Studia e scarica i materiali',
      description:
        'Consulta i moduli sbloccati e scelti, le spiegazioni, il glossario e i video. Componi il tuo quaderno e scaricalo in PDF, LaTeX o ZIP.',
      tip: 'Puoi aggiungere gli appunti originali ai materiali A o B.',
    },
    {
      section: 'Leggi un PDF',
      title: 'Leggi e prendi appunti',
      description:
        'Apri un PDF e affiancagli un foglio per i tuoi appunti. Scrivi con la tastiera o la penna e inserisci formule con il compositore visuale.',
      tip: 'Salva separatamente gli appunti e il PDF modificato prima di chiudere.',
    },
    {
      section: 'Esercizi liberi',
      title: 'Allenati al tuo ritmo',
      description:
        'Scegli gli esercizi per argomento, prova a risolverli e consulta suggerimenti e soluzioni. Puoi annotare il tuo ragionamento e segnare le attività svolte.',
      tip: 'Gli esercizi liberi servono ad allenarti; per sbloccare i moduli usa le verifiche.',
    },
    {
      section: 'I miei progressi',
      title: 'Ritrova i tuoi progressi',
      description:
        'Qui trovi le verifiche, i risultati, gli sblocchi e i contenuti da ripassare. I progressi vengono salvati nel browser: esportali prima di cambiare dispositivo o spostare il file dell’app.',
      tip: 'Puoi riaprire questa guida in qualsiasi momento con il pulsante Tutorial nella barra superiore.',
    },
  ];
  let index = 0,
    returnFocus;
  function renderStep() {
    const item = steps[index];
    section.textContent = item.section;
    title.textContent = item.title;
    description.textContent = item.description;
    tip.textContent = item.tip;
    count.textContent = `Passaggio ${index + 1} di ${steps.length}`;
    progress.replaceChildren(
      ...steps.map((_, i) => {
        const dot = document.createElement('span');
        dot.className = i <= index ? 'complete' : '';
        return dot;
      })
    );
    previous.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? 'Inizia a studiare' : 'Avanti →';
    MateI18n.apply(dialog);
  }
  function dismiss() {
    try {
      localStorage.setItem(KEY, 'seen');
    } catch {}
    dialog.close();
  }
  function open() {
    if (dialog.open) return;
    returnFocus = document.activeElement;
    index = 0;
    renderStep();
    dialog.showModal();
    title.focus({ preventScroll: true });
  }
  previous.addEventListener('click', () => {
    if (index > 0) {
      index--;
      renderStep();
      title.focus({ preventScroll: true });
    }
  });
  next.addEventListener('click', () => {
    if (index === steps.length - 1) dismiss();
    else {
      index++;
      renderStep();
      title.focus({ preventScroll: true });
    }
  });
  document.getElementById('tutorial-skip').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    dismiss();
  });
  dialog.addEventListener('close', () => {
    const target = returnFocus?.isConnected && returnFocus !== document.body ? returnFocus : opener;
    target.focus({ preventScroll: true });
  });
  opener.addEventListener('click', open);
  let seen = false;
  try {
    seen = localStorage.getItem(KEY) === 'seen';
  } catch {}
  if (!seen) open();
})();
