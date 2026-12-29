// What a player reads when the score does not come. The technical reason stays in the console.
// Our own sentences from services/geminiService.ts and api/analyze.ts that already help a person:
const WRITTEN_FOR_PEOPLE = /^(You've reached the analysis limit|Scout referrals are paused|Please answer first)/;

export function errorMessage(error) {
  // fetch() throws a TypeError when no answer came at all, in every browser
  if (error instanceof TypeError) return 'We could not reach our server. Check your internet connection and try again. Your answers are still here.';
  if (error instanceof Error && WRITTEN_FOR_PEOPLE.test(error.message)) return error.message;
  return 'We could not calculate your score. Please try again. Your answers are still here.';
}
