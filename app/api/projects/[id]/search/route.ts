import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getOpenAIClient } from "@/lib/openai";

const searchBodySchema = z.object({
  query: z
    .string()
    .min(1, "Query cannot be empty")
    .max(500, "Query must be 500 characters or fewer"),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMS = 1536;

// POST /api/projects/[id]/search — semantic similarity search over feedback items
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
      .select("id")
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

    const parsed = searchBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { query, limit } = parsed.data;

    // Embed the query
    const openai = getOpenAIClient();
    const embeddingResponse = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: query,
      dimensions: EMBEDDING_DIMS,
    });

    const queryEmbedding = embeddingResponse.data[0].embedding;

    // Run pgvector similarity search via RPC
    const { data: results, error: searchError } = await supabase.rpc(
      "match_feedback",
      {
        query_embedding: queryEmbedding,
        match_project_id: projectId,
        match_count: limit,
      }
    );

    if (searchError) {
      console.error("[POST /api/projects/[id]/search] RPC error:", searchError.message);
      return NextResponse.json({ error: "Search failed." }, { status: 500 });
    }

    return NextResponse.json({ results: results ?? [] });
  } catch (response) {
    if (response instanceof NextResponse) return response;
    console.error("[POST /api/projects/[id]/search] Unexpected error:", response);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
