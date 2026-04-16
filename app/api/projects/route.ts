import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";

const createProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Project name must be 100 characters or fewer")
    .trim(),
});

// GET /api/projects — list all projects for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const supabase = await createServerClient();

    const { data, error } = await supabase
      .from("projects")
      .select("id, name, processing_status, created_at, updated_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[GET /api/projects]", error.message);
      return NextResponse.json(
        { error: "Failed to fetch projects." },
        { status: 500 }
      );
    }

    return NextResponse.json({ projects: data });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[GET /api/projects] Unexpected error:", response);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}

// POST /api/projects — create a new project
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    const { data, error } = await supabase
      .from("projects")
      .insert({
        user_id: user.id,
        name: parsed.data.name,
        processing_status: "idle",
      })
      .select("id, name, processing_status, created_at")
      .single();

    if (error) {
      console.error("[POST /api/projects]", error.message);
      return NextResponse.json(
        { error: "Failed to create project." },
        { status: 500 }
      );
    }

    return NextResponse.json({ project: data }, { status: 201 });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[POST /api/projects] Unexpected error:", response);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
