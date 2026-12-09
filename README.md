# Garage OS website (branch `garage-os`)

This branch starts the new Garage OS website from scratch, with no history from the old
partner portal. It will become partner.keplix.co.in only after the owner approves the
release.

- **The old site is safe:**
  - branch `legacy/partner-portal-v1` and tag `partner-portal-v1-live` (commit e099d83, live until the switch);
  - its later work is on `feature/subscriptions` and `main`.
- **Rollback:** redeploy the tag. The old backend endpoints stay live for at least 30 days after the switch.
- **Plan, decisions and status:** `docs/garage-os/GARAGE_OS_TRACKER.md` in the parent folder
  (`c:\keplix-frontend-master`).

Nothing is built here yet. The design is written and approved first.

Vercel previews are switched off on this branch (`vercel.json`) until there is a site to build.
