# n8n Workflows — RDA Realty Dashboard

Import each JSON file in the n8n UI: **Workflows → Import from File**.

## Required env vars (set in n8n → Settings → Variables, or as system env on the VM)

```
NEXT_PUBLIC_SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
TELEGRAM_BOT_TOKEN
TELEGRAM_ADMIN_CHAT_ID
META_VERIFY_TOKEN
META_PAGE_ACCESS_TOKEN
```

## Workflows

| File | What it does | Trigger |
|---|---|---|
| `01_maharera_daily_scrape.json` | Runs the Python scraper across configured pin codes; Telegram on success/failure | Cron daily 02:00 IST |
| `02_meta_lead_webhook.json` | Receives Meta Lead Ads webhook → fetches lead via Graph API → inserts into Supabase | Webhook `/webhook/meta-leads` |
| `03_website_form_webhook.json` | Receives website / Google Ads form posts → inserts lead | Webhook `/webhook/website-lead` |
| `04_stale_lead_alert.json` | Pings admins twice daily about leads assigned >24h ago but still not called | Cron 10:00 + 17:00 IST |

## Activation order

1. Import all 4 workflows.
2. Verify env vars are visible (test by manually executing one node).
3. **Activate** `02_meta_lead_webhook.json` first — copy its production webhook URL.
4. In Meta Business Manager: register the webhook with that URL + your `META_VERIFY_TOKEN`. Subscribe to `leadgen` events.
5. Activate `03_website_form_webhook.json` — give the webhook URL to your website form / Google Ads.
6. Activate `01_maharera_daily_scrape.json` — but first deploy the Python scraper at `/opt/rda-scraper` on the same VM with `.venv` ready (`requirements.txt` installed + `playwright install chromium`).
7. Activate `04_stale_lead_alert.json`.

## WhatsApp group (Phase 5 — auto bot)

Not in this initial pack. v1 uses the semi-manual paste flow inside the Next.js dashboard. Add a `05_whatsapp_group_listener.json` workflow when you're ready to move to auto extraction.
