# RDA Realty — Unified CP Dashboard
## Architecture, Cost Plan & Build Roadmap

**Prepared for:** Rahul, RDA Realty
**Date:** 2026-05-28
**Goal:** One dashboard. Empower any employee to close a lead in a 5-minute call. Run at ₹0/month.

---

## 1. Executive Summary

We build **one unified Next.js dashboard** with three modules, all backed by your existing n8n + Google Workspace + Supabase (free tier). Target run-cost: **₹0/month** for up to 50K dashboard hits and 15GB+ file storage.

**Three modules in one dashboard:**
1. **Project Intelligence** — MahaRERA auto-scraped projects + manually uploaded pre-launch projects, filterable by pin code / locality / BHK / budget, with downloaded legal PDFs.
2. **Leads CRM** — admin (3 owners) assigns leads to employees; WhatsApp group + Meta Ads + website form lead intake; employees update status/remarks; backlog Excel import on Day 1.
3. **Resource Library** — team uploads brochures, sample flat videos, floor plans per project, accessible during calls.

---

## 2. Architecture (at a glance)

```
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND  (Next.js on Vercel — free)                            │
│  • Employee login (Supabase Auth)                                │
│  • Project search · Lead board · Resource library                │
└────────────┬────────────────────────────────────────────────────┘
             │
┌────────────▼────────────────────────────────────────────────────┐
│  BACKEND  (Supabase free tier — 500MB DB, 50K MAU, auth, RLS)    │
│  Tables: projects, leads, employees, resources, call_logs        │
└────┬────────────────────────────────────────────┬────────────────┘
     │                                            │
┌────▼─────────────────┐                  ┌──────▼──────────────────┐
│  n8n self-host       │                  │  Google Drive (15GB×N)  │
│  (Oracle Free VPS)   │                  │  • MahaRERA PDFs        │
│  • MahaRERA scraper  │                  │  • Brochures            │
│  • Meta Ads webhook  │                  │  • Sample flat videos   │
│  • Website webhook   │                  └─────────────────────────┘
│  • WhatsApp routing  │
│  • Auto-assign rules │
└──────────────────────┘
```

---

## 3. Cost Plan (target ₹0/month)

| Component | Service | Free tier limit | Your usage | Cost |
|---|---|---|---|---|
| Frontend hosting | Vercel | 100GB bandwidth | ~5 employees | ₹0 |
| Database + Auth | Supabase | 500MB DB, 50K MAU | Easily fits | ₹0 |
| File storage | Google Drive | 15GB × employees | ~75GB pool | ₹0 |
| Automation | n8n self-hosted | Oracle Cloud Free VM | Unlimited workflows | ₹0 |
| Notifications | Telegram Bot | Unlimited | Lead alerts | ₹0 |
| WhatsApp routing | Existing setup | — | — | ₹0 |
| Domain (optional) | .in domain | — | ~₹700/yr | ₹60/mo |
| **TOTAL** | | | | **₹0–60/mo** |

**Scale ceiling on free tier:** ~50 employees, ~25K leads, ~50K MahaRERA projects. You won't hit it.

---

## 4. Module 1 — MahaRERA Project Explorer

**Goal:** Type a pin code → see every registered project there with full legal docs.

### What gets scraped (extending your existing n8n scraper)
- Project name, builder, MahaRERA ID, registration status
- Location (address, pin code, locality, lat-long)
- Project type, total units, BHK mix, carpet area range
- Possession date, commencement date
- Approved plans, completion certificate, OC status
- **All PDFs**: registration cert, legal docs, sanctioned plans, sale agreement format → downloaded to Drive folder `/MahaRERA/{pin_code}/{project_id}/`

### Scraper schedule
- Daily incremental crawl (only new/updated projects) — runs 2 AM IST on n8n
- Manual "refresh this project" button on dashboard for on-demand sync

### Dashboard filters (the critical 5-min-call interface)
- Pin code / locality search (autocomplete)
- BHK (1/2/3/4+)
- Budget range slider (₹)
- Possession year
- Builder name
- Project status (under-construction / RTM / OC received)

### Project detail page
- All MahaRERA data fields
- Linked PDFs (one-click view/download from Drive)
- Linked resources (brochures, videos — from Module 3)
- "Similar projects nearby" suggestions

---

## 5. Module 2 — Leads CRM

### Lead intake (auto via n8n)
- **Meta Lead Ads** → n8n webhook → Supabase `leads` table
- **Website form** → n8n webhook → Supabase
- **Google Ads** → same webhook
- **WhatsApp / Phone** → manual entry form on dashboard (or WhatsApp Business API webhook)

### Admin panel
- View all incoming leads
- Assign lead to specific employee (dropdown)
- Bulk assign / round-robin auto-assign rule
- Filter by status, employee, source, date

### Employee dashboard (their assigned leads only)
Columns (each is editable inline):
- Client name, phone, location interest, budget, BHK
- **Lead quality:** Good / Bad (radio)
- **Call status:** Not called / Call done / Call not received / Callback scheduled / Visit booked / Closed-won / Closed-lost
- **Sub-status:** Hot / Warm / Cold / Fake
- **Remarks** (free text — required when status changes)
- Next action date
- Source (auto-filled)

### Admin visibility
- Live reflection of every status update
- Per-employee performance: leads assigned, called, converted, conversion %
- Lead aging alerts (uncalled > 24h = red flag, Telegram nudge to employee + admin)

---

## 6. Module 3 — Resource Library

**Use case:** "Client asks about Project X. I have 30 seconds. I need the brochure NOW."

### Upload flow
- Any employee can upload: brochure (PDF), sample flat video (MP4), floor plan (image), price sheet
- Tag to specific MahaRERA project OR builder
- Files stored in Google Drive, link saved in Supabase `resources` table

### Access flow
- On any project detail page: "Resources" tab shows all uploaded files for that project/builder
- One-click preview (PDF inline, video player, image lightbox)
- One-click WhatsApp share — generates a shareable link to send to client mid-call

### Smart linkage
- Resources auto-link to MahaRERA projects via builder name match + manual tagging
- "Most used in last 30 days" surfaces popular resources first

---

## 7. Tech Stack — Final Picks

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 14 (App Router) on Vercel | Free, fast, mobile-friendly, your existing skillset likely covers it |
| Auth | Supabase Auth (email + OTP) | Free, role-based (admin/employee), built-in |
| Database | Supabase Postgres | Free 500MB, real-time subscriptions for live admin updates |
| Storage | Google Drive (API v3) | You already pay for Workspace — 15GB × employees pooled |
| Automation | n8n self-hosted on Oracle Cloud Free VM | Extends your existing setup, no per-execution cost |
| Notifications | Telegram Bot + WhatsApp Business | Free, you already use both |
| MahaRERA scraper | Python (Playwright) running inside n8n | Extends your existing scraper |

---

## 8. Build Roadmap (suggested phases)

### Phase 1 — Foundation (Week 1)
- Provision Supabase project, design DB schema
- Set up Next.js skeleton on Vercel
- Build auth + role-based routing (admin vs employee)
- Connect Google Drive API

### Phase 2 — MahaRERA Module (Week 2-3)
- Extend existing Python scraper to push to Supabase
- Add PDF download step → Drive folder structure
- Build project search/filter UI on dashboard
- Build project detail page with PDF viewer

### Phase 3 — Leads CRM (Week 4)
- Build leads table UI + admin assign panel
- Wire Meta Ads → n8n → Supabase webhook
- Build status update inline editor
- Telegram alerts for new leads + aging leads

### Phase 4 — Resource Library (Week 5)
- Upload UI with Drive integration
- Resource tagging to projects/builders
- WhatsApp share-link generator

### Phase 5 — Polish & launch (Week 6)
- Mobile responsive pass (critical — calls happen on phones)
- Admin analytics dashboard (conversion %, lead aging)
- Onboarding for your 5 employees

---

## 9. Confirmed Inputs (from Rahul, 2026-05-28)

| # | Question | Answer |
|---|---|---|
| 1 | MahaRERA scraper | Already exists in a separate Cowork project — to be reused |
| 2 | Meta Ads webhook | Already set up in another project — to be reused |
| 3 | WhatsApp Business API | Official **Cloud API** (Meta direct) |
| 4 | Admins | **3 owners with admin access:** Bhagyashree, Rahul, Rohan |
| 5 | Domain | Already owned on GoDaddy — will point DNS to Vercel (no new cost) |
| 6 | Primary lead source | **WhatsApp group "RDA Realty"** — partners share lists of names + contact numbers in the group |
| 7 | Backlog import | Yes — Excel/Sheets backlog of existing leads needs Day-1 import |

---

## 10. Added Requirements (from Rahul's follow-up)

### 10.1 Independent Project Upload (Pre-launch projects)
Some projects are **pre-launch** and don't yet have a MahaRERA registration number. The dashboard must support:
- Manual project creation form (admin or employee)
- Same fields as MahaRERA-fetched projects, but MahaRERA ID is optional
- A `source` flag on every project: `mahaerа_auto` / `manual_prelaunch` / `manual_other`
- Pre-launch projects appear in the same search/filter UI alongside RERA projects, clearly badged as "Pre-launch"
- When the project eventually gets a MahaRERA number, admin can link it and the scraper takes over updating it

### 10.2 WhatsApp Group Lead Capture
Since your primary lead flow is partners sharing lists in the "RDA Realty" WhatsApp group, we add a **WhatsApp Group Lead Parser**:
- Option A — **Auto:** A bot account is added to the group; n8n listens to incoming messages, uses an LLM (Haiku — very low cost) to extract name + phone + any context from each shared message, and pushes structured rows into the `leads` table.
- Option B — **Semi-manual:** Admin copies the message text into a dashboard "paste lead list" textarea, parser extracts and inserts. Zero cost, zero risk.
- Each parsed lead defaults to `source = whatsapp_group`, `assigned_to = null` until admin assigns.

### 10.3 Backlog Import
- Day-1 utility: upload an Excel/CSV of existing leads → mapping screen → insert into `leads` table.
- One-time process; available to admins only.

### 10.4 Multi-admin role model
- **Admin role** (Bhagyashree, Rahul, Rohan): assign leads, view all data, manage users, upload resources, create manual projects, import backlogs.
- **Employee role** (everyone else): view assigned leads, update status/remarks, view all projects + resources, upload resources, manually add a single lead from a call.

---

## 11. What I Need From You to Start Building

Two things blocking the build:

### A. Existing assets from the other Cowork project
I cannot directly access another Cowork session's folder. Please do **one** of these so I can reuse your existing scraper + webhook:
1. **Easiest:** Drop the relevant files into this folder (`RDA Realty-Project Dashboard`) — n8n workflow JSON exports, Python scraper script, any `.env.example` listing the variables you used.
2. **Or:** Share Google Drive links to the n8n exports + scraper code, and I'll pull them.
3. **Or:** Open the other Cowork session and copy/paste the n8n workflow JSON + Python script into a message here.

### B. Decide on WhatsApp Group lead capture mode
See section 10.2 above — Option A (auto bot) vs Option B (semi-manual paste). I recommend Option B for v1 (zero cost, zero risk of WhatsApp banning the number), Option A for v2 once volume justifies it.

---

## 12. What I'll Deliver Next (once A + B above are resolved)

1. **Supabase DB schema** (`schema.sql`) — all tables, RLS policies, indexes
2. **Next.js folder structure + starter pages** (auth, project search, lead board, resource library)
3. **n8n workflow templates** (extends your existing MahaRERA scraper + Meta Ads webhook to write into Supabase; new flow for WhatsApp group parsing)
4. **Excel import utility** for backlog leads
5. **Deployment guide** — Oracle Cloud VM for n8n, Vercel for frontend, GoDaddy DNS for the custom subdomain

**Total estimated build:** 5–6 weeks. **Run cost:** ₹0/month.
