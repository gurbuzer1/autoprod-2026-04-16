import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";

// GET /api/projects/[id]/status — poll project processing status
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();
    const { id: projectId } = params;

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("processing_status, error_message")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const { count, error: countError } = await supabase
      .from("themes")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId);

    if (countError) {
      console.error("[GET /api/projects/[id]/status] theme count error:", countError.message);
    }

    return NextResponse.json({
      status: project.processing_status,
      theme_count: count ?? 0,
      error_message: project.error_message ?? null,
    });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[GET /api/projects/[id]/status] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
