(function (root) {
  'use strict';
  const Engine = root.MateEngine || (typeof require === 'function' ? require('./engine.js') : null);
  function assertUnlocked(plan) {
    if (
      plan.included.some(
        r => r.accessLocked || (root.MateProgress && !root.MateProgress.isUnlocked(r.id))
      )
    )
      throw new Error('Il documento contiene un modulo ancora da sbloccare.');
  }
  function bytes(data) {
    if (data instanceof Uint8Array) return data;
    const s = atob(data),
      a = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function clean(s) {
    return String(s)
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—−]/g, '-')
      .replace(/→/g, '->')
      .replace(/[^\x20-\x7e\xa0-\xff]/g, '');
  }
  // PDF composition: cover and navigation surround the selected material pages.
  async function compose(book, plan, options = {}) {
    assertUnlocked(plan);
    const en = options.language === 'en',
      t = (it, eng) => (en ? eng : it);
    const reviewLabel = r =>
      en
        ? 'Module ' +
          Number(r.moduleId.slice(1)) +
          ' — ' +
          (book.editions?.en?.modules?.[r.moduleId]?.[r.variant]?.title || r.label) +
          (r.sectionId.match(/-u(\d+)/)
            ? ' · Unit ' +
              Number(r.moduleId.slice(1)) +
              '.' +
              Number(r.sectionId.match(/-u(\d+)/)[1])
            : '')
        : r.label;
    const lib = root.PDFLib || (typeof require === 'function' ? require('pdf-lib') : null);
    const { PDFDocument, StandardFonts, rgb, PDFName, PDFString } = lib;
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica),
      bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const green = rgb(0.1, 0.3, 0.25),
      muted = rgb(0.35, 0.43, 0.38),
      cream = rgb(0.96, 0.97, 0.94);
    const media =
      options.media ||
      book.videos
        .filter(v => plan.videos.includes(v.id))
        .map(v => ({
          ...v,
          modules: plan.included.filter(r => r.videos.includes(v.id)).map(r => r.id),
        }));
    const entries = Engine.composition(book, plan, options),
      chunks = [];
    for (const entry of entries) {
      let part;
      try {
        part = await PDFDocument.load(bytes(entry.module.pdf[entry.variant].data));
      } catch (cause) {
        const error = new Error(
          t(
            'Non riesco a leggere il materiale del modulo ',
            'Cannot read the material for module '
          ) +
            entry.moduleId.slice(1) +
            ' (' +
            entry.variant +
            '). ' +
            t(
              'Riprova con una copia integra del sito. I progressi sono conservati.',
              'Try again with an intact copy of the site. Your progress is preserved.'
            ),
          { cause }
        );
        error.code = 'MATERIAL_UNREADABLE';
        throw error;
      }
      chunks.push({ ...entry, m: entry.module, part, count: part.getPageCount() });
    }
    const tocPages = Math.max(1, Math.ceil(chunks.length / 22));
    const add = () => doc.addPage([595.28, 841.89]);
    function tx(p, s, x, y, size = 11, f = font, color = green) {
      p.drawText(clean(s), { x, y, size, font: f, color });
    }
    function wrapped(p, s, x, y, width = 497, size = 10, line = 15, f = font) {
      let text = '',
        yy = y;
      for (const word of clean(s).split(/\s+/)) {
        if (text && f.widthOfTextAtSize(text + ' ' + word, size) > width) {
          tx(p, text, x, yy, size, f);
          yy -= line;
          text = word;
        } else text += (text ? ' ' : '') + word;
      }
      if (text) tx(p, text, x, yy, size, f);
      return yy - line;
    }
    function link(p, label, uri, x, y, size = 9) {
      tx(p, label, x, y, size, font);
      const a = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [x, y - 2, Math.min(550, x + font.widthOfTextAtSize(clean(label), size)), y + 12],
        Border: [0, 0, 0],
        A: { S: 'URI', URI: PDFString.of(uri) },
      });
      p.node.addAnnot(doc.context.register(a));
    }
    const cover = add();
    cover.drawRectangle({ x: 0, y: 500, width: 595.28, height: 341.89, color: cream });
    tx(cover, t("MATEMATICA PER L'ECONOMIA 1", 'MATHEMATICS FOR ECONOMICS 1'), 49, 776, 10, bold);
    tx(cover, t('Il tuo quaderno,', 'Your workbook,'), 49, 702, 35, bold);
    tx(cover, t('su misura.', 'your way.'), 49, 657, 35, bold);
    wrapped(
      cover,
      t(
        'Scegli come studiare; le verifiche sbloccano i moduli e indicano che cosa ripassare.',
        'Choose how to study; assessments unlock modules and suggest what to review.'
      ),
      49,
      604,
      480,
      12,
      19
    );
    tx(
      cover,
      `${plan.counts.included} ${t('moduli', plan.counts.included === 1 ? 'module' : 'modules')} / ${plan.counts.A} A / ${plan.counts.B} B / ${plan.counts.base} base`,
      49,
      474,
      12,
      bold
    );
    let cy = wrapped(
      cover,
      t(
        'Tutti i moduli sono compilati da LaTeX. Il formato base conserva gli appunti, comprese dimostrazioni e tavole, con correzioni editoriali segnalate nel testo. Le alternative sviluppano gli argomenti con spiegazioni, casi svolti ed esercizi.',
        'All modules are compiled from LaTeX. The base version preserves the notes, including proofs and tables, with editorial corrections marked in the text. The alternatives develop the topics through explanations, worked examples and exercises.'
      ),
      49,
      435,
      485,
      11,
      17
    );
    if (en)
      cy = wrapped(
        cover,
        'The language of each included material is shown in the contents. Original videos retain their source language.',
        49,
        cy - 5,
        485,
        10,
        15
      );

    cy = wrapped(
      cover,
      options.source
        ? t(
            'Dopo le alternative hai richiesto anche il testo base. I moduli già in formato base non vengono duplicati.',
            'You also requested the base notes after alternative versions. Modules already using the base version are not duplicated.'
          )
        : t(
            'Hai scelto una sola versione per modulo. Il sorgente LaTeX del percorso è scaricabile dall’app e incluso nel pacchetto ZIP.',
            'You chose one version per module. The LaTeX source is available in the app and included in the ZIP package.'
          ),
      49,
      cy - 10,
      485,
      10,
      15
    );
    cy = wrapped(
      cover,
      t(
        `${plan.excluded.length} argomenti non inclusi: esclusi per scelta o ancora da sbloccare. Solo i moduli sbloccati possono essere inclusi.`,
        `${plan.excluded.length} topics not included: excluded by choice or still locked. Only unlocked modules can be included.`
      ),
      49,
      cy - 14,
      485,
      11,
      17
    );
    cy = wrapped(
      cover,
      media.length
        ? t(
            `${media.length} MP4 associati a questo percorso. Nell’elenco finale trovi nomi e collegamenti. Per aprire le copie esterne, estrai il pacchetto ZIP mantenendo la cartella video accanto al PDF. La gestione dei collegamenti dipende dal lettore PDF; i file restano apribili singolarmente.`,
            `${media.length} MP4 files accompany this workbook. The final list gives filenames and links. Extract the ZIP with the video folder next to the PDF. Link support depends on your PDF reader; files can also be opened separately.`
          )
        : t(
            'Non sono stati selezionati video. Puoi aggiungerli o associarli dall’app.',
            'No videos selected. You can add or associate them in the app.'
          ),
      49,
      cy - 14,
      485,
      11,
      17
    );
    if (options.embedVideos && media.length)
      cy = wrapped(
        cover,
        t(
          'Gli MP4 sono anche allegati al PDF. Usa un lettore con supporto agli allegati; su Android puoi sempre usare gli MP4 esterni.',
          'The MP4 files are also attached to the PDF. Use a reader supporting attachments, or open the separate MP4 files.'
        ),
        49,
        cy - 10,
        485,
        10,
        15
      );
    tx(
      cover,
      t(
        'Fonte: appunti del corso trascritti da Francesco Romano.',
        'Source: course notes transcribed by Francesco Romano.'
      ),
      49,
      112,
      10
    );
    tx(
      cover,
      t(
        `Algoritmo ${plan.version} / Preferenze modificabili / Salvataggio locale`,
        `Algorithm ${plan.version} / Editable preferences / Local storage`
      ),
      49,
      91,
      9
    );

    const tocs = Array.from({ length: tocPages }, () => add());
    tocs.forEach(p =>
      tx(p, t('La composizione del tuo percorso', 'Your workbook contents'), 49, 774, 23, bold)
    );
    let pageNo = 2 + tocPages;
    const ranges = [],
      destinations = {};
    chunks.forEach((chunk, i) => {
      const toc = tocs[Math.floor(i / 22)],
        y = 736 - (i % 22) * 24;
      tx(toc, chunk.m.id.slice(1) + ' ' + chunk.m.title, 49, y, 9, bold);
      tx(
        toc,
        chunk.variant + ' ' + chunk.language.toUpperCase() + ' | ' + t('pag. ', 'p. ') + pageNo,
        465,
        y,
        9
      );
      chunk.start = pageNo;
      ranges.push({
        id: chunk.moduleId,
        start: pageNo,
        pages: chunk.count,
        variant: chunk.variant,
        materialVersion: chunk.materialVersion,
      });
      for (const [sectionId, ref] of Object.entries(chunk.material.references))
        destinations[[chunk.moduleId, chunk.variant, sectionId].join(':')] = {
          page: pageNo + ref.page - 1,
          sectionId,
          moduleId: chunk.moduleId,
          variant: chunk.variant,
        };
      pageNo += chunk.count;
    });
    if (!chunks.length)
      wrapped(
        tocs[0],
        t(
          'Nessun modulo incluso. Il documento contiene soltanto questo riepilogo. Puoi modificare le inclusioni negli argomenti.',
          'No modules included. This document contains only this summary. You can change your selection in Topics.'
        ),
        49,
        720,
        490,
        12,
        19
      );
    for (const chunk of chunks) {
      const pages = await doc.copyPages(chunk.part, chunk.part.getPageIndices());
      pages.forEach(p => {
        p.node.delete(PDFName.of('Annots'));
        doc.addPage(p);
      });
    }
    function destinationLink(page, rect, destination, top) {
      const dest = doc.getPage(destination - 1);
      const a = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: rect,
        Border: [0, 0, 0],
        Dest: [dest.ref, PDFName.of('XYZ'), null, top ?? dest.getHeight(), null],
      });
      page.node.addAnnot(doc.context.register(a));
    }
    // Recreate only destinations present in the final composition. Omitted modules stay omitted.
    for (const chunk of chunks)
      for (const link of chunk.material.links || []) {
        const page = doc.getPage(chunk.start + link.page - 2),
          h = page.getHeight(),
          r = link.rect,
          rect = [r[0], h - r[3], r[2], h - r[1]];
        if (link.video) {
          if (media.some(v => v.name === link.video)) {
            const annotation = doc.context.obj({
              Type: 'Annot',
              Subtype: 'Link',
              Rect: rect,
              Border: [0, 0, 0],
              A: { S: 'URI', URI: PDFString.of('video/' + encodeURIComponent(link.video)) },
            });
            page.node.addAnnot(doc.context.register(annotation));
          }
          continue;
        }
        const target = chunks.find(
          c => c.moduleId === link.targetModuleId && c.variant === link.targetVariant
        );
        if (!target) continue;
        destinationLink(
          page,
          rect,
          target.start + link.targetPage - 1,
          doc.getPage(target.start + link.targetPage - 2).getHeight() - link.top
        );
      }

    const reviewReferences = [],
      seen = new Set();
    for (const review of options.reviews || []) {
      const key = [review.moduleId, review.variant, review.sectionId].join(':'),
        target = destinations[key];
      const material = entries.find(
        e => e.moduleId === review.moduleId && e.variant === review.variant
      );
      if (
        !target ||
        seen.has(key) ||
        (material.materialVersion !== review.materialVersion &&
          material.material.translationOfVersion !== review.materialVersion)
      )
        continue;
      seen.add(key);
      reviewReferences.push({
        ...target,
        label: review.label,
        questionIds: review.questionIds,
        evidence: review.evidence,
      });
    }
    for (let i = 0; i < reviewReferences.length; i += 18) {
      const p = add();
      tx(p, t('Indicazioni di ripasso', 'Review suggestions'), 49, 774, 23, bold);
      reviewReferences.slice(i, i + 18).forEach((r, j) => {
        const y = 733 - j * 35;
        wrapped(
          p,
          reviewLabel(r) + ' · ' + r.variant + ' · ' + t('pag. ', 'p. ') + r.page,
          49,
          y,
          480,
          10,
          13
        );
        destinationLink(p, [49, y - 17, 546, y + 12], r.page);
      });
    }
    for (let i = 0; i < media.length; i += 11) {
      const p = add();
      tx(
        p,
        t('Le animazioni del percorso', 'Original course animations (Italian)'),
        49,
        774,
        24,
        bold
      );
      let yy = 741;
      wrapped(
        p,
        t(
          'MP4 scaricabili e riproducibili separatamente. Collegamenti relativi alla cartella video del pacchetto.',
          'MP4 files can be downloaded and played separately. Links refer to the video folder in the package.'
        ),
        49,
        yy,
        497,
        10,
        15
      );
      yy -= 49;
      for (const v of media.slice(i, i + 11)) {
        yy = wrapped(p, `${String(v.id).padStart(2, '0')}  ${v.title}`, 49, yy, 497, 11, 15, bold);
        tx(
          p,
          t('Moduli: ', 'Modules: ') + (v.modules || []).map(id => id.slice(1)).join(', '),
          49,
          yy,
          8
        );
        yy -= 15;
        link(p, v.name, 'video/' + encodeURIComponent(v.name), 49, yy, 8);
        yy -= 25;
      }
    }
    if (options.embedVideos)
      for (const v of media)
        await doc.attach(bytes(v.data), v.name, {
          mimeType: 'video/mp4',
          description: clean(v.title),
        });
    const total = doc.getPageCount();
    doc.getPages().forEach((p, i) => {
      p.drawRectangle({ x: 425, y: 12, width: 154, height: 17, color: rgb(1, 1, 1) });
      tx(p, `${t('Quaderno', 'Workbook')} ${i + 1} / ${total}`, 456, 18, 8);
    });
    doc.setTitle(
      t('Matematica su misura - Il tuo quaderno', 'Matematica su misura - Your workbook')
    );
    doc.setAuthor(
      t(
        'Trascrizione degli appunti: Francesco Romano; composizione locale Matematica su misura',
        'Notes transcribed by Francesco Romano; assembled locally by Matematica su misura'
      )
    );
    doc.setCreator('Matematica su misura ' + plan.version);
    doc.setLanguage(en ? 'en-GB' : 'it-IT');
    // Fixed dates make identical content reproducible and avoid encoding a session timestamp.
    doc.setCreationDate(new Date('2026-09-27T00:00:00Z'));
    doc.setModificationDate(new Date('2026-09-27T00:00:00Z'));
    return {
      data: await doc.save(),
      pages: total,
      ranges,
      destinations,
      reviewReferences,
      materials: entries.map(e => ({
        moduleId: e.moduleId,
        variant: e.variant,
        language: e.language,
        materialVersion: e.materialVersion,
      })),
      media: media.map(({ data, ...rest }) => rest),
    };
  }
  // LaTeX assembly is kept apart from PDF drawing. Each stage returns text;
  // editorial module bodies are copied verbatim except the existing footer rule.
  const TEX_SYMBOLS = {
    '\\': '\\textbackslash{}',
    '{': '\\{',
    '}': '\\}',
    '%': '\\%',
    '$': '\\$',
    '&': '\\&',
    '#': '\\#',
    '_': '\\_',
    '^': '\\textasciicircum{}',
    '~': '\\textasciitilde{}',
    '√': '\\ensuremath{\\surd}',
    'ε': '\\ensuremath{\\varepsilon}',
    'δ': '\\ensuremath{\\delta}',
    'π': '\\ensuremath{\\pi}',
    '∞': '\\ensuremath{\\infty}',
    '≤': '\\ensuremath{\\le}',
    '≥': '\\ensuremath{\\ge}',
    '→': '\\ensuremath{\\to}',
    '×': '\\ensuremath{\\times}',
    '≈': '\\ensuremath{\\approx}',
    '²': '\\textsuperscript{2}',
    '³': '\\textsuperscript{3}',
    '−': '-',
    '—': '---',
    '–': '--',
    '’': "'",
    '‘': "'",
    '“': '``',
    '”': "''",
  };

  // LaTeX composition: keep editorial bodies separate from generated metadata.
  function escapeTex(value) {
    return Array.from(String(value))
      .map(character => TEX_SYMBOLS[character] || character)
      .join('');
  }

  function texPreamble(book, english) {
    if (!english) return book.latexPreamble;
    const base =
      book.editions?.en?.latexPreamble ||
      book.latexPreamble.replace('[italian]{babel}', '[english,italian]{babel}');
    return base + '\n' + Object.values(book.editions?.en?.preambles || {}).join('\n');
  }

  function texSummary(book, plan, english, translate) {
    const counts = `${plan.counts.included} ${translate('moduli', 'modules')}: ${plan.counts.A} A, ${plan.counts.B} B, ${plan.counts.base} base.`;
    const excluded = plan.excluded.map(row =>
      english ? book.editions.en.modules[row.id].B.title : row.title
    );
    let text = '\\section*{' + translate('Il tuo quaderno', 'Your workbook') + '}\n';
    text += escapeTex(counts) + '\n\\par\n';
    text +=
      escapeTex(
        translate(
          'Non inclusi (esclusi o da sbloccare): ',
          'Not included (excluded or still locked): '
        ) + (excluded.join('; ') || translate('nessuno', 'none'))
      ) + '\n';
    if (english)
      text +=
        '\\par The language of each included material is shown in the contents. Original videos retain their source language.\n';
    return text;
  }

  function texModules(entries, english) {
    let text = '';
    for (const entry of entries) {
      const language = english
        ? '\\selectlanguage{' + (entry.language === 'en' ? 'english' : 'italian') + '}\n'
        : '';
      text +=
        '\n' +
        language +
        entry.module.latex[entry.variant].replace('\\fancyfoot[C]{}', '\\fancyfoot[C]{\\thepage}') +
        '\n';
    }
    return text + (english ? '\n\\selectlanguage{english}\n' : '');
  }

  function texReviews(entries, reviews, english, translate) {
    const seen = new Set();
    let text = '';
    for (const review of reviews) {
      const entry = entries.find(
        item => item.moduleId === review.moduleId && item.variant === review.variant
      );
      if (
        !entry ||
        (entry.materialVersion !== review.materialVersion &&
          entry.material.translationOfVersion !== review.materialVersion) ||
        !entry.material.references[review.sectionId]
      )
        continue;

      const key = (entry.material.namespace || review.variant) + '-' + review.sectionId;
      if (seen.has(key)) continue;
      seen.add(key);
      const label = english
        ? 'Review: Module ' + Number(review.moduleId.slice(1)) + ' — ' + entry.module.title
        : 'Ripasso: ' + review.label;
      text +=
        '\n\\par ' +
        escapeTex(label) +
        ' (\\hyperref[' +
        key +
        ']{' +
        translate('pagina', 'page') +
        '~\\pageref*{' +
        key +
        '}}).\n';
    }
    return text;
  }

  function texMedia(media, translate) {
    if (!media.length) return '';
    let text =
      '\n\\clearpage\\section*{' +
      translate('Animazioni del percorso', 'Original course animations (Italian)') +
      '}\n\\begin{itemize}\n';
    for (const video of media) {
      text +=
        '\\item ' +
        escapeTex(video.title) +
        ' - \\href{video/' +
        video.name +
        '}{' +
        escapeTex(video.name) +
        '}\n';
    }
    return text + '\\end{itemize}\n';
  }

  function composeTex(book, plan, options = {}) {
    assertUnlocked(plan);
    const english = options.language === 'en';
    const translate = (italian, translated) => (english ? translated : italian);
    // Validate composition before emitting any module or review destination.
    const entries = Engine.composition(book, plan, options);
    const media = options.media || book.videos.filter(video => plan.videos.includes(video.id));
    const source =
      texPreamble(book, english) +
      '\n\\fancyfoot[C]{\\thepage}\\begin{document}\n' +
      (english ? '\\selectlanguage{english}\n' : '') +
      texSummary(book, plan, english, translate) +
      texModules(entries, english) +
      texReviews(entries, options.reviews || [], english, translate) +
      texMedia(media, translate) +
      '\n\\end{document}\n';
    if (options.layout === 'editorial') return source;
    const readability =
      root.MateLatexReadability ||
      (typeof require === 'function' ? require('./web/documents/latex-readability.js') : null);
    if (!readability) throw new Error('Missing local LaTeX readability component');
    return readability.document(source, { language: options.language }).tex;
  }
  const api = { compose, composeTex, bytes };
  root.MateExport = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
