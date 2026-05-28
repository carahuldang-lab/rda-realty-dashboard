# 🚀 GO-LIVE Checklist — RDA Realty Dashboard

**Only this file. Top to bottom. Tick boxes as you go.**
Estimated total: **90 minutes** if you have no interruptions.
Run cost after: **₹0/month** (₹2 if Anthropic paste flow used heavily).

---

## PRE-GENERATED FOR YOU (do not regenerate)

These are already baked into `n8n/*.json` and `.env.production.template`. Use as-is.

| Variable | Value |
|---|---|
| `META_VERIFY_TOKEN` | `qjHvqrAZWaRLr_aO4VE2Rof2v-pS5wal` |
| `WHATSAPP_VERIFY_TOKEN` | `iK0EtndrTSBJynvZQ2LaaVKX0aSPPdA3` |

---

## 1️⃣ Push to GitHub (5 min)

From your laptop, in this folder:

```bash
git init
git add -A
git commit -m "Initial commit"
gh repo create rda-realty-dashboard --private --source=. --push
# OR (if no gh CLI): create empty private repo on github.com, then:
# git remote add origin https://github.com/<you>/rda-realty-dashboard.git
# git branch -M main && git push -u origin main
```

✅ Done when: code is in a private GitHub repo.

---

## 2️⃣ Supabase project (15 min)

1. Go to https://supabase.com → **New Project** → free tier → region: **Mumbai (ap-south-1)**.
2. Wait for provisioning (~2 min).
3. **Settings → API** → copy 3 values into a notepad (you'll paste these into Vercel later):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` `secret` → `SUPABASE_SERVICE_ROLE_KEY`
4. **SQL Editor → New query** → paste contents of `database/schema.sql` → **Run**. Should say "Success".
5. **Authentication → Users → Invite user** — invite these 3:
   - `carahuldang@gmail.com` (Rahul)
   - `bhagyashree@rdarealty.com` (Bhagyashree)
   - `rohan@rdarealty.com` (Rohan)
6. Tell each of them: open the invite email → sign in once → set a password.
7. After all 3 have signed in, **SQL Editor → New query** → paste contents of `scripts/seed_admins.sql` → **Run**. Should show 3 admin rows.

✅ Done when: 3 admin profiles exist with `role = 'admin'`.

---

## 3️⃣ Google Drive + service account (15 min)

1. In your Google Workspace Drive, create folder `RDA Realty Dashboard`.
2. Inside it create sub-folders: `MahaRERA`, `Resources`.
3. From the URL bar, note the **folder IDs** (last path segment) for all 3:
   - `RDA Realty Dashboard/` → `GOOGLE_DRIVE_ROOT_FOLDER_ID`
   - `MahaRERA/` → `GOOGLE_DRIVE_MAHARERA_FOLDER_ID`
   - `Resources/` → `GOOGLE_DRIVE_RESOURCES_FOLDER_ID`
4. Go to https://console.cloud.google.com → **Create Project** → name `rda-realty-dashboard`.
5. **APIs & Services → Library** → search "Google Drive API" → **Enable**.
6. **IAM & Admin → Service Accounts → Create Service Account**:
   - Name: `rda-dashboard-drive`
   - Click **Done** (no role needed at project level).
7. Click the service account → **Keys → Add Key → Create new key → JSON** → downloads.
8. Note the service account email (looks like `rda-dashboard-drive@...iam.gserviceaccount.com`).
9. Back in Drive, **share each of the 3 folders** with that service account email — **Editor** permission.
10. Convert the JSON to base64 (paste into PowerShell):
    ```powershell
    [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\service-account.json"))
    ```
    Copy the output → that's `GOOGLE_DRIVE_SERVICE_ACCOUNT_B64`.

✅ Done when: you have the b64 string + 3 folder IDs in your notepad.

---

## 4️⃣ Telegram bot (3 min)

1. In Telegram, search for **@BotFather** → `/newbot` → name it "RDA Realty Bot" → save the token → that's `TELEGRAM_BOT_TOKEN`.
2. Create a Telegram group "RDA Realty Admin Alerts" → add the bot → make admin.
3. In the group, send any message. Then visit `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` in browser. Find `"chat":{"id":-100xxxxxxx,...}` — that negative number is `TELEGRAM_ADMIN_CHAT_ID`.

✅ Done when: you have the token + chat ID.

---

## 5️⃣ Anthropic API key (2 min)

1. https://console.anthropic.com → **Settings → API Keys → Create Key** → name `rda-dashboard`.
2. Copy → that's `ANTHROPIC_API_KEY`.

✅ Done when: key copied.

---

## 6️⃣ Oracle Cloud VM (25 min — biggest step)

1. https://cloud.oracle.com → sign up (need credit card for verification, no charges on free tier).
2. Region: **Mumbai (Bom)**.
3. **Compute → Instances → Create instance**:
   - Name: `rda-n8n`
   - Image: **Ubuntu 22.04** (or 24.04)
   - Shape: **VM.Standard.A1.Flex (ARM)** → 4 OCPU, 24 GB RAM (Always Free)
   - Network: allow public IP
   - **Add SSH keys** → upload your `.pub` key (or generate one in the dialog)
4. After it boots, note the **Public IP**.
5. **Networking → VCN → Security List → Default Security List → Add Ingress Rules:**
   - Source CIDR `0.0.0.0/0`, Dest port `80`
   - Source CIDR `0.0.0.0/0`, Dest port `443`
6. SSH in: `ssh ubuntu@<public-ip>`
7. Run this single command (replace `<repo>` with your GitHub repo URL from step 1):
   ```bash
   curl -fsSL https://raw.githubusercontent.com/<your-username>/rda-realty-dashboard/main/scripts/setup_oracle_vm.sh -o setup.sh && \
   REPO_URL=https://github.com/<your-username>/rda-realty-dashboard.git \
   EMAIL_FOR_CADDY=carahuldang@gmail.com \
   N8N_DOMAIN=n8n.rdarealty.com \
   bash setup.sh
   ```
   This installs Docker + n8n + Caddy + Python scraper. Takes ~10 min.
8. After it finishes, edit `~/n8n.env` (`nano ~/n8n.env`) and paste in the values you collected in steps 2-5. Then `docker restart n8n`.

✅ Done when: terminal shows "SETUP COMPLETE".

---

## 7️⃣ DNS (GoDaddy) (5 min)

GoDaddy → My Domains → rdarealty.com → **DNS** → add records:

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `n8n` | `<Oracle VM public IP>` | 600 |
| CNAME | `dashboard` | `cname.vercel-dns.com` | 600 |

✅ Done when: `nslookup n8n.rdarealty.com` returns your VM IP.

---

## 8️⃣ Configure n8n + import workflows (10 min)

1. Wait for DNS to propagate (~2 min), then visit `https://n8n.rdarealty.com` → Caddy should auto-issue TLS cert.
2. Set up n8n owner account → email + password.
3. **Workflows → Import from File** → import all 4 from `/opt/rda/n8n/` on the VM (or upload from local `n8n/` folder).
4. Verify Settings → Variables match `~/n8n.env`.
5. **Activate** all 4 workflows.

✅ Done when: all 4 workflows show green "Active".

---

## 9️⃣ Meta Lead Ads webhook (5 min)

1. https://developers.facebook.com → your App → **Webhooks → Add subscription** → **Page → leadgen**.
2. Callback URL: `https://n8n.rdarealty.com/webhook/meta-leads`
3. Verify Token: `qjHvqrAZWaRLr_aO4VE2Rof2v-pS5wal` (pre-generated above)
4. Subscribe → should say "Verified".
5. Copy your **Page Access Token** → that's `META_PAGE_ACCESS_TOKEN` (paste into `~/n8n.env` on VM + Vercel later).

✅ Done when: Meta shows "Subscription active".

---

## 🔟 Vercel deploy (10 min)

1. https://vercel.com → **Add New → Project** → Import your GitHub repo.
2. Framework auto-detected as Next.js. Leave defaults.
3. **Environment Variables** — paste every variable from `.env.production.template`, filling in real values. The pre-generated tokens are already there.
4. **Deploy**.
5. After deploy, **Settings → Domains → Add `dashboard.rdarealty.com`** → Vercel gives you CNAME instructions (matches what you put in GoDaddy in step 7).

✅ Done when: `https://dashboard.rdarealty.com` shows the login page.

---

## 1️⃣1️⃣ Smoke test (5 min)

1. Log in as Rahul → you should see Home with stats.
2. **Projects → Add pre-launch project** → fill + save → re-open from list. ✓
3. **Leads → Add lead** → assign to self → update status with remark → reload → history row appears. ✓
4. **Resources → Upload** → small PDF → verify it lands in Drive under `Resources/<builder>/`. ✓
5. **Meta lead test:** in Meta Page → Publishing Tools → Forms → "Test Lead" → check Supabase `leads` table + Telegram fires. ✓
6. **Scraper test (on VM):**
   ```bash
   cd /opt/rda/scraper && source .venv/bin/activate
   python -m src.main --pin 411045 --max 3
   ```
   Verify 3 projects + PDFs appear in dashboard. ✓

✅ Done.

---

## After go-live

- Send `docs/user_guide_employee.md` to your sales team.
- Send `docs/user_guide_admin.md` to Bhagyashree + Rohan.
- Bookmark `docs/runbook.md` for ops issues.
- For backlog import: log into dashboard → Leads → Import Excel → upload your existing leads file.

---

## If anything fails — paste the error to me

The runbook in `docs/runbook.md` covers common cases. For anything else, paste the exact error message and I'll fix it.
