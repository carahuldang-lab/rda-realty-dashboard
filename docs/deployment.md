# Deployment Guide — RDA Realty Dashboard

Run the whole stack at **₹0/month** on free tiers. ~3 hours end-to-end if you've done each provider before.

---

## 1. Supabase (database + auth)

1. **Create project** → https://supabase.com → New Project → free tier → region: `Mumbai (ap-south-1)`.
2. Note from Settings → API:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
3. **Run schema:** SQL Editor → paste `database/schema.sql` → Run.
4. **Invite admins:** Authentication → Users → Invite by email:
   - bhagyashree@rdarealty.com
   - carahuldang@gmail.com
   - rohan@rdarealty.com
5. After they sign in once, SQL Editor:
   ```sql
   update profiles set role = 'admin'
     where email in ('bhagyashree@rdarealty.com', 'carahuldang@gmail.com', 'rohan@rdarealty.com');
   ```
6. (Optional) Run `database/seed.sql` for test projects/leads.

---

## 2. Google Drive (file storage)

1. In Workspace Drive, create folder `RDA Realty Dashboard`.
2. Inside it, create sub-folders: `MahaRERA`, `Resources`.
3. Note IDs from URL bar:
   - Root folder → `GOOGLE_DRIVE_ROOT_FOLDER_ID`
   - `MahaRERA/` → `GOOGLE_DRIVE_MAHARERA_FOLDER_ID`
   - `Resources/` → `GOOGLE_DRIVE_RESOURCES_FOLDER_ID`
4. **Service account:**
   - Go to https://console.cloud.google.com → create project `RDA-Realty-Dashboard`.
   - APIs & Services → Library → enable **Google Drive API**.
   - IAM → Service Accounts → Create → name: `rda-dashboard-drive`.
   - Keys → Add key → JSON → download.
   - In Drive, **share each folder** with the service account email (Editor permission).
   - Base64-encode the JSON:
     ```bash
     base64 -w 0 service-account.json > sa.b64   # Linux
     # macOS: base64 -i service-account.json > sa.b64
     # Windows PowerShell:
     # [Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json")) > sa.b64
     ```
   - Paste contents of `sa.b64` into `GOOGLE_DRIVE_SERVICE_ACCOUNT_B64`.

---

## 3. Oracle Cloud Free VM (n8n + scraper)

1. Sign up at https://cloud.oracle.com → free tier → region: `Mumbai (Bom)`.
2. Compute → Instances → Create → shape: **VM.Standard.A1.Flex (ARM)** — 4 OCPU, 24GB RAM, **Always Free**.
3. SSH in. Install Docker:
   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose
   sudo usermod -aG docker $USER && newgrp docker
   ```
4. **Run n8n:**
   ```bash
   mkdir -p ~/n8n_data && cd ~
   docker run -d --name n8n --restart unless-stopped \
     -p 5678:5678 \
     -e N8N_HOST=n8n.rdarealty.com \
     -e N8N_PROTOCOL=https \
     -e WEBHOOK_URL=https://n8n.rdarealty.com/ \
     -e GENERIC_TIMEZONE=Asia/Kolkata \
     -e TELEGRAM_BOT_TOKEN=... \
     -e TELEGRAM_ADMIN_CHAT_ID=... \
     -e NEXT_PUBLIC_SUPABASE_URL=... \
     -e SUPABASE_SERVICE_ROLE_KEY=... \
     -e META_VERIFY_TOKEN=... \
     -e META_PAGE_ACCESS_TOKEN=... \
     -v ~/n8n_data:/home/node/.n8n \
     n8nio/n8n
   ```
5. **Caddy** for TLS (auto-cert from Let's Encrypt):
   ```bash
   sudo apt install -y caddy
   sudo tee /etc/caddy/Caddyfile <<EOF
   n8n.rdarealty.com {
       reverse_proxy localhost:5678
   }
   EOF
   sudo systemctl restart caddy
   ```
6. **Open firewall** (Oracle Cloud → Networking → VCN → Security List → Ingress rules): allow 80, 443.
7. **Install Python scraper:**
   ```bash
   sudo mkdir -p /opt/rda-scraper && sudo chown $USER /opt/rda-scraper
   git clone <your-repo-url> /opt/rda-scraper
   cd /opt/rda-scraper/scraper
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   playwright install chromium
   playwright install-deps
   ```
8. **Import n8n workflows** from `n8n/*.json` (n8n UI → Workflows → Import).

---

## 4. GoDaddy DNS

Point both subdomains at the right hosts:

| Host | Type | Value |
|---|---|---|
| `dashboard` | CNAME | `cname.vercel-dns.com` (Vercel gives the exact value after you add the domain) |
| `n8n` | A | Public IP of your Oracle Cloud VM |

TTL: 600 seconds.

---

## 5. Meta Lead Ads

1. Meta Business Manager → your App → Webhooks → subscribe to **Page → leadgen**.
2. Callback URL: `https://n8n.rdarealty.com/webhook/meta-leads`
3. Verify token: same value you set as `META_VERIFY_TOKEN` (must match the n8n workflow).
4. Connect your Lead Ad form to the Page.

---

## 6. WhatsApp Business Cloud API

1. Meta for Developers → your App → WhatsApp → API Setup.
2. Generate a permanent token → `WHATSAPP_ACCESS_TOKEN`.
3. Note `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_BUSINESS_ACCOUNT_ID`.
4. (Auto-group-bot is Phase 5b — not in this initial deploy. v1 uses the paste flow inside the dashboard.)

---

## 7. Telegram bot

1. Talk to `@BotFather` in Telegram → `/newbot` → save token → `TELEGRAM_BOT_TOKEN`.
2. Create a group "RDA Realty Admin Alerts" → add the bot → make admin.
3. Get the chat ID: `https://api.telegram.org/bot<TOKEN>/getUpdates` after sending any message in the group. Use the negative `chat.id` value → `TELEGRAM_ADMIN_CHAT_ID`.

---

## 8. Vercel (frontend)

1. Push the repo to GitHub.
2. Vercel → New Project → Import from GitHub.
3. **Environment Variables** (Production + Preview): paste every var from `.env.example` with real values.
4. Build settings: auto-detected as Next.js. Output dir: `.next`.
5. Deploy.
6. Project Settings → Domains → add `dashboard.rdarealty.com` → follow Vercel's CNAME instructions in GoDaddy.

---

## 9. Smoke test

1. Open `https://dashboard.rdarealty.com` → log in as Rahul.
2. Projects → Add pre-launch project → save → reopens correctly.
3. Leads → Add lead manually → assign to self → update status → see history row.
4. Resources → Upload a small PDF → verify it lands in Drive at `Resources/{builder}/` → open via dashboard link.
5. **Meta lead test:** use Meta's "Test Lead" tool → check that lead lands in Supabase + Telegram fires.
6. **Scraper test:** SSH into VM, `cd /opt/rda-scraper/scraper && source .venv/bin/activate && python -m src.main --pin 411045 --max 3` → verify projects + PDFs land.
7. Activate n8n cron workflows.

---

## 10. Costs (recap)

| Provider | Tier | Monthly |
|---|---|---|
| Supabase | Free (500MB, 50K MAU) | ₹0 |
| Vercel | Hobby (100GB bandwidth) | ₹0 |
| Oracle Cloud Always Free | 4 OCPU ARM, 24GB RAM | ₹0 |
| Google Drive | Existing Workspace | ₹0 |
| Anthropic API | Pay-per-use Haiku, ~₹2/month for paste flow at 5 employees | ~₹2 |
| Telegram | Free | ₹0 |
| GoDaddy domain | Existing | ₹0 |
| **TOTAL** | | **~₹2/month** |
