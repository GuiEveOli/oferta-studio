import { studioConfig, studioMembership } from "../../../../lib/studio-access";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const cookieName = "studio_image_session";

export function GET() {
  const config = studioConfig();
  return Response.json(config ?? {}, { status: config ? 200 : 503, headers });
}

function cookie(request: Request, token: string) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return cookieName + "=" + encodeURIComponent(token) + "; HttpOnly; SameSite=Strict; Path=/api/image" +
    (token ? "" : "; Max-Age=0") + secure;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403, headers });
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? "";
  const access = await studioMembership(token);
  return Response.json(access.member ?? {}, {
    status: access.status,
    headers: { ...headers, "Set-Cookie": cookie(request, access.member ? token : "") },
  });
}

export function DELETE(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403, headers });
  return new Response(null, {status: 204, headers: { ...headers, "Set-Cookie": cookie(request,"") }});
}
