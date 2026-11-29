export async function POST(request: Request) {
  const body = await request.json();
  const seconds = Number(body?.seconds);

  if (!seconds || seconds < 1 || seconds > 300) {
    return Response.json({ error: "Invalid duration (1–300 seconds)" }, { status: 400 });
  }

  // TODO: replace with real Spring Boot API call
  // const apiUrl = process.env.NEXT_PUBLIC_API_URL
  // await fetch(`${apiUrl}/api/water`, { method: "POST", ... })

  console.log(`[mock] Water command: ${seconds}s`);
  return Response.json({ success: true, message: `Command sent for ${seconds}s` });
}
