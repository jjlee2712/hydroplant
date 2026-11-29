"use client";

import { useState, useEffect, useCallback } from "react";

type DeviceStatus = {
  online: boolean;
  lastSeen: string | null;
  uptime: number;
  rssi: number;
};

type LogEntry = {
  id: number;
  timestamp: string;
  durationSeconds: number;
  status: "done" | "error";
};

type StatusResponse = {
  device: DeviceStatus;
  log: LogEntry[];
};

const DURATIONS = [5, 10, 15, 30, 60];

function formatTime(iso: string) {
  return new Date(iso).toLocaleString();
}

function StatusDot({ online }: { online: boolean }) {
  return (
    <span
      className={`inline-block w-3 h-3 rounded-full ${
        online ? "bg-emerald-400" : "bg-red-500"
      }`}
    />
  );
}

export default function WaterDashboard() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [duration, setDuration] = useState(10);
  const [watering, setWatering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status");
      if (!res.ok) return;
      setStatus(await res.json());
    } catch {
      // silently ignore network errors during polling
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const id = setInterval(fetchStatus, 30_000);
    return () => clearInterval(id);
  }, [fetchStatus]);

  async function handleWater() {
    setWatering(true);
    setMessage(null);
    try {
      const res = await fetch("/api/water", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seconds: duration }),
      });
      const data = await res.json();
      setMessage(res.ok ? `Command sent — watering for ${duration}s` : `Error: ${data.error}`);
      if (res.ok) fetchStatus();
    } catch {
      setMessage("Network error — could not reach the API");
    } finally {
      setWatering(false);
    }
  }

  const device = status?.device;

  return (
    <div className="max-w-md mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-emerald-400">Hydroplant 🌿</h1>
        <p className="text-gray-400 text-sm">Remote plant watering</p>
      </div>

      {/* Device status card */}
      <div className="bg-gray-900 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <StatusDot online={device?.online ?? false} />
          <span className="font-medium">
            {device?.online ? "Device Online" : "Device Offline"}
          </span>
        </div>
        {device?.lastSeen && (
          <p className="text-gray-400 text-sm">
            Last seen: {formatTime(device.lastSeen)}
          </p>
        )}
        {device?.online && (
          <p className="text-gray-500 text-xs">
            Uptime {Math.floor(device.uptime / 60)}m · Signal {device.rssi} dBm
          </p>
        )}
        {!status && (
          <p className="text-gray-500 text-sm">Loading status…</p>
        )}
      </div>

      {/* Water now card */}
      <div className="bg-gray-900 rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold text-lg">Water Now</h2>

        <div>
          <label className="text-sm text-gray-400 mb-2 block">Duration</label>
          <div className="flex gap-2 flex-wrap">
            {DURATIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  duration === d
                    ? "bg-emerald-500 text-white"
                    : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleWater}
          disabled={watering}
          className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-colors"
        >
          {watering ? "Sending…" : `💧 Water for ${duration}s`}
        </button>

        {message && (
          <p
            className={`text-sm text-center ${
              message.startsWith("Error") || message.startsWith("Network")
                ? "text-red-400"
                : "text-emerald-400"
            }`}
          >
            {message}
          </p>
        )}
      </div>

      {/* Log card */}
      <div className="bg-gray-900 rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-lg">Watering Log</h2>
        {status?.log.length === 0 && (
          <p className="text-gray-500 text-sm">No watering events yet.</p>
        )}
        {!status && (
          <p className="text-gray-500 text-sm">Loading…</p>
        )}
        <ul className="space-y-2">
          {status?.log.map((entry) => (
            <li
              key={entry.id}
              className="flex justify-between items-center text-sm border-b border-gray-800 pb-2"
            >
              <span className="text-gray-300">{formatTime(entry.timestamp)}</span>
              <span
                className={`font-medium ${
                  entry.status === "done" ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {entry.durationSeconds}s · {entry.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
