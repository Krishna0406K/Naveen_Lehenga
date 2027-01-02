const cacheHeaders = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return Response.json(
      { success: false, error: { message: "Authentication required." } },
      { status: 401, headers: cacheHeaders },
    );
  }

  const userService = (process.env.NEXT_PUBLIC_USER_SERVICE_URL || "http://localhost:5001").replace(/\/+$/, "");
  try {
    const upstream = await fetch(`${userService}/api/v1/users/admin/customers`, {
      headers: { Authorization: authorization, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(55_000)]),
    });
    return Response.json(await upstream.json(), { status: upstream.status, headers: cacheHeaders });
  } catch {
    return Response.json(
      { success: false, error: { message: "Unable to reach the customer service." } },
      { status: 502, headers: cacheHeaders },
    );
  }
}
