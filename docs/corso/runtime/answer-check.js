(function (root) {
  'use strict';
  // Compare finite decimal/fraction answers exactly. Never evaluate user input as code.
  function decimal(value) {
    const match = value.match(/^([+-]?)(\d*)(?:\.(\d*))?$/);
    if (!match || !(match[2] || match[3])) return null;
    const digits = (match[2] || '0') + (match[3] || '');
    return {
      n: BigInt(digits) * (match[1] === '-' ? -1n : 1n),
      d: 10n ** BigInt((match[3] || '').length),
    };
  }
  function number(value) {
    if (typeof value !== 'string' || value.length > 80) return null;
    const normalized = value
      .trim()
      .replace(/\u2212/g, '-')
      .replace(/,/g, '.')
      .replace(/\s+/g, '');
    const parts = normalized.split('/');
    if (parts.length > 2) return null;
    const a = decimal(parts[0]),
      b = parts.length === 2 ? decimal(parts[1]) : { n: 1n, d: 1n };
    if (!a || !b || b.n === 0n) return null;
    return { n: a.n * b.d, d: a.d * b.n };
  }
  function correct(question, answer) {
    if (question.kind === 'choice') return answer === question.correct;
    const actual = number(answer),
      expected = number(String(question.correct));
    return !!actual && !!expected && actual.n * expected.d === expected.n * actual.d;
  }
  const api = {
    number,
    correct,
    valid(question, answer) {
      return question.kind === 'choice' ? /^[A-D]$/.test(answer) : number(answer) !== null;
    },
    score(questions, answers) {
      return questions.reduce((sum, q, i) => sum + Number(correct(q, answers[i])), 0);
    },
  };
  root.MateAnswers = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
