import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";

// GET /api/projects/[id] — fetch a single project with theme count
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();
    const { id } = params;

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, name, processing_status, error_message, created_at, updated_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const { count, error: countError } = await supabase
      .from("themes")
      .select("id", { count: "exact", head: true })
      .eq("project_id", id);

    if (countError) {
      console.error("[GET /api/projects/[id]] theme count error:", countError.message);
    }

    return NextResponse.json({ project: { ...project, theme_count: count ?? 0 } });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[GET /api/projects/[id]] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

// DELETE /api/projects/[id] — delete a project and its cascade
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();
    const { id } = params;

    // Verify ownership before deleting
    const { data: project, error: fetchError } = await supabase
      .from("projects")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("[DELETE /api/projects/[id]]", error.message);
      return NextResponse.json({ error: "Failed to delete project." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[DELETE /api/projects/[id]] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
