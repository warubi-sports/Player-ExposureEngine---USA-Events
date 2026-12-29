import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeExposure } from '../services/geminiService.ts';

// The model's answer is made up here (90 in all three); only our own calculation on top of it is tested.
async function verified(season, videoType = 'Edited_Highlight_Reel') {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ visibilityScores: [], readinessScore: { athletic: 90, technical: 90, tactical: 90 } });
  try {
    const { verifiedReadiness: v } = await analyzeExposure({
      gender: 'Male', videoType, coachesContacted: 30, responsesReceived: 0, offersReceived: 0,
      seasons: [{ year: 2026, mainRole: 'Key_Starter', gamesPlayed: 20, minutesPlayedPercent: 80, goals: 0, assists: 0, ...season }],
    });
    assert.equal(v.athletic, v.technical);
    assert.equal(v.athletic, v.tactical);
    return v.athletic;
  } finally { globalThis.fetch = originalFetch; }
}

test('MLS NEXT and professional leagues count in full, like the level below them', async () => {
  assert.equal(await verified({ competitiveLevel: 'MLS_NEXT' }), 90);
  assert.equal(await verified({ competitiveLevel: 'Professional' }), 90);
  assert.equal(await verified({ competitiveLevel: 'MLS_NEXT' }, 'Raw_Game_Footage'), 77);
});

test('a stronger league never counts less than a weaker one', async () => {
  const named = ['MLS_NEXT', 'ECNL_GA', 'ECNL_RL_USYS_USL', 'NPL_Regional', 'High_School'];
  const other = ['Professional', 'Semi_Professional', 'Amateur', 'Recreational'];
  for (const [levels, expected] of [[named, [90, 90, 68, 54, 45]], [other, [90, 90, 68, 45]]]) {
    const got = [];
    for (const competitiveLevel of levels) got.push(await verified({ competitiveLevel }));
    assert.deepEqual(got, expected);
  }
});

test('an answer without a known league still counts as the lowest level', async () => {
  assert.equal(await verified({}), 45);
  assert.equal(await verified({ competitiveLevel: 'Something_New' }), 45);
});
