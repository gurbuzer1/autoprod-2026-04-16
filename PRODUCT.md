# PRODUCT.md — LoopLens Full Specification

> This file contains the complete product specification for LoopLens for use by future autoprod runs or human developers.

---

## Idea

**PRODUCT_NAME:** LoopLens  
**ONE_LINER:** AI-powered feedback-to-roadmap engine that ingests raw customer signals and outputs prioritized PRD snippets — giving solo PMs their own AI product analyst.  
**TARGET_USER:** Solo or 1–3 person product managers at B2B SaaS startups (seed to Series A) who are drowning in unstructured customer feedback but can't afford a dedicated research analyst.  
**CORE_PROBLEM:** Product managers spend 4–8 hours per week manually tagging, reading, and synthesizing customer feedback before they can even begin prioritizing what to build. Existing tools (Productboard, Zeda.io) are expensive ($49–$149/month per seat), team-oriented, and require lengthy setup — leaving the solo PM with no practical solution between copy-pasting into ChatGPT and a full enterprise platform.  

**WHY_NOW:**  
1. YC Spring 2026 Request for Startups explicitly named "Cursor for Product Managers" as a top unfunded category  
2. AI coding agents (Claude Code, Cursor) have made solo founders viable, swelling the PM-heavy, engineering-light founding team population  
3. pgvector on Supabase reached production maturity, making semantic search over private documents achievable in a weekend  
4. The solo/indie PM segment is large (~500K globally), underserved, and price-sensitive  

**MARKET_SIZE:** Global PM software market projected at $7.5B by 2027. Solo/indie PM segment (500K+ users) at $29/month = $29K MRR at 1,000 paying users.

---

## MVP Features

1. **Universal Feedback Ingestion** — paste raw text or upload CSV. Items embedded and stored per project in Supabase + pgvector.
2. **AI Signal Surfacing** — GPT-4o clusters feedback into 3–8 named themes with priority ranking. "What should I build next?" answered in seconds.
3. **PRD Snippet Generator** — structured mini-PRD per theme: problem statement, proposed solution, success metrics, verbatim citations from source feedback.

---

## Backend Plan (Final, Validator-Revised)

### Data Model

**profiles**
- id (uuid, PK, FK → auth.users)
- email (text, NOT NULL)
- created_at (timestamptz)

**projects**
- id (uuid, PK)
- user_id (uuid, FK → profiles)
- name (text, NOT NULL)
- processing_status (text, DEFAULT 'idle') — idle|processing|done|error
- error_message (text, nullable)
- created_at, updated_at (timestamptz)

**feedback_items**
- id (uuid, PK)
- project_id (uuid, FK → projects, CASCADE)
- raw_text (text, NOT NULL)
- embedding (vector(1536), nullable)
- sentiment (text, nullable) — positive|neutral|negative
- source (text) — 'paste'|'csv'
- created_at (timestamptz)

**themes**
- id (uuid, PK)
- project_id (uuid, FK → projects, CASCADE)
- label (text) — e.g. "Onboarding Friction"
- summary (text) — 1-2 sentence AI summary
- source_ids (jsonb) — array of feedback_item UUIDs
- prd_snippet (text, nullable)
- item_count (integer)
- created_at (timestamptz)

### API Routes
- GET/POST /api/projects — list/create projects
- GET/DELETE /api/projects/[id] — get/delete project
- POST /api/projects/[id]/ingest — write feedback, trigger async analyze
- POST /api/projects/[id]/analyze — embed + cluster (internal, protected by INTERNAL_API_SECRET)
- GET /api/projects/[id]/status — poll processing state
- GET /api/projects/[id]/themes — list themes
- GET /api/projects/[id]/themes/[themeId] — get single theme
- POST /api/projects/[id]/themes/[themeId]/generate-prd — generate PRD snippet
- POST /api/projects/[id]/search — semantic search over feedback

### Auth
- Supabase Auth (email/password, magic link)
- @supabase/ssr with middleware for session refresh
- RLS on all tables (user_id = auth.uid() on projects; project ownership chain on feedback_items/themes)
- Analyze route protected by x-internal-secret header, uses service role key

### AI Pipeline
1. **Ingest**: raw text → DB write → status='processing' → fire-and-forget analyze
2. **Analyze**: batch embed by 30k char budget → prompt-based clustering with GPT-4o (JSON mode) → store themes → status='done'
3. **Generate PRD**: fetch theme + source feedback → GPT-4o with PRD system prompt → store prd_snippet

### Tech Stack (Backend)
- Next.js 14 App Router API routes
- Supabase (Postgres + pgvector, @supabase/ssr)
- OpenAI (text-embedding-3-small + gpt-4o)
- Zod (validation + env parsing)
- Vercel Pro (60s function timeout required)

---

## Frontend Plan (Final, Validator-Revised)

### Pages
- / — landing (public)
- /login, /signup — auth pages
- /dashboard — project list
- /projects/[id] — main workspace

### Key Components
- AuthProvider — createBrowserClient context, exposes useAuth()
- IngestPanel — Tabs: PasteInput | CsvUpload
- ProcessingBanner — useIngestStatus polling hook, Progress bar
- ThemeGrid — grid of ThemeCards
- ThemeDetailSheet — shadcn Sheet (replaces /signals/[id] route), contains SignalList + PrdSnippet + GeneratePRD button

### State Management
- Auth: React Context (AuthProvider)
- Server data: TanStack Query (useQuery/useMutation)
- Ingest polling: useIngestStatus with refetchInterval (2s, stops on done/error)
- Form state: react-hook-form + zod
- Sheet open/selected theme: useState in ProjectWorkspace

### Key UX Flows
1. Paste text → Analyze → ProcessingBanner polls → ThemeGrid appears
2. Upload CSV (PapaParse worker mode) → same analyze flow
3. Click ThemeCard → Sheet opens → view signals → Generate PRD → copy markdown

### Tech Stack (Frontend)
- Next.js 14 App Router, TypeScript
- @supabase/ssr (auth)
- TanStack Query v5
- react-hook-form + zod
- shadcn/ui + Tailwind CSS
- sonner (toasts)
- papaparse (CSV, worker mode)
- lucide-react (icons)

---

## Validator Corrections Applied
1. Async processing architecture (fire-and-forget analyze, status polling endpoint)
2. Prompt-based GPT-4o clustering replaces custom k-means
3. Missing status endpoint added (GET /api/projects/[id]/status)
4. useAuth implemented as React context (not fake Supabase hook)
5. Signal Detail collapsed into Sheet (not separate route)
6. PapaParse worker mode for CSV
7. lib/env.ts Zod env validation at startup
8. JSON mode guard: "Return a JSON object" in all GPT-4o system prompts
9. Batch embedding by 30k char budget (not item count)
10. theme_feedback_map replaced by source_ids JSONB on themes table

---

*Generated: 2026-04-16 by autoprod*
