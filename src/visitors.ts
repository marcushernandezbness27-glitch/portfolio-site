// VisitorRoom — one global Durable Object instance.
// Two jobs:
//   1. Real-time active-visitor count: anonymous heartbeat IDs, in-memory,
//      considered "active" if seen in the last 45s.
//   2. Durable visit counters (today / total): persisted in DO storage —
//      avoids KV's 1-write/sec/key limit and needs no external query API.

const ACTIVE_WINDOW_MS = 45_000;

type Counters = { total: number; day: string; today: number };

export class VisitorRoom {
  private state: DurableObjectState;
  private lastSeen = new Map<string, number>();

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  private prune(now: number) {
    for (const [id, ts] of this.lastSeen) {
      if (now - ts > ACTIVE_WINDOW_MS) this.lastSeen.delete(id);
    }
  }

  private async counters(): Promise<Counters> {
    const c = (await this.state.storage.get<Counters>("counters")) ?? {
      total: 0,
      day: "",
      today: 0,
    };
    const today = new Date().toISOString().slice(0, 10);
    if (c.day !== today) {
      c.day = today;
      c.today = 0;
    }
    return c;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const now = Date.now();

    if (url.pathname === "/beat") {
      // Heartbeat from the polling client — registers presence, returns stats.
      const id = url.searchParams.get("id") ?? "anon";
      this.lastSeen.set(id, now);
      this.prune(now);
      const c = await this.counters();
      return Response.json({
        active: this.lastSeen.size,
        today: c.today,
        total: c.total,
      });
    }

    if (url.pathname === "/pageview") {
      const c = await this.counters();
      c.total += 1;
      c.today += 1;
      await this.state.storage.put("counters", c);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/reset" && req.method === "POST") {
      await this.state.storage.put("counters", {
        total: 0,
        day: new Date().toISOString().slice(0, 10),
        today: 0,
      });
      return Response.json({ ok: true, reset: true });
    }

    if (url.pathname === "/stats") {
      this.prune(now);
      const c = await this.counters();
      return Response.json({
        active: this.lastSeen.size,
        today: c.today,
        total: c.total,
      });
    }

    return new Response("not found", { status: 404 });
  }
}
