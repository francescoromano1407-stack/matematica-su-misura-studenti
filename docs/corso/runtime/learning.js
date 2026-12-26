const MateLearning = (() => {
  const data = JSON.parse(document.getElementById('unlock-data').textContent);
  document.getElementById('unlock-data').remove();
  function clarification(q) {
    const notes = {
      '13.2': [
        'Precisazione: si richiede il costo marginale istantaneo, cioè la derivata in q = 5, non il costo discreto della quinta unità C(5) − C(4).',
        'Clarification: the question asks for instantaneous marginal cost, the derivative at q = 5, not the discrete cost of the fifth unit C(5) − C(4).',
      ],
      '14.4': [
        'Precisazione: individua gli intervalli su ciascuno dei quali la funzione è crescente. Non si afferma la monotonia globale sulla loro unione.',
        'Clarification: identify the intervals on each of which the function is increasing. Global monotonicity on their union is not asserted.',
      ],
      '14.5': [
        'Riferimento aggiornato: il teorema di Weierstrass è trattato nel modulo 14. Il numero 12 nel testo sorgente appartiene alla precedente organizzazione.',
        'Updated reference: Weierstrass’s theorem is covered in module 14. Module 12 in the source text refers to the earlier organisation.',
      ],
      '17.3': [
        'Ipotesi del criterio: la funzione è di classe C² in un intorno aperto del punto stazionario. La sola esistenza delle derivate seconde nel punto non basta per applicare questo test.',
        'Test assumption: the function is C² on an open neighbourhood of the stationary point. Mere existence of second derivatives at the point is insufficient for this test.',
      ],
      '17.4': [
        'Ipotesi del criterio: la funzione è di classe C² in un intorno aperto del punto stazionario; la Hessiana è quindi simmetrica e il test del secondo ordine è applicabile.',
        'Test assumption: the function is C² on an open neighbourhood of the stationary point; the Hessian is therefore symmetric and the second-derivative test applies.',
      ],
    };
    const note = notes[q.id];
    if (!note) return '';
    const en = MateI18n.language === 'en';
    return `<p class="notice exercise-content" data-question-clarification="${q.id}" translate="no" lang="${en ? 'en' : 'it'}">${note[en ? 1 : 0]}</p>`;
  }
  function storageStatus() {
    const host = document.getElementById('storage-status'),
      message = document.getElementById('storage-message');
    if (!host) return;
    host.hidden = !MateProgress.issue;
    const text = MateI18n.t(MateProgress.issue);
    if (message.textContent !== text) message.textContent = text;
    document.getElementById('storage-export').onclick = () =>
      save(
        new Blob([MateProgress.export()], { type: 'application/json' }),
        'matematica-progressi.json'
      );
  }
  window.addEventListener('mate-storage-status', storageStatus);
  MateProgress.reconcile(data.modules);
  storageStatus();
  let selected = null,
    result = null;
  const lockIcon =
    '<svg class="lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg>';
  function summary() {
    const s = MateProgress.stats();
    return `<section class="learning-summary" aria-label="Progressi dello studente"><div class="learning-summary-head"><b data-user-content>${esc(MateProgress.profile.name === 'Il mio profilo' ? MateI18n.t('Il mio profilo') : MateProgress.profile.name)}</b><button class="textbutton" data-go="4">I miei progressi →</button></div><label for="learning-progress">Percorso completato <strong>${s.percent}/100</strong></label><progress id="learning-progress" max="100" value="${s.percent}">${s.percent}%</progress><p class="smallprint">${s.exerciseCount}/100 esercizi liberi · ${s.unlocked}/20 moduli disponibili (il modulo 1 è già sbloccato)</p>${MateProgress.issue ? `<p class="warning" role="alert">${esc(MateProgress.issue)}</p>` : ''}</section>`;
  }
  function refreshSummary() {
    const host = $('#learning-summary');
    if (host) {
      host.innerHTML = summary();
      host.querySelector('[data-go]').onclick = () => go(4);
    }
  }
  function testForChapter(id) {
    const n = Number(id.slice(1));
    return data.modules[Math.max(0, n - 2)];
  }
  function lockCard(m) {
    const test = testForChapter(m.id);
    return `<article class="module-card module-locked" id="card-${m.id}"><div class="module-top"><span class="module-number">${m.id.slice(1)}</span><div><h2>${esc(m.title)}</h2><p class="lock-label">${lockIcon} Da sbloccare</p></div></div><p>Per sbloccare il capitolo ${Number(m.id.slice(1))}, verifica il capitolo ${Number(test.id.slice(1))}: <b>${esc(test.title)}</b>, con richiami agli argomenti precedenti.</p><p class="smallprint">5 domande: 4/5 sblocca subito; con 3/5 ripassi gli errori e confermi la revisione. Puoi provare senza aver sbloccato gli altri capitoli.</p><button class="primary" data-unlock="${m.id}">Prova a sbloccare il capitolo ${Number(m.id.slice(1))} →</button></article>`;
  }
  function openTest(id) {
    selected = id;
    result = MateProgress.profile.attempts
      .filter(a => !a.legacy && a.test === id && a.version === data.version)
      .at(-1);
    if (result?.score !== 3 || result.reviewed) result = null;
    go(5);
  }
  function open(id) {
    openTest(testForChapter(id).id);
  }
  const emptyDraft = m => ({
    version: m.version,
    answers: Array(5).fill(''),
    notes: Array(5).fill(''),
  });
  function questionView(q, i, draft, readonly = false) {
    return `<article class="paper practice-exercise checkpoint-exercise" data-question="${q.id}"><div class="exercise-workspace"><div class="exercise-task"><p class="eyebrow">DOMANDA ${i + 1} DI 5 · ${esc(q.tag)}</p><div class="test-question-title exercise-content">${q.title}</div><div class="exercise-content">${q.statement}</div>${clarification(q)}${q.kind === 'choice' ? `<fieldset class="test-options" ${readonly ? 'disabled' : ''}><legend class="smallprint">Seleziona una risposta</legend>${q.options.map(o => `<label class="test-option"><input type="radio" name="test-${i}" data-test-index="${i}" value="${o.id}" required ${draft.answers[i] === o.id ? 'checked' : ''}><span><b>${o.id}.</b><span class="exercise-content">${o.html}</span></span></label>`).join('')}</fieldset>` : `<label class="numeric-label" for="numeric-${i}">Risposta numerica</label><input id="numeric-${i}" class="numeric-answer" aria-describedby="numeric-help-${i}" data-test-index="${i}" type="text" inputmode="decimal" maxlength="80" autocomplete="off" required value="${esc(draft.answers[i])}" ${readonly ? 'readonly' : ''}><p id="numeric-help-${i}" class="smallprint">Puoi scrivere un intero, un decimale (anche con virgola) oppure una frazione, per esempio 1/2.</p>`}</div><aside class="exercise-notepad"><label for="test-notes-${i}">Appunti e calcoli</label><textarea id="test-notes-${i}" data-test-note="${i}" rows="5" maxlength="20000" placeholder="Scrivi i tuoi passaggi…" ${readonly ? 'readonly' : ''}>${esc(draft.notes[i])}</textarea></aside></div>${readonly ? `<p class="feedback ${MateAnswers.correct(q, draft.answers[i]) ? 'good' : ''}"><b>${MateAnswers.correct(q, draft.answers[i]) ? 'Risposta corretta.' : 'Da ripassare.'}</b> La tua risposta: <span data-user-content>${esc(draft.answers[i])}</span></p><details data-test-solution="${q.questionId}" ${MateAnswers.correct(q, draft.answers[i]) ? '' : 'open'}><summary>Soluzione e procedura</summary><p>Risposta corretta: <strong>${esc(q.correct)}</strong></p><div class="exercise-content">${q.solution}</div></details>` : ''}</article>`;
  }
  function testView() {
    const m = data.modules.find(m => m.id === selected) || data.modules[0];
    selected = m.id;
    const target = m.unlocks,
      heading = target
        ? `Sblocca il capitolo ${Number(target.slice(1))}`
        : 'Verifica finale del capitolo 20';
    if (result) {
      const success = MateProgress.passed(result),
        revision = result.score === 3 && !result.reviewed;
      return `<section class="test-result"><p class="eyebrow">TEST SUL CAPITOLO ${m.id.slice(1)} ${target ? `→ SBLOCCO DEL CAPITOLO ${target.slice(1)}` : '→ VERIFICA FINALE'}</p><h1>${success ? 'Test superato.' : revision ? 'Ripassa prima di sbloccare.' : 'Un altro tentativo, quando vuoi.'}</h1><p class="test-score">${result.score}/5</p><p class="smallprint">${result.firstRecorded === true ? 'Primo tentativo registrato.' : result.firstRecorded === false ? 'Tentativo successivo.' : 'Ordine del tentativo precedente: non noto.'} ${result.solutionExposure === 'after-solution' ? 'Successivo alla visualizzazione di una soluzione.' : result.solutionExposure === 'unknown' ? 'Esposizione precedente alle soluzioni: non nota.' : 'Nessuna soluzione di questi quesiti risulta mostrata prima della consegna.'}</p><p>${success ? (target ? `Il capitolo ${Number(target.slice(1))} è sbloccato: puoi studiarlo e aggiungerlo al quaderno.` : 'Hai completato la verifica finale del percorso.') : revision ? 'Hai risposto correttamente a tre domande. Consulta le soluzioni degli errori qui sotto, poi conferma di aver ripassato per completare lo sblocco.' : target && MateProgress.isUnlocked(target) ? 'Questo tentativo non raggiunge la soglia. Lo sblocco ottenuto in precedenza resta valido.' : 'Servono almeno 4/5, oppure 3/5 con revisione degli errori. Consulta le soluzioni e riprova.'}</p><div class="choices"><button class="primary" data-go="1">Torna ai capitoli</button><button class="secondary-button" id="retry-test">Ripeti il test</button><button class="textbutton" data-go="4">Vedi i progressi</button></div>${reviewView(result)}${m.questions.map((q, i) => questionView(q, i, result, true)).join('')}${!result.reviewed && result.score < 5 ? `<div class="notice"><p>La revisione dichiarata non cambia il punteggio.</p><button class="primary" id="confirm-test-review">${revision ? 'Ho ripassato: conferma lo sblocco' : 'Ho ripassato'}</button></div>` : result.reviewed ? '<p class="notice">Revisione dichiarata. Il punteggio del tentativo è conservato.</p>' : ''}</section>`;
    }
    const draft = MateProgress.profile.drafts[m.id] || emptyDraft(m);
    return `<section aria-labelledby="unlock-title"><button class="textbutton" data-go="1">← Tutti i capitoli</button><p class="eyebrow">TEST SUL CAPITOLO ${m.id.slice(1)} ${target ? `→ SBLOCCA ${target.slice(1)}` : '→ VERIFICA FINALE'}</p><h1 id="unlock-title">${heading}</h1><p>Le domande verificano <b>${esc(m.title)}</b>${target ? ' e i suoi richiami precedenti. Non vengono poste domande sul capitolo da sbloccare.' : '.'}</p><div class="notice">5 domande, tutte corrette automaticamente. Con 4/5 o 5/5 sblocchi subito; con 3/5 puoi sbloccare dopo il ripasso degli errori. Appunti e risposte in corso si salvano nel profilo.</div><form id="unlock-form">${m.questions.map((q, i) => questionView(q, i, draft)).join('')}<p id="test-validation" role="alert"></p><button class="primary" type="submit">Correggi il test e mostra l’esito</button><p class="smallprint">Rispondi a tutte le domande. Le soluzioni compariranno dopo la consegna.</p></form></section>`;
  }
  function dashboard() {
    const s = MateProgress.stats();
    return `<section><p class="eyebrow">IL TUO IMPEGNO, NEL TEMPO</p><h1>I miei progressi.</h1><p>Riprendi da dove eri rimasto. Il profilo viene salvato in questo browser, su questo dispositivo, senza account.</p><form id="profile-form" class="profile-controls"><label for="student-name">Nome del profilo</label><input id="student-name" maxlength="80" value="${esc(MateProgress.profile.name)}"><button class="secondary-button">Salva nome</button></form><div class="stats">${[
      [s.exerciseCount, 'esercizi liberi distinti'],
      [s.unlocked, 'moduli disponibili su 20'],
      [s.attempts, 'test completati'],
      [s.activeDays, 'giorni di attività'],
    ]
      .map(([n, t]) => `<div class="stat"><strong>${n}</strong><span>${t}</span></div>`)
      .join(
        ''
      )}</div><p class="smallprint">Barra 0–100: 50 punti per i 19 moduli da sbloccare e 50 per i 100 esercizi liberi distinti. Il modulo 1 è gratuito e non assegna punti. Il valore è arrotondato per difetto. È un indicatore di completamento, non un voto di preparazione.</p><h2>Il lavoro svolto</h2><div class="activity-grid">${s.periods.map(p => `<article class="activity-card"><h3>${p.label}</h3><p><b>${p.exercises}</b> esercizi liberi</p><p><b>${p.attempts}</b> test completati</p><p><b>${p.unlocks}</b> nuovi moduli sbloccati</p></article>`).join('')}</div><p class="smallprint">Settimana da lunedì a domenica; mese di calendario, nell’orario del dispositivo. Gli esercizi liberi sono dichiarati svolti da te e contati una sola volta, alla prima marcatura. Togliere e rimettere la spunta non aggiunge un nuovo esercizio; i tentativi di test contano anche se non superati.</p><h2>I risultati dei test</h2>${s.historical ? `<p class="smallprint">${s.historical} risultati delle versioni precedenti sono conservati nel profilo.</p>` : ''}<p class="smallprint">Confronta primo, ultimo e miglior punteggio. I risultati dei nuovi test sono corretti automaticamente. Gli sblocchi precedenti restano validi; il confronto mostra soltanto i test di questa versione.</p><div class="progress-table" tabindex="0" role="region" aria-label="I risultati dei test"><table><thead><tr><th>Capitolo verificato</th><th>Sblocca</th><th>Tentativi</th><th>Primo</th><th>Ultimo</th><th>Migliore</th><th>Variazione</th><th>Test</th></tr></thead><tbody>${s.scores.map(r => `<tr><th scope="row">${r.id.slice(1)} · ${esc(moduleById(r.id).title)}</th><td>${r.target ? `${r.target.slice(1)} · ${MateProgress.isUnlocked(r.target) ? 'Sbloccato' : 'Da sbloccare'}` : s.finalPassed ? 'Verifica finale superata' : 'Verifica finale'}</td><td>${r.count}</td><td>${r.first === null ? '—' : r.first * 20 + '/100'}</td><td>${r.last === null ? '—' : r.last * 20 + '/100'}</td><td>${r.best === null ? '—' : r.best * 20 + '/100'}</td><td>${r.count < 2 ? '—' : (r.last - r.first > 0 ? '+' : '') + (r.last - r.first) * 20 + ' punti'}</td><td><button class="textbutton" data-test-module="${r.id}">${r.count ? 'Ripeti' : 'Inizia'}</button></td></tr>`).join('')}</tbody></table></div>${reviewHistory()}<h2>Porta con te i progressi</h2><p class="smallprint">Il salvataggio dipende dal browser e dal percorso del sito. Cambiando browser o dispositivo, spostando l’HTML o cancellando i dati del browser, importa una copia per recuperare progressi e sblocchi. Il file contiene il nome e le risposte scritte; conservalo come preferisci.</p><div class="choices"><button id="progress-export" class="primary">↓ Esporta progressi</button><button id="progress-import" class="secondary-button">Importa progressi</button><div class="choices"><button class="textbutton" id="choices-import">Importa le scelte salvate (JSON)</button><input id="choices-file" type="file" accept="application/json,.json" hidden></div><button id="progress-reset" class="textbutton">Cancella il profilo</button><input id="progress-file" type="file" accept="application/json,.json" hidden></div>${MateProgress.recovery ? '<button id="progress-recovery" class="secondary-button">Esporta i dati locali non leggibili</button>' : ''}<button id="profile-backup" class="textbutton">Esporta la copia precedente recuperabile</button><p id="profile-status" role="status"></p></section>`;
  }
  function supplements(id) {
    const questions = data.modules.find(m => m.id === id)?.supplements || [];
    if (!MateProgress.isUnlocked(id) || !questions.length) return '';
    return `<section class="supplemental-tests"><h3>Ripassi aggiuntivi dal materiale fornito</h3><p class="smallprint">Quesiti abbinati a questo argomento. Sono un ripasso aggiuntivo: lo sblocco dipende dal test sul capitolo precedente. Le soluzioni sono chiuse per lasciarti provare.</p>${questions.map(q => `<details class="supplemental-question"><summary><span class="exercise-content">${q.title}</span></summary><div class="exercise-workspace"><div class="exercise-task exercise-content">${q.statement}${q.options.map(o => `<div class="supplemental-option"><b>${o.id}.</b> ${o.html}</div>`).join('')}<details data-supplement-solution="${q.questionId}"><summary>Confronta con la soluzione</summary>${q.solution}</details></div><aside class="exercise-notepad"><label for="supp-note-${q.sourceId}">Appunti e calcoli</label><textarea id="supp-note-${q.sourceId}" data-supp-note="${q.sourceId}" rows="5" maxlength="20000">${esc(MateProgress.profile.supplementNotes[q.sourceId] || '')}</textarea></aside></div></details>`).join('')}</section>`;
  }

  function allReviews() {
    const attempts = [...MateProgress.profile.attempts, ...MateProgress.profile.optionalAttempts];
    const list = attempts.flatMap(a =>
      MateReview.suggestions(
        a,
        [...data.modules.flatMap(m => m.questions), ...BOOK.modules.flatMap(m => m.questions)],
        BOOK,
        state,
        MateProgress.unlocked(),
        MateProgress.profile.revisions,
        attempts
      )
    );
    const groups = new Map();
    for (const r of list) {
      if (!groups.has(r.key)) groups.set(r.key, { ...r, evidence: [] });
      const item = groups.get(r.key);
      item.questionIds = [...new Set([...item.questionIds, ...r.questionIds])];
      item.evidence.push({
        attemptId: r.attemptId,
        questionIds: r.questionIds,
        reviewState: r.reviewState,
        date: r.date,
        revisionDate: r.revisionDate,
        laterResponses: r.laterResponses,
      });
    }
    return [...groups.values()];
  }
  function evidenceView(r) {
    const date = s =>
      s ? new Date(s).toLocaleString(MateI18n.language === 'en' ? 'en-GB' : 'it-IT') : '—';
    const evidence = r.evidence || [r];
    return evidence
      .map(
        e =>
          `<p class="smallprint"><time datetime="${esc(e.date || '')}">${esc(date(e.date))}</time> · ${e.reviewState === 'declared' ? 'Revisione dichiarata' : 'Ripasso suggerito'}${e.revisionDate ? ' · <time datetime="' + esc(e.revisionDate) + '">' + esc(date(e.revisionDate)) + '</time>' : ''} · <span translate="no">${esc(e.questionIds.join(', '))}</span></p>${e.reviewState !== 'declared' ? `<button class="textbutton" data-declare-review="${esc(e.attemptId)}">Ho ripassato tutti gli errori di questo tentativo</button>` : ''}${e.laterResponses.map(x => `<p class="smallprint"><time datetime="${esc(x.date)}">${esc(date(x.date))}</time> · <span translate="no">${esc(x.questionId)}</span> · ${x.outcome === 'correct' ? 'Risposta successiva corretta' : 'Risposta successiva non corretta'}</p>`).join('')}`
      )
      .join('');
  }
  function reviewItems(items) {
    return items
      .map(
        (r, i) => `<li><b>${esc(r.label)}</b> · ${esc(fmt(r.variant))}${evidenceView(r)}
 ${r.status === 'available' ? `<button class="textbutton" data-review-module="${r.moduleId}" data-review-variant="${r.variant}" data-review-section="${r.sectionId}">Apri il richiamo nella versione scelta</button>` : `<p>${r.status === 'locked' ? 'Il contenuto è in un modulo ancora da sbloccare.' : r.status === 'excluded' ? 'Il modulo è escluso dal quaderno; puoi includerlo dalla scelta degli argomenti.' : 'Il riferimento a questa versione non è disponibile.'}</p>`}
 ${r.laterResponses.length ? '<p class="smallprint">Sono registrate risposte successive allo stesso quesito: evidenze locali, non una certificazione su problemi diversi.</p>' : ''}</li>`
      )
      .join('');
  }
  function optionalReview(q) {
    const a = MateProgress.profile.optionalAttempts
      .filter(a => a.questionEvidence[0].questionId === q.questionId)
      .at(-1);
    if (!a) return '';
    const list = MateReview.suggestions(
      a,
      [q],
      BOOK,
      state,
      MateProgress.unlocked(),
      MateProgress.profile.revisions,
      MateProgress.profile.optionalAttempts
    );
    return '<ul>' + reviewItems(list) + '</ul>';
  }
  function reviewView(attempt) {
    const items = MateReview.suggestions(
      attempt,
      data.modules.flatMap(m => m.questions),
      BOOK,
      state,
      MateProgress.unlocked(),
      MateProgress.profile.revisions,
      MateProgress.profile.attempts
    );
    return items.length
      ? `<section class="targeted-review"><h2>Ripasso suggerito</h2><p>Rivedi i contenuti collegati alle risposte non corrette. Una risposta errata, da sola, non identifica il procedimento seguito.</p><ul>${reviewItems(items)}</ul></section>`
      : '';
  }
  function reviewHistory() {
    const items = allReviews();
    return items.length
      ? `<section class="targeted-review"><h2>Indicazioni di ripasso nel tempo</h2><ul>${reviewItems(items)}</ul><p class="smallprint">Le revisioni dichiarate e le risposte successive sono conservate nello storico del profilo, con date separate.</p></section>`
      : '';
  }
  function bind() {
    $$('[data-declare-review]').forEach(
      b =>
        (b.onclick = () => {
          const a = [
            ...MateProgress.profile.attempts,
            ...MateProgress.profile.optionalAttempts,
          ].find(a => a.attemptId === b.dataset.declareReview);
          MateProgress.review(a);
          render();
        })
    );
    $$('[data-optional-solution]').forEach(el => {
      const q = BOOK.modules
        .flatMap(m => m.questions)
        .find(q => q.questionId === el.dataset.optionalSolution);
      const a = MateProgress.profile.optionalAttempts
        .filter(a => a.questionEvidence[0].questionId === q.questionId)
        .at(-1);
      MateProgress.solutionShown(a, q);
    });
    $$('[data-supplement-solution]').forEach(el => {
      el.ontoggle = () => {
        if (el.open)
          MateProgress.solutionShown(
            null,
            data.modules
              .flatMap(m => m.supplements)
              .find(q => q.questionId === el.dataset.supplementSolution)
          );
      };
    });

    $$('[data-review-module]').forEach(
      b =>
        (b.onclick = () =>
          openMaterial(b.dataset.reviewModule, b.dataset.reviewVariant, b.dataset.reviewSection))
    );
    if (result)
      $$('[data-test-solution]').forEach(el => {
        const question = data.modules
          .find(m => m.id === selected)
          .questions.find(q => q.questionId === el.dataset.testSolution);
        const shown = () => {
          if (el.open) MateProgress.solutionShown(result, question);
        };
        el.ontoggle = shown;
        shown();
      });

    $$('[data-supp-note]').forEach(
      input =>
        (input.oninput = () => MateProgress.supplementNote(input.dataset.suppNote, input.value))
    );
    $$('[data-unlock]').forEach(b => (b.onclick = () => open(b.dataset.unlock)));
    $$('[data-test-module]').forEach(b => (b.onclick = () => openTest(b.dataset.testModule)));
    if ($('#retry-test'))
      $('#retry-test').onclick = () => {
        result = null;
        render();
        window.scrollTo(0, 0);
      };
    if ($('#confirm-test-review'))
      $('#confirm-test-review').onclick = () => {
        MateProgress.review(result);
        render();
        window.scrollTo(0, 0);
      };
    const form = $('#unlock-form');
    if (form) {
      const m = data.modules.find(m => m.id === selected);
      const draft = MateProgress.profile.drafts[selected] || emptyDraft(m);
      $$('[data-test-index]').forEach(input => {
        const update = () => {
          draft.answers[+input.dataset.testIndex] = input.value;
          MateProgress.draft(selected, draft);
        };
        input.type === 'radio' ? (input.onchange = update) : (input.oninput = update);
      });
      $$('[data-test-note]').forEach(
        input =>
          (input.oninput = () => {
            draft.notes[+input.dataset.testNote] = input.value;
            MateProgress.draft(selected, draft);
          })
      );
      form.onsubmit = e => {
        e.preventDefault();
        const invalid = m.questions.findIndex((q, i) => !MateAnswers.valid(q, draft.answers[i]));
        if (invalid !== -1) {
          $('#test-validation').textContent =
            `Controlla la risposta alla domanda ${invalid + 1}: inserisci un numero valido o seleziona un’opzione.`;
          return;
        }
        result = MateProgress.attempt(selected, draft.answers, draft.notes, data.modules);
        render();
        window.scrollTo(0, 0);
      };
    }
    if ($('#profile-form')) {
      $('#profile-backup').onclick = () => {
        const old = MateProgress.previous();
        if (old)
          save(new Blob([old], { type: 'application/json' }), 'matematica-profilo-precedente.json');
        else toast('Nessuna copia precedente disponibile.');
      };
      if ($('#progress-recovery'))
        $('#progress-recovery').onclick = () =>
          save(
            new Blob([MateProgress.recovery], { type: 'application/json' }),
            'matematica-progressi-recupero.json'
          );
      $('#profile-form').onsubmit = e => {
        e.preventDefault();
        const saved = MateProgress.name($('#student-name').value);
        refreshSummary();
        $('#profile-status').textContent = MateI18n.t(
          saved
            ? 'Nome salvato.'
            : 'Nome aggiornato solo in memoria. Esporta i progressi prima di chiudere.'
        );
      };
      $('#progress-export').onclick = () =>
        save(
          new Blob([MateProgress.export()], { type: 'application/json' }),
          'matematica-progressi.json'
        );
      $('#progress-import').onclick = () => $('#progress-file').click();
      $('#progress-file').onchange = async e => {
        const f = e.target.files[0];
        e.target.value = '';
        if (!f) return;
        try {
          if (f.size > 8 * 1024 * 1024) throw new Error('La copia supera il limite di 8 MB.');
          const raw = JSON.parse(await f.text());
          MateProgress.validate(raw);
          modal(
            'Importa i progressi',
            `<p>Vuoi sostituire il profilo attuale con <b data-user-content>${esc(raw.name)}</b>? Puoi prima esportare il profilo attuale per conservarlo.</p><div class="choices"><button id="backup-before-import" class="secondary-button">Esporta il profilo attuale</button><button id="confirm-progress-import" class="primary">Sostituisci il profilo</button></div><p id="import-status" role="alert"></p>`
          );
          $('#backup-before-import').onclick = () =>
            save(
              new Blob([MateProgress.export()], { type: 'application/json' }),
              'matematica-progressi-precedenti.json'
            );
          $('#confirm-progress-import').onclick = () => {
            try {
              MateProgress.import(raw, data.modules);
              state = {
                ...initial(),
                ...MateProgress.profile.preferences,
                ...MateProgress.profile.selections,
              };
              MatePractice.restore();
              selected = null;
              result = null;
              closeModal();
              render();
              toast('Progressi importati.');
            } catch (error) {
              $('#import-status').textContent = MateI18n.t(error.message);
            }
          };
        } catch (error) {
          $('#profile-status').textContent = 'Importazione non riuscita. ' + error.message;
        }
      };
      $('#progress-reset').onclick = () => {
        modal(
          'Cancella il profilo',
          `<p>Verranno cancellati esercizi svolti, risultati, risposte e sblocchi salvati in questo browser. Solo il modulo 1 resterà disponibile. Esporta prima una copia se vuoi conservarli.</p><button class="primary" id="confirm-progress-reset">Cancella definitivamente questo profilo</button>`
        );
        $('#confirm-progress-reset').onclick = () => {
          MateProgress.reset();
          state = initial();
          MatePractice.reset();
          selected = null;
          result = null;
          closeModal();
          render();
          toast('Profilo cancellato.');
        };
      };
    }
  }
  return {
    summary,
    refreshSummary,
    lockCard,
    open,
    openTest,
    testView,
    dashboard,
    bind,
    lockIcon,
    supplements,
    allReviews,
    optionalReview,
  };
})();
