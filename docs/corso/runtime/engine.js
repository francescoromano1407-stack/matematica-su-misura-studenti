(function (root) {
  'use strict';
  const VERSION = '3.0.0',
    TYPES = ['A', 'B', 'base'];
  // Uniform provisional editorial decision, not inferred from learners or scores.
  const EDITORIAL = Object.freeze(
    Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => ['m' + String(i + 1).padStart(2, '0'), 'A'])
    )
  );
  const LABELS = {
    A: 'Dalla regola all’applicazione',
    B: 'Dai casi alla regola',
    base: 'Appunti originali del corso',
  };
  // Selection precedence: individual choice, general preference, editorial default.
  function resolve(moduleId, input = {}, editorial = EDITORIAL) {
    const individual = input.formats?.[moduleId],
      general = input.generalPreference;
    const selectionSource = TYPES.includes(individual)
      ? 'individual'
      : TYPES.includes(general)
        ? 'general'
        : 'editorial';
    const selectedVariant =
      selectionSource === 'individual'
        ? individual
        : selectionSource === 'general'
          ? general
          : editorial[moduleId];
    if (!TYPES.includes(selectedVariant))
      throw new Error('Proposta editoriale mancante: ' + moduleId);
    const explanation = {
      individual: 'Scelta specifica per questo modulo.',
      general: 'Segue la tua preferenza generale.',
      editorial: 'Proposta editoriale provvisoria, uniforme e modificabile.',
    }[selectionSource];
    return { moduleId, selectedVariant, selectionSource, explanation };
  }
  // Derive the plan without modifying preferences, material data or unlock state.
  function analyze(modules, input = {}) {
    const allowed = new Set(input.unlocked || ['m01']);
    allowed.add('m01');
    const rows = modules.map(m => {
      const d = resolve(m.id, input),
        decision = ['include', 'exclude', 'unsure'].includes(input.decisions?.[m.id])
          ? input.decisions[m.id]
          : 'include';
      const accessLocked = !allowed.has(m.id),
        available =
          !!m.materials?.[d.selectedVariant] &&
          !!m.pdf?.[d.selectedVariant]?.data &&
          !!m.latex?.[d.selectedVariant];
      return {
        ...d,
        id: m.id,
        title: m.title,
        variant: d.selectedVariant,
        formatReason: d.explanation,
        decision,
        accessLocked,
        available,
        included: !accessLocked && decision !== 'exclude',
        reason: accessLocked
          ? 'Modulo da sbloccare.'
          : decision === 'exclude'
            ? 'Escluso per tua scelta.'
            : 'Incluso per tua scelta.',
        deps: m.deps || [],
        videos: m.videos || [],
        sourcePages: m.sourcePages,
      };
    });
    const included = rows.filter(r => r.included),
      excluded = rows.filter(r => !r.included),
      omitted = new Set(excluded.map(r => r.id));
    rows.forEach(
      r => (r.omittedPrerequisites = r.included ? r.deps.filter(id => omitted.has(id)) : [])
    );
    const counts = {
      total: rows.length,
      included: included.length,
      excluded: excluded.length,
      A: 0,
      B: 0,
      base: 0,
    };
    included.forEach(r => counts[r.variant]++);
    return {
      version: VERSION,
      rows,
      included,
      excluded,
      counts,
      videos: [...new Set(included.flatMap(r => r.videos))].sort((a, b) => a - b),
      signature: rows.map(r => r.id + ':' + (r.included ? r.variant : 'excluded')).join('|'),
    };
  }
  // Shared ordered composition. Missing materials cause an explicit error, never a fallback.
  function materialFor(book, moduleId, variant, language = 'it') {
    const m = book.modules.find(m => m.id === moduleId);
    if (language !== 'en' || !TYPES.includes(variant)) return m;
    const en = book.editions?.en?.modules?.[moduleId]?.[variant];
    if (!en?.pdf?.data || !en.latex || !en.material)
      throw new Error('English ' + variant + ' material is unavailable for ' + moduleId + '.');
    const snapshot = variant === 'base' && book.editions?.en?.baseSourceSnapshot;
    const previous =
      snapshot?.status === 'previous_edition' &&
      snapshot.translationPending === true &&
      snapshot.modules?.[moduleId]?.version === en.material.translationOfVersion &&
      snapshot.modules?.[moduleId]?.englishPdfSHA256 === en.material.sha256;
    if (en.material.translationOfVersion !== m?.materials?.[variant]?.version && !previous)
      throw new Error('English ' + variant + ' material needs updating for ' + moduleId + '.');
    return {
      ...m,
      title: en.title,
      pdf: { ...m.pdf, [variant]: en.pdf },
      latex: { ...m.latex, [variant]: en.latex },
      materials: { ...m.materials, [variant]: en.material },
      previews: { ...m.previews, [variant]: en.preview },
    };
  }
  function composition(book, plan, options = {}) {
    const entries = [];
    for (const row of plan.included) {
      if (row.accessLocked) throw new Error('Modulo ancora da sbloccare: ' + row.id);
      for (const variant of [
        row.selectedVariant || row.variant,
        ...(options.source && (row.selectedVariant || row.variant) !== 'base' ? ['base'] : []),
      ]) {
        const m = materialFor(book, row.id, variant, options.language);
        const material = m?.materials?.[variant];
        if (!material || !m.pdf?.[variant]?.data || !m.latex?.[variant])
          throw new Error(
            'Materiale ' +
              variant +
              ' non disponibile per ' +
              row.id +
              '. Scegli esplicitamente un’altra versione.'
          );
        entries.push({
          moduleId: row.id,
          variant,
          language: material.language || 'it',
          materialVersion: material.version,
          material,
          row,
          module: m,
        });
      }
    }
    return entries;
  }
  const api = { VERSION, TYPES, LABELS, EDITORIAL, resolve, analyze, composition, materialFor };
  root.MateEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
