NATIVE ESPORTS — PLATFORM REPOSITORY
====================================

PUBLIC PAGES
  /                 Homepage and organisation overview
  /about/           Organisation information
  /team/            Competitive rosters and staff directory
  /matches/         Fixtures and results
  /news/            Organisation news
  /partners/        Partners and partnership enquiries
  /achievements/    Published milestones
  /applications/    Recruitment and partner applications
  /merch/           Jersey and merchandise information
  /faq/             Recruitment and application answers
  /contact/         General enquiries and Support chat
  /privacy/         Privacy and cookie information

The old /media/ route is not in the current public navigation and returns 404.

ROSTERS
- Fortnite division: five player cards, including NV8E Synnical.
- Rainbow Six Siege division: six player cards.
- Player profiles are labelled Dual Player and display both game affiliations/statuses.
- Staff directory: three coaches, four managers, twelve news staff and seven analysts.
- Content Creator and Video Editor are not application or staff roles.

APPLICATIONS
- Applicant identification is collected before role selection: first name, last name, email, phone number and Discord username.
- Phone number is required and validated by the API.
- Optional social profiles: Instagram, X/Twitter, TikTok, YouTube and Twitch.
- Supported routes: Fortnite Player, Rainbow Six Siege Player, Manager, Coach, Analyst and Sponsor / Partner.
- Fortnite applicants provide their public tracker profile, competitive details, Power Ranking, tournament history and availability.
- Siege applicants provide their public Siege Tracker profile, competitive role, tournament history and availability.
- Both game applications must record a game-specific public-stat verification preference: consent to a future supported automated check, or manual review.
- IMPORTANT: no Fortnite or Siege statistics bot/API is currently connected. The preference is recorded only. Public profiles can be reviewed manually. The form does not request Epic or Ubisoft credentials.
- Applications and messages are stored in SQLite at /var/lib/native-esports/applications.sqlite, outside release folders.

APPLICANT CONVERSATIONS AND RECOVERY
- Applicants access conversations through a 30-day HttpOnly, Secure, SameSite=Lax browser-session cookie. Private bearer tokens are not placed in URLs.
- The site adds My Applications navigation when an applicant session is detected.
- Applicants can restore access on another browser by requesting a six-digit email recovery code. Codes expire after ten minutes and are limited to five attempts.
- Recovery depends on Resend being configured and email delivery being available.
- If email recovery is unavailable, applicants must contact Native Support for manual assistance.
- Duplicate submissions for the same email and role are blocked.
- Same-network/same-role duplicate submissions are blocked using a keyed HMAC of the IP address; raw IP addresses are not stored in the duplicate guard. Shared-network applicants can request manual review.
- Ending a conversation makes it read-only for both parties. The owner inbox sends the system message: “Support Agent ended this chat”.

SUPPORT
- The site-wide Support entry offers email support or a private live chat.
- Live chats are stored in the existing owner inbox as Website Support conversations.
- Contacts who identify themselves as currently affiliated with Native must provide their position and game/department.
- Affiliated enquiries receive a priority flag and appear first in the owner inbox.
- Support enquiries are rate-limited.

EMAIL CONFIGURATION
- Resend delivery is optional but is required for email recovery and email notifications.
- Configure these protected GitHub Actions secrets:
    NATIVE_RESEND_API_KEY
    NATIVE_FROM_EMAIL
- The sender address must be verified with Resend.
- The deploy workflow transfers secret values using a short-lived file and stores them in /etc/native-esports/native-email.env with restricted permissions. Secrets are not committed to Git.

BACKGROUND BROWSER NOTIFICATIONS
- Web Push uses a service worker and the pinned web-push 4.0.0 dependency.
- Configure these protected GitHub Actions secrets to enable actual background delivery:
    NATIVE_VAPID_PUBLIC_KEY
    NATIVE_VAPID_PRIVATE_KEY
    NATIVE_VAPID_SUBJECT
- Generate a key pair with: npx web-push generate-vapid-keys
- Keep the VAPID private key only in protected GitHub Actions secrets and the server-only environment file. Never commit it.
- Applicants and owner inbox users must explicitly enable notifications in their browsers.
- Without VAPID secrets, in-page reply notices still work; background push is disabled and the API reports that configuration is missing.

OWNER INBOX AND WEBSITE DESK
- /owner/ and /api/owner endpoints are restricted to the approved IP allowlist at both Nginx and API level.
- Owner filters cover active/archived, search, role, status and unread-only.
- Search covers application references, names, email addresses, roles, answers and message content.
- Owner details include application answers, messages, private notes and contact details.
- Website Desk manages drafts and published player profiles, matches, news, partners and achievements. Drafts are not public.
- Affiliated Support conversations are visibly prioritised.
- The owner can enable browser push notifications; notifications can open the relevant application directly.

DATA AND API
- SQLite database: /var/lib/native-esports/applications.sqlite.
- Public content API: GET /api/content/{player|match|clip|news|partner|achievement}.
- Owner content management: /api/owner/content and /api/owner/content/{id}.
- Owner application list: /api/owner/applications.
- Applicant conversation endpoints use the browser session cookie or a legacy bearer token where applicable.
- VAPID keys and email credentials are not stored in source files.

RUNTIME AND DEPLOYMENT
- Node.js 22 or newer is required (the server uses node:sqlite).
- package.json pins web-push 4.0.0.
- The remote release script checks that /usr/bin/node is Node 22+ before installing the release.
- Push and pull-request events run verification only.
- Production deployment is available only through a manually triggered workflow_dispatch on main with confirm_deploy=true.
- The production VPS is not updated by work-branch pushes.
- The deploy workflow verifies syntax, runs the API regression suite five times, runs the responsive browser matrix three times, and checks public HTTPS routes before deployment.
- VAPID and email secrets are written to server-only environment files with restricted permissions.

LOCAL TESTS
  npm install --no-save web-push@4.0.0 playwright@1.55.0
  npx playwright install chromium
  node --check server/server.mjs
  node --test server/test.mjs

For browser QA, serve the static root on port 4177:
  python3 -m http.server 4177 --bind 127.0.0.1
Then, in another terminal:
  node qa/native-layout.mjs
