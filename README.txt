NATIVE ESPORTS — PLATFORM RELEASE

PUBLIC PAGES
  /                 Homepage and organisation overview
  /about/           Founder story and organisation
  /team/            Published roster profiles
  /matches/         Confirmed fixtures and results
  /media/           Published clips and highlights
  /news/            Organisation news and announcements
  /partners/        Confirmed partners and partnership enquiries
  /achievements/    Verified milestones and placements
  /applications/    Chat-style recruitment and partnership applications
  /merch/           Jersey details and order enquiries
  /faq/             Recruitment, application and partnership answers
  /contact/         General enquiries

PRIVATE PAGES
  /conversation/    Applicant's private follow-up conversation; requires the unique private link.
  /owner/           Owner inbox and Website Desk; restricted to the approved IPv4 and IPv6 addresses at both Nginx and API level.

APPLICATIONS
- Every applicant supplies a full name and email address before role-specific questions.
- Supported routes: Fortnite Player, Manager, Coach, Analyst, Content Creator, Video Editor and Sponsor / Partner.
- Coach, Analyst, Content Creator and Video Editor records use the existing manager storage category with a distinct role label; no existing applications are deleted or rewritten.
- Full name and email are stored in dedicated application columns. The migration adds missing columns to the existing SQLite database without deleting applications or messages.
- Owner search is performed server-side across references, names, email addresses, role labels, application answers and message content. It supports role/status/unread filters and 100-record pagination.
- Each applicant receives a high-entropy private conversation link. The token is in the URL fragment and the server stores only its SHA-256 hash. Anyone with the full link can access that conversation; it must be kept private.
- Applicants can see their application status in the private conversation.
- Ending a conversation makes it read-only for both parties. Owner replies and applicant replies are rejected after closure.
- Application rate limits and message rate limits remain enabled.

EMAIL NOTIFICATIONS
- Resend delivery is supported but optional. It remains disabled until both repository secrets are configured:
    NATIVE_RESEND_API_KEY — a Resend API key beginning with re_
    NATIVE_FROM_EMAIL — a verified sender email address
- The deploy workflow transfers these values through a short-lived, permission-restricted file. The remote installer writes them to /etc/native-esports/native-email.env (root:native-esports, mode 0640), loaded by systemd. The secret values are not committed to Git.
- With email enabled, new applicants receive their private conversation URL, the owner receives a new-application alert, and applicants receive notifications for status changes and new owner replies.
- Without the secrets, application submission and private conversation links still work. The API health response reports whether email notifications are configured.

OWNER INBOX AND WEBSITE DESK
- The owner page and every /api/owner endpoint require the approved IP allowlist.
- Application filters: active/archived, search, role, status and unread-only. Search covers all records, not only the current visible page.
- Owner details include the applicant's email and click-to-email link, application answers, private notes and private conversation.
- Saved reply templates are available in the reply composer.
- Website Desk manages drafts and published records for player profiles, matches, media clips, news, partners and achievements.
- Drafts are private; only published records are returned by public content APIs.
- Public content pages do not invent roster entries, schedules, results, partners or audience figures. Add confirmed items in the owner Website Desk to publish them.
- Content links and image URLs must use HTTPS.

DATA AND API
- SQLite database: /var/lib/native-esports/applications.sqlite; it is outside release folders.
- Public content: GET /api/content/{player|match|clip|news|partner|achievement}
- Owner content management: /api/owner/content (GET/POST), /api/owner/content/{id} (PATCH/DELETE)
- Owner applications: /api/owner/applications supports q, role, status, unread, archived and page query parameters.

DEPLOYMENT
- Future main pushes run .github/workflows/deploy.yml automatically.
- Existing deployment key secret remains SYNNICAL_DEPLOY_SSH_KEY.
- Owner allowlist remains NATIVE_OWNER_ALLOWED_IPS.
- Optional email secrets: NATIVE_RESEND_API_KEY and NATIVE_FROM_EMAIL.
- The VPS uses Node.js 22's built-in node:sqlite; no npm dependencies are required.
- The owner allowlist is passed through the protected workflow and written to server-only Nginx and systemd configuration.

TESTS
  node --check server/server.mjs
  node --check assets/application-chat.js
  node --check assets/conversation.js
  node --check assets/owner.js
  node --check assets/site-content.js
  node --test server/test.mjs
