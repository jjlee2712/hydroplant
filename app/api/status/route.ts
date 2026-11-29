export async function GET() {
  // TODO: replace with real data from Spring Boot / Neon DB

  const now = new Date();
  const mockStatus = {
    device: {
      online: true,
      lastSeen: new Date(now.getTime() - 45_000).toISOString(), // 45s ago
      uptime: 7200,
      rssi: -58,
    },
    log: [
      {
        id: 3,
        timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
        durationSeconds: 10,
        status: "done",
      },
      {
        id: 2,
        timestamp: new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString(),
        durationSeconds: 15,
        status: "done",
      },
      {
        id: 1,
        timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
        durationSeconds: 10,
        status: "done",
      },
    ],
  };

  return Response.json(mockStatus);
}
