(function (root) {
  'use strict';
  const Survey = root.MateSurvey || (typeof require === 'function' ? require('./survey.js') : null);
  const clone = v => JSON.parse(JSON.stringify(v));
  const isModule = id => /^m(0[1-9]|1\d|20)$/.test(id);
  const variant = v => ['A', 'B', 'base'].includes(v);
  const hash = s => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return (h >>> 0).toString(16);
  };
  function preferences(raw = {}, legacy = false) {
    const state = Survey.fresh(),
      old = raw.answers && raw.plan ? raw.answers : raw;
    state.generalPreference = legacy
      ? old.quick === 'base' || (old.mode === 'indifferent' && old.indifferenceConfirmed === true)
        ? 'base'
        : null
      : variant(old.generalPreference)
        ? old.generalPreference
        : null;
    for (const [id, v] of Object.entries(old.formats || {}))
      if (isModule(id) && (legacy ? v === 'base' : variant(v))) state.formats[id] = v;
    for (const [id, v] of Object.entries(old.decisions || {}))
      if (isModule(id) && ['include', 'exclude', 'unsure'].includes(v)) state.decisions[id] = v;
    if (!legacy) {
      state.goal = ['theory', 'practice', 'both'].includes(old.goal) ? old.goal : null;
      for (const [id, v] of Object.entries(old.familiarity || {}))
        if (isModule(id) && ['new', 'some', 'familiar'].includes(v)) state.familiarity[id] = v;
      state.presentation.largeText = old.presentation?.largeText === true;
    }
    if (old.answers && typeof old.answers === 'object') state.answers = clone(old.answers);
    return state;
  }
  function migrate(validated, raw, oldState = null) {
    if (raw.schema === 3) {
      for (const key of ['solutionViews', 'optionalAttempts', 'revisions', 'unlocks'])
        if (raw[key] != null && (!Array.isArray(raw[key]) || raw[key].length > 10000))
          throw new Error('Elenco del profilo non valido: ' + key + '.');
      for (const key of ['preferences', 'selections', 'history'])
        if (raw[key] != null && (typeof raw[key] !== 'object' || Array.isArray(raw[key])))
          throw new Error('Struttura del profilo non valida: ' + key + '.');
    }
    const p = clone(validated);
    p.schema = 3;
    const existing = raw.schema === 3;
    const state = preferences(
      existing ? { ...raw.preferences, ...raw.selections } : oldState || raw.preferences || {},
      !existing
    );
    p.preferences = {
      generalPreference: state.generalPreference,
      goal: state.goal,
      familiarity: state.familiarity,
      presentation: state.presentation,
    };
    p.selections = { formats: state.formats, decisions: state.decisions, answers: state.answers };
    p.solutionViews = existing ? clone(raw.solutionViews || []) : [];
    p.optionalAttempts = existing ? clone(raw.optionalAttempts || []) : [];
    p.revisions = existing ? clone(raw.revisions || []) : [];
    p.unlocks = existing ? clone(raw.unlocks || []) : [];
    p.history = existing
      ? clone(raw.history || {})
      : {
          previousSchema: raw.schema,
          previousPreferences: clone(oldState || raw.preferences || {}),
          needsPreference: true,
        };
    for (let i = 0; i < p.attempts.length; i++) {
      const a = p.attempts[i],
        source = raw.attempts[i];
      Object.assign(
        a,
        existing
          ? clone(source)
          : {
              attemptId: 'legacy-' + hash(JSON.stringify(source)) + '-' + i,
              testId: source.test || source.module,
              testVersion: source.version || 'legacy-v1',
              questionEvidence: [],
              solutionExposure: 'unknown',
              firstRecorded: null,
              mappingVersion: 'unknown',
            }
      );
      if (!existing && a.reviewed)
        p.revisions.push({
          attemptId: a.attemptId,
          date: source.reviewedAt || null,
          dateKnown: !!source.reviewedAt,
          kind: 'declared',
        });
      const passed = a.legacy ? a.score >= 3 : a.score >= 4 || (a.score === 3 && a.reviewed);
      if (a.module && passed && !p.unlocks.some(u => u.moduleId === a.module))
        p.unlocks.push({
          moduleId: a.module,
          attemptId: a.attemptId,
          date: a.reviewedAt || a.date,
          source: existing ? 'quiz' : 'migration',
        });
    }
    return p;
  }
  function validateEvidence(p) {
    const text = (v, max = 200) => typeof v === 'string' && v.length > 0 && v.length <= max;
    const date = s => typeof s === 'string' && Number.isFinite(Date.parse(s));
    function evidence(q) {
      if (
        !q ||
        !text(q.questionId) ||
        !text(q.questionVersion) ||
        !['correct', 'incorrect'].includes(q.outcome)
      )
        throw new Error('Esiti per quesito non validi.');
      if (q.reviewTargets != null) {
        if (!Array.isArray(q.reviewTargets) || q.reviewTargets.length > 100)
          throw new Error('Riferimenti di ripasso non validi.');
        for (const t of q.reviewTargets)
          if (
            !t ||
            !text(t.moduleId) ||
            !variant(t.variant) ||
            !text(t.materialVersion) ||
            !text(t.sectionId) ||
            !text(t.supportType) ||
            !text(t.label, 1000)
          )
            throw new Error('Riferimento di ripasso non valido.');
      }
      if (
        q.sourceModuleIds != null &&
        (!Array.isArray(q.sourceModuleIds) ||
          q.sourceModuleIds.length > 100 ||
          !q.sourceModuleIds.every(id => text(id)))
      )
        throw new Error('Provenienza del quesito non valida.');
      if (
        q.assessedSkills != null &&
        (!Array.isArray(q.assessedSkills) ||
          q.assessedSkills.length > 100 ||
          q.assessedSkills.some(s => !s || !text(s.id) || !text(s.label, 1000)))
      )
        throw new Error('Obiettivi del quesito non validi.');
    }
    const ids = new Set();
    for (const a of p.attempts) {
      if (typeof a.attemptId !== 'string' || a.attemptId.length > 160 || ids.has(a.attemptId))
        throw new Error('Identificativo del tentativo non valido.');
      ids.add(a.attemptId);
      if (
        !['unknown', 'not-seen', 'after-solution'].includes(a.solutionExposure) ||
        !Array.isArray(a.questionEvidence)
      )
        throw new Error('Provenienza del tentativo non valida.');
      if (
        a.questionEvidence.length &&
        (a.questionEvidence.length !== 5 ||
          a.questionEvidence.some(
            q =>
              !q.questionId || !q.questionVersion || !['correct', 'incorrect'].includes(q.outcome)
          ))
      )
        throw new Error('Esiti per quesito non validi.');
      if (
        a.questionEvidence.length &&
        a.questionEvidence.filter(q => q.outcome === 'correct').length !== a.score
      )
        throw new Error('Punteggio incoerente con gli esiti registrati.');
      a.questionEvidence.forEach(evidence);
    }
    for (const a of p.optionalAttempts) {
      if (
        !a ||
        !text(a.attemptId, 160) ||
        ids.has(a.attemptId) ||
        !a.date ||
        !Number.isFinite(Date.parse(a.date)) ||
        !/^optional-m(0[1-9]|1\d|20)$/.test(a.testId) ||
        !a.testVersion ||
        !Array.isArray(a.questionEvidence) ||
        a.questionEvidence.length !== 1 ||
        ![0, 1].includes(a.score)
      )
        throw new Error('Tentativo facoltativo non valido.');
      const e = a.questionEvidence[0];
      if (
        !e.questionId ||
        !e.questionVersion ||
        !['correct', 'incorrect'].includes(e.outcome) ||
        Number(e.outcome === 'correct') !== a.score
      )
        throw new Error('Evidenza facoltativa non valida.');
      evidence(e);
      ids.add(a.attemptId);
    }
    for (const e of p.solutionViews)
      if (
        !e ||
        (e.attemptId !== null && !ids.has(e.attemptId)) ||
        !text(e.questionId) ||
        !text(e.questionVersion) ||
        !date(e.date)
      )
        throw new Error('Visualizzazione della soluzione non valida.');
    for (const e of p.revisions)
      if (!e || !ids.has(e.attemptId) || (e.date !== null && !date(e.date)))
        throw new Error('Revisione non valida.');
    const unlocked = new Set();
    for (const u of p.unlocks) {
      if (!u) throw new Error('Sblocco non valido.');
      const a = p.attempts.find(a => a.attemptId === u.attemptId);
      if (
        !isModule(u.moduleId) ||
        unlocked.has(u.moduleId) ||
        !a ||
        a.module !== u.moduleId ||
        !(a.legacy ? a.score >= 3 : a.score >= 4 || (a.score === 3 && a.reviewed))
      )
        throw new Error('Sblocco privo di evidenza registrata.');
      unlocked.add(u.moduleId);
    }
    return p;
  }
  const api = { preferences, migrate, validateEvidence, hash };
  root.MateProfileSchema = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
