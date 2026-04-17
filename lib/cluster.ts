import { getOpenAIClient } from "@/lib/openai";

const WINDOW_SIZE = 50;
const OVERLAP = 10;
const MODEL = "gpt-4o";
const CLUSTER_CALL_TIMEOUT_MS = 45_000;
const MAX_CONCURRENT_WINDOWS = 3;

export interface Theme {
  label: string;
  summary: string;
  source_ids: string[];
  item_count: number;
}

interface ClusterResponse {
  themes: Theme[];
}

const CLUSTER_SYSTEM_PROMPT = `You are a product analyst. Your task is to cluster user feedback into themes.
Return a JSON object — no other text.

The JSON must have this exact shape:
{
  "themes": [
    {
      "label": "Short theme name (3-6 words)",
      "summary": "One-sentence description of the theme",
      "source_ids": ["id1", "id2"],
      "item_count": 2
    }
  ]
}

Rules:
- Identify 3 to 8 distinct themes
- Every feedback item must appear in exactly one theme
- source_ids must contain only IDs from the input
- item_count must equal source_ids.length
- Merge similar feedback under one theme; do not create near-duplicate themes`;

const CONSOLIDATE_SYSTEM_PROMPT = `You are a product analyst. Merge duplicate or highly similar themes into a consolidated list.
Return a JSON object — no other text.

Input will be an array of themes from multiple analysis windows.
Output the same JSON shape:
{
  "themes": [
    {
      "label": "Short theme name (3-6 words)",
      "summary": "One-sentence description of the theme",
      "source_ids": ["id1", "id2"],
      "item_count": 2
    }
  ]
}

Rules:
- Merge themes that represent the same underlying user need
- Keep 3 to 8 final themes
- Combine source_ids arrays when merging — no duplicates
- Recalculate item_count after merging
- Retain the most descriptive label and summary from merged themes`;

/**
 * Calls GPT-4o to cluster a single window of feedback items.
 */
async function clusterWindow(
  items: { id: string; text: string }[]
): Promise<Theme[]> {
  const openai = getOpenAIClient();

  const userContent = JSON.stringify(
    items.map((item) => ({ id: item.id, text: item.text }))
  );

  const response = await openai.chat.completions.create(
    {
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: CLUSTER_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Cluster the following feedback items:\n${userContent}`,
        },
      ],
      temperature: 0.3,
    },
    { timeout: CLUSTER_CALL_TIMEOUT_MS }
  );

  const raw = response.choices[0].message.content ?? "{}";
  const parsed = JSON.parse(raw) as ClusterResponse;

  if (!Array.isArray(parsed.themes)) {
    throw new Error("GPT cluster response missing themes array");
  }

  return parsed.themes;
}

/**
 * Runs a consolidation pass to merge themes from multiple windows.
 */
async function consolidateThemes(allThemes: Theme[]): Promise<Theme[]> {
  const openai = getOpenAIClient();

  const userContent = JSON.stringify({ themes: allThemes });

  const response = await openai.chat.completions.create(
    {
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: CONSOLIDATE_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Consolidate these themes from multiple analysis windows:\n${userContent}`,
        },
      ],
      temperature: 0.3,
    },
    { timeout: CLUSTER_CALL_TIMEOUT_MS }
  );

  const raw = response.choices[0].message.content ?? "{}";
  const parsed = JSON.parse(raw) as ClusterResponse;

  if (!Array.isArray(parsed.themes)) {
    throw new Error("GPT consolidate response missing themes array");
  }

  return parsed.themes;
}

async function runWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx]);
    }
  }

  const concurrency = Math.min(limit, items.length);
  const running: Promise<void>[] = [];
  for (let i = 0; i < concurrency; i++) running.push(worker());
  await Promise.all(running);
  return results;
}

/**
 * Scrubs themes returned by GPT to protect against hallucinated IDs and
 * guarantee each input item ends up in at most one theme.
 *
 * - Drops any source_ids not present in the input set.
 * - Drops duplicate IDs (keeps first occurrence across themes).
 * - Recomputes item_count.
 * - Drops themes whose source_ids becomes empty after scrubbing.
 * - Appends unassigned input items to a synthetic "Unclassified" theme so
 *   no feedback is silently lost.
 */
function scrubThemes(
  themes: Theme[],
  validIds: Set<string>
): Theme[] {
  const seen = new Set<string>();
  const scrubbed: Theme[] = [];

  for (const theme of themes) {
    const ids = Array.isArray(theme.source_ids) ? theme.source_ids : [];
    const clean: string[] = [];
    for (const id of ids) {
      if (typeof id !== "string") continue;
      if (!validIds.has(id)) continue;
      if (seen.has(id)) continue;
      seen.add(id);
      clean.push(id);
    }
    if (clean.length === 0) continue;
    scrubbed.push({
      label: theme.label,
      summary: theme.summary,
      source_ids: clean,
      item_count: clean.length,
    });
  }

  const unassigned: string[] = [];
  validIds.forEach((id) => {
    if (!seen.has(id)) unassigned.push(id);
  });
  if (unassigned.length > 0) {
    console.warn(
      `[cluster] ${unassigned.length} feedback items were not assigned by GPT — grouping as Unclassified`
    );
    scrubbed.push({
      label: "Unclassified",
      summary:
        "Feedback that did not fit cleanly into any theme surfaced by the clustering pass.",
      source_ids: unassigned,
      item_count: unassigned.length,
    });
  }

  return scrubbed;
}

/**
 * Clusters feedback items into themes using GPT-4o.
 * For >50 items, uses sliding windows of 50 with 10-item overlap,
 * then runs a consolidation pass to merge duplicate themes.
 */
export async function clusterFeedbackWithGPT(
  items: { id: string; text: string }[]
): Promise<Theme[]> {
  if (items.length === 0) return [];

  const validIds = new Set(items.map((i) => i.id));

  if (items.length <= WINDOW_SIZE) {
    const themes = await clusterWindow(items);
    return scrubThemes(themes, validIds);
  }

  const windows: { id: string; text: string }[][] = [];
  let start = 0;
  while (start < items.length) {
    const end = Math.min(start + WINDOW_SIZE, items.length);
    windows.push(items.slice(start, end));
    if (end === items.length) break;
    start += WINDOW_SIZE - OVERLAP;
  }

  console.log(
    `[cluster] ${items.length} items → ${windows.length} windows (size=${WINDOW_SIZE}, overlap=${OVERLAP}, concurrency=${MAX_CONCURRENT_WINDOWS})`
  );

  const windowThemes = await runWithLimit(
    windows,
    MAX_CONCURRENT_WINDOWS,
    (window) => clusterWindow(window)
  );

  const flatThemes = windowThemes.flat();
  console.log(
    `[cluster] ${flatThemes.length} raw themes → running consolidation`
  );

  const consolidated = await consolidateThemes(flatThemes);
  console.log(`[cluster] Consolidated to ${consolidated.length} final themes`);

  return scrubThemes(consolidated, validIds);
}
