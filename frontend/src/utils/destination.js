// Pages a login may return to. Anything else falls back to the practice page.
const pages = /^\/(home|practice|dashboard|contest|learn|roadmap|revision|peer|events|compiler|plan|sheets|leaderboard|interview)$/;
const details = /^\/(peer\/[a-f0-9]{32}|problem\/[a-f0-9]{24}(\?event=[a-f0-9]{24})?|events\/[a-f0-9]{24}(\?invite=[a-f0-9]{32})?)$/;
export default function safeDestination(from) {
  return typeof from === 'string' && (pages.test(from) || details.test(from)) ? from : '/home';
}
