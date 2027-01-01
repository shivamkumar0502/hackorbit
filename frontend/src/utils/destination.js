// Pages a login may return to. Anything else falls back to the practice page.
const pages = /^\/(home|practice|dashboard|contest|learn|roadmap|revision|peer|events|compiler|plan|sheets|leaderboard|interview|challenge|sql|quiz|classes|premium|aptitude|gate|videos)$/;
const details = /^\/((peer|challenge)\/[a-f0-9]{32}|sql\/[a-z0-9-]{2,40}|(quiz|aptitude|gate)\/[a-z]{2,12}|(classes|mock)\/[a-f0-9]{24}|problem\/[a-f0-9]{24}(\?event=[a-f0-9]{24})?|events\/[a-f0-9]{24}(\?invite=[a-f0-9]{32})?)$/;
export default function safeDestination(from) {
  return typeof from === 'string' && (pages.test(from) || details.test(from)) ? from : '/home';
}
