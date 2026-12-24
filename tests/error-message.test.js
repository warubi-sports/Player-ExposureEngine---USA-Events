import test from 'node:test';
import assert from 'node:assert/strict';
import { errorMessage } from '../lib/error-message.js';

test('no connection, in the words of Chrome, Safari and Firefox', () => {
  for (const words of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.']) {
    assert.match(errorMessage(new TypeError(words)), /^We could not reach our server\./);
  }
});

test('sentences that already help a person are shown as they are', () => {
  for (const words of ["You've reached the analysis limit. Please try again in an hour.",
    'Scout referrals are paused for maintenance. Please try again in an hour.', 'Please answer first: video']) {
    assert.equal(errorMessage(new Error(words)), words);
  }
});

test('technical words never reach the player', () => {
  for (const reason of [new Error('Server configuration error'), new Error('Analysis failed (500)'), new Error('Incomplete visibility scores'),
    new SyntaxError('Unexpected token < in JSON'), 'text', undefined]) {
    assert.equal(errorMessage(reason), 'We could not calculate your score. Please try again. Your answers are still here.');
  }
});
