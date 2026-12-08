/**
 * CrayonsOverwatch live-state service.
 * One Durable Object holds the latest position of every kid and the latest
 * people count of every camera. The Next.js site talks to it with a bearer
 * token (LIVE_SECRET); browsers never call it directly.
 */
export class LiveState {
  constructor(state) {
    this.state = state;
  }

  async load() {
    return (await this.state.storage.get("live")) || { kids: {}, cameras: {}, updatedAt: 0 };
  }

  async fetch(request) {
    const url = new URL(request.url);
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
    if (url.pathname === "/state") return json(await this.load());
    if (url.pathname === "/clear" && request.method === "POST") {
      const empty = { kids: {}, cameras: {}, updatedAt: Date.now() };
      await this.state.storage.put("live", empty);
      return json(empty);
    }
    if (url.pathname === "/update" && request.method === "POST") {
      const u = await request.json().catch(() => null);
      if (!u || typeof u !== "object") return json({ error: "bad json" }, 400);
      const now = Date.now();
      const live = await this.load();
      if (typeof u.cameraId === "string" && typeof u.count === "number") {
        live.cameras[u.cameraId] = { count: Math.max(0, Math.round(u.count)), at: now, detector: String(u.detector || "unknown").slice(0, 40) };
      }
      if (typeof u.cameraId === "string" && Array.isArray(u.kids)) {
        for (const k of u.kids) {
          if (!k || typeof k.kidId !== "string") continue;
          const at = Math.min(now, typeof k.at === "number" ? k.at : now);
          const prev = live.kids[k.kidId];
          if (!prev || prev.at <= at) live.kids[k.kidId] = { cameraId: u.cameraId, at, via: "badge" };
        }
      }
      if (u.place && typeof u.place.kidId === "string") {
        if (u.place.cameraId) live.kids[u.place.kidId] = { cameraId: String(u.place.cameraId), at: now, via: u.place.via === "checkin" ? "checkin" : "manual" };
        else delete live.kids[u.place.kidId];
      }
      live.updatedAt = now;
      await this.state.storage.put("live", live);
      return json(live);
    }
    return json({ error: "not found" }, 404);
  }
}

const worker = {
  async fetch(request, env) {
    const auth = request.headers.get("authorization") || "";
    if (!env.LIVE_SECRET || auth !== `Bearer ${env.LIVE_SECRET}`) {
      return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "content-type": "application/json" } });
    }
    const id = env.LIVE.idFromName("school");
    return env.LIVE.get(id).fetch(request);
  },
};

export default worker;
