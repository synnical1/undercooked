NATIVE ESPORTS — VERSION 8

PUBLIC PAGES
  /                 Home
  /about/           Founder story and organisation
  /applications/    Chat-style application intake
  /merch/           Native match jersey (£45)
  /contact/         General enquiries

PRIVATE PAGES
  /conversation/    Applicant's private follow-up conversation; requires the unique private link.
  /owner/           Owner inbox; restricted to the approved IPv4 and IPv6 addresses at both Nginx and API level.

APPLICATIONS
- Role selection is the first message in a chat-style application flow.
- Players, managers and sponsors answer role-specific questions.
- Submission is stored in SQLite on the VPS; the application flow does not open an email draft.
- Each applicant receives a high-entropy private conversation link. The token is in the URL fragment and the server stores only its SHA-256 hash.
- Applicants can return to that conversation and exchange messages with Native.
- The private link is a bearer credential. Anyone with it can access that conversation; applicants must keep it private.
- Basic request rate limits apply. Email notifications are not configured in this release.

OWNER INBOX
- View submitted applications, answers and private conversations.
- Statuses: New, Under Review, Shortlisted and Declined.
- Private notes and archive/unarchive controls.
- The owner page and API both require an approved source IP.
- OWNER_ALLOWED_IPS is deliberately not committed in this public repository. It is passed through the protected GitHub Actions secret NATIVE_OWNER_ALLOWED_IPS and written to server-only Nginx and systemd configuration.

DEPLOYMENT
- One-time GitHub history reset / seed: scripts/cloud-shell-publish.sh
- Future main pushes run .github/workflows/deploy.yml automatically.
- Existing deployment key secret name remains SYNNICAL_DEPLOY_SSH_KEY; do not remove it.
- The VPS uses Node.js 22's built-in node:sqlite; no npm dependencies are required.
- Application database: /var/lib/native-esports/applications.sqlite; it is outside release folders.
- Existing HTTPS certificate for nativeesports.com is reused. www.nativeesports.com is not configured by this release.

TESTS
  node --check server/server.mjs
  node --check assets/application-chat.js
  node --check assets/conversation.js
  node --check assets/owner.js
  node --test server/test.mjs
