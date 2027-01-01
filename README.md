# HackOrbit

React coding practice and interview platform with a Node/Express API and MongoDB.

## Development

1. Copy `Backend/.env.example` to `Backend/.env` and supply MongoDB and JWT credentials.
2. Run `npm ci` in both `Backend` and `frontend`.
3. Run `npm run dev` in each directory. Vite proxies `/api` requests to port 5000.
4. Run backend regression checks with `cd Backend && npm test`; build the frontend with `cd frontend && npm run build`.

## Deployment settings

Set backend `FRONTEND_URL` to the exact frontend origin (comma-separated if multiple), `NODE_ENV=production`, and a strong `JWT_KEY`. For frontend and API on different sites, set `COOKIE_SAME_SITE=none`; both must use HTTPS. Browsers that block third-party cookies may require hosting the API under the frontend's site through a reverse proxy.

### Frontend on Vercel, API on Render

Import this repository in Vercel with **Root Directory** set to `frontend`. `frontend/vercel.json` holds the build settings, proxies `/api/*` to `https://hackorbit-9izw.onrender.com` and serves `index.html` for page routes. Leave `VITE_API_URL` unset in Vercel: the checked-in `/api` value keeps login cookies first-party, so `COOKIE_SAME_SITE=lax` works and CORS is not involved. If the Render URL changes, update it in `frontend/vercel.json`. Page visits to the Render URL redirect to the Vercel site; if the site moves, set `SITE_URL` on Render (never to the Render URL itself).

### Calling the API directly instead

Set frontend build variable `VITE_API_URL=https://your-api-host/api`. The checked-in `/api` default requires a reverse proxy in production. Configure the frontend host to rewrite SPA routes to `index.html`. Rebuild from source; do not deploy the old checked-in `frontend/dist` output.

MongoDB connectivity is required at startup. Logout revocations are stored as token hashes with TTL expiry in MongoDB; Redis is not required. Code execution additionally needs the Judge0 credentials used by `Backend/src/utils/problemUtility.js`; interview and AI integrations need their own provider configuration.

The workspace stores drafts locally per user, problem and language. Run displays sample-test output; Submit displays hidden-test counts and verdicts. Local drafts are specific to the current browser.

`Backend/.env` is already tracked in this public repository. Rotate any real credentials stored there and remove that file from tracking; ignoring it alone does not remove existing Git history.

### DSA visualiser and feedback

`/visualizer` is a public learning workspace with bubble, insertion and selection sort, linear and binary search, and undirected BFS/DFS. Inputs are bounded for readable animations; use Apply input & reset after editing. Binary search sorts a working copy and reports its displayed index. Graph traversal covers the component reachable from the chosen start node.

The landing and practice footers offer email, WhatsApp and phone contact. WhatsApp and email drafts require the visitor to press Send in their messaging app. To enable automatic feedback email, configure `SMTP_HOST`, `SMTP_PORT` (587 by default, 465 for implicit TLS), `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in Render environment variables. The recipient is fixed to the site owner's address; visitor email is only used as Reply-To. SMTP failure never reports successful delivery, and drafts remain available. No feedback messages are stored in the database. Public email submissions are limited to ten requests per IP per hour per service instance; use an external rate limiter if scaling to multiple instances.

Validation: `node --test frontend/tests/*.test.mjs`, `npm test --prefix Backend`, and `npm run build --prefix frontend`.

### Dashboard and personal contests

`/dashboard` loads the signed-in user's real profile statistics, recent submissions and saved company interview sessions. `/contest` offers personal timed practice rounds, not scheduled multiplayer events. Logged-out visitors see a sign-in prompt; signing in from these prompts returns them to the requested workspace.

The authenticated `/api/contest` routes persist rounds in MongoDB. Start supports 30, 60 or 90 minutes, chooses up to three actual problems, and limits each user to one active round via a partial unique index. GET resumes rounds and returns the server clock; POST `/:id/finish` closes only an owned round and is idempotent. Progress deduplicates accepted problems submitted within the server-defined round window. Leaving the page does not pause the timer. Sessions are practice records, not ranked competitive results. The UI refreshes progress every 20 seconds, on window focus, or via Refresh progress.

The shared navbar now also appears on the landing page. `/hackorbit-mark.svg` is HackOrbit's original vector brand mark used in the navbar and favicon; `frontend/index.html` defines the browser title and description.

### Learning, revision, peer rooms and scheduled events

- `/learn`: a daily problem shared by all users, persisted per date. The day resets at midnight Asia/Kolkata. Challenge streaks count accepted submissions to each day's recorded daily problem within that IST day; general practice streaks remain separate.
- `/roadmap`: eight concept units with short explanations and review checklists. Concept-review flags are account-backed and separate from actual accepted-problem progress. Problem lists match available bank tags/titles; empty topics do not invent practice content. Visualiser links select the corresponding algorithm.
- `/revision`: account-private notes, learning status and due dates. Use the Notes tab in any coding workspace to save a problem. Due dates are in-app reminders, with no automatic email/WhatsApp notification. Notes are limited to 8000 characters; intervals are 0–365 days.
- Interview reports include AI-evaluated strengths when available, specific review priorities, suggested next steps and browser Print/Save as PDF. Guided sessions retain real checklists and never fabricate scores or strengths.
- `/peer`: authenticated private two-person interview rooms. The host selects a real problem and a 30/45/60-minute duration. A 128-bit random invite link lets the first signed-in guest claim the candidate seat; share it only with the intended friend. Only participants can read room code. The host starts/ends the round, hands over editing, and writes feedback after the round. Code autosaves after a short pause, uses compare-and-set versions to reject stale writes, and syncs through two-second polling. One participant edits at a time; this is a shared coding interview room, with no built-in audio/video. Runs use the existing sample-test judge. Invitations expire after 24 hours, and MongoDB TTL cleanup removes room records about seven days after expiry. Keep a copy of important code/reviews. At most five open rooms per host.
- `/events`: admin-scheduled practice contests. Admins choose 1–10 bank problems, a start at least one minute in the future, and 15–240 minutes. The event page hides problem IDs/titles before start. Participants register before solving, share an absolute server start/end, and see actual standings. Accepted easy/medium/hard problems award 100/200/300 points once each. Ties use elapsed minutes to acceptance plus five minutes per earlier wrong attempt on solved problems; execution errors and Runs have no penalty. Only submissions after registration and inside the contest window count. Equal points/penalties share rank. Results can change while on-time pending submissions finish judging. These are bank-based practice events, not proctored competitions; bank problems remain available in normal practice.

New collections and indexes are defined in `Backend/src/models/growth.js`; no additional paid service, Redis queue, or external scheduling service is needed. Clocks and contest windows are checked on the server. Peer polling requires two signed-in users for a full live-browser test. Tests mock auth and persistence at the HTTP boundary and cover daily date boundaries, revision ownership, room membership/editor permissions/version conflicts, event admin permissions, registration and scoring windows.

### Core problem library, authentication theme and editorial videos

The login/signup pages use the same charcoal surface, orange accent and blue action palette as the landing page. Email/password always works; Google login appears when it is configured (see below). Auth errors appear in the form and invite destinations survive switching between login and signup.

Eight original core problems cover arrays, graph traversal/shortest paths, and dynamic programming. Each includes a whitespace-based input/output contract, examples, hidden edge cases, and JavaScript/C++/Java starter and reference programs. Tests execute every JavaScript and C++ reference against all included cases. Java source is supplied but was not locally compiled in this environment. On the first deployment, the installer adds missing core problems under an existing administrator, records completion and preserves subsequent edits/deletions across restarts. No administrator means installation is skipped. Admins can explicitly restore missing core items from the video manager's Install core practice problems action; existing items are never overwritten. Installation errors are logged without stopping the application.

Editorial uploads now send the exact signed public_id to Cloudinary, normalize quoted environment values, and keep an uploaded asset available for metadata-save retry. The server verifies video ownership namespace, size and provider metadata instead of trusting client URLs/duration. Metadata saves are idempotent. Thumbnails use video-to-JPG URLs, and the problem response serializes the latest saved editorial. Cloudinary must still have valid credentials, video-upload permission and available quota; provider failures appear as actionable messages. Automated upload tests mock the external provider and never transmit a real video.

### Practice expansion

The learning hub links to `/plan` (submission-based next-topic picks), `/sheets` (five original curated company preparation tracks), and `/compiler` (JavaScript, C++, Java and Python with custom stdin and downloadable drafts). Compiler execution uses the existing `JUDGE0_KEY` provider integration; it never evaluates user programs in the web-server process. Each run requests 2 seconds CPU, 5 seconds wall time, 128 MB and no network. Limits are one concurrent run and twelve runs per minute per authenticated user per server process.

Problem workspaces now have progressive authored hints, member discussion threads with replies and hidden-by-default spoilers, and a read-only diff of two of the member's own submissions. Discussions are plain text, at most 3000 characters per message; members can edit/remove their own posts. Removed text is cleared while reply threads remain. No AI API is needed for authored hints or personal recommendations.

Peer rooms record the latest 120 successful saved-code versions and control events atomically with editor version checks. Replay is only available to the two room participants. It is a saved-code timeline, not an audio/video recording; old rooms have no historical snapshots until a new version is saved. Room records retain the existing expiry/TTL policy.

`expanded-problems-v2` installs 50 additional original exercises over 21 topics after MongoDB connects, once an administrator exists. Each contains two examples, two hidden edge cases, language starters and a JavaScript reference solution. The original eight-problem migration stays separate, so upgrading does not restore an administrator's earlier deletions. Existing documents are never overwritten; explicit admin restore still inserts missing seeds. The backend tests validate all 50 schemas and execute all 200 expanded reference test cases. Company sheets are preparation suggestions, not verified company question histories.

### Practice and review tools

- `/analytics`: user-scoped submission metrics (latest 10,000 submissions), with per-problem/language performance history.
- Problem workspace → Custom input: standalone sandboxed testcase execution; does not create a submission or affect scores. Function problems accept the original token format through their existing server driver.
- `/revision`: wrong submissions automatically schedule a private one-day review. Remembered reviews advance through 1/3/7/14-day intervals; forgotten reviews restart at one day. No external notifications are sent.
- `/profile/share`: opt-in public profile settings. `/u/:handle` exposes only explicitly published display fields and aggregate learning progress. Email, code, notes and interview sessions remain private.
- `/admin/quality`: static test/starter/solution configuration checks and issue-report triage. A clean static scan is not a guarantee that an algorithm or testcase is correct.
- Scheduled contest pages link to admin integrity review. Tab-hidden and code-paste events are only collected from contest problem links, during the event window. Clipboard contents are never sent. Structural similarity ignores comments/identifier spelling and excludes short snippets. Signals do not automatically change scores or disqualify users.

### Peer audio/video

Room members can explicitly start/join a WebRTC video call, mute audio, disable the camera, and share a screen. The host initiates negotiation. SDP/ICE messages are scoped to the room's host/candidate and expire after ten minutes; media is not recorded by the application. Closing/leaving the call or ending the interview stops local media tracks.

The default uses public STUN for direct connectivity. Restricted networks require a TURN relay; optionally configure `TURN_URL`, `TURN_USERNAME` and `TURN_CREDENTIAL` in the service environment. Relay credentials are supplied only to authenticated room participants. Do not put production credentials in this repository. Verify two-device audio, video and screen sharing on the intended networks before relying on it for an interview.

### Guest reading, community and AI features

- Guests can browse `/practice` and read `/problem/:id`. Solutions, hints, running and submitting need an account. Code written before login moves to the account's draft. `/sitemap.xml` lists every problem for search engines.
- Saved problems are stored in the account. Problems saved by older versions in the browser are imported once.
- `/leaderboard` is opt-in: members appear only after joining with a display name and optional college. Each problem scores once, at the first accepted submission (easy 10, medium 20, hard 30). Weeks start on Monday, Asia/Kolkata.
- Any member can create up to three active private contests from `/events`. They open only through an invite link, and the organizer cannot compete. Participants who solve at least one problem can open a certificate from two minutes after the end; `/certificate/:code` is public to anyone who has the link.
- AI code review works on the member's own accepted submissions and is stored after the first request. `AI_DAILY_LIMIT` (default 20) caps new reviews per member per day. Reviews send the code to Google Gemini.
- Weak-topic interviews use topics with incorrect submissions. Without AI they use a guided question set based on the same topics.
- Hints and explanations have authored Hinglish versions in `Backend/src/data/hinglish.js`. The AI assistant can also reply in Hinglish.
- `hard-problems-v1` adds 12 hard problems. `extra-hidden-tests-v1` adds four hidden tests to most seed problems, skipping any whose statement was edited. Regenerate them with `node Backend/scripts/generateHiddenTests.js`.
- Run the full HTTP flow against a disposable database with `TEST_MONGO_URL=mongodb://127.0.0.1:27017/hackorbit_test npm test --prefix Backend`.

### Accounts, daily return, placement practice and premium

These features need settings in the Render environment. Without them the rest of the site works and the feature stays off.

| Feature | Variables |
| --- | --- |
| Password reset email | `EMAIL_FROM` and `BREVO_API_KEY` or `RESEND_API_KEY` |
| Google login | `GOOGLE_CLIENT_ID`; add the Vercel URL to the client's Authorised JavaScript origins |
| Premium | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PREMIUM_PRICE_INR` |

The Razorpay webhook is `https://hackorbit-9izw.onrender.com/api/billing/webhook` with the `payment.captured` event. Premium lasts 30 days per payment and does not renew. Start with Razorpay test keys.

- Logins last `SESSION_DAYS` (7). Changing or resetting a password signs out the other devices. Eight failed logins for an email from one address, or 30 from anywhere, block that email for up to 15 minutes.
- Python works in every installed problem through `Backend/src/data/pythonDriver.js`. Official solutions remain JavaScript, C++ and Java.
- The site can be installed as an app. Streak reminders use web push; the keys are created in MongoDB on first use. `.github/workflows/daily-reminder.yml` wakes the API at about 7:10 PM India time. GitHub can delay scheduled runs and pauses them after 60 days without repository activity.
- `/challenge`: two players, one problem, earliest accepted submission wins. Community solutions can be shared only after solving the problem.
- `/sql` runs queries with SQLite in a separate worker with time and memory limits. `/quiz` covers operating systems, DBMS, networks and OOP.
- Resume interviews send the resume text to Google Gemini. HackOrbit does not store the file or its text. AI interviews are limited to `INTERVIEW_DAILY_LIMIT` a day.
- Company assessments use original problems on topics from the company sheets; they are not real company questions.
- `/classes`: students join with a code and can leave. Teachers see first name, solved count, attempts, last active time and weak topics, not email or code.

### Aptitude, GATE and video solutions

- `/aptitude` has quantitative, reasoning and verbal questions and a 30-question, 30-minute mock. `/gate` has ten subjects and a 25-question, 70-minute mini mock (the real paper has 65 questions in 3 hours). A wrong GATE single-choice answer loses one third of its marks.
- Built-in questions are original and live in `Backend/src/data/aptitudeBank.js` and `gateBank.js`. Most numerical answers are calculated by code in those files and `gateSolvers.js`. Administrators add more from `/admin/questions`, without a deploy.
- Mock answers are saved while the member works. The server decides when time is over and keeps a copy of the questions, so editing the bank does not change old results.
- `/admin/video` accepts a YouTube link for each problem and gives a Hinglish recording script made from the problem's authored notes. `/videos` lists the linked videos for everyone. The YouTube player loads only after a click.
