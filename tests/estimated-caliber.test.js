import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeExposure } from '../services/geminiService.ts';

// The model's answer is made up here; only our own calculation on top of it is tested.
async function range(stats) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ visibilityScores: [], readinessScore: {} });
  try {
    const { estimatedCaliber } = await analyzeExposure({
      gender: 'Male', videoType: 'None', coachesContacted: 0, responsesReceived: 0, offersReceived: 0,
      seasons: [{ year: 2026, competitiveLevel: 'High_School', mainRole: 'Key_Starter', gamesPlayed: 20, minutesPlayedPercent: 80, ...stats }],
    });
    return [estimatedCaliber.rangeLow, estimatedCaliber.rangeHigh];
  } finally { globalThis.fetch = originalFetch; }
}

test('goals and assists count only when both were answered; an empty one is not a zero', async () => {
  assert.deepEqual(await range({ goals: 10, assists: 0 }), [31, 45]);
  assert.deepEqual(await range({ goals: 0, assists: 0 }), [25, 45]);
  assert.deepEqual(await range({ goals: 10, assists: null }), [25, 45]);
  assert.deepEqual(await range({ goals: null, assists: 10 }), [25, 45]);
  assert.deepEqual(await range({ goals: null, assists: null }), [25, 45]);
});
