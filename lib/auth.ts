import { NextRequest, NextResponse } from "next/server";
import {
  createServerClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export interface AuthContext {
  user: User;
  supabase: SupabaseClient;
}

/**
 * Resolves the authenticated user and a Supabase client suitable for
 * querying on that user's behalf. Accepts:
 *   1. Supabase session cookie (browser flow) → RLS-scoped anon client.
 *   2. Authorization: Bearer <access_token> (API / smoke-test flow) →
 *      service-role client. All routes already scope queries by user.id,
 *      so manual filtering continues to gate per-user data.
 * Throws a 401 NextResponse if neither authenticates.
 */
export async function getAuthContext(
  request: NextRequest
): Promise<AuthContext> {
  const bearer = request.headers.get("authorization");
  if (bearer?.toLowerCase().startsWith("bearer ")) {
    const token = bearer.slice(7).trim();
    const admin = createServiceRoleClient();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      throw NextResponse.json(
        { error: "Unauthorized — invalid bearer token." },
        { status: 401 }
      );
    }
    return { user: data.user, supabase: admin };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw NextResponse.json(
      { error: "Unauthorized — please log in." },
      { status: 401 }
    );
  }

  return { user, supabase };
}
