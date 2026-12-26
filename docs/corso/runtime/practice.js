const MatePractice = (() => {
  const data = JSON.parse(document.getElementById('exercises-data').textContent);
  document.getElementById('exercises-data').remove();
  const initial = () => ({
    mode: 'chapter',
    chapter: 'm01',
    count: 10,
    ids: [],
    notes: {},
    completed: new Set(),
    hinted: new Set(),
    revealed: new Set(),
  });
  let session = initial();
  function restore() {
    const p = MateProgress.profile.practice;
    session = p
      ? {
          ...initial(),
          ...p,
          notes: { ...p.notes },
          completed: new Set(Object.keys(MateProgress.profile.completed)),
          hinted: new Set(p.hinted || []),
          revealed: new Set(p.revealed),
        }
      : initial();
  }
  function persist() {
    MateProgress.savePractice({
      ...session,
      completed: undefined,
      hinted: [...session.hinted],
      revealed: [...session.revealed],
    });
  }
  restore();
  const byId = new Map(data.exercises.map(e => [e.id, e]));
  function hintView(exercise) {
    const language = MateI18n.language === 'en' ? 'en' : 'it';
    const summary = language === 'en' ? 'Show / hide a hint' : 'Mostra / nascondi un suggerimento';
    return `<details class="practice-hint" data-practice-hint="${exercise.id}" translate="no" lang="${language}" ${session.hinted.has(exercise.id) ? 'open' : ''}><summary id="hint-toggle-${exercise.id}">${summary}</summary><div class="exercise-content">${exercise.hint[language]}</div></details>`;
  }
  function solutionView(exercise) {
    if (!exercise.solutionEn) return exercise.solution;
    const language = MateI18n.language === 'en' ? 'en' : 'it';
    return `<div translate="no" lang="${language}">${language === 'en' ? exercise.solutionEn : exercise.solution}</div>`;
  }
  function studyGuide(language) {
    const it = `<summary>Come scegliere il livello di aiuto</summary><p>Se un argomento è nuovo, studia un esempio nel quaderno e prova un esercizio dello stesso capitolo. Scrivi i passaggi prima di aprire il suggerimento; confronta la soluzione solo dopo il tuo tentativo.</p><p>Per consolidare, motiva le scelte e controlla le ipotesi dei teoremi. Se il compito è troppo semplice, spiega perché le alternative sono errate oppure modifica un dato e risolvi di nuovo. Dopo una pausa, riprova senza guardare lo svolgimento; quando hai studiato più capitoli, usa gli esercizi casuali per alternarli.</p><p>La numerazione non indica una difficoltà crescente. I quesiti comprendono applicazioni dirette, problemi con più passaggi e richiami teorici: la difficoltà dipende anche dai prerequisiti. Cinque esercizi per capitolo non esauriscono la preparazione d'esame. A, B e Base sono modi di presentare i materiali, non livelli di abilità.</p>`;
    const en = `<summary>How to choose the amount of support</summary><p>If a topic is new, study a worked example in your workbook and try an exercise from that chapter. Write your steps before opening a hint; compare the solution only after making your own attempt.</p><p>To consolidate learning, justify your choices and check theorem assumptions. If the task is too simple, explain why the alternatives are wrong or change a value and solve it again. After a break, try again without looking at the solution; once you have studied several chapters, use random practice to mix them.</p><p>Numbering does not indicate increasing difficulty. Questions include direct applications, multi-step problems and theoretical recall: difficulty also depends on prior knowledge. Five exercises per chapter do not cover all exam preparation. A, B and Base are presentations of the materials, not ability levels.</p>`;
    return `<details class="exercise-content practice-study-guide" translate="no" lang="${language}">${language === 'en' ? en : it}</details>`;
  }
  function sample(pool, count, random = Math.random) {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count);
  }
  function view() {
    const chapters = data.chapters.filter(chapter => MateProgress.isUnlocked(chapter.id));
    const poolSize = data.exercises.filter(exercise =>
      MateProgress.isUnlocked(exercise.chapter)
    ).length;
    if (!chapters.some(chapter => chapter.id === session.chapter)) session.chapter = chapters[0].id;
    session.ids = session.ids.filter(
      id => byId.has(id) && MateProgress.isUnlocked(byId.get(id).chapter)
    );
    session.count = Math.max(1, Math.min(Number(session.count) || 10, poolSize));
    const done = session.ids.filter(id => session.completed.has(id)).length;
    const language = MateI18n.language === 'en' ? 'en' : 'it';
    const hintIntro =
      language === 'en'
        ? 'If you get stuck, open a hint before the solution: it suggests a next step while leaving the work to you.'
        : 'Se ti blocchi, apri un suggerimento prima della soluzione: indica un prossimo passo e lascia a te lo svolgimento.';
    return `<section aria-labelledby="practice-title"><p class="eyebrow">PREPARATI ALL’ESAME</p><h1 id="practice-title">Esercizi liberi.</h1><p>100 esercizi svolti, allineati ai 20 capitoli del sito. Prova a risolverli, poi confronta i tuoi passaggi con la soluzione.</p>
   <p class="smallprint" translate="no" lang="${language}">${hintIntro}</p>
   ${studyGuide(language)}
   <form id="practice-form" class="practice-settings"><fieldset><legend>Come vuoi allenarti?</legend><label><input type="radio" name="practice-mode" value="chapter" ${session.mode === 'chapter' ? 'checked' : ''}> Un capitolo alla volta</label><label><input type="radio" name="practice-mode" value="random" ${session.mode === 'random' ? 'checked' : ''}> Esercizi casuali dai capitoli sbloccati</label></fieldset>
   <div id="practice-chapter-options" ${session.mode === 'random' ? 'hidden' : ''}><label for="practice-chapter">Scegli il capitolo</label><select id="practice-chapter">${chapters.map(c => `<option value="${c.id}" ${session.chapter === c.id ? 'selected' : ''}>${c.id.slice(1)} · ${esc(c.title)} (5 esercizi)</option>`).join('')}</select></div>
   <div id="practice-random-options" ${session.mode === 'chapter' ? 'hidden' : ''}><label for="practice-count">Quanti esercizi? (da 1 a ${poolSize})</label><input id="practice-count" type="number" min="1" max="${poolSize}" step="1" required value="${session.count}" ${session.mode === 'chapter' ? 'disabled' : ''}><p class="smallprint">Estrazione senza ripetizioni, soltanto dai moduli sbloccati.</p></div>
   <button class="primary" type="submit">${session.ids.length ? 'Avvia un nuovo allenamento' : 'Inizia l’allenamento'}</button><p class="smallprint">Allenamento e appunti si salvano nel profilo locale. Un nuovo allenamento sostituisce gli appunti attuali; il conteggio degli esercizi svolti resta nei tuoi progressi. Gli esercizi liberi non sbloccano i moduli.</p></form>
   <div id="practice-session">${
     session.ids.length
       ? `<div class="practice-progress" role="status"><b id="practice-progress">${done} di ${session.ids.length} esercizi segnati come svolti</b><p class="smallprint">Segnali tu gli esercizi svolti: le risposte non vengono corrette automaticamente.</p></div>${session.ids
           .map((id, index) => {
             const e = byId.get(id),
               c = data.chapters.find(c => c.id === e.chapter);
             return `<article class="paper practice-exercise" aria-labelledby="exercise-${id}"><p class="eyebrow">DOMANDA ${index + 1} DI ${session.ids.length} · CAPITOLO ${e.chapter.slice(1)}</p><p class="smallprint">${esc(c.title)} · ${{ choice: 'Scelta multipla', numeric: 'Risposta numerica', recall: 'Richiamo e autoverifica' }[e.kind]}</p><h2 id="exercise-${id}">Esercizio ${id} · ${esc(e.title)}</h2><div class="exercise-workspace"><div class="exercise-task exercise-content">${e.statement}</div><aside class="exercise-notepad"><label class="practice-note-label" for="notes-${id}">${e.kind === 'recall' ? 'La tua enunciazione, con ipotesi e conclusione' : 'Il tuo svolgimento o i tuoi appunti'}</label><textarea id="notes-${id}" data-practice-note="${id}" rows="4" maxlength="20000" placeholder="Scrivi qui i passaggi, oppure lavora sul tuo quaderno…">${esc(session.notes[id] || '')}</textarea></aside></div><label class="practice-done"><input type="checkbox" data-practice-done="${id}" ${session.completed.has(id) ? 'checked' : ''}> Segna come svolto</label>${hintView(e)}<details data-practice-solution="${id}" ${session.revealed.has(id) ? 'open' : ''}><summary>Mostra / nascondi la soluzione passo passo</summary><div class="exercise-content">${solutionView(e)}</div>${e.verification ? `<details class="exercise-verification"><summary>Verifica fornita nell’eserciziario</summary>${e.verification}</details>` : ''}</details></article>`;
           })
           .join('')}`
       : '<p class="notice">Scegli una modalità e inizia: le soluzioni saranno chiuse per lasciarti provare.</p>'
   }</div></section>`;
  }
  function bind() {
    if (!document.getElementById('practice-form')) return;
    document.querySelectorAll('[name="practice-mode"]').forEach(
      input =>
        (input.onchange = () => {
          session.mode = input.value;
          persist();
          document.getElementById('practice-chapter-options').hidden = session.mode === 'random';
          document.getElementById('practice-random-options').hidden = session.mode === 'chapter';
          document.getElementById('practice-count').disabled = session.mode === 'chapter';
        })
    );
    document.getElementById('practice-chapter').onchange = e => {
      session.chapter = e.target.value;
      persist();
    };
    document.getElementById('practice-count').oninput = e => {
      session.count = e.target.value;
      persist();
    };
    document.getElementById('practice-form').onsubmit = e => {
      e.preventDefault();
      const pool =
        session.mode === 'chapter'
          ? data.exercises.filter(
              e => e.chapter === session.chapter && MateProgress.isUnlocked(e.chapter)
            )
          : data.exercises.filter(e => MateProgress.isUnlocked(e.chapter));
      const count = session.mode === 'chapter' ? pool.length : Number(session.count);
      if (!Number.isInteger(count) || count < 1 || count > pool.length) return;
      if (
        Object.values(session.notes).some(note => note.trim()) &&
        !window.confirm(
          MateI18n.language === 'en'
            ? 'Start a new practice session? This will replace the notes in your current session. Export your progress first if you want to keep them. Cancel to return to your notes.'
            : 'Avviare un nuovo allenamento? Gli appunti della sessione attuale verranno sostituiti. Esporta prima i progressi se vuoi conservarli. Annulla per tornare agli appunti.'
        )
      )
        return;
      session.ids = (session.mode === 'chapter' ? pool : sample(pool, count)).map(e => e.id);
      session.notes = {};
      session.completed = new Set(Object.keys(MateProgress.profile.completed));
      session.hinted.clear();
      session.revealed.clear();
      persist();
      render();
      const firstExercise = document.querySelector('.practice-exercise h2');
      if (firstExercise) {
        firstExercise.tabIndex = -1;
        firstExercise.focus();
        firstExercise.scrollIntoView({ block: 'start' });
      }
    };
    document.querySelectorAll('[data-practice-note]').forEach(
      input =>
        (input.oninput = () => {
          session.notes[input.dataset.practiceNote] = input.value;
          persist();
        })
    );
    document.querySelectorAll('[data-practice-done]').forEach(
      input =>
        (input.onchange = () => {
          input.checked
            ? session.completed.add(input.dataset.practiceDone)
            : session.completed.delete(input.dataset.practiceDone);
          MateProgress.complete(input.dataset.practiceDone, input.checked);
          persist();
          MateLearning.refreshSummary();
          document.getElementById('practice-progress').textContent =
            `${session.ids.filter(id => session.completed.has(id)).length} di ${session.ids.length} esercizi segnati come svolti`;
        })
    );
    document.querySelectorAll('[data-practice-solution]').forEach(
      details =>
        (details.ontoggle = () => {
          if (!details.isConnected) return;
          details.open
            ? session.revealed.add(details.dataset.practiceSolution)
            : session.revealed.delete(details.dataset.practiceSolution);
          persist();
        })
    );
    document.querySelectorAll('[data-practice-hint]').forEach(
      details =>
        (details.ontoggle = () => {
          if (!details.isConnected) return;
          details.open
            ? session.hinted.add(details.dataset.practiceHint)
            : session.hinted.delete(details.dataset.practiceHint);
          persist();
        })
    );
  }
  return {
    view,
    bind,
    sample,
    restore,
    reset() {
      session = initial();
      persist();
    },
  };
})();
