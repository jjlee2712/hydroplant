export async function POST(request: Request) {
  const body = await request.json();
  const seconds = Number(body?.seconds);

  if (!seconds || seconds < 1 || seconds > 300) {
    return Response.json({ error: "Invalid duration (1–300 seconds)" }, { status: 400 });
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return Response.json({ error: "API URL not configured" }, { status: 500 });
  }

  const res = await fetch(`${apiUrl}/api/water`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seconds }),
  });

  const data = await res.json();
  return Response.json(data, { status: res.status });
}
