(function (root) {
  'use strict';
  const Answers =
    root.MateAnswers || (typeof require === 'function' ? require('./answer-check.js') : null);
  const Schema =
    root.MateProfileSchema ||
    (typeof require === 'function' ? require('./profile-schema.js') : null);
  const KEY = 'mate-student-progress-v1';
  const fresh = () => ({
    schema: 3,
    name: 'Il mio profilo',
    completed: {},
    firstCompleted: {},
    attempts: [],
    drafts: {},
    supplementNotes: {},
    practice: null,
    preferences: {
      generalPreference: null,
      goal: null,
      familiarity: {},
      presentation: { largeText: false },
    },
    selections: { formats: {}, decisions: {}, answers: {} },
    solutionViews: [],
    optionalAttempts: [],
    revisions: [],
    unlocks: [],
    history: {},
  });
  const moduleId = id => typeof id === 'string' && /^m(0[1-9]|1\d|20)$/.test(id);
  const exerciseId = id => /^(?:[1-9]|1\d|20)\.[1-5]$/.test(id);
  const dateValid = s =>
    typeof s === 'string' &&
    /^\d{4}-\d\d-\d\dT/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString() === s;
  const day = d =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const targetFor = test =>
    test === 'm20' ? null : 'm' + String(Number(test.slice(1)) + 1).padStart(2, '0');
  const strings = (array, length, max) =>
    Array.isArray(array) &&
    array.length === length &&
    array.every(v => typeof v === 'string' && v.length <= max);
  let profile = fresh(),
    storage = null,
    issue = '',
    loadIssue = '',
    recovery = null,
    currentVersion = '';
  function validate(raw) {
    if (
      !raw ||
      ![1, 2, 3].includes(raw.schema) ||
      typeof raw.name !== 'string' ||
      raw.name.length > 80 ||
      !raw.completed ||
      typeof raw.completed !== 'object' ||
      Array.isArray(raw.completed) ||
      !Array.isArray(raw.attempts) ||
      raw.attempts.length > 10000
    )
      throw new Error('Formato del profilo non valido.');
    const next = fresh();
    next.name = raw.name.trim() || next.name;
    for (const [id, date] of Object.entries(raw.completed)) {
      if (!exerciseId(id) || !dateValid(date)) throw new Error('Esercizio o data non validi.');
      next.completed[id] = date;
    }
    if (
      raw.firstCompleted != null &&
      (typeof raw.firstCompleted !== 'object' || Array.isArray(raw.firstCompleted))
    )
      throw new Error('Storico degli esercizi non valido.');
    for (const [id, date] of Object.entries(raw.firstCompleted || raw.completed)) {
      if (!exerciseId(id) || !dateValid(date)) throw new Error('Esercizio o data non validi.');
      next.firstCompleted[id] = date;
    }
    for (const [id, date] of Object.entries(next.completed)) {
      if (!next.firstCompleted[id] || date < next.firstCompleted[id])
        next.firstCompleted[id] = date;
    }
    for (const a of raw.attempts) {
      if (!a || !dateValid(a.date) || !Number.isInteger(a.score))
        throw new Error('Tentativo non valido.');
      if (raw.schema === 1 || a.legacy === true) {
        if (
          !moduleId(a.module) ||
          !strings(a.answers, 3, 1) ||
          !a.answers.every(x => /^[A-D]$/.test(x)) ||
          typeof a.open !== 'string' ||
          !a.open.trim() ||
          a.open.length > 20000 ||
          typeof a.openCorrect !== 'boolean' ||
          a.score < 0 ||
          a.score > 4
        )
          throw new Error('Tentativo precedente non valido.');
        next.attempts.push({
          legacy: true,
          module: a.module,
          date: a.date,
          answers: [...a.answers],
          open: a.open,
          openCorrect: a.openCorrect,
          score: a.score,
          maxScore: 4,
        });
      } else {
        if (
          !moduleId(a.test) ||
          a.module !== targetFor(a.test) ||
          typeof a.version !== 'string' ||
          !/^[a-f0-9]{16}$/.test(a.version) ||
          !strings(a.answers, 5, 80) ||
          !strings(a.notes, 5, 20000) ||
          a.score < 0 ||
          a.score > 5 ||
          typeof a.reviewed !== 'boolean'
        )
          throw new Error('Tentativo non valido.');
        if (a.reviewedAt != null && !dateValid(a.reviewedAt))
          throw new Error('Data di revisione non valida.');
        next.attempts.push({
          test: a.test,
          module: a.module,
          version: a.version,
          date: a.date,
          answers: [...a.answers],
          notes: [...a.notes],
          score: a.score,
          maxScore: 5,
          reviewed: a.reviewed,
          reviewedAt: a.reviewed ? a.reviewedAt || a.date : null,
        });
      }
    }
    if (raw.schema >= 2 && raw.drafts && typeof raw.drafts === 'object')
      for (const [id, d] of Object.entries(raw.drafts)) {
        if (
          !moduleId(id) ||
          !d ||
          typeof d.version !== 'string' ||
          !/^[a-f0-9]{16}$/.test(d.version) ||
          !strings(d.answers, 5, 80) ||
          !strings(d.notes, 5, 20000)
        )
          continue;
        next.drafts[id] = { version: d.version, answers: [...d.answers], notes: [...d.notes] };
      }
    for (const [id, note] of Object.entries(raw.supplementNotes || {}))
      if (exerciseId(id) && typeof note === 'string')
        next.supplementNotes[id] = note.slice(0, 20000);
    const p = raw.practice;
    if (
      p &&
      Array.isArray(p.ids) &&
      p.ids.length <= 100 &&
      p.ids.every(exerciseId) &&
      new Set(p.ids).size === p.ids.length
    ) {
      next.practice = {
        mode: p.mode === 'random' ? 'random' : 'chapter',
        chapter: moduleId(p.chapter) ? p.chapter : 'm01',
        count: Number.isInteger(+p.count) && +p.count >= 1 && +p.count <= 100 ? +p.count : 10,
        ids: p.ids.slice(),
        notes: {},
        hinted: Array.isArray(p.hinted) ? p.hinted.filter(id => p.ids.includes(id)) : [],
        revealed: Array.isArray(p.revealed) ? p.revealed.filter(id => p.ids.includes(id)) : [],
      };
      for (const [id, note] of Object.entries(p.notes || {}))
        if (p.ids.includes(id) && typeof note === 'string')
          next.practice.notes[id] = note.slice(0, 20000);
    }
    return Schema.validateEvidence(Schema.migrate(next, raw, raw.legacyState || null));
  }
  function notify() {
    root.dispatchEvent?.(
      new root.CustomEvent('mate-storage-status', {
        detail: { issue: [loadIssue, issue].filter(Boolean).join(' ') },
      })
    );
  }
  function persist() {
    try {
      if (!storage) throw new Error();
      if (recovery) backup(recovery);
      storage.setItem(KEY, JSON.stringify(profile));
      recovery = null;
      issue = '';
    } catch {
      issue =
        'Salvataggio automatico non disponibile. Esporta una copia dei progressi prima di chiudere.';
    }
    notify();
    return !issue;
  }
  function replaceProfile(next) {
    // Commit to storage before replacing the live profile. A failed backup or write
    // leaves the current in-memory profile intact and available for export.
    try {
      if (!storage) throw new Error();
      backup(JSON.stringify(profile));
      storage.setItem(KEY, JSON.stringify(next));
    } catch {
      issue =
        'Impossibile salvare il profilo importato. Il profilo attuale è conservato. Esporta una copia e libera spazio nel browser prima di riprovare.';
      notify();
      throw new Error(issue);
    }
    profile = next;
    loadIssue = '';
    recovery = null;
    issue = '';
    notify();
  }
  function backup(raw) {
    if (storage) {
      storage.setItem(KEY + '-backup', raw);
      if (!storage.getItem(KEY + '-original')) storage.setItem(KEY + '-original', raw);
    }
  }
  try {
    storage = root.localStorage;
    if (storage) {
      const raw = storage.getItem(KEY);
      if (raw) {
        recovery = raw;
        const parsed = JSON.parse(raw),
          next = validate(parsed);
        if (parsed.schema !== 3) backup(raw);
        profile = next;
        recovery = null;
      }
    }
  } catch {
    loadIssue =
      'Il profilo locale non è leggibile o il browser ne impedisce l’accesso. Puoi importare una copia dei progressi.';
  }
  const passed = a => (a.legacy ? a.score >= 3 : a.score >= 4 || (a.score === 3 && a.reviewed));
  function isUnlocked(id) {
    return id === 'm01' || profile.unlocks.some(u => u.moduleId === id);
  }
  function unlocked() {
    return Array.from({ length: 20 }, (_, i) => 'm' + String(i + 1).padStart(2, '0')).filter(
      isUnlocked
    );
  }
  function recalculate(next, checkpoints) {
    for (const a of next.attempts) {
      if (a.legacy) continue;
      const m = checkpoints.find(m => m.id === a.test);
      if (!m) throw new Error('Test sconosciuto.');
      if (a.version !== m.version) continue;
      if (a.answers.some((answer, i) => !Answers.valid(m.questions[i], answer)))
        throw new Error('Risposta del test non valida.');
      // Validate shape only: historical scores and per-question outcomes are immutable.
    }
    return next;
  }
  function stats(now = new Date()) {
    const ids = unlocked(),
      exerciseCount = Object.keys(profile.firstCompleted).length;
    const week = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    week.setDate(week.getDate() - ((week.getDay() + 6) % 7));
    const month = new Date(now.getFullYear(), now.getMonth(), 1),
      today = day(now);
    const unlockDates = ids
      .filter(id => id !== 'm01')
      .map(id => {
        const a = profile.attempts.find(a => a.module === id && passed(a));
        return a.reviewedAt || a.date;
      });
    const inPeriod = (date, start) =>
      day(new Date(date)) >= day(start) && day(new Date(date)) <= today;
    const periods = [
      ['Oggi', now],
      ['Questa settimana', week],
      ['Questo mese', month],
    ].map(([label, start]) => ({
      label,
      exercises: Object.values(profile.firstCompleted).filter(d => inPeriod(d, start)).length,
      attempts: profile.attempts.filter(a => inPeriod(a.date, start)).length,
      unlocks: unlockDates.filter(d => inPeriod(d, start)).length,
    }));
    const scores = Array.from({ length: 20 }, (_, i) => 'm' + String(i + 1).padStart(2, '0')).map(
      id => {
        const attempts = profile.attempts.filter(
          a => !a.legacy && a.test === id && a.version === currentVersion
        );
        return {
          id,
          target: targetFor(id),
          count: attempts.length,
          first: attempts[0]?.score ?? null,
          last: attempts.at(-1)?.score ?? null,
          best: attempts.length ? Math.max(...attempts.map(a => a.score)) : null,
        };
      }
    );
    return {
      percent: Math.floor((50 * (ids.length - 1)) / 19 + (50 * exerciseCount) / 100),
      exerciseCount,
      unlocked: ids.length,
      attempts: profile.attempts.length,
      historical: profile.attempts.filter(a => a.legacy || a.version !== currentVersion).length,
      activeDays: new Set(
        [...Object.values(profile.firstCompleted), ...profile.attempts.map(a => a.date)].map(d =>
          day(new Date(d))
        )
      ).size,
      periods,
      scores,
      finalPassed: profile.attempts.some(a => !a.legacy && a.test === 'm20' && passed(a)),
    };
  }
  const api = {
    KEY,
    validate,
    stats,
    day,
    isUnlocked,
    unlocked,
    targetFor,
    passed,
    get issue() {
      return [loadIssue, issue].filter(Boolean).join(' ');
    },
    get profile() {
      return profile;
    },
    get recovery() {
      return recovery;
    },
    reconcile(checkpoints) {
      currentVersion = checkpoints[0].version;
      for (const id in profile.drafts)
        if (profile.drafts[id].version !== currentVersion) {
          (profile.history.drafts ||= {})[id] = profile.drafts[id];
          delete profile.drafts[id];
        }
      if (!loadIssue) persist();
    },
    complete(id, done) {
      if (!exerciseId(id)) return;
      if (done) {
        profile.firstCompleted[id] ||= new Date().toISOString();
        profile.completed[id] ||= profile.firstCompleted[id];
      } else if (!done) delete profile.completed[id];
      persist();
    },
    draft(id, value) {
      profile.drafts[id] = value;
      persist();
    },
    attempt(test, answers, notes, checkpoints) {
      const m = checkpoints.find(m => m.id === test);
      if (!m) throw new Error('Test sconosciuto.');
      if (
        !strings(answers, 5, 80) ||
        !strings(notes, 5, 20000) ||
        m.questions.some((q, i) => !Answers.valid(q, answers[i]))
      )
        throw new Error('Risposte o appunti non validi.');
      const date = new Date().toISOString(),
        previous = profile.attempts.filter(a => (a.testId || a.test) === test);
      const seen = q =>
        profile.solutionViews.some(
          e => e.questionId === q.questionId && e.questionVersion === q.questionVersion
        );
      const exposure = q =>
        seen(q)
          ? 'after-solution'
          : profile.history.previousSchema || previous.some(a => a.solutionExposure === 'unknown')
            ? 'unknown'
            : 'not-seen';
      const evidence = m.questions.map((q, i) => ({
        questionId: q.questionId,
        questionVersion: q.questionVersion,
        answer: answers[i],
        outcome: Answers.correct(q, answers[i]) ? 'correct' : 'incorrect',
        assessedSkills: q.assessedSkills,
        sourceModuleIds: q.sourceModuleIds,
        mappingVersion: q.mappingVersion,
        reviewTargets: JSON.parse(JSON.stringify(q.reviewTargets)),
        solutionExposure: exposure(q),
      }));
      const a = {
        attemptId: 'attempt-' + date + '-' + profile.attempts.length,
        testId: test,
        test,
        module: m.unlocks,
        testVersion: m.version,
        version: m.version,
        mappingVersion: m.mappingVersion,
        date,
        answers: [...answers],
        notes: [...notes],
        questionEvidence: evidence,
        score: evidence.filter(e => e.outcome === 'correct').length,
        maxScore: 5,
        reviewed: false,
        reviewedAt: null,
        firstRecorded: previous.length === 0,
        solutionExposure: evidence.some(e => e.solutionExposure === 'after-solution')
          ? 'after-solution'
          : evidence.some(e => e.solutionExposure === 'unknown')
            ? 'unknown'
            : 'not-seen',
      };
      profile = validate({ ...profile, attempts: [...profile.attempts, a] });
      delete profile.drafts[test];
      persist();
      return profile.attempts.at(-1);
    },
    review(attempt) {
      attempt = [...profile.attempts, ...profile.optionalAttempts].find(
        a => a.attemptId === attempt?.attemptId
      );
      if (
        !attempt ||
        attempt.legacy ||
        profile.revisions.some(r => r.attemptId === attempt.attemptId)
      )
        return;
      const date = new Date().toISOString();
      profile.revisions.push({
        attemptId: attempt.attemptId,
        date,
        dateKnown: true,
        kind: 'declared',
      });
      attempt.reviewed = true;
      attempt.reviewedAt = date;
      if (attempt.score === 3 && attempt.module && !isUnlocked(attempt.module))
        profile.unlocks.push({
          moduleId: attempt.module,
          attemptId: attempt.attemptId,
          date,
          source: 'review',
        });
      persist();
    },
    optionalAnswer(q, answer) {
      if (!Number.isInteger(answer) || answer < 0 || answer >= q.options.length)
        throw new Error('Risposta facoltativa non valida.');
      const previous = profile.optionalAttempts.filter(
          a => a.testId === q.testId && a.questionEvidence[0].questionId === q.questionId
        ),
        date = new Date().toISOString();
      const exposure = profile.solutionViews.some(
        e => e.questionId === q.questionId && e.questionVersion === q.questionVersion
      )
        ? 'after-solution'
        : profile.history.previousSchema
          ? 'unknown'
          : 'not-seen';
      const a = {
        attemptId: 'optional-' + date + '-' + profile.optionalAttempts.length,
        date,
        testId: q.testId,
        testVersion: q.questionVersion,
        mappingVersion: q.mappingVersion,
        answers: [String(answer)],
        questionEvidence: [
          {
            questionId: q.questionId,
            questionVersion: q.questionVersion,
            answer: String(answer),
            outcome: answer === q.correct ? 'correct' : 'incorrect',
            assessedSkills: q.assessedSkills,
            sourceModuleIds: q.sourceModuleIds,
            mappingVersion: q.mappingVersion,
            reviewTargets: JSON.parse(JSON.stringify(q.reviewTargets)),
            solutionExposure: exposure,
          },
        ],
        score: Number(answer === q.correct),
        maxScore: 1,
        firstRecorded: previous.length === 0,
        solutionExposure: exposure,
      };
      profile.optionalAttempts.push(a);
      persist();
      return a;
    },
    solutionShown(attempt, question) {
      if (!question?.questionId) return;
      const attemptId = attempt?.attemptId || null;
      if (
        attemptId &&
        ![...profile.attempts, ...profile.optionalAttempts].some(a => a.attemptId === attemptId)
      )
        return;
      const event = {
        attemptId,
        questionId: question.questionId,
        questionVersion: question.questionVersion,
        date: new Date().toISOString(),
      };
      if (
        profile.solutionViews.some(
          e =>
            e.attemptId === event.attemptId &&
            e.questionId === event.questionId &&
            e.questionVersion === event.questionVersion
        )
      )
        return;
      profile.solutionViews.push(event);
      persist();
    },
    savePreferences(state) {
      const next = Schema.preferences(state);
      profile.preferences = {
        generalPreference: next.generalPreference,
        goal: next.goal,
        familiarity: next.familiarity,
        presentation: next.presentation,
      };
      profile.selections = {
        formats: next.formats,
        decisions: next.decisions,
        answers: next.answers,
      };
      profile.history.needsPreference = false;
      persist();
    },
    importChoices(raw) {
      const next = Schema.preferences(raw.schema === 3 ? raw.preferences : raw, raw.schema !== 3),
        candidate = JSON.parse(JSON.stringify(profile));
      candidate.history.previousPreferences = JSON.parse(JSON.stringify(raw));
      candidate.history.needsPreference = true;
      candidate.preferences = {
        generalPreference: next.generalPreference,
        goal: next.goal,
        familiarity: next.familiarity,
        presentation: next.presentation,
      };
      candidate.selections = {
        formats: next.formats,
        decisions: next.decisions,
        answers: next.answers,
      };
      replaceProfile(candidate);
    },
    supplementNote(id, value) {
      if (exerciseId(id)) {
        profile.supplementNotes[id] = value;
        persist();
      }
    },
    savePractice(value) {
      profile.practice = value;
      persist();
    },
    name(value) {
      profile.name = value.trim().slice(0, 80) || 'Il mio profilo';
      return persist();
    },
    import(raw, checkpoints) {
      const next = recalculate(validate(raw), checkpoints);
      replaceProfile(next);
      currentVersion = checkpoints[0].version;
    },
    previous() {
      try {
        return storage?.getItem(KEY + '-backup') || null;
      } catch {
        return null;
      }
    },
    reset() {
      profile = fresh();
      loadIssue = '';
      recovery = null;
      persist();
    },
    export() {
      return JSON.stringify(profile, null, 2);
    },
  };
  root.MateProgress = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
