/* Playback of recordings made before distribution. No runtime speech synthesis. */
const MateNarration = (() => {
  'use strict';
  const data = window.MateNarrationData;
  const normalize = text => text.normalize('NFC').replace(/\s+/g, ' ').trim();
  const language = () => (MateI18n.language === 'en' ? 'en' : 'it');
  const bar = document.getElementById('interface-reading');
  const button = document.getElementById('interface-read-selection');
  const audio = document.getElementById('interface-audio');
  const status = document.getElementById('interface-reading-status');
  const excluded =
    'script,style,textarea,input,[contenteditable],#notes-sheet,#formula-preview,math-field,iframe,.exercise-content,.exercise-task,.test-question-title,.test-options,.quiz h3,.quiz-options,.question-explanation,h2[id^="exercise-"],[data-test-solution] > :not(summary),.scientific-content,.term-explanation,[data-user-content],#interface-reading';
  let plan = [],
    queue = [],
    position = 0,
    selected = '',
    selectionHost = null;
  const label = (it, en) => (language() === 'en' ? en : it);
  const catalogs = Object.fromEntries(
    ['it', 'en'].map(lang => [
      lang,
      new Map(
        (data.entries || [])
          .filter(entry => entry.language === lang)
          .map(entry => [normalize(entry.text), entry])
      ),
    ])
  );
  for (const lang of ['it', 'en'])
    for (const [text, entry] of [...catalogs[lang]])
      if (!catalogs[lang].has(text.toLocaleLowerCase(lang)))
        catalogs[lang].set(text.toLocaleLowerCase(lang), entry);

  function resolve(text, lang = language(), kind = 'interface') {
    const source = normalize(text);
    const catalog = catalogs[lang];
    if (!source || !catalog || source.length > 5000) return [];
    const months =
      lang === 'it'
        ? [
            'gennaio',
            'febbraio',
            'marzo',
            'aprile',
            'maggio',
            'giugno',
            'luglio',
            'agosto',
            'settembre',
            'ottobre',
            'novembre',
            'dicembre',
          ]
        : [
            'january',
            'february',
            'march',
            'april',
            'may',
            'june',
            'july',
            'august',
            'september',
            'october',
            'november',
            'december',
          ];
    const number = value => {
      const token = String(Number(value));
      const found = catalog.get(token);
      return found ? [found] : [...token].map(digit => catalog.get(digit));
    };
    if (kind === 'date') {
      const date = source.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
      if (date && +date[1] >= 1 && +date[1] <= 31 && +date[2] >= 1 && +date[2] <= 12) {
        const result = [
          ...number(date[1]),
          catalog.get(months[+date[2] - 1]),
          ...(date[3] ? number(date[3]) : []),
        ];
        return result.every(Boolean) ? result : [];
      }
    }
    const direct = catalog.get(source) || catalog.get(source.toLocaleLowerCase(lang));
    if (direct) return [direct];
    // Longest prerecorded units take priority over words: a formula must never
    // be guessed from individual symbols or read as an unrelated ratio.
    const units = (data.units?.[lang] || []).slice().sort((a, b) => b.length - a.length);
    const result = [];
    let rest = source;
    while (rest) {
      rest = rest.replace(/^[\s,;:.!?«»“”"…·•→←↗–—]+/u, '');
      if (!rest) break;
      const date = rest.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/);
      if (date && +date[1] >= 1 && +date[1] <= 31 && +date[2] >= 1 && +date[2] <= 12) {
        const clips = [...number(date[1]), catalog.get(months[+date[2] - 1]), ...number(date[3])];
        if (!clips.every(Boolean)) return [];
        result.push(...clips);
        rest = rest.slice(date[0].length);
        continue;
      }
      const time = rest.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?!\d)/);
      if (time && +time[1] < 24 && +time[2] < 60 && (!time[3] || +time[3] < 60)) {
        const clips = [
          ...number(time[1]),
          catalog.get(lang === 'it' ? 'ore' : 'hours'),
          ...number(time[2]),
          catalog.get(lang === 'it' ? 'minuti' : 'minutes'),
          ...(time[3]
            ? [...number(time[3]), catalog.get(lang === 'it' ? 'secondi' : 'seconds')]
            : []),
        ];
        if (!clips.every(Boolean)) return [];
        result.push(...clips);
        rest = rest.slice(time[0].length);
        continue;
      }
      const unit = units.find(
        value =>
          rest.startsWith(value) &&
          (!/[\p{L}\p{N}]$/u.test(value) || !/^[\p{L}\p{N}]/u.test(rest.slice(value.length)))
      );
      const token = unit || rest.match(/^[\p{L}\p{N}]+(?:[’'‑-][\p{L}\p{N}]+)*/u)?.[0];
      if (!token) return [];
      const entry = catalog.get(token) || catalog.get(token.toLocaleLowerCase(lang));
      if (!entry) {
        if (!/^\d+$/.test(token)) return [];
        const digits = [...token].map(digit => catalog.get(digit));
        if (digits.some(value => !value)) return [];
        result.push(...digits);
      } else result.push(entry);
      rest = rest.slice(token.length);
    }
    return result;
  }

  function stop(hide = false) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    queue = [];
    position = 0;
    audio.hidden = true;
    status.textContent = '';
    if (hide) {
      const restoreFocus = bar.contains(document.activeElement);
      bar.hidden = true;
      if (restoreFocus && selectionHost?.isConnected) {
        if (!selectionHost.matches('button,a[href],iframe,[tabindex]')) selectionHost.tabIndex = -1;
        selectionHost.focus({ preventScroll: true });
      }
    }
  }

  function updateSelection(event) {
    if (!bar.hidden && (bar.contains(document.activeElement) || bar.contains(event?.target)))
      return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) {
      plan = [];
      if (!queue.length) bar.hidden = true;
      return;
    }
    const range = selection.getRangeAt(0);
    const parent =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;
    if (!parent || parent.closest(excluded)) {
      plan = [];
      if (!queue.length) bar.hidden = true;
      return;
    }
    for (const node of parent.querySelectorAll(excluded))
      if (range.intersectsNode(node)) {
        plan = [];
        if (!queue.length) bar.hidden = true;
        return;
      }
    const formulaCommand = parent.closest('button[aria-label]');
    selected = formulaCommand ? formulaCommand.getAttribute('aria-label') : selection.toString();
    selectionHost = parent.closest('button,a[href],[tabindex]') || parent;
    const declaredLanguage = parent.closest('[lang]')?.getAttribute('lang');
    const recordingLanguage = declaredLanguage?.startsWith('it')
      ? 'it'
      : declaredLanguage?.startsWith('en')
        ? 'en'
        : language();
    plan = resolve(selected, recordingLanguage, parent.closest('time') ? 'date' : 'interface');
    if (!plan.length) {
      if (!queue.length) bar.hidden = true;
      return;
    }
    const host = parent.closest('dialog[open]') || document.body;
    if (bar.parentElement !== host) host.append(bar);
    bar.hidden = false;
    button.textContent = label('Ascolta selezione', 'Read selection');
    button.disabled = false;
    button.title = normalize(selected).slice(0, 180);
  }

  async function playCurrent() {
    const entry = queue[position];
    if (!entry) {
      stop();
      updateSelection();
      return;
    }
    audio.hidden = false;
    audio.src = entry.file;
    audio.playbackRate = Number(document.getElementById('interface-reading-speed').value);
    status.textContent = label('Lettura in corso', 'Reading');
    try {
      await audio.play();
    } catch {
      status.textContent = label('Premi Riproduci per ascoltare.', 'Press Play to listen.');
    }
  }

  button.addEventListener('pointerdown', event => event.preventDefault());
  button.onclick = () => {
    document.querySelectorAll('video').forEach(video => video.pause());
    const player = document.getElementById('animation-player');
    if (!player.hidden) {
      player.classList.add('minimized');
      document.getElementById('animation-minimize').setAttribute('aria-expanded', 'false');
      document.getElementById('animation-minimize').textContent = '+';
    }
    queue = [...plan];
    position = 0;
    bar.hidden = false;
    playCurrent();
  };
  audio.onended = () => {
    position++;
    playCurrent();
  };
  audio.onplay = () => {
    status.textContent = label('Lettura in corso', 'Reading');
  };
  audio.onpause = () => {
    if (queue.length && !audio.ended)
      status.textContent = label('Lettura in pausa', 'Reading paused');
  };
  audio.onerror = () => {
    queue = [];
    status.textContent = label(
      'Registrazione non disponibile. Estrai l’intero pacchetto del sito.',
      'Recording unavailable. Extract the complete website package.'
    );
  };
  document.getElementById('interface-reading-stop').onclick = () => stop(true);
  document.getElementById('interface-reading-speed').onchange = event => {
    audio.playbackRate = Number(event.target.value);
  };
  document.addEventListener('selectionchange', updateSelection);
  document.addEventListener('pointerup', updateSelection);
  document.addEventListener('keyup', updateSelection);
  document.addEventListener('mate:video-play', () => stop(true));
  function labels() {
    button.textContent = label('Ascolta selezione', 'Read selection');
    document.querySelector('label[for=interface-reading-speed]').textContent = label(
      'Velocità',
      'Speed'
    );
    document.getElementById('interface-reading-stop').textContent = label(
      'Ferma e chiudi',
      'Stop and close'
    );
    bar.setAttribute('aria-label', label('Lettura della selezione', 'Selection reading'));
    audio.setAttribute(
      'aria-label',
      label('Registrazione dell’interfaccia', 'Interface recording')
    );
    document
      .getElementById('interface-reading-speed')
      .setAttribute('aria-label', label('Velocità della lettura', 'Reading speed'));
  }
  labels();
  document.addEventListener('mate:language', () => {
    stop(true);
    plan = [];
    labels();
  });
  document.addEventListener(
    'close',
    event => {
      if (event.target.contains?.(bar)) {
        stop(true);
        document.body.append(bar);
      }
    },
    true
  );
  document.addEventListener('keydown', event => {
    if (event.altKey && event.code === 'KeyL') {
      updateSelection();
      if (plan.length) {
        event.preventDefault();
        button.click();
      }
    }
    if (event.key === 'Escape' && bar.contains(document.activeElement)) {
      event.preventDefault();
      stop(true);
    }
  });
  window.addEventListener('message', event => {
    const frame = document.getElementById('formula-geowitype');
    if (
      event.source !== frame?.contentWindow ||
      event.data?.type !== 'mate:interface-selection' ||
      typeof event.data.text !== 'string' ||
      event.data.text.length > 5000
    )
      return;
    if (!frame.closest('dialog[open]') || frame.closest('[hidden]')) return;
    const next = resolve(event.data.text, 'it');
    if (!next.length) {
      plan = [];
      if (!queue.length) bar.hidden = true;
      return;
    }
    const host = frame.closest('dialog[open]') || document.body;
    if (bar.parentElement !== host) host.append(bar);
    selectionHost = frame;
    selected = event.data.text;
    plan = next;
    bar.hidden = false;
    button.textContent = label('Ascolta selezione', 'Read selection');
  });
  return Object.freeze({
    resolve,
    stop,
    normalize,
    get selection() {
      return selected;
    },
  });
})();
window.MateNarration = MateNarration;
