import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

/**
 * Validates the current session and returns the authenticated user.
 * Throws a 401 NextResponse if the user is not authenticated.
 *
 * Usage in Route Handlers:
 *   const user = await getAuthenticatedUser(request);
 */
export async function getAuthenticatedUser(
  _request: NextRequest
): Promise<User> {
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

  return user;
}
