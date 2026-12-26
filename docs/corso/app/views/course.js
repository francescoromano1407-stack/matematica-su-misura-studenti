/* Explicit context; state is read live, never copied. */
const MateCourseViews = Object.freeze({
  create(context) {
    'use strict';
    const { MateEngine, MateProgress, MateLearning, MateI18n } = context;
    function quickButtons() {
      return `<div class="quick-panel"><label for="general-preference">Preferenza generale</label><select id="general-preference">${options(context.state.generalPreference, 'Nessuna preferenza')}</select><p class="smallprint">Vale per i moduli senza una scelta specifica. Le scelte individuali restano invariate.</p></div>`;
    }
    function preferencesView() {
      return `<section class="hero"><div class="hero-copy"><p class="eyebrow">UN MODO PERSONALE DI STUDIARE</p><h1>Scegli come studiare.</h1><p>Scegli come studiare; le verifiche sbloccano i moduli e indicano che cosa ripassare.</p><div class="pills"><span class="pill">20 moduli</span><span class="pill">Master A e B</span><span class="pill">Appunti originali</span></div></div></section>
 ${MateProgress.profile.history.needsPreference ? '<p class="notice">Le vecchie preferenze sono conservate nello storico. Puoi scegliere un nuovo percorso quando vuoi; intanto vale la proposta editoriale.</p>' : ''}
 <h2>Da quale percorso preferisci iniziare?</h2><p>Dalla regola spiegata per passaggi oppure dal confronto fra casi? Le due anteprime riguardano le stesse trasformazioni di un grafico del modulo 1.</p>
 <div class="master-previews">
 <article class="paper"><h3>A · Dalla regola all’applicazione</h3><p><b>Obiettivo:</b> distinguere uno spostamento orizzontale da uno verticale.</p><p><b>Regola:</b> f(x − h) sposta il grafico a destra di h; f(x) + k lo sposta verso l’alto di k.</p><ol><li>Individua se il numero modifica l’argomento o il valore.</li><li>Per |x − 1|, imponi x − 1 = 0: il vertice è (1, 0).</li><li>Per |x| − 1, sottrai 1 all’ordinata: il vertice è (0, −1).</li></ol><p><b>Spiega:</b> perché nel primo caso cambia l’ascissa? Completa: |x − 2| ha vertice (…, …).</p><button class="textbutton" data-preview-master="A">Apri il materiale A del modulo 1</button></article>
 <article class="paper"><h3>B · Dai casi alla regola</h3><p><b>Obiettivo:</b> distinguere uno spostamento orizzontale da uno verticale.</p><p><b>Confronta:</b> |x − 1| e |x| − 1. Nel primo il vertice è (1, 0); nel secondo è (0, −1).</p><p><b>Osserva:</b> in quale caso il numero è dentro il valore assoluto? Quale coordinata cambia?</p><p><b>Formalizza:</b> f(x − h) sposta a destra di h; f(x) + k sposta verso l’alto di k.</p><p><b>Applica:</b> confronta |x − 2| e |x| − 2 e spiega dove cadono i vertici.</p><button class="textbutton" data-preview-master="B">Apri il materiale B del modulo 1</button></article></div>
 ${quickButtons()}<section class="display-settings" aria-label="Visualizzazione"><label class="large-text-option"><input id="large-text" type="checkbox" ${context.state.presentation.largeText ? 'checked' : ''}>Testo dell’interfaccia più grande</label></section>
 <div class="actionbar"><button class="primary" data-go="1">Scegli gli argomenti →</button></div>`;
    }
    function options(val, automatic = 'Segui la preferenza generale') {
      return `<option value="auto" ${!val || val === 'auto' ? 'selected' : ''}>${automatic}</option>${MateEngine.TYPES.map(v => `<option value="${v}" ${val === v ? 'selected' : ''}>${context.fmt(v)}</option>`).join('')}`;
    }
    function modulesView() {
      const plan = context.analyze();
      return `<p class="eyebrow">02 / IL PERCORSO LO SCEGLI TU</p><h1>Fai spazio a ciò<br>che vuoi approfondire.</h1><p class="muted">Il modulo 1 è già disponibile. Sblocca gli altri nell’ordine che preferisci: puoi provare subito anche il 7. Solo i moduli sbloccati possono entrare nel quaderno.</p><div class="notice"><b>Hai un dubbio?</b> Seleziona «Non sono sicuro» per far apparire una domanda facoltativa. Il risultato ti dà un suggerimento: la scelta resta tua, sempre.</div>
 ${quickButtons()}<div class="module-list">${context.BOOK.modules
   .map(m =>
     moduleCard(
       m,
       plan.rows.find(r => r.id === m.id)
     )
   )
   .join('')}</div>
 <div class="actionbar"><button class="secondary-button" data-go="0">← Preferenze</button><span class="muted">${plan.counts.included} inclusi · ${plan.counts.excluded} esclusi</span><button class="primary" data-go="2">Componi il mio quaderno →</button></div>`;
    }
    function moduleCard(m, r) {
      if (r.accessLocked) return MateLearning.lockCard(m);
      return `<article class="module-card ${!r.included ? 'excluded' : ''}" id="card-${m.id}"><div class="module-top"><span class="module-number">${m.id.slice(1)}</span><div><h2>${context.esc(m.title)}</h2><div class="module-meta">${context.AREAS[m.area]} · ${m.videos.length} MP4 · fonte pp. ${m.sourcePages.join('–')}</div></div><div class="format"><label for="format-${m.id}">Versione</label><select id="format-${m.id}" class="format-select" data-format="${m.id}">${options(context.state.formats[m.id], 'Segui la preferenza generale')}</select></div></div><div class="choices decision" role="group" aria-label="Decisione per ${context.esc(m.title)}">${[
        ['include', 'Lo includo'],
        ['exclude', 'Lo escludo'],
        ['unsure', 'Non sono sicuro'],
      ]
        .map(
          ([v, t]) =>
            `<button class="choice ${v === 'unsure' ? 'secondary' : ''}" data-decision="${m.id}" data-value="${v}" aria-pressed="${r.decision === v}">${t}</button>`
        )
        .join(
          ''
        )}</div><p class="smallprint">${context.esc(r.explanation)} Versione: ${context.fmt(r.variant)}.</p>${r.decision === 'unsure' ? quizView(m) : ''}<p class="smallprint">${m.id === 'm01' ? 'Disponibile da subito' : '✓ Modulo sbloccato'} · <button class="textbutton" data-test-module="${m.id}">${m.id === 'm20' ? 'Verifica finale' : 'Test di ripasso → sblocca il capitolo ' + (Number(m.id.slice(1)) + 1)}</button></p></article>`;
    }
    function quizView(m) {
      const idx = context.quizIndex[m.id] || 0,
        q = m.questions[idx],
        answer = context.state.answers[m.id]?.[idx],
        attempted = Number.isInteger(answer),
        correct = answer === q.correct;
      return `<div class="quiz"><span class="eyebrow">VERIFICA FACOLTATIVA · DOMANDA ${idx + 1} DI ${m.questions.length}</span><h3>${context.esc(q.prompt)}</h3><div class="quiz-options">${q.options.map((a, i) => `<button class="quiz-option" data-answer="${m.id}" data-index="${idx}" data-value="${i}" aria-pressed="${answer === i}">${context.esc(a)}</button>`).join('')}<button class="quiz-option" data-answer="${m.id}" data-index="${idx}" data-value="unknown" aria-pressed="${answer === 'unknown'}">Non lo so / preferisco non rispondere</button></div>${attempted ? `<div data-optional-solution="${q.questionId}" class="feedback ${correct ? 'good' : ''}"><b>${correct ? 'Risposta corretta.' : 'Un punto da ripassare.'}</b> <span class="question-explanation">Risposta corretta: ${context.esc(q.options[q.correct])}. ${context.esc(q.explanation)}</span>${MateLearning.optionalReview(q)}<br>${correct ? 'Puoi escludere il modulo se lo desideri. Una risposta non certifica l’intero argomento.' : 'Ti suggeriamo di tenere il modulo, ma puoi escluderlo liberamente.'}</div>` : answer === 'unknown' ? '<div class="feedback">Nessun problema: il modulo resta incluso. Puoi scegliere diversamente in qualsiasi momento.</div>' : ''}<div class="quiz-footer"><button class="textbutton" data-nextquiz="${m.id}">Un’altra domanda (${((idx + 1) % m.questions.length) + 1}) →</button><button class="textbutton" data-decision="${m.id}" data-value="exclude">Voglio escluderlo comunque</button></div></div>`;
    }
    function resultView() {
      const plan = context.analyze(),
        m = context.moduleById(context.current),
        r = plan.rows.find(r => r.id === context.current);
      return `<div class="resulthead"><div><p class="eyebrow">03 / IL TUO QUADERNO È PRONTO</p><h1>Un percorso che ti somiglia.</h1><p class="muted">Sfoglia, cambia versione e scarica il materiale che hai scelto.</p></div><button class="textbutton" id="compare">Verifica le differenze ↗</button></div>
 <div class="stats">${[
   [plan.counts.A, 'moduli A'],
   [plan.counts.B, 'moduli B'],
   [plan.counts.base, 'moduli base'],
   [context.mediaFor(plan).length, 'MP4 selezionati'],
 ]
   .map(([n, t]) => `<div class="stat"><strong>${n}</strong><span>${t}</span></div>`)
   .join('')}</div>
 <p class="smallprint">${plan.counts.included} moduli inclusi · ${plan.rows.filter(r => r.accessLocked).length} da sbloccare · ${plan.rows.filter(r => !r.accessLocked && !r.included).length} esclusi da te.</p>${quickButtons()}<div class="exportbar"><div class="export-controls"><button class="secondary-button" id="pdf-read-generated">Leggi il PDF sul sito</button><button class="primary" id="pdf-download">↓ Scarica il PDF</button><button class="secondary-button" id="zip-download">↓ PDF + MP4 (ZIP)</button><button class="secondary-button" id="tex-download">↓ Sorgente LaTeX</button><button class="textbutton" id="library">Gestisci animazioni +</button></div><div class="export-options"><label><input id="include-source" type="checkbox" ${exportOptions.source ? 'checked' : ''}>Aggiungi il testo base anche dopo le versioni alternative</label><label><input id="embed-videos" type="checkbox" ${exportOptions.embedVideos ? 'checked' : ''}>Allega gli MP4 anche dentro il PDF</label></div><p class="smallprint" style="margin:10px 0 0">Il quaderno usa i materiali A, B e originali indicati nelle tue scelte. PDF, LaTeX, ZIP e lettore condividono lo stesso piano di composizione.</p></div>
 <p class="notice" id="material-language-note" ${context.BOOK.editorialUpdate?.translationPending ? 'translate="no" lang="it"' : ''}>${context.BOOK.editorialUpdate?.translationPending ? 'Gli appunti base in italiano includono introduzioni intuitive, esempi graduali e 40 prove autonome con soluzioni separate, oltre agli svolgimenti SEM0096. Se scegli English, trovi ancora l’edizione precedente: questi ampliamenti sono da tradurre. I video conservano la lingua originale.' : 'Se scegli English, gli appunti base aggiornati e i master disponibili in inglese vengono usati nel lettore e nei download. I video conservano la lingua originale.'}</p>
 <div class="reader"><aside class="contents" aria-label="Indice del quaderno">${plan.rows.map(r => `<button data-read="${r.id}" class="${context.current === r.id ? 'active' : ''} ${!r.included ? 'is-excluded' : ''}" ${context.current === r.id ? 'aria-current="true"' : ''}><span class="mini">${r.id.slice(1)}</span><b>${context.esc(r.title)}</b><small>${r.accessLocked ? '🔒 Da sbloccare' : r.included ? context.fmt(r.variant) : 'Escluso da te'}</small></button>`).join('')}</aside><article class="paper" id="preview">${preview(m, r)}</article></div>
 <div class="actionbar"><button class="secondary-button" data-go="1">← Rivedi gli argomenti</button><div><button class="textbutton" id="original-download" ${MateProgress.unlocked().length < 20 ? 'disabled title="Sblocca tutti i moduli per scaricare gli appunti completi"' : ''}>Scarica gli appunti trascritti completi</button><br><button class="textbutton" id="english-master-a-download" ${MateProgress.unlocked().length < 20 ? 'disabled title="Sblocca tutti i moduli per scaricare il Master A completo"' : ''}>Master A completo in inglese (PDF)</button><br><button class="textbutton" id="english-master-a-tex" ${MateProgress.unlocked().length < 20 ? 'disabled title="Sblocca tutti i moduli per scaricare il Master A completo"' : ''}>Master A completo in inglese (LaTeX)</button><br><button class="textbutton" id="english-master-download" ${MateProgress.unlocked().length < 20 ? 'disabled title="Sblocca tutti i moduli per scaricare il Master B completo"' : ''}>Master B completo in inglese (PDF)</button><br><button class="textbutton" id="english-master-tex" ${MateProgress.unlocked().length < 20 ? 'disabled title="Sblocca tutti i moduli per scaricare il Master B completo"' : ''}>Master B completo in inglese (LaTeX)</button><br><button class="textbutton" id="plan-download">Scarica le mie scelte (JSON)</button></div></div>`;
    }
    function preview(m, r) {
      if (r.accessLocked) return MateLearning.lockCard(m);
      if (r.included) m = MateEngine.materialFor(context.BOOK, m.id, r.variant, MateI18n.language);
      const vs = context.allVideos().filter(v => context.linksFor(m.id).includes(v.id));
      if (!r.included)
        return `<p class="eyebrow">MODULO ${m.id.slice(1)} / ESCLUSO DA TE</p><h2>${context.esc(m.title)}</h2><p>Questo argomento non comparirà nel tuo PDF. La tua scelta non richiede domande o motivazioni.</p><button class="primary" data-decision="${m.id}" data-value="include">Reinserisci nel quaderno</button><div class="paper-tools"><button class="secondary-button" data-original="${m.id}">Scarica comunque il modulo base</button></div>`;
      return `<p class="eyebrow">MODULO ${m.id.slice(1)} / ${context.fmt(r.variant)}</p><h2>${context.esc(m.title)}</h2><p class="module-goal">${context.esc(m.goal)}</p><div class="paper-tools">${MateEngine.TYPES.map(v => `<button class="secondary-button" data-chooseformat="${m.id}" data-value="${v}" aria-pressed="${r.variant === v}">${context.fmt(v)}</button>`).join('')}<button class="secondary-button" data-original="${m.id}">Modulo base PDF (LaTeX)</button></div><div class="reason">${[
        r.formatReason,
        r.reason,
      ]
        .flatMap(s => s.split(/(?<=[.!?])\s+/))
        .map(s => `<span>${context.esc(s)}</span> `)
        .join('')}</div>
 ${r.omittedPrerequisites.length ? `<div class="warning">Questo modulo richiama ${r.omittedPrerequisites.map(id => context.esc(context.moduleById(id).title)).join(', ')}. Li hai esclusi: la tua scelta è rispettata.</div>` : ''}

 ${!r.available ? '<p class="warning">Questa versione non è disponibile. Scegli esplicitamente un’altra versione per esportare il modulo.</p>' : `<p class="notice">${context.fmt(r.variant)} · ${m.pdf[r.variant].pages} pagine. Questa è la prima pagina del materiale effettivo.</p><img class="base-preview" src="${m.previews[r.variant]}" alt="Prima pagina di ${context.esc(context.fmt(r.variant))}: ${context.esc(m.title)}"><button class="primary" data-open-material="${m.id}">Leggi il modulo scelto nel lettore</button>`}
 <button class="textbutton" data-follow-general="${m.id}">Segui la preferenza generale</button><button class="textbutton" data-glossary>Cerca una parola</button>
 ${MateLearning.supplements(m.id)}<h3>Guarda l’idea in movimento</h3><p class="smallprint">Seleziona gli MP4 da includere nel pacchetto. Puoi riprodurli e scaricarli singolarmente.</p><div class="video-strip">${vs.map(v => `<div class="video-row"><button class="play-icon" data-play="${context.esc(v.id)}" aria-label="Riproduci ${context.esc(v.title)}">▶</button><label><input type="checkbox" data-video-check="${context.esc(v.id)}" ${!context.mutedVideos.has(v.id) ? 'checked' : ''}><span ${String(v.id).startsWith('extra') ? 'data-user-content' : ''}>${context.esc(v.title)}</span></label><button class="textbutton" data-video-download="${context.esc(v.id)}">↓ MP4</button></div>`).join('') || '<p class="smallprint">Nessuna animazione associata.</p>'}</div><button class="textbutton" data-manage="${m.id}" style="margin-top:10px">Aggiungi o collega un’animazione +</button><p class="smallprint" style="margin-top:20px">Fonte: appunti trascritti, pagine PDF ${m.sourcePages.join('–')}. Formato scelto: ${context.fmt(r.variant)}. PDF e sorgente LaTeX scaricabili.</p>`;
    }

    return Object.freeze({ preferencesView, modulesView, resultView });
  },
});
