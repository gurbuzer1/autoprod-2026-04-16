/* eslint-disable no-console */
/**
 * LoopLens backend smoke test.
 *
 * Walks the full ingest -> analyze -> themes -> PRD flow against a running
 * instance. Exits non-zero on any failure.
 *
 * Requires:
 *   BASE_URL              - e.g. http://localhost:3000
 *   SUPABASE_ACCESS_TOKEN - a valid user access token (logged-in session JWT)
 *
 * Optional:
 *   PROJECT_NAME    - defaults to "smoke-<timestamp>"
 *   POLL_INTERVAL_MS - defaults to 2000
 *   POLL_TIMEOUT_MS  - defaults to 120000
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 SUPABASE_ACCESS_TOKEN=eyJ... \
 *     npx tsx scripts/smoke.ts
 */

const BASE_URL = process.env.BASE_URL;
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const PROJECT_NAME = process.env.PROJECT_NAME ?? `smoke-${Date.now()}`;
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS ?? 2000);
const POLL_TIMEOUT_MS = Number(process.env.POLL_TIMEOUT_MS ?? 120_000);

if (!BASE_URL || !ACCESS_TOKEN) {
  console.error(
    "BASE_URL and SUPABASE_ACCESS_TOKEN are required — see header comment."
  );
  process.exit(1);
}

const SAMPLE_FEEDBACK = [
  "Onboarding is so confusing — I couldn't figure out how to import my data for 20 minutes.",
  "Your onboarding tour skipped the most important step: connecting a data source.",
  "I signed up and immediately got lost. No tooltip, no tutorial, nothing.",
  "The CSV import failed silently — I had no idea why it didn't work.",
  "CSV upload said 'success' but my rows never showed up in the dashboard.",
  "Please add progress feedback during CSV import. I thought the app froze.",
  "The dashboard is really slow when I have more than 100 items.",
  "Scrolling lags hard on my project with a lot of feedback items.",
  "Can you add keyboard shortcuts? Clicking everything is tedious.",
  "A / to focus search would save me so much time.",
  "I want to export themes to markdown so I can paste into Notion.",
  "Please give us an export button — copy-paste is killing me.",
];

async function api<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${ACCESS_TOKEN}`,
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // leave as text
  }
  if (!res.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} -> ${res.status}: ${text}`);
  }
  return body as T;
}

function log(step: string, detail?: unknown) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] ${step}`, detail ?? "");
}

async function main() {
  log("create project", PROJECT_NAME);
  const { project } = await api<{ project: { id: string } }>("/api/projects", {
    method: "POST",
    body: JSON.stringify({ name: PROJECT_NAME }),
  });
  const projectId = project.id;
  log("project.id", projectId);

  log("ingest feedback", `${SAMPLE_FEEDBACK.length} items`);
  await api(`/api/projects/${projectId}/ingest`, {
    method: "POST",
    body: JSON.stringify({
      items: SAMPLE_FEEDBACK.map((text) => ({ text, source: "smoke" })),
    }),
  });

  log("poll status");
  const start = Date.now();
  let status = "processing";
  while (Date.now() - start < POLL_TIMEOUT_MS) {
    const s = await api<{ status: string; theme_count: number; error_message: string | null }>(
      `/api/projects/${projectId}/status`
    );
    status = s.status;
    log("status", s);
    if (status === "done") break;
    if (status === "error") {
      throw new Error(`analyze failed: ${s.error_message}`);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
  if (status !== "done") throw new Error("timed out waiting for analyze");

  log("list themes");
  const { themes } = await api<{ themes: { id: string; label: string; item_count: number }[] }>(
    `/api/projects/${projectId}/themes`
  );
  if (themes.length === 0) throw new Error("expected >=1 theme");
  log("themes", themes.map((t) => `${t.label} (${t.item_count})`));

  const first = themes[0];
  log("generate PRD", first.label);
  const { prd_snippet } = await api<{ prd_snippet: string }>(
    `/api/projects/${projectId}/themes/${first.id}/generate-prd`,
    { method: "POST" }
  );
  if (!prd_snippet || prd_snippet.length < 50) {
    throw new Error(`PRD snippet looks too short: ${prd_snippet}`);
  }
  log("PRD length", prd_snippet.length);

  log("semantic search");
  const { results } = await api<{ results: { id: string; raw_text: string; similarity: number }[] }>(
    `/api/projects/${projectId}/search`,
    { method: "POST", body: JSON.stringify({ query: "slow dashboard", limit: 3 }) }
  );
  log("search results", results.length);

  log("cleanup: delete project");
  await api(`/api/projects/${projectId}`, { method: "DELETE" });

  log("OK");
}

main().catch((err) => {
  console.error("SMOKE FAILED:", err);
  process.exit(1);
});
