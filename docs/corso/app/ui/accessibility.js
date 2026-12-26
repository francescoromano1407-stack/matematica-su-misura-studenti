/* Accessible interactions shared by every modular view. No profile data is stored here. */
const MateAccessibility = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  let opener = null,
    initialized = false;
  const english = () => MateI18n.language === 'en';
  const text = (it, en) => (english() ? en : it);
  const sources = [
    ['WCAG 2.2 — W3C', 'https://www.w3.org/TR/WCAG22/'],
    [
      'WCAG 3 — stato della bozza / draft status',
      'https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/',
    ],
    [
      'EN 301 549 V4.1.1 — AccessibleEU, settembre / September 2026',
      'https://accessible-eu-centre.ec.europa.eu/content-corner/news/european-accessibility-standard-en-301-549-has-been-updated-2026-09-07_en',
    ],
    [
      'EN 301 549 — Commissione europea / European Commission',
      'https://digital-strategy.ec.europa.eu/en/policies/web-accessibility-directive-standards-and-harmonisation',
    ],
    ['Direttiva / Directive (EU) 2016/2102', 'https://eur-lex.europa.eu/eli/dir/2016/2102/oj'],
    [
      'Legge 4/2004 — Normattiva',
      'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2004-01-09;4',
    ],
    ['Direttiva / Directive (EU) 2019/882 — EAA', 'https://eur-lex.europa.eu/eli/dir/2019/882/oj'],
    [
      'D.Lgs. 82/2022 — Normattiva',
      'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82',
    ],
    [
      'AgID — linee guida servizi / service guidelines 2026',
      'https://www.agid.gov.it/it/notizie/european-accessibility-act-eaa-pubblicate-le-linee-guida-agid-sullaccessibilita-dei-servizi',
    ],
    [
      'Determinazione AgID 38/2026 — Gazzetta Ufficiale',
      'https://www.gazzettaufficiale.it/eli/id/2026/03/24/26A01427/SG',
    ],
    ['WCAG-EM 2.0 — W3C', 'https://www.w3.org/TR/wcag-em-2/'],
    [
      'Presentazione visiva / Visual presentation — W3C',
      'https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html',
    ],
    [
      'PDF strutturati / Tagged PDF — LaTeX Project',
      'https://tagging-project.latex-project.org/documentation/usage-instructions',
    ],
  ];
  function guide() {
    const it = `<p>Questa guida descrive l'obiettivo di accessibilità e i limiti conosciuti della nuova versione modulare. È disponibile anche senza connessione; i collegamenti alle fonti richiedono Internet. Ricognizione: 27 ottobre 2026.</p>
   <h3>Usare il sito</h3><ul><li>Premi Tab e Maiusc+Tab per raggiungere i comandi, Invio o Spazio per attivarli. Il primo collegamento porta al contenuto principale.</li><li>Le finestre si chiudono con Esc. Il focus ritorna al comando di apertura. Il menu e questa guida restano raggiungibili dalla barra e dal fondo della pagina.</li><li>Puoi aumentare lo zoom del browser o attivare il testo più grande nelle preferenze. Tema, movimento ridotto e contrasto forzato rispettano le impostazioni disponibili del dispositivo.</li><li>Il divisore PDF/appunti si regola con le frecce o con il cursore «Spazio appunti». Per le formule usa «Inserisci negli appunti»: il trascinamento non è necessario. Per gli appunti puoi usare la tastiera invece della penna.</li><li>Italiano e English conservano scelte e progressi; i filmati mantengono la lingua originale. Prima di cambiare file o dispositivo, esporta i progressi e salva separatamente PDF e appunti.</li></ul>
   <h3>Ascoltare l’interfaccia</h3><p>Seleziona un testo dell’interfaccia e premi «Ascolta selezione» oppure Alt+L. Puoi mettere in pausa, cambiare velocità o fermare la lettura. Le registrazioni italiane e inglesi sono preparate prima della distribuzione e funzionano senza connessione. Questa funzione riguarda i comandi e le istruzioni del sito; non legge PDF, esercizi, soluzioni o appunti personali. La lettura delle espressioni matematiche presenti nell’interfaccia è scritta esplicitamente.</p>
   <h3>Leggere i materiali PDF</h3><p>Le copie didattiche distribuite dal 28 ottobre usano corpo del testo di 12 punti, interlinea più ampia, paragrafi distanziati, allineamento a sinistra e colori più contrastati. Puoi comunque aumentare lo zoom del lettore. Testi, formule e riferimenti sono conservati; i numeri di pagina cambiano con la nuova impaginazione. Gli originali editoriali restano disponibili nel progetto.</p><p>Queste migliorie riguardano la lettura visiva. Le copie dichiarano la lingua ma non sono PDF con struttura e matematica accessibile certificate: ordine di lettura, formule e tecnologie assistive richiedono ancora verifiche dedicate.</p>
   <h3>Standard e norme</h3><p>L'obiettivo tecnico è WCAG 2.2, livelli A e AA: contenuti percepibili, comandi utilizzabili, istruzioni comprensibili e compatibilità con tecnologie assistive. WCAG 3 è ancora una bozza.</p>
   <p>EN 301 549 V4.1.1, pubblicata nel settembre 2026, adotta WCAG 2.2. La pubblicazione di una norma e la sua citazione nella Gazzetta ufficiale UE sono passaggi distinti: le fonti consultate mantengono V3.2.1 come riferimento armonizzato per la direttiva sui siti pubblici.</p>
   <p>La direttiva UE 2016/2102 e la Legge 4/2004 riguardano i soggetti nei rispettivi ambiti. L'European Accessibility Act, recepito dal D.Lgs. 82/2022 e applicabile dal 28 giugno 2025 ai prodotti e servizi compresi, include libri elettronici e software dedicati. AgID ha adottato le linee guida sui servizi nel marzo 2026. L'applicabilità va verificata rispetto al distributore e al servizio effettivo.</p>
   <h3>Limiti conosciuti e alternative</h3><p>Questo intervento non costituisce una dichiarazione di piena conformità. I controlli automatici devono essere completati con lettori di schermo e utenti con disabilità.</p><ul><li>I PDF editoriali sono conservati. La ricognizione di 128 PDF ha rilevato l’assenza di tag strutturali e lingua dichiarata. Servono copie accessibili, con ordine di lettura, tabelle e formule verificati. Le anteprime sono immagini; il loro testo alternativo identifica il materiale, senza trascriverne ogni formula. Sono disponibili i sorgenti LaTeX, la cui fruibilità dipende dagli strumenti utilizzati.</li><li>I 31 filmati esaminati sono privi di traccia audio: richiedono alternative equivalenti alle informazioni visive, ancora da verificare editorialmente. Usa i controlli per riprodurre o mettere in pausa il video. I manuali collegati possono aiutare, ma non sono dichiarati equivalenti a ogni filmato.</li><li>La scrittura a mano su canvas non è letta come testo. La modalità Tastiera permette appunti testuali. Le formule e i PDF importati richiedono prove con la tecnologia assistiva utilizzata.</li><li>GeowiType è integrato in Formula nella sezione 04 e mantiene la propria interfaccia italiana, dichiarata anche nella versione inglese. Usa «Inserisci negli appunti» o «Torna agli appunti»; Tab raggiunge i comandi ed Esc chiude prima le finestre interne. L’editor alternativo MathLive e il codice LaTeX restano disponibili. Le prove con lettori di schermo reali richiedono una verifica dedicata.</li></ul>
   <h3>Descrivere una difficoltà</h3><p>Puoi scaricare una segnalazione da consegnare al responsabile che ti ha fornito il materiale. Non viene inviata automaticamente. Il distributore deve indicare il proprio contatto e l'eventuale procedura formale di feedback.</p>`;
    const en = `<p>This guide describes the accessibility target and known limitations of the new modular edition. It is available offline; source links require Internet access. Reviewed on 27 October 2026.</p>
   <h3>Using the site</h3><ul><li>Use Tab and Shift+Tab to reach controls, and Enter or Space to activate them. The first link skips to the main content.</li><li>Close dialogs with Escape. Focus returns to the opening control. Navigation and this guide remain available from the toolbar and page footer.</li><li>Increase browser zoom or enable larger interface text in preferences. Theme, reduced motion and forced colours respect supported device preferences.</li><li>Adjust the PDF/notes divider with arrow keys or the Notes space slider. Use Insert in notes to add formulas without dragging. Choose Keyboard to write text instead of using a pen.</li><li>Switching between Italiano and English preserves choices and progress. Videos retain their original language. Export progress and save PDFs and notes separately before changing files or devices.</li></ul>
   <h3>Listen to the interface</h3><p>Select interface text and choose Read selection or press Alt+L. You can pause, change the speed or stop playback. Italian and English recordings are prepared before distribution and work offline. This feature covers website controls and instructions; it does not read PDFs, exercises, solutions or personal notes. Spoken versions of mathematical expressions in the interface are explicitly authored.</p>
   <h3>Reading the PDF materials</h3><p>Teaching copies distributed from 28 October use 12-point body text, wider line spacing, separated paragraphs, left alignment and higher-contrast colours. You can still increase the reader zoom. Text, mathematics and references are preserved; page numbers change with the new layout. Original editorial files remain in the project.</p><p>These changes support visual reading. The copies declare their language but do not provide certified accessible structure or mathematics: reading order, formulas and assistive technology still need dedicated evaluation.</p>
   <h3>Standards and legislation</h3><p>The technical target is WCAG 2.2 levels A and AA: perceivable content, operable controls, understandable instructions and compatibility with assistive technology. WCAG 3 remains a draft.</p>
   <p>EN 301 549 V4.1.1, published in September 2026, adopts WCAG 2.2. Publication and citation in the EU Official Journal are distinct steps: the sources reviewed still identify V3.2.1 as the harmonised reference for the Web Accessibility Directive.</p>
   <p>Directive (EU) 2016/2102 and Italian Law 4/2004 apply within their respective scopes. The European Accessibility Act, implemented in Italy by Legislative Decree 82/2022, applies from 28 June 2025 to covered products and services, including e-books and dedicated software. AgID adopted service accessibility guidelines in March 2026. Applicability depends on the actual provider and service.</p>
   <h3>Known limitations and alternatives</h3><p>This work is not a declaration of full conformance. Automated checks need to be supplemented by screen reader testing and evaluation with people with disabilities.</p><ul><li>Original editorial PDFs are preserved. A structural review of 128 PDFs found no declared language or tag tree. Accessible copies need verified reading order, tables and formulas. Preview images identify the material without transcribing every formula. LaTeX sources are available; usability depends on the tools used.</li><li>The 31 videos reviewed contain no audio stream. Equivalent alternatives to their visual information still need editorial review. Use the player controls to start or pause videos. Related manuals may help but are not claimed to be equivalent to every video.</li><li>Handwriting on canvas is not read as text. Keyboard mode supports text notes. Formulas and imported PDFs require testing with the assistive technology in use.</li><li>GeowiType is integrated in Formula in section 04. Its interface remains in Italian, with its language declared in the English version too. Use Insert in notes or Return to notes; Tab reaches the controls and Escape closes inner dialogs first. The alternative MathLive editor and LaTeX code remain available. Testing with real screen readers still requires dedicated evaluation.</li></ul>
   <h3>Describe a difficulty</h3><p>Download a report to share with the person responsible for providing the material. Nothing is sent automatically. The distributor must provide their contact details and any formal feedback procedure.</p>`;
    return `<article class="accessibility-guide" translate="no" lang="${english() ? 'en' : 'it'}">${english() ? en : it}<label for="accessibility-feedback">${text('Che cosa non riesci a fare? Indica la schermata e il comando.', 'What could you not do? Include the screen and control.')}</label><textarea id="accessibility-feedback" rows="4"></textarea><button id="accessibility-export" class="secondary-button">${text('Scarica segnalazione', 'Download report')}</button><p id="accessibility-feedback-status" role="status"></p><h3>${text('Fonti ufficiali', 'Official sources')}</h3><ul>${sources.map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></article>`;
  }
  function bindReport() {
    $('#accessibility-export').onclick = () => {
      const body = [
        text(
          'Segnalazione accessibilità — Matematica su misura',
          'Accessibility report — Matematica su misura'
        ),
        new Date().toISOString(),
        navigator.userAgent,
        $('#accessibility-feedback').value,
      ].join('\n\n');
      const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' })),
        a = document.createElement('a');
      a.href = url;
      a.download = 'accessibilita.txt';
      $('#modal-body').append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
      $('#accessibility-feedback-status').textContent = text(
        'Download avviato. Nessuna segnalazione inviata.',
        'Download started. No report was sent.'
      );
    };
  }
  function showGuide() {
    openDialog(text('Accessibilità e guida', 'Accessibility and help'), guide());
    bindReport();
  }
  function openDialog(title, body) {
    const dialog = $('#modal'),
      heading = $('#modal-title');
    if (!dialog.open) opener = describeFocus(document.activeElement);
    heading.removeAttribute('data-user-content');
    heading.textContent = title;
    $('#modal-body').innerHTML = body;
    if (!dialog.open) dialog.showModal();
    MateI18n.apply(dialog);
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }
  function closeDialog() {
    $('#modal').close();
    $('#modal-body').replaceChildren();
    const target = resolveFocus(opener) || visibleHeading() || $('#main');
    if (target) {
      if (target.matches('h1')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    opener = null;
  }
  function describeFocus(node) {
    return {
      node,
      id: node.id,
      tag: node.tagName,
      attrs: [...node.attributes]
        .filter(a => a.name.startsWith('data-'))
        .map(a => [a.name, a.value]),
    };
  }
  function resolveFocus(saved) {
    if (!saved) return null;
    let node = saved.node?.isConnected
      ? saved.node
      : saved.id
        ? document.getElementById(saved.id)
        : null;
    if (!node && saved.attrs.length)
      node = document.querySelector(
        saved.tag + saved.attrs.map(([name, value]) => `[${name}="${CSS.escape(value)}"]`).join('')
      );
    return node && !node.disabled && !node.closest('[hidden]') && node.getClientRects().length
      ? node
      : null;
  }
  function visibleHeading() {
    return $('#pdf-study:not([hidden]) h1') || $('#screen:not([hidden]) h1');
  }
  function updateTitle() {
    document.title =
      (visibleHeading()?.textContent.trim() || text('Spazio di studio', 'Study space')) +
      ' · Matematica su misura';
  }
  function captureFocus() {
    const node = document.activeElement;
    if (!node?.closest('#screen')) return null;
    return describeFocus(node);
  }
  function afterRender(saved) {
    const heading = $('#screen h1');
    updateTitle();
    if (!saved || saved.node.isConnected) return;
    let target = saved.id ? document.getElementById(saved.id) : null;
    if (!target && saved.attrs.length) {
      const selector =
        saved.tag + saved.attrs.map(([name, value]) => `[${name}="${CSS.escape(value)}"]`).join('');
      target = document.querySelector(selector);
    }
    if (!target || target.disabled) target = heading;
    if (target) {
      if (target === heading) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }
  function init() {
    if (initialized) return;
    initialized = true;
    // MathLive delegates editing to its keyboard-sink part. Keep a single editable
    // surface in the accessibility tree, with a name even when the formula is empty.
    // Removing the host attribute preserves the library's editable default; the
    // actual textbox remains contenteditable and receives delegated focus.
    const mathfield = $('#formula-mathfield');
    const keyboardRegion = document.createElement('section');
    keyboardRegion.id = 'math-keyboard-region';
    document.body.append(keyboardRegion);
    window.mathVirtualKeyboard.container = keyboardRegion;
    const keyboardKeys = new WeakSet();
    function fitComposerAboveKeyboard() {
      const dialog = $('#formula-dialog'),
        plate = keyboardRegion.querySelector('.MLK__plate');
      const height =
        window.mathVirtualKeyboard.visible && plate ? plate.getBoundingClientRect().height : 0;
      keyboardRegion.style.height = height + 'px';
      dialog.style.maxHeight = height
        ? Math.max(120, innerHeight - height - (parseFloat(dialog.style.top) || 12) - 12) + 'px'
        : '';
    }
    function prepareKeyboardKeys() {
      for (const key of keyboardRegion.querySelectorAll(
        '.MLK__keycap[data-keycap-value],.MLK__keycap[data-command]'
      )) {
        const alternate = key.querySelector(':scope > .MLK__shift'),
          previous = alternate?.previousSibling;
        if (previous && !(previous.nodeType === Node.TEXT_NODE && /\s$/.test(previous.textContent)))
          alternate.before(document.createTextNode(' '));
        const encoded = key.getAttribute('aria-label');
        // A raw TeX command is not the visible mathematical label (e.g. \pi vs π).
        // Use the rendered text for mathematical keys; retain supplied icon names.
        if (encoded?.startsWith('\\') && key.innerText.trim())
          key.setAttribute('aria-label', key.innerText.trim());
        if (encoded?.includes('&')) {
          const decoder = document.createElement('textarea');
          decoder.innerHTML = encoded;
          key.setAttribute('aria-label', decoder.value);
        }
        if (keyboardKeys.has(key)) continue;
        keyboardKeys.add(key);
        key.setAttribute('role', 'button');
        key.tabIndex = 0;
        key.addEventListener('keydown', event => {
          if (!['Enter', ' '].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          mathfield.focus();
          const base = window.mathVirtualKeyboard.getKeycap(key.id);
          const shifted = window.mathVirtualKeyboard.isShifted && base?.shift;
          const action = shifted
            ? typeof shifted === 'string'
              ? { latex: shifted }
              : shifted
            : base;
          if (action?.command) mathfield.executeCommand(action.command);
          else if (action?.insert || action?.latex)
            mathfield.insert(action.insert || action.latex, { focus: true });
          else if (action?.key)
            mathfield.executeCommand([
              'typedText',
              action.key,
              { focus: true, simulateKeystroke: true },
            ]);
          else if (key.hasAttribute('data-keycap-value'))
            mathfield.insert(key.dataset.keycapValue, { focus: true });
          else
            try {
              mathfield.executeCommand(JSON.parse(key.dataset.command));
            } catch {
              $('#formula-status').textContent = text(
                'Comando non disponibile. Usa il codice LaTeX.',
                'Command unavailable. Use the LaTeX source.'
              );
            }
        });
      }
      fitComposerAboveKeyboard();
    }
    new MutationObserver(prepareKeyboardKeys).observe(keyboardRegion, {
      childList: true,
      subtree: true,
    });
    window.mathVirtualKeyboard.addEventListener('geometrychange', fitComposerAboveKeyboard);
    // MathLive normally redirects focus from its visual keys to the editor.
    // Let our keyboard-operable keys receive focus while retaining the editor's
    // selection/connection, just as its pointer-only keyboard normally does.
    mathfield.shadowRoot?.addEventListener(
      'blur',
      event => {
        if (
          event.target.matches('[part~="keyboard-sink"]') &&
          keyboardRegion.contains(event.relatedTarget)
        )
          event.stopImmediatePropagation();
      },
      true
    );
    keyboardRegion.addEventListener('focusout', event => {
      if (
        event.relatedTarget &&
        !keyboardRegion.contains(event.relatedTarget) &&
        event.relatedTarget !== mathfield
      ) {
        window.mathVirtualKeyboard.hide();
        mathfield.blur();
      }
    });
    keyboardRegion.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        window.mathVirtualKeyboard.hide();
        mathfield.focus();
        mathfield.shadowRoot
          ?.querySelector('[part~="keyboard-sink"]')
          ?.focus({ preventScroll: true });
      }
    });
    let sinkObserver,
      previousSinkLabel = '';
    function nameMathfield() {
      keyboardRegion.setAttribute('aria-label', text('Tastiera matematica', 'Math keyboard'));
      mathfield.removeAttribute('contenteditable');
      mathfield.setAttribute('role', 'group');
      const sink = mathfield.shadowRoot?.querySelector('[part~="keyboard-sink"]');
      if (!sink) return;
      const label = text('Editor visuale della formula', 'Visual formula editor');
      const current = sink.getAttribute('aria-label');
      if (current !== label && (!current || current === previousSinkLabel))
        sink.setAttribute('aria-label', label);
      previousSinkLabel = label;
      if (!sinkObserver) {
        sinkObserver = new MutationObserver(nameMathfield);
        sinkObserver.observe(sink, { attributes: true, attributeFilter: ['aria-label'] });
      }
    }
    mathfield.addEventListener('mount', nameMathfield);
    nameMathfield();
    const button = $('#accessibility-open');
    button.onclick = showGuide;
    const label = () => {
      button.textContent = text('Accessibilità e guida', 'Accessibility and help');
    };
    document.addEventListener('mate:language', () => {
      label();
      nameMathfield();
      updateTitle();
      if ($('.accessibility-guide')) {
        const focused = $('#modal-body').contains(document.activeElement)
          ? document.activeElement.id
          : null;
        const selection =
          focused === 'accessibility-feedback'
            ? [
                $('#accessibility-feedback').selectionStart,
                $('#accessibility-feedback').selectionEnd,
              ]
            : null;
        const value = $('#accessibility-feedback').value;
        $('#modal-title').textContent = text('Accessibilità e guida', 'Accessibility and help');
        $('#modal-body').innerHTML = guide();
        $('#accessibility-feedback').value = value;
        bindReport();
        if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
        if (selection) $('#accessibility-feedback').setSelectionRange(...selection);
      }
    });
    label();
    document.addEventListener('mate:reader-show', updateTitle);
    function markInvalid(field) {
      field.setAttribute('aria-invalid', 'true');
      const descriptions = new Set(
        (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)
      );
      descriptions.add('test-validation');
      field.setAttribute('aria-describedby', [...descriptions].join(' '));
      field.focus();
    }
    // Run after the form's existing validation, without changing assessment rules.
    document.addEventListener('submit', event => {
      if (event.target.id !== 'unlock-form') return;
      queueMicrotask(() => {
        const message = $('#test-validation');
        if (!message?.textContent) return;
        const match = message.textContent.match(/(?:domanda|question)\s+(\d+)/i);
        const index = match ? Number(match[1]) - 1 : 0;
        const field = document.querySelector(`[data-test-index="${index}"]`);
        if (field) markInvalid(field);
      });
    });
    let pendingInvalid = false;
    document.addEventListener(
      'invalid',
      event => {
        const field = event.target;
        if (!field.matches('#unlock-form [data-test-index]')) return;
        event.preventDefault();
        if (pendingInvalid) return;
        pendingInvalid = true;
        queueMicrotask(() => {
          setTimeout(() => {
            pendingInvalid = false;
          }, 0);
          const number = Number(field.dataset.testIndex) + 1;
          $('#test-validation').textContent = text(
            `Completa la risposta alla domanda ${number}.`,
            `Complete the answer to question ${number}.`
          );
          markInvalid(field);
        });
      },
      true
    );
    document.addEventListener('input', event => {
      if (event.target.matches('#unlock-form [data-test-index]')) {
        document
          .querySelectorAll(`[data-test-index="${event.target.dataset.testIndex}"]`)
          .forEach(field => {
            field.removeAttribute('aria-invalid');
            const descriptions = (field.getAttribute('aria-describedby') || '')
              .split(/\s+/)
              .filter(id => id && id !== 'test-validation');
            if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' '));
            else field.removeAttribute('aria-describedby');
          });
        $('#test-validation').textContent = '';
      }
    });
  }
  return Object.freeze({ init, openDialog, closeDialog, captureFocus, afterRender, showGuide });
})();
