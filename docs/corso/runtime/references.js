(function (root) {
  'use strict';
  const sources = [
    [
      'Catrambone, R.',
      '1998',
      'The subgoal learning model: Creating better examples so that students can solve novel problems.',
      'Journal of Experimental Psychology: General, 127(4), 355–376',
      '10.1037/0096-3445.127.4.355',
      'Sotto-obiettivi negli esempi.',
      'Subgoals in worked examples.',
    ],
    [
      'Atkinson, R. K., Renkl, A., & Merrill, M. M.',
      '2003',
      'Transitioning from studying examples to solving problems: Effects of self-explanation prompts and fading worked-out steps.',
      'Journal of Educational Psychology, 95(4), 774–783',
      '10.1037/0022-0663.95.4.774',
      'Auto-spiegazione e riduzione degli aiuti.',
      'Self-explanation and fading support.',
    ],
    [
      'Renkl, A., Atkinson, R. K., & Große, C. S.',
      '2004',
      'How fading worked solution steps works – A cognitive load perspective.',
      'Instructional Science, 32(1–2), 59–82',
      '10.1023/B:TRUC.0000021815.74806.f6',
      'Passaggio graduale alla risoluzione autonoma.',
      'Gradual transition to independent problem solving.',
    ],
    [
      'Rittle-Johnson, B., & Star, J. R.',
      '2007',
      'Does comparing solution methods facilitate conceptual and procedural knowledge? An experimental study on learning to solve equations.',
      'Journal of Educational Psychology, 99(3), 561–574',
      '10.1037/0022-0663.99.3.561',
      'Confronto guidato fra metodi.',
      'Guided comparison of methods.',
    ],
    [
      'Rittle-Johnson, B., Star, J. R., & Durkin, K.',
      '2009',
      'The importance of prior knowledge when comparing examples: Influences on conceptual and procedural knowledge of equation solving.',
      'Journal of Educational Psychology, 101(4), 836–852',
      '10.1037/a0016026',
      'Ruolo delle conoscenze pregresse nei confronti.',
      'Prior knowledge in comparisons.',
    ],
    [
      'Loibl, K., Tillema, M., Rummel, N., & van Gog, T.',
      '2020',
      'The effect of contrasting cases during problem solving prior to and after instruction.',
      'Instructional Science, 48, 115–136',
      '10.1007/s11251-020-09504-7',
      'Limiti dei casi contrastivi e dell’istruzione posticipata.',
      'Limits of contrasting cases and delayed instruction.',
    ],
    [
      'Pashler, H., McDaniel, M., Rohrer, D., & Bjork, R.',
      '2008',
      'Learning styles: Concepts and evidence.',
      'Psychological Science in the Public Interest, 9(3), 105–119',
      '10.1111/j.1539-6053.2009.01038.x',
      'Preferenze distinte dalla diagnosi di stili. Anno del fascicolo 2008; pubblicazione online 2009.',
      'Preferences are distinct from learning-style diagnoses. Issue year 2008; online publication 2009.',
    ],
    [
      'Kalyuga, S., & Sweller, J.',
      '2005',
      'Rapid dynamic assessment of expertise to improve the efficiency of adaptive e-learning.',
      'Educational Technology Research and Development, 53(3), 83–93',
      '10.1007/BF02504800',
      'Adattamento basato su conoscenze pertinenti.',
      'Adaptation based on relevant knowledge.',
    ],
    [
      'Salden, R. J. C. M., Aleven, V. A. W. M. M., Renkl, A., & Schwonke, R.',
      '2009',
      'Worked examples and tutored problem solving: Redundant or synergistic forms of support?',
      'Topics in Cognitive Science, 1(1), 203–213',
      '10.1111/j.1756-8765.2008.01011.x',
      'Integrazione fra esempi e risoluzione assistita.',
      'Combining examples and tutored problem solving.',
    ],
    [
      'Salden, R. J. C. M., Aleven, V., Schwonke, R., & Renkl, A.',
      '2010',
      'The expertise reversal effect and worked examples in tutored problem solving.',
      'Instructional Science, 38(3), 289–307',
      '10.1007/s11251-009-9107-8',
      'Riduzione degli aiuti legata alla comprensione; online 2009, fascicolo 2010.',
      'Fading support according to understanding; online 2009, issue 2010.',
    ],
    [
      'Shute, V. J.',
      '2008',
      'Focus on formative feedback.',
      'Review of Educational Research, 78(1), 153–189',
      '10.3102/0034654307313795',
      'Feedback specifico e gestibile; suggerimenti che orientano senza presentare esplicitamente la risposta.',
      'Specific, manageable feedback; hints that guide without explicitly presenting the answer.',
    ],
    [
      'Koedinger, K. R., & Aleven, V.',
      '2007',
      'Exploring the assistance dilemma in experiments with Cognitive Tutors.',
      'Educational Psychology Review, 19, 239–264',
      '10.1007/s10648-007-9049-0',
      'Equilibrio fra aiuto e lavoro autonomo: il dosaggio ottimale rimane un problema aperto, non una regola universale.',
      'Balancing assistance and independent work: the optimal level remains an open problem, not a universal rule.',
    ],
  ];
  const cite = (...ids) =>
    ids.map(id => '<a href="#science-ref-' + id + '">[' + id + ']</a>').join(' ');
  const it = () =>
    '<section><h3>1. Algoritmo e personalizzazione</h3><p>La preferenza sceglie la presentazione: scelta del modulo, poi preferenza generale, poi proposta editoriale. I quiz regolano l’accesso e suggeriscono contenuti da ripassare; non assegnano automaticamente A o B. Il base è una scelta distinta, non un indicatore di preparazione.</p><p><b>Scelte del sito da valutare:</b> A come proposta iniziale uniforme; sblocco con 4/5 o 5/5, oppure 3/5 e revisione dichiarata. Queste soglie operative non sono scientificamente validate come misure di padronanza. Test fuori sequenza e sblocchi non attestano lo studio dei capitoli precedenti.</p><p><b>Risultati documentati:</b> Pashler e colleghi non trovano basi adeguate per l’uso generalizzato dell’abbinamento fra insegnamento e presunti stili di apprendimento. Preferire una presentazione non dimostra che sia la più efficace per quella persona. ' +
    cite(7) +
    '</p><p>Studi sull’adattamento delle spiegazioni e degli esempi a conoscenze misurate riportano benefici in specifici ambienti di algebra e tutoring. Non validano una scelta automatica fra questi master sulla base dei quiz del sito. ' +
    cite(8, 9, 10) +
    '</p><p><b>Principio di progettazione:</b> fornire feedback circoscritto, risposta corretta, spiegazione e un richiamo pertinente, come orienta la revisione di Shute. Le associazioni fra quesiti e materiali sono decisioni editoriali del progetto da verificare, non diagnosi generali. ' +
    cite(11) +
    '</p></section>' +
    '<section><h3>2. Master A — Dalla regola all’applicazione</h3><p>Il percorso esplicita obiettivo, condizioni e regola, organizza il ragionamento per sotto-obiettivi, propone esempi svolti e domande di auto-spiegazione, poi esercizi con aiuti progressivamente ridotti.</p><p><b>Risultati documentati:</b> negli esperimenti di Catrambone le etichette dei sotto-obiettivi aiutano a riconoscere la funzione dei passaggi e affrontare problemi nuovi. Gli studi di Atkinson, Renkl e colleghi esaminano auto-spiegazione e graduale rimozione dei passaggi risolti nel passaggio agli esercizi. ' +
    cite(1, 2, 3) +
    '</p><p><b>Principio di progettazione:</b> rendere visibile lo scopo dei passaggi e sostenere il passaggio all’autonomia. Applicarlo alle dimostrazioni e ai materiali di questo corso è una scelta progettuale: questi studi non hanno valutato il Master A e non ne dimostrano una superiorità generale.</p></section>' +
    '<section><h3>3. Master B — Dai casi alla regola</h3><p>Il percorso propone un confronto guidato fra casi o metodi, fa osservare le differenze rilevanti, poi passa alla formalizzazione e alle attività. Gli esempi aiutano a formulare e capire una regola, ma non sostituiscono le dimostrazioni.</p><p><b>Risultati documentati:</b> nel lavoro sulle equazioni di Rittle-Johnson e Star il confronto fra metodi favorisce conoscenza procedurale e flessibilità; i guadagni concettuali sono comparabili. Lo studio successivo mostra che conta anche la conoscenza pregressa. ' +
    cite(4, 5) +
    '</p><p>Loibl e colleghi non trovano un beneficio dei casi contrastivi sui risultati finali nel loro esperimento; l’istruzione iniziale favorisce la fluidità procedurale. Anticipare un confronto non basta quindi a realizzare un percorso di “productive failure”. ' +
    cite(6) +
    '</p><p><b>Principio di progettazione:</b> scegliere confronti comprensibili, richiamare i prerequisiti e accompagnare l’osservazione con una spiegazione. La sequenza del Master B resta una scelta del progetto da valutare empiricamente; nessuno dei due master è presentato come universalmente migliore.</p></section>';
  const en = () =>
    '<section><h3>1. Algorithm and personalisation</h3><p>Presentation follows the module choice, then the general preference, then the editorial proposal. Quizzes govern access and suggest specific review content; they never automatically assign A or B. Original notes are a separate choice, not a sign of greater knowledge.</p><p><b>Site choices awaiting evaluation:</b> A as a uniform initial proposal; access with 4/5 or 5/5, or 3/5 and a declared review. These operational thresholds are not scientifically validated mastery measures. Out-of-order tests and unlocks do not establish knowledge of earlier chapters.</p><p><b>Documented findings:</b> Pashler and colleagues found insufficient evidence for generally matching teaching to supposed learning styles. A presentation preference does not establish its effectiveness for that person. ' +
    cite(7) +
    '</p><p>Studies adapting explanations and examples to assessed knowledge report benefits in particular algebra and tutoring settings. They do not validate selecting these masters using this site’s quizzes. ' +
    cite(8, 9, 10) +
    '</p><p><b>Design principle:</b> give specific feedback, a correct answer, an explanation and a relevant review reference, informed by Shute’s review. Question-to-material mappings are project decisions to evaluate, not general diagnoses. ' +
    cite(11) +
    '</p></section>' +
    '<section><h3>2. Master A — From the rule to application</h3><p>The sequence states the objective, conditions and rule, organises reasoning into subgoals, offers worked examples and self-explanation prompts, then gradually reduces help.</p><p><b>Documented findings:</b> Catrambone’s experiments support labelling subgoals to identify the purpose of steps and tackle new problems. Atkinson, Renkl and colleagues investigate self-explanation and fading worked steps during the transition to problem solving. ' +
    cite(1, 2, 3) +
    '</p><p><b>Design principle:</b> make the purpose of steps explicit and support independence. Applying these ideas to this course’s proofs and materials is a project decision. These studies did not evaluate Master A or establish its general superiority.</p></section>' +
    '<section><h3>3. Master B — From cases to the rule</h3><p>The sequence guides comparison of cases or methods, highlights relevant differences, and then introduces formalisation and activities. Examples help understand a rule but do not replace proofs.</p><p><b>Documented findings:</b> Rittle-Johnson and Star found benefits for procedural knowledge and flexibility when comparing equation-solving methods, with comparable conceptual gains. Their later study highlights the role of prior knowledge. ' +
    cite(4, 5) +
    '</p><p>Loibl and colleagues found no final-outcome benefit from contrasting cases in their experiment; instruction first supported procedural fluency. Simply putting a comparison first does not implement “productive failure”. ' +
    cite(6) +
    '</p><p><b>Design principle:</b> use accessible comparisons, recall prerequisites and explain observations. This particular sequence needs empirical evaluation; neither master is presented as universally better.</p></section>';
  function practiceHints(english) {
    return english
      ? '<section><h3>4. Hints in free practice</h3><p>Each question offers one optional hint before the worked solution. It points to a relevant subgoal, condition or check and leaves the calculation or argument to you. Try a step of your own before opening the solution.</p><p><b>Research basis:</b> Shute reviews specific, manageable guidance that does not explicitly disclose the answer. Koedinger and Aleven describe the assistance dilemma: too much or too little help can undermine learning; the balance depends on the task and prior knowledge. ' +
          cite(11, 12) +
          '</p><p><b>Project choice:</b> the 100 bilingual hints are authored for their individual questions, not generated from your notes or diagnosed errors. Their effectiveness and an optimal assistance level have not been established for this exercise bank. Opening a hint does not mark a question as completed, change scores or unlock modules.</p></section>'
      : '<section><h3>4. Suggerimenti negli esercizi liberi</h3><p>Ogni domanda offre un suggerimento facoltativo prima della soluzione svolta. Indica un sotto-obiettivo, una condizione o un controllo pertinente e lascia a te il calcolo o l’argomentazione. Prova un tuo passaggio prima di aprire la soluzione.</p><p><b>Base scientifica:</b> Shute esamina indicazioni specifiche e gestibili che non presentano esplicitamente la risposta. Koedinger e Aleven descrivono il dilemma dell’assistenza: troppo o troppo poco aiuto può ostacolare l’apprendimento; l’equilibrio dipende dal compito e dalle conoscenze pregresse. ' +
          cite(11, 12) +
          '</p><p><b>Scelta del progetto:</b> i 100 suggerimenti bilingui sono scritti per le singole domande, non generati dai tuoi appunti o da una diagnosi degli errori. La loro efficacia e un dosaggio ottimale non sono stati accertati per questo eserciziario. Aprire un suggerimento non segna l’esercizio come svolto, non cambia punteggi e non sblocca moduli.</p></section>';
  }
  function html(language = 'it') {
    const english = language === 'en';
    return (
      '<div class="scientific-content" translate="no" lang="' +
      (english ? 'en' : 'it') +
      '"><p>' +
      (english
        ? 'This section is available offline. Publication links need Internet access.'
        : 'Questa sezione è consultabile offline. I collegamenti alle pubblicazioni richiedono Internet.') +
      '</p>' +
      (english ? en() : it()) +
      practiceHints(english) +
      '<section><h3>5. ' +
      (english ? 'Bibliography' : 'Bibliografia') +
      '</h3><ol>' +
      sources
        .map(
          (s, i) =>
            '<li id="science-ref-' +
            (i + 1) +
            '" tabindex="-1"><p>' +
            s[0] +
            ' (' +
            s[1] +
            '). ' +
            s[2] +
            ' <i>' +
            s[3] +
            '</i>. <a target="_blank" rel="noopener noreferrer" href="https://doi.org/' +
            s[4] +
            '">DOI: ' +
            s[4] +
            '</a></p><p>' +
            s[english ? 6 : 5] +
            '</p></li>'
        )
        .join('') +
      '</ol></section></div>'
    );
  }
  root.MateReferences = { sources, html };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MateReferences;
})(typeof globalThis !== 'undefined' ? globalThis : this);
