import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { env } from "@/lib/env";

const feedbackItemSchema = z.object({
  text: z
    .string()
    .min(1, "Feedback text cannot be empty")
    .max(2000, "Feedback text must be 2000 characters or fewer"),
  source: z.string().max(200, "Source must be 200 characters or fewer").optional().default(""),
});

const ingestBodySchema = z.object({
  items: z
    .array(feedbackItemSchema)
    .min(1, "At least 1 feedback item is required")
    .max(500, "Maximum 500 items per ingest request"),
});

// POST /api/projects/[id]/ingest — ingest feedback items and kick off analysis
export async function POST(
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
      .select("id, processing_status")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    // Parse and validate request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = ingestBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { items } = parsed.data;

    // Insert feedback items into the database
    const rows = items.map((item) => ({
      project_id: projectId,
      raw_text: item.text,
      source: item.source,
    }));

    const { error: insertError } = await supabase
      .from("feedback_items")
      .insert(rows);

    if (insertError) {
      console.error("[POST /api/projects/[id]/ingest] insert error:", insertError.message);
      return NextResponse.json({ error: "Failed to store feedback items." }, { status: 500 });
    }

    // Mark project as processing
    const { error: updateError } = await supabase
      .from("projects")
      .update({ processing_status: "processing", error_message: null })
      .eq("id", projectId);

    if (updateError) {
      console.error("[POST /api/projects/[id]/ingest] status update error:", updateError.message);
    }

    // Fire-and-forget: trigger analyze route without awaiting
    const analyzeUrl = `${env.NEXT_PUBLIC_APP_URL}/api/projects/${projectId}/analyze`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    fetch(analyzeUrl, {
      method: "POST",
      headers: {
        "x-internal-secret": env.INTERNAL_API_SECRET,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
    })
      .catch((err) => {
        // Expected: request may abort or fail — analysis continues independently
        if (err.name !== "AbortError") {
          console.error("[ingest] Failed to trigger analyze:", err.message);
        }
      })
      .finally(() => clearTimeout(timeoutId));

    return NextResponse.json({ accepted: items.length, status: "processing" });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[POST /api/projects/[id]/ingest] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
