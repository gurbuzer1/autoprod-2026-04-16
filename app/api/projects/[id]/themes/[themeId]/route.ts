import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";

// GET /api/projects/[id]/themes/[themeId] — get single theme with its feedback items
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; themeId: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();
    const { id: projectId, themeId } = params;

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    // Fetch the theme
    const { data: theme, error: themeError } = await supabase
      .from("themes")
      .select("id, label, summary, source_ids, item_count, prd_snippet, created_at")
      .eq("id", themeId)
      .eq("project_id", projectId)
      .single();

    if (themeError || !theme) {
      return NextResponse.json({ error: "Theme not found." }, { status: 404 });
    }

    // Fetch the feedback items referenced by source_ids
    const sourceIds: string[] = Array.isArray(theme.source_ids) ? theme.source_ids : [];

    let feedbackItems: Array<{ id: string; raw_text: string; source: string }> = [];

    if (sourceIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from("feedback_items")
        .select("id, raw_text, source")
        .in("id", sourceIds)
        .eq("project_id", projectId);

      if (itemsError) {
        console.error("[GET /api/projects/[id]/themes/[themeId]] items error:", itemsError.message);
      } else {
        feedbackItems = items ?? [];
      }
    }

    return NextResponse.json({
      theme: {
        id: theme.id,
        label: theme.label,
        summary: theme.summary,
        item_count: theme.item_count,
        prd_snippet: theme.prd_snippet ?? null,
        created_at: theme.created_at,
      },
      feedback_items: feedbackItems,
    });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[GET /api/projects/[id]/themes/[themeId]] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
