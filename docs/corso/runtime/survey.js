(function (root) {
  'use strict';
  const fresh = () => ({
    generalPreference: null,
    goal: null,
    familiarity: {},
    presentation: { largeText: false },
    formats: {},
    decisions: {},
    answers: {},
  });
  const api = {
    version: '3.0.0',
    fresh,
    goals: [
      ['theory', 'Comprendere la teoria'],
      ['practice', 'Esercitarsi'],
      ['both', 'Entrambi'],
    ],
    familiarity: [
      ['new', 'È nuovo per me'],
      ['some', 'L’ho già incontrato'],
      ['familiar', 'Mi è familiare'],
    ],
  };
  root.MateSurvey = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
