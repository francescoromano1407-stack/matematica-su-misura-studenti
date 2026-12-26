/* Embedded offline GeowiType. The existing notes editor owns validation/history. */
window.MateGeowiType = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dialog = $('formula-dialog'),
    alternative = $('formula-alternative');
  const frame = $('formula-geowitype'),
    panel = $('formula-geowitype-panel');
  const label = (it, en) => (MateI18n.language === 'en' ? en : it);
  let ready = false,
    timeout;
  function theme() {
    if (ready)
      frame.contentWindow.postMessage(
        { type: 'mate:geowitype-theme', theme: document.documentElement.dataset.theme || 'light' },
        '*'
      );
  }
  new MutationObserver(theme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  function place() {
    const manual = alternative.open;
    panel.hidden = manual;
    dialog.classList.toggle('geowitype-mode', !manual);
    const width = Math.min(manual ? 460 : 1080, innerWidth - 24);
    const pdf = $('pdf-pane').getBoundingClientRect();
    dialog.style.width = width + 'px';
    dialog.style.left =
      Math.max(
        12,
        Math.min(
          innerWidth - width - 12,
          manual ? pdf.left + (pdf.width - width) / 2 : (innerWidth - width) / 2
        )
      ) + 'px';
    dialog.style.top = Math.max(12, Math.min(60, innerHeight - 360)) + 'px';
  }
  function load() {
    if (ready || frame.hasAttribute('src')) return;
    $('formula-geowitype-status').textContent = label(
      'Apertura di GeowiType…',
      'Opening GeowiType…'
    );
    $('formula-geowitype-retry').hidden = true;
    frame.src = frame.dataset.src;
    timeout = setTimeout(() => {
      if (ready) return;
      $('formula-geowitype-status').textContent = label(
        'GeowiType non risponde. Riprova oppure apri l’editor alternativo qui sotto.',
        'GeowiType is not responding. Retry or open the alternative editor below.'
      );
      $('formula-geowitype-retry').hidden = false;
    }, 15000);
  }
  function open(editing) {
    alternative.open = editing;
    if (ready) $('formula-geowitype-status').textContent = '';
    if (!editing) {
      load();
      if (ready) frame.contentWindow.postMessage({ type: 'mate:geowitype-compose' }, '*');
    }
    place();
  }
  alternative.addEventListener('toggle', () => {
    if (!dialog.open) return;
    window.mathVirtualKeyboard.hide();
    if (!alternative.open) load();
    place();
  });
  $('formula-geowitype-retry').onclick = () => {
    clearTimeout(timeout);
    frame.removeAttribute('src');
    ready = false;
    load();
  };
  window.addEventListener('message', event => {
    // Local files have an opaque origin: check the exact source Window instead.
    if (event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object')
      return;
    const { type, latex } = event.data;
    if (type === 'mate:geowitype-ready') {
      clearTimeout(timeout);
      ready = true;
      theme();
      if (dialog.open && !alternative.open)
        frame.contentWindow.postMessage({ type: 'mate:geowitype-compose' }, '*');
      $('formula-geowitype-status').textContent = '';
      $('formula-geowitype-retry').hidden = true;
      return;
    }
    if (!dialog.open || $('pdf-study').hidden || alternative.open) return;
    if (type === 'mate:geowitype-close') {
      $('formula-close').click();
      return;
    }
    if (
      type !== 'mate:geowitype-insert' ||
      typeof latex !== 'string' ||
      !latex.trim() ||
      latex.length > 10000
    )
      return;
    $('formula-latex').value = latex;
    $('formula-latex').dispatchEvent(new Event('input'));
    if ($('formula-insert').disabled) {
      $('formula-geowitype-status').textContent = label(
        'La formula non è pronta per gli appunti. Completala oppure usa l’editor alternativo.',
        'The formula is not ready for notes. Complete it or use the alternative editor.'
      );
      return;
    }
    $('formula-insert').click();
    if (!dialog.open) frame.contentWindow.postMessage({ type: 'mate:geowitype-inserted' }, '*');
  });
  return Object.freeze({ open, place });
})();
