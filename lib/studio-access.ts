export function studioConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  // Only the browser publishable key may be returned by the config endpoint.
  if (!url || !key?.startsWith("sb_publishable_")) return null;
  return { url, key };
}

export async function studioMembership(token: string) {
  const config = studioConfig();
  if (!config) return { status: 503 };
  if (!token || token.length > 8192) return { status: 401 };
  try {
    // PostgREST validates the JWT. RLS exposes only its owner's membership.
    const response = await fetch(config.url + "/rest/v1/studio_members?select=user_id,team_id,role,brands", {
      headers: { apikey: config.key, Authorization: "Bearer " + token },
      cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return { status: response.status === 401 ? 401 : 503 };
    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || rows.length > 1) return { status: 503 };
    const member = rows[0];
    if (!member) return { status: 403 };
    if (typeof member.user_id !== "string" || typeof member.team_id !== "string" ||
        !["admin","editor"].includes(member.role) || !Array.isArray(member.brands) ||
        !member.brands.length || !member.brands.every((id: unknown) => id === "superkoch" || id === "komprao")) {
      return { status: 403 };
    }
    return { status: 200, member };
  } catch {
    return { status: 503 };
  }
}
