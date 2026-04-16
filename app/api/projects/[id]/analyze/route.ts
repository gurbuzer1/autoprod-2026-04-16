import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { batchEmbedAndStore } from "@/lib/embed";
import { clusterFeedbackWithGPT } from "@/lib/cluster";
import { env } from "@/lib/env";

// POST /api/projects/[id]/analyze
// Internal route — authenticated via x-internal-secret header only.
// Embeds feedback, clusters into themes, stores results.
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Validate internal secret — this route must never be user-accessible
  const secret = request.headers.get("x-internal-secret");
  if (!secret || secret !== env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: projectId } = params;
  const supabase = createServiceRoleClient();

  try {
    // ── 1. Fetch items that need embedding ────────────────────────────────────
    const { data: unembbedded, error: fetchUnembeddedError } = await supabase
      .from("feedback_items")
      .select("id, raw_text")
      .eq("project_id", projectId)
      .is("embedding", null);

    if (fetchUnembeddedError) {
      throw new Error(`Failed to fetch unembedded items: ${fetchUnembeddedError.message}`);
    }

    if (unembbedded && unembbedded.length > 0) {
      const embedItems = (unembbedded as { id: string; raw_text: string }[]).map(
        (row) => ({
          id: row.id,
          text: row.raw_text,
        })
      );
      const embedIds = embedItems.map((i: { id: string }) => i.id);

      await batchEmbedAndStore(projectId, embedIds, embedItems);
    }

    // ── 2. Fetch all feedback items for clustering ────────────────────────────
    const { data: allItems, error: fetchAllError } = await supabase
      .from("feedback_items")
      .select("id, raw_text")
      .eq("project_id", projectId);

    if (fetchAllError) {
      throw new Error(`Failed to fetch feedback items: ${fetchAllError.message}`);
    }

    if (!allItems || allItems.length === 0) {
      await supabase
        .from("projects")
        .update({ processing_status: "done" })
        .eq("id", projectId);

      return NextResponse.json({ ok: true, themes: 0 });
    }

    const clusterItems = (allItems as { id: string; raw_text: string }[]).map(
      (row) => ({
        id: row.id,
        text: row.raw_text,
      })
    );

    // ── 3. Cluster feedback into themes ───────────────────────────────────────
    const themes = await clusterFeedbackWithGPT(clusterItems);

    // ── 4. Replace existing themes atomically ────────────────────────────────
    const { error: deleteError } = await supabase
      .from("themes")
      .delete()
      .eq("project_id", projectId);

    if (deleteError) {
      throw new Error(`Failed to delete existing themes: ${deleteError.message}`);
    }

    if (themes.length > 0) {
      const themeRows = themes.map((theme) => ({
        project_id: projectId,
        label: theme.label,
        summary: theme.summary,
        source_ids: theme.source_ids,
        item_count: theme.item_count,
      }));

      const { error: insertError } = await supabase
        .from("themes")
        .insert(themeRows);

      if (insertError) {
        throw new Error(`Failed to insert themes: ${insertError.message}`);
      }
    }

    // ── 5. Mark project as done ───────────────────────────────────────────────
    const { error: doneError } = await supabase
      .from("projects")
      .update({ processing_status: "done", error_message: null })
      .eq("id", projectId);

    if (doneError) {
      console.error("[analyze] Failed to set status=done:", doneError.message);
    }

    console.log(
      `[analyze] project=${projectId} done — ${themes.length} themes from ${allItems.length} items`
    );

    return NextResponse.json({ ok: true, themes: themes.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[analyze] project=${projectId} FAILED:`, message);

    // Best-effort: record error state
    const { error: errStateErr } = await supabase
      .from("projects")
      .update({ processing_status: "error", error_message: message })
      .eq("id", projectId);
    if (errStateErr) {
      console.error("[analyze] Failed to set error state:", errStateErr.message);
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
