import { getOpenAIClient } from "@/lib/openai";
import { createServiceRoleClient } from "@/lib/supabase/server";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMS = 1536;
const BATCH_CHAR_LIMIT = 30_000;
const EMBED_CALL_TIMEOUT_MS = 30_000;

interface EmbedItem {
  id: string;
  text: string;
}

/**
 * Groups items into batches capped at BATCH_CHAR_LIMIT total characters.
 */
function buildBatches(items: EmbedItem[]): EmbedItem[][] {
  const batches: EmbedItem[][] = [];
  let current: EmbedItem[] = [];
  let currentChars = 0;

  for (const item of items) {
    const len = item.text.length;

    if (current.length > 0 && currentChars + len > BATCH_CHAR_LIMIT) {
      batches.push(current);
      current = [];
      currentChars = 0;
    }

    current.push(item);
    currentChars += len;
  }

  if (current.length > 0) {
    batches.push(current);
  }

  return batches;
}

/**
 * Embeds a list of feedback items and stores the vectors back in Supabase.
 * Uses the service role client to bypass RLS for the UPDATE.
 *
 * @param projectId  - used for logging context only
 * @param itemIds    - IDs of feedback_items rows to update (parallel to items)
 * @param items      - { id, text } pairs to embed
 */
export async function batchEmbedAndStore(
  projectId: string,
  itemIds: string[],
  items: EmbedItem[]
): Promise<void> {
  if (items.length === 0) return;

  const openai = getOpenAIClient();
  const supabase = createServiceRoleClient();
  const batches = buildBatches(items);

  console.log(
    `[embed] project=${projectId} total=${items.length} batches=${batches.length}`
  );

  for (const batch of batches) {
    const texts = batch.map((item) => item.text);

    const response = await openai.embeddings.create(
      {
        model: EMBEDDING_MODEL,
        input: texts,
        dimensions: EMBEDDING_DIMS,
      },
      { timeout: EMBED_CALL_TIMEOUT_MS }
    );

    const updates = batch.map((item, idx) => ({
      id: item.id,
      embedding: JSON.stringify(response.data[idx].embedding),
    }));

    // Update each row individually — Supabase upsert requires matching on PK
    const updatePromises = updates.map(({ id, embedding }) =>
      supabase
        .from("feedback_items")
        .update({ embedding })
        .eq("id", id)
    );

    const results = await Promise.all(updatePromises);

    for (const { error } of results) {
      if (error) {
        console.error("[embed] Failed to store embedding:", error.message);
        throw new Error(`Failed to store embedding: ${error.message}`);
      }
    }

    console.log(
      `[embed] Stored ${batch.length} embeddings for project=${projectId}`
    );
  }
}
