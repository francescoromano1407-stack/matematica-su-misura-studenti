/* Explicit context; state is read live, never copied. */
const MateGlossary = Object.freeze({
  create(context) {
    'use strict';
    const { MateI18n } = context;
    const { $, $$ } = context;
    function explainTerm(id) {
      const t = context.BOOK.glossary[id];
      if (!t) return;
      const variant = context.analyze().rows.find(r => r.id === context.current)?.variant;
      context.modal(
        t.label,
        `<div class="term-explanation"><p>${context.esc(t.definition)}</p><p><b>Un esempio.</b> ${context.esc(t.example)}</p><p class="smallprint">Puoi chiudere questa spiegazione e continuare dallo stesso punto.</p></div>`
      );
    }
    function openGlossary() {
      context.modal(
        'Una parola alla volta',
        `<label for="glossary-search">Cerca una parola o un’espressione</label><input type="search" id="glossary-search" autocomplete="off" placeholder="Per esempio: unione"><div id="glossary-results" aria-live="polite"></div>`
      );
      const input = $('#glossary-search'),
        results = $('#glossary-results');
      const update = () => {
        const q = input.value.trim().toLocaleLowerCase(MateI18n.language);
        const entries = Object.values(context.BOOK.glossary)
          .filter(t =>
            t.aliases.some(a =>
              [a, MateI18n.t(a)].some(label =>
                label.toLocaleLowerCase(MateI18n.language).includes(q)
              )
            )
          )
          .sort((a, b) =>
            MateI18n.t(a.label).localeCompare(MateI18n.t(b.label), MateI18n.language)
          );
        results.innerHTML = entries.length
          ? entries
              .map(
                t =>
                  `<button class="glossary-result" data-term="${t.id}">${context.esc(t.label)}</button>`
              )
              .join('')
          : '<p>Nessuna voce trovata. Prova una parola più breve.</p>';
        results
          .querySelectorAll('[data-term]')
          .forEach(b => (b.onclick = () => explainTerm(b.dataset.term)));
      };
      input.oninput = update;
      update();
      input.focus();
    }
    function connectTerms() {
      const aliases = new Map();
      for (const t of Object.values(context.BOOK.glossary))
        for (const a of [...t.aliases, t.label])
          aliases.set(MateI18n.t(a).toLocaleLowerCase(MateI18n.language), t.id);
      const quoted = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(
        '(?<![\\p{L}\\p{N}_])(' +
          [...aliases.keys()]
            .sort((a, b) => b.length - a.length)
            .map(quoted)
            .join('|') +
          ')(?![\\p{L}\\p{N}_])',
        'giu'
      );
      for (const scope of $$('.reading-content,.extended-lessons')) {
        const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
            acceptNode: n =>
              n.parentElement.closest('button,a,summary,svg,script,style,h3,h4')
                ? NodeFilter.FILTER_REJECT
                : NodeFilter.FILTER_ACCEPT,
          }),
          nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        for (const node of nodes) {
          const value = node.textContent;
          pattern.lastIndex = 0;
          const matches = [...value.matchAll(pattern)];
          if (!matches.length) continue;
          let offset = 0;
          const fragment = document.createDocumentFragment(),
            seen = new Set();
          for (const match of matches) {
            const id = aliases.get(match[0].toLocaleLowerCase(MateI18n.language));
            if (seen.has(id)) continue;
            seen.add(id);
            fragment.append(document.createTextNode(value.slice(offset, match.index)));
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'term-link';
            button.dataset.term = id;
            button.textContent = match[0];
            button.setAttribute('aria-label', 'Spiega: ' + context.BOOK.glossary[id].label);
            fragment.append(button);
            offset = match.index + match[0].length;
          }
          fragment.append(document.createTextNode(value.slice(offset)));
          node.replaceWith(fragment);
        }
      }
      $$('[data-term]').forEach(b => (b.onclick = () => explainTerm(b.dataset.term)));
      $$('[data-glossary]').forEach(b => (b.onclick = openGlossary));
    }

    return Object.freeze({ explainTerm, openGlossary, connectTerms });
  },
});
