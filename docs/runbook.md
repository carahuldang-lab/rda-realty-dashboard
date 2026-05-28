# Operational Runbook

Common tasks + how to do them. Owner: Rahul.

---

## Add a new employee

1. **Supabase → Authentication → Users → Invite by email**.
2. Tell them to sign in once — that creates the profile row.
3. (Default role is `employee`, no SQL needed.)

## Promote employee to admin

```sql
update profiles set role = 'admin' where email = '<email>';
```

## Deactivate an employee (they leave the firm)

```sql
update profiles set is_active = false where email = '<email>';
```
This blocks their login (`getCurrentProfile` checks `is_active`).

## Reassign all of an employee's open leads

```sql
update leads set assigned_to = '<new-user-id>', assigned_at = now()
 where assigned_to = '<old-user-id>'
   and call_status not in ('closed_won','closed_lost');
```

## Add more pin codes to the daily scraper

Edit n8n workflow `01_maharera_daily_scrape.json` → "Target Pin Codes" node → update the comma-separated `pins` value. Save + reactivate.

## Force a scraper run NOW

SSH to Oracle VM:
```bash
cd /opt/rda-scraper && source scraper/.venv/bin/activate
python -m src.main --pins 411045,411057 --max 50
```

## Scraper selectors broke (MahaRERA portal changed)

The portal occasionally restructures. Symptom: scraper runs but fields are null.

1. SSH in, run with `MAHARERA_HEADLESS=false` and `SCRAPER_LOG_LEVEL=DEBUG`.
2. Inspect the live HTML.
3. Update selectors in `scraper/src/maharera_client.py::fetch_detail`.
4. Re-test against one project → deploy.

## Drive folder ran out of space

Workspace has 15GB per user pooled into one folder usually never fills. If it does:
- Delete old / duplicated PDFs in `MahaRERA/{pin}/{maharera_id}/` (Drive has free per-file dedup, but full-folder size is real).
- Or move the parent folder to a second Workspace user account and update `GOOGLE_DRIVE_*_FOLDER_ID`.

## Telegram alerts stopped

Check:
1. Is `TELEGRAM_BOT_TOKEN` still valid? (token doesn't expire unless revoked).
2. Was the bot kicked from the group?
3. Is the Oracle VM up? `curl https://n8n.rdarealty.com` should return n8n UI.

## Restore from accidental deletion

Supabase has 7-day Point-in-Time Recovery on Pro tier (not free). On free tier, your safety net is daily Drive snapshot (Google Workspace auto-versions) + this runbook.

If a lead is accidentally deleted:
```sql
-- check if it's still in lead_status_history (FK with ON DELETE CASCADE means it's gone)
-- recover from Supabase logs or recreate from raw_payload in n8n execution history (kept 14 days by default)
```

## Bump n8n / scraper after a code change

```bash
ssh oracle-vm
docker restart n8n        # for workflow changes you imported via UI, this is unnecessary
cd /opt/rda-scraper && git pull
# scraper changes are picked up on next cron run
```

## Costs are creeping up

- Check Anthropic console — if paste-flow usage explodes, switch the parser model env to a cheaper tier or rate-limit per-admin.
- Check Vercel bandwidth — if >100GB/month, look at lazy-loading large images or moving thumbnails out.
- Supabase row count — if >500MB DB, archive `lead_status_history` rows >1 year old.
