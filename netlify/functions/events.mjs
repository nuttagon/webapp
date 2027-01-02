// ผังที่นั่งแบบหลายงาน (/plan/) · เก็บใน Netlify Blobs store "wn-events"
//  POST /api/events            (x-admin-key = รหัสผังที่นั่งของบ๊อบ) สร้างงานใหม่ → { id, key }
//  GET  /api/events            (x-admin-key) รายการงานทั้งหมด
//  GET  /api/events/:id?doc=main  (x-seat-key = รหัสของงานนั้น) อ่านข้อมูล
//  PUT  /api/events/:id?doc=main  (x-seat-key) บันทึก + สำรองวันละไฟล์
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const ADMIN_SHA256 = "2ee9bdbbd4a160ab5ded5fef4fbbc7685543abd25f26ca92aacafcac6e78bacd";
const MAX = 2_000_000, MAX_EVENTS = 60;
const sha = (t) => createHash("sha256").update(t || "").digest("hex");
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const rid = (n) => randomBytes(n).toString("base64").replace(/[+/=]/g, "").slice(0, n);

export default async (req, context) => {
  const store = getStore({ name: "wn-events", consistency: "strong" });
  const id = context.params && context.params.id;

  if (!id) {
    if (!same(sha(req.headers.get("x-admin-key")), ADMIN_SHA256)) return json({ error: "forbidden" }, 403);
    if (req.method === "GET") {
      const { blobs } = await store.list({ prefix: "meta/" });
      const list = [];
      for (const b of blobs) { const m = await store.get(b.key, { type: "json" }); if (m) list.push(m); }
      list.sort((a, b) => b.created - a.created);
      return json({ events: list });
    }
    if (req.method === "POST") {
      const { blobs } = await store.list({ prefix: "meta/" });
      if (blobs.length >= MAX_EVENTS) return json({ error: "too many events" }, 429);
      let body = {}; try { body = await req.json(); } catch {}
      const couple = String(body.couple || "").trim().slice(0, 60) || "งานใหม่";
      const eid = rid(10), key = rid(24);
      const meta = { id: eid, key, couple, created: Date.now() };
      await store.setJSON("meta/" + eid, meta);
      return json(meta);
    }
    return json({ error: "method not allowed" }, 405);
  }

  if (!/^[A-Za-z0-9]{6,24}$/.test(id)) return json({ error: "bad id" }, 400);
  const meta = await store.get("meta/" + id, { type: "json" });
  if (!meta || !same(req.headers.get("x-seat-key") || "", meta.key)) return json({ error: "forbidden" }, 403);
  const doc = new URL(req.url).searchParams.get("doc") || "main";
  if (doc !== "main") return json({ error: "bad doc" }, 400);

  if (req.method === "GET") {
    const data = await store.get(`doc/${id}/main`, { type: "json" });
    if (data === null) return json({ error: "not found" }, 404);
    return json({ doc: data });
  }
  if (req.method === "PUT") {
    const text = await req.text();
    if (text.length > MAX) return json({ error: "too large" }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "bad json" }, 400); }
    if (!body || typeof body.json !== "string") return json({ error: "bad body" }, 400);
    try { const st = JSON.parse(body.json); if (!Array.isArray(st.guests)) throw 0; } catch { return json({ error: "bad state" }, 400); }
    await store.setJSON(`doc/${id}/main`, body);
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    await store.setJSON(`doc/${id}/backup/${day}`, body);
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
};

export const config = { path: ["/api/events", "/api/events/:id"] };
