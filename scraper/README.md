# MahaRERA Scraper

Python scraper that crawls the MahaRERA portal, downloads project legal PDFs into Google Drive, and upserts structured project data into Supabase.

## Setup

```bash
cd scraper
python -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
```

Make sure `.env` (at the repo root) has all variables listed in `.env.example`. The scraper reads from there.

## Run

```bash
# Single pin
python -m src.main --pin 411045

# Multiple pins
python -m src.main --pins 411045,411057,411014,411038

# Cap results per pin (avoid huge runs)
python -m src.main --pins 411045,411057 --max 25
```

## How it works

1. **Search** — opens MahaRERA `/projects/search-project?pincode=…` with Playwright.
2. **Detail** — for each listing, navigates to the project detail page and extracts fields.
3. **PDFs** — every `<a href="...pdf">` on the detail page is downloaded and pushed to Drive at:
   `/RDA Realty Dashboard/MahaRERA/{pin_code}/{maharera_id}/{file_name}.pdf`
4. **Upsert** — writes/updates the project row in Supabase (`projects` table) keyed on `maharera_id`, and replaces the linked `project_documents` rows.

## Selectors will need calibration

The selectors in `maharera_client.py::fetch_detail` are placeholders. On the first run against the live portal, log the HTML and tighten them. Look for `data-field=*` first, then class names, then text-after-label patterns.

## Running on a schedule

Use the **n8n** workflow `01_maharera_daily_scrape.json` (Phase 3 deliverable) to invoke this scraper via SSH-exec or HTTP trigger from a cron node. Recommended cadence: daily 2 AM IST.

## Idempotency + safety

- `maharera_id` is the upsert key — re-running is safe.
- PDF uploads are NOT deduplicated — running on the same project twice creates duplicate files in Drive. The `project_documents` table is wiped + reinserted on each upsert, so DB stays clean but you may want to periodically dedupe Drive (a separate utility script can be added later).
- Throttled by `MAHARERA_REQUEST_DELAY_MS` (default 2s) between page loads to be polite.
