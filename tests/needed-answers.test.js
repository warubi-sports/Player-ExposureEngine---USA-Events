import test from 'node:test';
import assert from 'node:assert/strict';
import { missingAnswers } from '../lib/needed-answers.js';

const season = {
  year: 2026, competitiveLevel: 'High_School', mainRole: 'Bench', gamesPlayed: 0, minutesPlayedPercent: 0,
  goals: null, assists: null, teamName: '', honors: '',
};
const complete = {
  gender: 'Female', gradYear: 2027, dateOfBirth: '2009-05-05', position: 'GK', height: null, dominantFoot: null,
  athleticProfile: { speed: 'Average', strength: 'Average', endurance: 'Average', workRate: 'Average', technical: 'Average', tactical: 'Average' },
  academics: { graduationYear: 2027, gpa: 3.1, testScore: '' },
  seasons: [season], videoType: 'None', coachesContacted: 0, responsesReceived: 0, offersReceived: 0,
};

test('a complete profile needs nothing, and a typed zero is an answer', () => {
  assert.deepEqual(missingAnswers(complete), []);
});

test('the empty form is asked for every needed answer, in the order of the form', () => {
  const all = ['gender', 'graduation year', 'date of birth', 'position', 'player ratings', 'GPA', 'season year', 'competitive level',
    'role', 'games played', 'minutes played', 'video', 'coaches emailed', 'personal replies', 'concrete offers'];
  const empty = {
    gender: null, gradYear: null, dateOfBirth: '', position: null, videoType: null, coachesContacted: null, responsesReceived: null, offersReceived: null,
    academics: { gpa: null }, athleticProfile: { speed: null, strength: null, endurance: null, workRate: null, technical: null, tactical: null },
    seasons: [{ year: null, competitiveLevel: null, mainRole: null, gamesPlayed: null, minutesPlayedPercent: null }],
  };
  assert.deepEqual(missingAnswers(empty), all);
  for (const nothing of [undefined, null, {}, { seasons: [] }, { seasons: 'x' }]) assert.deepEqual(missingAnswers(nothing), all);
});

test('each needed answer is noticed on its own', () => {
  const without = (change) => missingAnswers({ ...complete, ...change });
  assert.deepEqual(without({ videoType: '' }), ['video']);
  assert.deepEqual(without({ athleticProfile: { ...complete.athleticProfile, tactical: null } }), ['player ratings']);
  assert.deepEqual(without({ academics: { gpa: NaN } }), ['GPA']);
  assert.deepEqual(without({ coachesContacted: '5' }), ['coaches emailed']);
  assert.deepEqual(without({ seasons: [season, { ...season, minutesPlayedPercent: null }] }), ['minutes played']);
  assert.deepEqual(without({ seasons: [season, null] }), ['season year', 'competitive level', 'role', 'games played', 'minutes played']);
});
