/* Conservative TeX declaration pruning and a shared visual-reading profile.
 * Mathematical bodies are never expanded or rewritten by the declaration pass. */
(function (root) {
  'use strict';

  function uncomment(text) {
    return text.replace(
      /(\\[\s\S])|%[^\n\r]*/g,
      (match, escaped) => escaped || ' '.repeat(match.length)
    );
  }

  function group(text, start, opening = '{', closing = '}') {
    if (text[start] !== opening) return null;
    let depth = 1,
      braces = 0;
    for (let index = start + 1; index < text.length; index++) {
      const character = text[index];
      if (character === '\\') {
        index++;
        continue;
      }
      if (character === '%') {
        while (index < text.length && !/[\r\n]/.test(text[index])) index++;
        continue;
      }
      if (opening === '[') {
        if (character === '{') braces++;
        if (character === '}') braces--;
        if (braces) continue;
      }
      if (character === opening) depth++;
      if (character === closing && --depth === 0)
        return { text: text.slice(start + 1, index), end: index + 1 };
    }
    return null;
  }

  function declarations(text) {
    const code = uncomment(text);
    const pattern = /\\(newcommand|providecommand|newenvironment)\*?\s*/g;
    const result = [];
    let match;
    while ((match = pattern.exec(code))) {
      let position = pattern.lastIndex;
      const name = group(text, position);
      if (!name) continue; // Unbraced/dynamic declarations stay untouched.
      const environment = match[1] === 'newenvironment';
      const identifier = name.text.trim();
      if (!(environment ? /^[A-Za-z@][A-Za-z@0-9-]*$/ : /^\\[A-Za-z@]+$/).test(identifier))
        continue;
      position = name.end;
      const skip = () => {
        while (/\s/.test(text[position] || '') && position < text.length) position++;
      };
      skip();
      while (text[position] === '[') {
        const optional = group(text, position, '[', ']');
        if (!optional) break;
        position = optional.end;
        skip();
      }
      const first = group(text, position);
      if (!first) continue;
      position = first.end;
      let definition = first.text;
      if (environment) {
        skip();
        const second = group(text, position);
        if (!second) continue;
        definition += second.text;
        position = second.end;
      }
      result.push({
        start: match.index,
        end: position,
        name: environment ? identifier : identifier.slice(1),
        environment,
        definition,
      });
      pattern.lastIndex = position;
    }
    // Static csname tables and embedded figure definitions are also pure
    // declarations. Constructed definitions with parameters stay untouched.
    const dynamic = /\\expandafter\s*\\(def|newcommand)\s*\\csname([\s\S]*?)\\endcsname\s*/g;
    while ((match = dynamic.exec(code))) {
      const name = match[2].replace(/\s/g, '');
      if (!/^[A-Za-z@][A-Za-z@0-9.-]*$/.test(name)) continue;
      const definition = group(text, dynamic.lastIndex);
      if (!definition) continue;
      result.push({
        start: match.index,
        end: definition.end,
        name,
        environment: false,
        definition: definition.text,
      });
      dynamic.lastIndex = definition.end;
    }
    let end = -1;
    return result
      .sort((first, second) => first.start - second.start || second.end - first.end)
      .filter(record => {
        if (record.start < end) return false;
        end = record.end;
        return true;
      });
  }

  function references(text, records) {
    const code = uncomment(text);
    const names = new Set([...code.matchAll(/\\([A-Za-z@]+)/g)].map(match => match[1]));
    for (const match of code.matchAll(/\\(?:begin|end)\s*\{([A-Za-z@][A-Za-z@0-9-]*)\}/g))
      names.add(match[1]);
    // Only live definitions contribute dynamic dependencies. An unused edition
    // must not keep its entire metadata/figure table alive.
    for (const match of code.matchAll(/\\(?:if)?csname([\s\S]*?)\\endcsname/g)) {
      const prefix = match[1].trim().split(/[\\#]/)[0].replace(/\s/g, '');
      for (const record of records)
        if (!prefix || record.name.startsWith(prefix)) names.add(record.name);
    }
    for (const match of code.matchAll(/\\@ifundefined\s*\{([A-Za-z@][A-Za-z@0-9.-]*)\}/g))
      names.add(match[1]);
    return names;
  }

  function prune(preamble, body) {
    const records = declarations(preamble);
    let outside = '',
      position = 0;
    for (const record of records) {
      outside += preamble.slice(position, record.start);
      position = record.end;
    }
    outside += preamble.slice(position);
    const used = references(outside + '\n' + body, records);
    let changed = true;
    while (changed) {
      changed = false;
      for (const record of records)
        if (used.has(record.name)) {
          for (const dependency of references(record.definition, records))
            if (!used.has(dependency)) {
              used.add(dependency);
              changed = true;
            }
        }
    }
    let result = '',
      cursor = 0;
    const removed = [];
    for (const record of records) {
      let start = record.start,
        end = record.end;
      if (used.has(record.name)) {
        result += preamble.slice(cursor, end);
      } else {
        // Drop a whole declaration line when it contains nothing else. Do not
        // normalize whitespace inside retained definitions or the document body.
        const lineStart = preamble.lastIndexOf('\n', start - 1) + 1;
        const nextLine = preamble.indexOf('\n', end);
        const lineEnd = nextLine < 0 ? preamble.length : nextLine;
        if (
          lineStart >= cursor &&
          /^[ \t]*$/.test(preamble.slice(lineStart, start)) &&
          /^[ \t\r]*$/.test(preamble.slice(end, lineEnd))
        ) {
          start = lineStart;
          end = nextLine < 0 ? lineEnd : nextLine + 1;
        }
        result += preamble.slice(cursor, start);
        removed.push(record.name);
      }
      cursor = end;
    }
    result += preamble.slice(cursor);
    return {
      preamble: result,
      before: records.length,
      after: records.length - removed.length,
      removed,
    };
  }

  function profile(language) {
    return (
      '\n% Visual reading profile: original mathematical content is unchanged.\n' +
      '% Native font setup avoids requiring a new class file in the offline cache.\n' +
      '\\makeatletter\\renewcommand\\normalsize{\\@setfontsize\\normalsize{12}{14.5}}\\makeatother\n' +
      '\\makeatletter\\input{t1lmtt.fd}\\DeclareFontShape{T1}{lmtt}{m}{n}{<->ec-lmtt10}{}\\makeatother\n' +
      '\\makeatletter\\input{ts1lmr.fd}\\DeclareFontShape{TS1}{lmr}{m}{n}{<->ts1-lmr10}{}\\makeatother\n' +
      '\\DeclareFontShape{T1}{lmr}{m}{it}{<->ec-lmri10}{}\n' +
      '\\DeclareFontShape{TS1}{lmr}{m}{it}{<->ts1-lmri10}{}\n' +
      '\\geometry{a4paper,margin=2.75cm,headheight=44pt,footskip=20pt}\n' +
      '\\definecolor{primaryblue}{HTML}{003366}\n' +
      '\\definecolor{thmrust}{HTML}{803600}\n' +
      '\\definecolor{corcyan}{HTML}{005366}\n' +
      '\\definecolor{exgreen}{HTML}{006030}\n' +
      '\\definecolor{exzoctan}{HTML}{005555}\n' +
      '\\definecolor{attred}{HTML}{A00000}\n' +
      '\\definecolor{obschar}{HTML}{333333}\n' +
      '\\hypersetup{colorlinks=true,linkcolor=primaryblue,urlcolor=primaryblue,citecolor=primaryblue,pdflang={' +
      (language === 'en' ? 'en-GB' : 'it-IT') +
      '}}\n' +
      '\\AtBeginDocument{\\linespread{1.5}\\normalsize\\raggedright\\raggedbottom\n' +
      '  \\setlength{\\parindent}{0pt}\\setlength{\\parskip}{0.7\\baselineskip}\n' +
      '  \\setlength{\\emergencystretch}{2em}\\clubpenalty=3000\\widowpenalty=3000}\n'
    );
  }

  function document(source, options = {}) {
    const marker = '\\begin{document}';
    const boundary = source.indexOf(marker);
    if (boundary < 0) throw new Error('Missing LaTeX document body');
    const body = source.slice(boundary);
    const reduced = prune(source.slice(0, boundary), body);
    const preamble = reduced.preamble;
    return {
      tex: preamble + profile(options.language) + body,
      stats: { before: reduced.before, after: reduced.after, removed: reduced.removed },
    };
  }

  const api = Object.freeze({ document, prune, declarations, profile });
  root.MateLatexReadability = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
