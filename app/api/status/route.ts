export async function GET() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return Response.json({ error: "API URL not configured" }, { status: 500 });
  }

  const res = await fetch(`${apiUrl}/api/status`, {
    next: { revalidate: 0 },
  });

  const data = await res.json();
  return Response.json(data, { status: res.status });
}
