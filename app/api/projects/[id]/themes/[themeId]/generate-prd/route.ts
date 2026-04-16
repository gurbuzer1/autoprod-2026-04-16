import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { generatePRDSnippet } from "@/lib/prd";

// POST /api/projects/[id]/themes/[themeId]/generate-prd
// Generates a PRD snippet for the theme using GPT-4o and stores it.
export async function POST(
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
      .select("id, label, summary, source_ids")
      .eq("id", themeId)
      .eq("project_id", projectId)
      .single();

    if (themeError || !theme) {
      return NextResponse.json({ error: "Theme not found." }, { status: 404 });
    }

    // Fetch feedback texts for this theme's source_ids
    const sourceIds: string[] = Array.isArray(theme.source_ids) ? theme.source_ids : [];
    let feedbackTexts: string[] = [];

    if (sourceIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from("feedback_items")
        .select("raw_text")
        .in("id", sourceIds)
        .eq("project_id", projectId);

      if (itemsError) {
        console.error("[generate-prd] Failed to fetch feedback items:", itemsError.message);
        return NextResponse.json(
          { error: "Failed to fetch feedback items for this theme." },
          { status: 500 }
        );
      }

      feedbackTexts = (items ?? []).map((row) => row.raw_text as string);
    }

    // Generate the PRD snippet via GPT-4o
    const prdSnippet = await generatePRDSnippet(
      { label: theme.label as string, summary: theme.summary as string },
      feedbackTexts
    );

    // Persist the snippet — use service role to bypass any RLS on write
    const serviceClient = createServiceRoleClient();
    const { error: updateError } = await serviceClient
      .from("themes")
      .update({ prd_snippet: prdSnippet })
      .eq("id", themeId);

    if (updateError) {
      console.error("[generate-prd] Failed to store PRD snippet:", updateError.message);
      return NextResponse.json(
        { error: "PRD generated but failed to save." },
        { status: 500 }
      );
    }

    return NextResponse.json({ prd_snippet: prdSnippet });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[POST generate-prd] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
