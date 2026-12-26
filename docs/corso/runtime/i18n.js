/* Offline presentation-only translations. Never change source assets or user-entered data. */
const MateI18n = (() => {
  'use strict';
  const KEY = 'mate-language-v1',
    catalog = JSON.parse(document.getElementById('locale-en').textContent);
  document.getElementById('locale-en').remove();
  const normalize = s => s.replace(/\s+/g, ' ').trim(),
    escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let language = 'it';
  try {
    if (localStorage.getItem(KEY) === 'en') language = 'en';
  } catch {}
  const patterns = Object.entries(catalog)
    .filter(([s]) => /\{\d+\}/.test(s) && s.replace(/\{\d+\}/g, '').length > 5)
    .map(([source, target]) => {
      const keys = [...source.matchAll(/\{(\d+)\}/g)].map(m => m[1]);
      return {
        regex: new RegExp(
          '^' +
            source
              .split(/\{\d+\}/)
              .map(escape)
              .join('(.*?)') +
            '$',
          'u'
        ),
        keys,
        target,
        weight: source.replace(/\{\d+\}/g, '').length,
      };
    })
    .sort((a, b) => b.weight - a.weight);
  const cache = new Map();
  function translate(value, depth = 0) {
    if (language === 'it' || typeof value !== 'string') return value;
    const source = normalize(value);
    if (!source) return value;
    let result = Object.hasOwn(catalog, source) ? catalog[source] : undefined;
    if (result === undefined && cache.has(source)) result = cache.get(source);
    if (result === undefined && depth < 4)
      for (const pattern of patterns) {
        const match = source.match(pattern.regex);
        if (!match) continue;
        const values = Object.fromEntries(
          pattern.keys.map((key, i) => [key, translate(match[i + 1], depth + 1)])
        );
        result = pattern.target.replace(/\{(\d+)\}/g, (all, key) => values[key] ?? all);
        break;
      }
    if (result === undefined && depth < 4 && source.includes(' · '))
      result = source
        .split(' · ')
        .map(part => translate(part, depth + 1))
        .join(' · ');
    if (result === undefined && depth < 4 && /^\d+[.)] /.test(source))
      result = source.replace(
        /^(\d+[.)] )(.+)$/u,
        (_, prefix, body) => prefix + translate(body, depth + 1)
      );
    if (result === undefined && depth < 4) {
      const sentences = source.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ž])/u);
      if (sentences.length > 1) result = sentences.map(s => translate(s, depth + 1)).join(' ');
    }
    if (result === undefined) result = source;
    cache.set(source, result);
    return (
      value.slice(0, value.length - value.trimStart().length) +
      result +
      value.slice(value.trimEnd().length)
    );
  }
  const ignored =
    'script,style,textarea,math,math-field,.katex,pre,code,[contenteditable], [translate="no"], [data-user-content]';
  const attributes = [
    'title',
    'aria-label',
    'aria-description',
    'placeholder',
    'data-placeholder',
    'alt',
  ];
  const originals = new WeakMap();
  function update(node, key, get, set) {
    const current = get();
    if (!current) return;
    let record = originals.get(node);
    if (!record) {
      record = {};
      originals.set(node, record);
    }
    if (!record[key] || current !== record[key].shown)
      record[key] = { source: current, shown: current };
    const entry = record[key],
      next = translate(entry.source);
    entry.shown = next;
    if (next !== current) set(next);
  }
  function visit(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      const parent = root.parentElement;
      if (
        parent?.namespaceURI === 'http://www.w3.org/2000/svg' &&
        /^[A-Za-z]$/.test(root.nodeValue.trim())
      )
        return;
      if (parent && !parent.closest(ignored))
        update(
          root,
          'text',
          () => root.nodeValue,
          v => (root.nodeValue = v)
        );
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      // Textarea placeholders are interface text; their values are always user content.
      if (!root.closest('[translate="no"],[data-user-content],.katex,math,script,style'))
        for (const key of attributes)
          update(
            root,
            key,
            () => root.getAttribute(key),
            v => root.setAttribute(key, v)
          );
      if (root.matches(ignored)) return;
    }
    for (const child of root.childNodes) visit(child);
  }
  const config = {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes,
  };
  const observer = new MutationObserver(records => {
    observer.disconnect();
    const roots = new Set();
    for (const r of records) {
      if (r.type === 'childList') for (const n of r.addedNodes) roots.add(n);
      else roots.add(r.target);
    }
    for (const root of roots) if (root.isConnected) visit(root);
    observer.observe(document.body, config);
  });
  function apply(root = document.body) {
    // Drain external mutations before disconnecting so status messages are not lost.
    const pending = observer.takeRecords();
    observer.disconnect();
    for (const r of pending) {
      if (r.type === 'childList') {
        for (const n of r.addedNodes) if (n.isConnected) visit(n);
      } else if (r.target.isConnected) visit(r.target);
    }
    visit(root);
    observer.observe(document.body, config);
  }
  function setLanguage(next) {
    if (!['it', 'en'].includes(next)) return;
    language = next;
    cache.clear();
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    document.documentElement.lang = next;
    document.title = translate('Matematica su misura');
    document.getElementById('site-language').value = next;
    // Rebuild only the course view to reconnect glossary terms in the chosen language.
    // PDF annotations, ink, formula history and imported files keep their live instances.
    const screen = document.getElementById('screen'),
      y = scrollY,
      x = scrollX;
    const active = document.activeElement,
      id = active?.id;
    const fields = [...screen.querySelectorAll('input[id],textarea[id],select[id]')].map(el => ({
      id: el.id,
      value: el.value,
      checked: el.checked,
      start: el.selectionStart,
      end: el.selectionEnd,
    }));
    const expanded = [...screen.querySelectorAll('details')].map(el => el.open);
    const contents = screen.querySelector('.contents'),
      contentsTop = contents?.scrollTop;
    if (!screen.hidden && typeof render === 'function') render();
    for (const field of fields) {
      const el = document.getElementById(field.id);
      if (!el) continue;
      el.value = field.value;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = field.checked;
      try {
        if (field.start !== null) el.setSelectionRange(field.start, field.end);
      } catch {}
    }
    screen.querySelectorAll('details').forEach((el, i) => {
      if (expanded[i] !== undefined) el.open = expanded[i];
    });
    if (contentsTop !== undefined && screen.querySelector('.contents'))
      screen.querySelector('.contents').scrollTop = contentsTop;
    apply();
    if (id) document.getElementById(id)?.focus({ preventScroll: true });
    scrollTo(x, y);
    document.dispatchEvent(new CustomEvent('mate:language', { detail: { language: next } }));
  }
  document.documentElement.lang = language;
  document.title = translate('Matematica su misura');
  document.getElementById('site-language').value = language;
  document
    .getElementById('site-language')
    .addEventListener('change', e => setLanguage(e.target.value));
  apply();
  return {
    t: translate,
    apply,
    setLanguage,
    get language() {
      return language;
    },
  };
})();
