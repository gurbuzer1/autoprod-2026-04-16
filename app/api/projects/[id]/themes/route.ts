import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";

// GET /api/projects/[id]/themes — list all themes for a project, ordered by item_count DESC
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();
    const { id: projectId } = params;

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

    const { data: themes, error } = await supabase
      .from("themes")
      .select("id, label, summary, item_count, prd_snippet, created_at")
      .eq("project_id", projectId)
      .order("item_count", { ascending: false });

    if (error) {
      console.error("[GET /api/projects/[id]/themes]", error.message);
      return NextResponse.json({ error: "Failed to fetch themes." }, { status: 500 });
    }

    return NextResponse.json({ themes: themes ?? [] });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[GET /api/projects/[id]/themes] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
