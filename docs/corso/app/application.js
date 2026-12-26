'use strict';
// Application composition root. Own session state here; services read it live.
// Session state and the material catalog.
const BOOK = JSON.parse(document.getElementById('book-data').textContent);
document.getElementById('book-data').remove();
const initial = () => MateSurvey.fresh();
let state = {
  ...initial(),
  ...MateProgress.profile.preferences,
  ...MateProgress.profile.selections,
};
let step = 0;
let current = 'm01';
let quizIndex = {};
let extra = [];
let mediaLinks = {};
const mutedVideos = new Set();
const videoUrls = new Map();
let busy = false;
let toastTimer;
let exportOptions = { source: false, embedVideos: false };
const AREAS = {
  fondamenti: 'Logica e fondamenti',
  spazio: 'Geometria e più variabili',
  funzioni: 'Grafici e funzioni',
  analisi: 'Limiti, derivate e integrali',
};
// Selectors and derived values: recompute these after imports or resets.
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const $ = s => document.querySelector(s),
  $$ = s => [...document.querySelectorAll(s)];
const analyze = () =>
  MateEngine.analyze(BOOK.modules, { ...state, unlocked: MateProgress.unlocked() });
const fmt = v => MateEngine.LABELS[v];
const moduleById = id => BOOK.modules.find(m => m.id === id);
const allVideos = () => [...BOOK.videos, ...extra];
const linksFor = id => mediaLinks[id] || moduleById(id).videos;
function mediaFor(plan) {
  return allVideos()
    .filter(
      video =>
        !mutedVideos.has(video.id) && plan.included.some(row => linksFor(row.id).includes(video.id))
    )
    .map(video => ({
      ...video,
      modules: plan.included.filter(row => linksFor(row.id).includes(video.id)).map(row => row.id),
    }));
}

// Browser utilities and dialog lifecycle.
function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 5500);
}

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}

function modal(title, body) {
  MateAccessibility.openDialog(title, body);
}

function closeModal() {
  const video = $('#modal video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  MateAccessibility.closeDialog();
}
$('#close-modal').onclick = closeModal;
$('#modal').addEventListener('cancel', event => {
  event.preventDefault();
  closeModal();
});

// Shared live context and service construction. Getters preserve state ownership.
const context = {
  MateEngine,
  MateProgress,
  MateLearning,
  MateI18n,
  MateExport,
  MateReader,
  JSZip,
  $,
  $$,
  esc,
  fmt,
  analyze,
  mediaFor,
  allVideos,
  linksFor,
  moduleById,
  modal,
  toast,
  save,
  render,
  preserveRender,
  initial,
  compare,
  openMaterial,
  play,
  downloadVideo,
  library,
  download,
  documentOptions: () => documentOptions(),
  get exportOptions() {
    return exportOptions;
  },
  get BOOK() {
    return BOOK;
  },
  get AREAS() {
    return AREAS;
  },
  get state() {
    return state;
  },
  set state(value) {
    state = value;
  },
  get current() {
    return current;
  },
  set current(value) {
    current = value;
  },
  get quizIndex() {
    return quizIndex;
  },
  get extra() {
    return extra;
  },
  get mediaLinks() {
    return mediaLinks;
  },
  get mutedVideos() {
    return mutedVideos;
  },
  get videoUrls() {
    return videoUrls;
  },
  get busy() {
    return busy;
  },
  set busy(value) {
    busy = value;
  },
};
const views = MateCourseViews.create(context);
const glossary = MateGlossary.create(context);
const media = MateMedia.create(context);
const documents = MateDocuments.create(context);
const courseControls = MateCourseControls.create(context);
const workbookControls = MateWorkbookControls.create(context);
// Public adapters used by the shared reader, practice and translation components.
function explainTerm(...args) {
  return glossary.explainTerm(...args);
}
function openGlossary(...args) {
  return glossary.openGlossary(...args);
}
function connectTerms(...args) {
  return glossary.connectTerms(...args);
}
function play(...args) {
  return media.play(...args);
}
function videoURL(...args) {
  return media.videoURL(...args);
}
function downloadVideo(...args) {
  return media.downloadVideo(...args);
}
function download(...args) {
  return documents.download(...args);
}
function library(...args) {
  return media.library(...args);
}
function openMaterial(...args) {
  return documents.openMaterial(...args);
}
window.addEventListener('hashchange', media.openLinkedVideo);
window.addEventListener('load', media.openLinkedVideo, { once: true });

// Navigation and rendering: replace the view, bind its controls, restore focus.
function go(nextStep) {
  step = nextStep;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
  $('#main').focus({ preventScroll: true });
}
$$('[data-step]').forEach(b => (b.onclick = () => go(Number(b.dataset.step))));
$('.brand').onclick = e => {
  e.preventDefault();
  go(0);
};
function render() {
  window.MateNarration?.stop(true);
  const focus = MateAccessibility.captureFocus();
  MateReader.hide();
  document.body.classList.toggle('large-text', state.presentation.largeText);
  $$('[data-step]').forEach(button => {
    const active = Number(button.dataset.step) === step;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'step' : 'false');
  });
  MateLearning.refreshSummary();
  $('#screen').innerHTML = currentView();
  bind();
  MatePractice.bind();
  MateLearning.bind();
  MateAccessibility.afterRender(focus);
}

function currentView() {
  switch (step) {
    case 0:
      return views.preferencesView();
    case 1:
      return views.modulesView();
    case 3:
      return MatePractice.view();
    case 4:
      return MateLearning.dashboard();
    case 5:
      return MateLearning.testView();
    default:
      return views.resultView();
  }
}

const documentOptions = () => ({ ...exportOptions, language: MateI18n.language });
function preserveRender() {
  const scrollY = window.scrollY;
  const focus = document.activeElement;
  const id = focus?.id;
  const attributes = focus
    ? [...focus.attributes]
        .filter(attribute => attribute.name.startsWith('data-'))
        .map(attribute => [attribute.name, attribute.value])
    : [];
  const selector = id
    ? '#' + CSS.escape(id)
    : attributes.length
      ? focus.tagName +
        attributes.map(([key, value]) => '[' + key + '="' + CSS.escape(value) + '"]').join('')
      : null;
  MateProgress.savePreferences(state);
  render();
  window.scrollTo(0, scrollY);
  if (selector) document.querySelector(selector)?.focus({ preventScroll: true });
}
function bind() {
  courseControls.bindImports();
  MateI18n.apply($('#screen'));
  connectTerms();
  $$('[data-go]').forEach(button => {
    button.onclick = () => go(+button.dataset.go);
  });
  courseControls.bind();
  workbookControls.bind();
}

// Help, references and reset keep their existing dialog and persistence contracts.
function compare() {
  modal(
    'Come viene composto il documento',
    `<p>Scegli come studiare; le verifiche sbloccano i moduli e indicano che cosa ripassare.</p><ol><li>Prevale la scelta specifica del modulo.</li><li>Altrimenti vale la preferenza generale dichiarata.</li><li>Senza preferenze si usa la proposta editoriale: A per tutti i moduli, provvisoriamente e senza una pretesa di superiorità.</li></ol><p>“Nessuna preferenza” lascia attiva la proposta editoriale; scegliere gli appunti originali è invece una preferenza esplicita. Puoi cambiare idea senza perdere le scelte individuali.</p><p>Il punteggio non sceglie il master. Il modulo 1 è disponibile; 4/5 e 5/5 sbloccano il successivo, 3/5 richiede una revisione dichiarata, 0–2/5 un nuovo tentativo. Le soglie sono regole del sito, non misure validate di padronanza. I test si possono tentare fuori sequenza.</p><p>Le risposte orientano soltanto il ripasso dei contenuti verificati. Un nuovo successo sullo stesso quesito è un’evidenza locale e non certifica la capacità di risolvere problemi diversi. Gli appunti liberi non sono valutati.</p><p>PDF, LaTeX, ZIP e lettore includono solo moduli sbloccati e scelti. L’aggiunta degli appunti originali dopo A o B non duplica i moduli già in base.</p>`
  );
}
$('#help').onclick = compare;
$('#scientific-references').onclick = () =>
  modal('Basi scientifiche e riferimenti', MateReferences.html(MateI18n.language));
document.addEventListener('mate:language', () => {
  const content = $('.scientific-content');
  if (content) content.outerHTML = MateReferences.html(MateI18n.language);
});
// Reset session additions while preserving the persisted learning profile.
function resetSession() {
  modal(
    'Ricomincia da zero',
    `<p>Questo azzera preferenze e collegamenti aggiunti nella sessione. Progressi, sblocchi e allenamento salvato restano nel profilo; per cancellarli usa «I miei progressi → Cancella il profilo». I file già scaricati rimangono sul dispositivo.</p><button class="primary" id="confirm-reset">Azzera la sessione</button>`
  );
  $('#confirm-reset').onclick = async () => {
    if (!MateReader.discard() || !MateNotes.discard()) return;
    MateNotes.reset();
    await MateReader.reset();
    media.closePlayer();
    state = initial();
    MateProgress.savePreferences(state);
    quizIndex = {};
    extra = [];
    mediaLinks = {};
    mutedVideos.clear();
    for (const url of videoUrls.values()) URL.revokeObjectURL(url);
    videoUrls.clear();
    exportOptions = { source: false, embedVideos: false };
    current = 'm01';
    closeModal();
    go(0);
    toast('Sessione azzerata.');
  };
}
$('#reset').onclick = resetSession;

// Startup order matters: shell and accessibility must exist before first render.
MateShell.init(context);
MateAccessibility.init();
render();
