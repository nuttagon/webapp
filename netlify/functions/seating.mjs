// ผังที่นั่ง /seating: เก็บข้อมูลกลางใน Netlify Blobs (store "wn-seating")
// ต้องส่งรหัสจากลิงก์ (#k=…) มาใน header x-seat-key · เก็บแค่ hash ของรหัสไว้ที่นี่
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const KEY_SHA256 = "2ee9bdbbd4a160ab5ded5fef4fbbc7685543abd25f26ca92aacafcac6e78bacd";
const DOCS = new Set(["main", "inbox"]);
const MAX = 2_000_000;

const ok = (key) => {
  const a = Buffer.from(createHash("sha256").update(key || "").digest("hex"));
  const b = Buffer.from(KEY_SHA256);
  return a.length === b.length && timingSafeEqual(a, b);
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  if (!ok(req.headers.get("x-seat-key"))) return json({ error: "forbidden" }, 403);
  const doc = new URL(req.url).searchParams.get("doc") || "main";
  if (!DOCS.has(doc)) return json({ error: "bad doc" }, 400);
  const store = getStore({ name: "wn-seating", consistency: "strong" });

  if (req.method === "GET") {
    const data = await store.get(doc, { type: "json" });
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
    await store.setJSON(doc, body);
    if (doc === "main") {
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      await store.setJSON("backup/" + day, body); // สำรองวันละไฟล์ (เวลาไทย)
    }
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/seating" };
