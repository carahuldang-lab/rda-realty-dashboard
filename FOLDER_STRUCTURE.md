# RDA Realty Dashboard — Repository Folder Structure

This document defines the layout of the project. Every file we build goes into one of these directories.

```
RDA Realty-Project Dashboard/
│
├── README.md                          # Project overview + setup steps (start here)
├── .env.example                       # All env variables (copy to .env.local)
├── .gitignore                         # Ignores .env, node_modules, .venv, etc.
├── RDA_Realty_Dashboard_Architecture.md   # Architecture + cost + roadmap
├── FOLDER_STRUCTURE.md                # This file
│
├── database/                          # Supabase
│   ├── schema.sql                     # Full DDL (tables, enums, RLS, triggers)
│   ├── seed.sql                       # Sample data for local testing
│   └── migrations/                    # Future schema changes (timestamped)
│
├── app/                               # Next.js 14 (App Router)  — built in Phase 2
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                 # Sidebar + topbar shell
│   │   ├── page.tsx                   # Home: today's leads + quick search
│   │   ├── projects/
│   │   │   ├── page.tsx               # Search + filters
│   │   │   ├── [id]/page.tsx          # Project detail + PDFs + resources
│   │   │   └── new/page.tsx           # Manual pre-launch entry (admin)
│   │   ├── leads/
│   │   │   ├── page.tsx               # Employee: my leads. Admin: all leads.
│   │   │   ├── [id]/page.tsx          # Lead detail + status editor
│   │   │   ├── paste/page.tsx         # WhatsApp paste parser (admin)
│   │   │   └── import/page.tsx        # Excel/CSV backlog import (admin)
│   │   ├── resources/
│   │   │   ├── page.tsx               # Browse all resources
│   │   │   └── upload/page.tsx        # Upload brochure/video/floor plan
│   │   └── admin/
│   │       ├── users/page.tsx         # Manage employees
│   │       └── analytics/page.tsx     # Conversion %, lead aging, employee perf
│   ├── api/                           # Next.js route handlers
│   │   ├── leads/route.ts
│   │   ├── projects/route.ts
│   │   ├── resources/route.ts
│   │   ├── drive/upload/route.ts      # Proxy to Drive API
│   │   └── whatsapp/parse/route.ts    # Calls Anthropic for paste-flow
│   └── layout.tsx
│
├── components/                        # Shared React components
│   ├── ui/                            # shadcn/ui primitives
│   ├── projects/
│   ├── leads/
│   └── resources/
│
├── lib/                               # Frontend utilities
│   ├── supabase/
│   │   ├── client.ts                  # Browser client
│   │   ├── server.ts                  # Server-side client
│   │   └── types.ts                   # Generated DB types
│   ├── drive.ts                       # Google Drive helper
│   ├── anthropic.ts                   # Claude Haiku client for parsing
│   └── auth.ts                        # Role helpers
│
├── scraper/                           # Python MahaRERA scraper — Phase 3
│   ├── pyproject.toml
│   ├── requirements.txt
│   ├── src/
│   │   ├── main.py                    # Entry: full or incremental crawl
│   │   ├── maharera_client.py         # Playwright session, request helpers
│   │   ├── parsers.py                 # HTML → structured dict
│   │   ├── pdf_downloader.py          # Fetch + push to Drive
│   │   ├── supabase_writer.py         # Upsert into projects table
│   │   └── config.py                  # Env vars
│   └── tests/
│
├── n8n/                               # n8n workflow JSON exports — Phase 3
│   ├── 01_maharera_daily_scrape.json
│   ├── 02_meta_lead_webhook.json
│   ├── 03_website_form_webhook.json
│   ├── 04_lead_assignment_notify.json
│   ├── 05_stale_lead_alert.json
│   └── README.md                      # How to import these into your n8n
│
├── scripts/                           # One-off utilities
│   ├── create_drive_folders.py        # Bootstrap Drive folder tree
│   ├── seed_admins.sql                # Set Bhagyashree/Rahul/Rohan as admins
│   └── import_legacy_leads.py         # Excel backlog → leads table
│
└── docs/                              # Operational docs
    ├── deployment.md                  # Vercel + Oracle Cloud + DNS
    ├── user_guide_admin.md            # For Bhagyashree/Rahul/Rohan
    ├── user_guide_employee.md         # For sales team
    └── runbook.md                     # Common ops tasks + troubleshooting
```

## Phase mapping

- **Phase 1 (now):** `database/`, root config files, this folder structure doc.
- **Phase 2:** `app/`, `components/`, `lib/` — Next.js skeleton + Project Explorer.
- **Phase 3:** `scraper/`, `n8n/` — MahaRERA scraper + lead webhooks.
- **Phase 4:** Leads CRM pages (live inside `app/(dashboard)/leads/`).
- **Phase 5:** Resource Library pages + Drive upload helper.
- **Phase 6:** `docs/deployment.md`, DNS, production env.
