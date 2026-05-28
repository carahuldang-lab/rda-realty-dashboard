# Admin Guide — Bhagyashree, Rahul, Rohan

URL: **https://dashboard.rdarealty.com**

You see everything. Employees see only what you assign them.

---

## Daily routine (5 minutes)

1. **Home** — check today's stats. Click "My Leads" or "Projects" to drill in.
2. **Leads → All Leads → Unassigned only** — assign new leads to the right employee using the dropdown in the "Assigned to" column.
3. Check the Telegram group for stale-lead alerts (auto-pinged at 10am + 5pm).

---

## Capturing leads from WhatsApp group

1. Open WhatsApp → RDA Realty group → select the messages with new leads → copy.
2. Dashboard → **Leads → Paste WhatsApp list**.
3. Paste → click **Parse with AI**.
4. Review the extracted leads. Edit any field inline. Delete junk rows.
5. **Save all** — they appear under Leads → Unassigned, ready to assign.

Approximate cost per paste: <₹0.10 (Claude Haiku).

---

## Importing your old leads (one-time, Day 1)

1. Get your existing leads Excel/Sheet → export as `.xlsx` or `.csv`.
2. Dashboard → **Leads → Import Excel** → choose file.
3. Map your columns (auto-guesses by header name — fix any mismatches).
4. Click **Import N leads**. They land tagged `source = backlog_import`.

---

## Adding pre-launch projects (no MahaRERA yet)

1. **Projects → Add pre-launch project**.
2. Fill what you know (MahaRERA ID can be left blank).
3. Status = "Pre-launch" by default; flip when project goes live.
4. Later, employees can upload brochures, sample flat videos, floor plans linked to this project from Resources → Upload.

---

## Monitoring employees

- **Leads → Filter by employee** → see their pipeline and conversion.
- Each lead has a **Change history** at the bottom of the detail page — see who changed what, when, and the remark they entered.
- Stale leads (not called >24h) auto-ping the Telegram group twice daily.

---

## When the MahaRERA scraper fails

You'll get a Telegram alert with the error. Common causes:
- Selectors changed → ping the developer to recalibrate `scraper/src/maharera_client.py::fetch_detail`.
- Site is down → re-run manually next day.
- Drive quota hit → unlikely on Workspace, but check Drive storage.

---

## Resetting an employee's password

Supabase → Authentication → Users → find user → Send password reset email.
