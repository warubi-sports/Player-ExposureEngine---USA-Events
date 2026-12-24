// The answers the score is calculated from. Without them there is no score: an unanswered
// question is never read as "average", "zero" or "no". Used by the form before it asks for a
// score and by api/analyze.ts before it calculates one. Height, dominant foot, goals, assists,
// test score, honors and events are optional: they go out empty and the rules skip them.
const RATINGS = ['speed', 'strength', 'endurance', 'workRate', 'technical', 'tactical'];

const text = (value) => typeof value === 'string' && value.trim() !== '';
const number = (value) => typeof value === 'number' && Number.isFinite(value);

/** Names of the needed answers that are missing, in the order of the form. */
export function missingAnswers(profile) {
  const seasons = Array.isArray(profile?.seasons) ? profile.seasons : [];
  const everySeason = (check) => seasons.length > 0 && seasons.every(check);
  return [
    ['gender', text(profile?.gender)],
    ['graduation year', number(profile?.gradYear) && profile.gradYear > 0],
    ['date of birth', text(profile?.dateOfBirth)],
    ['position', text(profile?.position)],
    ['player ratings', RATINGS.every((key) => text(profile?.athleticProfile?.[key]))],
    ['GPA', number(profile?.academics?.gpa)],
    ['season year', everySeason((s) => number(s?.year))],
    ['competitive level', everySeason((s) => text(s?.competitiveLevel))],
    ['role', everySeason((s) => text(s?.mainRole))],
    ['games played', everySeason((s) => number(s?.gamesPlayed))],
    ['minutes played', everySeason((s) => number(s?.minutesPlayedPercent))],
    ['video', text(profile?.videoType)],
    ['coaches emailed', number(profile?.coachesContacted)],
    ['personal replies', number(profile?.responsesReceived)],
    ['concrete offers', number(profile?.offersReceived)],
  ].filter(([, answered]) => !answered).map(([name]) => name);
}
