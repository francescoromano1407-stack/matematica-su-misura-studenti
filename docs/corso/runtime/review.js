(function (root) {
  'use strict';
  const Engine = root.MateEngine || (typeof require === 'function' ? require('./engine.js') : null);
  function suggestions(
    attempt,
    questions,
    book,
    preferences,
    unlocked,
    revisions = [],
    attempts = []
  ) {
    const grouped = new Map(),
      allowed = new Set(unlocked);
    for (const evidence of attempt.questionEvidence || []) {
      if (evidence.outcome !== 'incorrect') continue;
      const q = questions.find(
        q => q.questionId === evidence.questionId && q.questionVersion === evidence.questionVersion
      );
      if (!q) continue; // Never reinterpret an old answer using another version.
      const targets =
        evidence.reviewTargets ||
        (attempt.mappingVersion === q.mappingVersion ? q.reviewTargets : []);
      for (const target of targets) {
        const module = book.modules.find(m => m.id === target.moduleId);
        if (
          module &&
          target.variant !== Engine.resolve(target.moduleId, preferences).selectedVariant
        )
          continue;
        const material = module?.materials?.[target.variant];
        const status = !module
          ? 'unavailable'
          : !allowed.has(target.moduleId)
            ? 'locked'
            : preferences.decisions?.[target.moduleId] === 'exclude'
              ? 'excluded'
              : !material ||
                  material.version !== target.materialVersion ||
                  !material.references[target.sectionId]
                ? 'unavailable'
                : 'available';
        const key = [
          target.moduleId,
          target.variant,
          target.materialVersion,
          target.sectionId,
          target.supportType,
        ].join(':');
        const revision = revisions.find(r => r.attemptId === attempt.attemptId);
        if (!grouped.has(key))
          grouped.set(key, {
            ...target,
            key,
            status,
            questionIds: [],
            attemptId: attempt.attemptId,
            date: attempt.date,
            revisionDate: revision?.date || null,
            reviewState: revision ? 'declared' : 'suggested',
            laterResponses: [],
          });
        const item = grouped.get(key);
        item.questionIds.push(q.questionId);
        const at = attempts.findIndex(a => a.attemptId === attempt.attemptId);
        for (const later of attempts.filter(
          (a, i) => a.date > attempt.date || (a.date === attempt.date && at >= 0 && i > at)
        ))
          for (const e of later.questionEvidence || [])
            if (e.questionId === q.questionId && e.questionVersion === q.questionVersion)
              item.laterResponses.push({
                attemptId: later.attemptId,
                questionId: e.questionId,
                date: later.date,
                outcome: e.outcome,
              });
      }
    }
    return [...grouped.values()];
  }
  const api = { suggestions };
  root.MateReview = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
