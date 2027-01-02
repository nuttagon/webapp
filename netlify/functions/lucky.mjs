// เลขนำโชคหน้างาน (/lucky/): แขกที่มาถึงงานสแกน QR พิมพ์ชื่อ แล้วได้เลข 3 หลัก · เก็บใน Netlify Blobs store "wn-lucky"
//  แขก        GET  /api/lucky                      → { phase: before|open|closed, round, count }
//             POST /api/lucky {name, rid, dev, t}   t = รหัสใน QR · rid เดิมส่งซ้ำได้เลขเดิม → { no, name, round }
//             POST /api/lucky {wish, no, rid, priv} → ฝากคำอวยพร
//  บ่าวสาว    (x-admin-key = รหัสเดียวกับผังที่นั่ง)
//             GET  ?all=1  รายชื่อทั้งหมด + รหัส QR · GET ?wishes=1 คำอวยพร
//             PUT  {open:true|false} · {remove:"123"} · {reset:true} เริ่มรอบใหม่ (ข้อมูลรอบเก่ายังอยู่ในที่เก็บ)
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const ADMIN_SHA256 = process.env.LUCKY_TEST_SHA256 || "2ee9bdbbd4a160ab5ded5fef4fbbc7685543abd25f26ca92aacafcac6e78bacd"; // รหัสเดียวกับ /seating
const PER_PHONE = 4;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const admin = (req) => same(createHash("sha256").update(req.headers.get("x-admin-key") || "").digest("hex"), ADMIN_SHA256);
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const id = (s) => (/^[A-Za-z0-9_-]{8,40}$/.test(String(s || "")) ? String(s) : "");
const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const code = (n) => Array.from(randomBytes(n), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

// ลำดับแจกเลข: เลขที่ขึ้นต้นสองหลักเหมือนกันแจกออกเป็นชุด ~8 คน ก่อนลูกสุดท้ายจึงยังมีคนลุ้นหลายคน
const DECK = (() => {
  let s = 16012027; const r = (n) => { s = (s * 48271) % 2147483647; return s % n; };
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pre = mix([...Array(100).keys()]), rest = [], out = [];
  for (let i = 0; i < 100; i += 2) { const b = []; for (const p of pre.slice(i, i + 2)) { const d = mix([...Array(10).keys()]).map((x) => String(p * 10 + x).padStart(3, "0")); b.push(...d.slice(0, 8)); rest.push(...d.slice(8)); } out.push(...mix(b)); }
  return out.concat(mix(rest));
})();

const keys = async (store, prefix) => (await store.list({ prefix })).blobs.map((b) => b.key.slice(prefix.length));
const parse = (k) => { const [no, n, t] = k.split("."); return { no, name: Buffer.from(n, "base64url").toString("utf8"), t: parseInt(t, 36) }; };

export default async (req) => {
  const store = getStore({ name: "wn-lucky", consistency: "strong" }), q = new URL(req.url).searchParams, boss = admin(req);
  let cfg = await store.get("cfg", { type: "json" });
  if (!cfg) { await store.setJSON("cfg", { round: code(6), code: code(7), open: false, opened: 0 }, { onlyIfNew: true }); cfg = await store.get("cfg", { type: "json" }); }
  const R = cfg.round, phase = cfg.open ? "open" : cfg.opened ? "closed" : "before";

  if (req.method === "GET") {
    if (q.has("all") || q.has("wishes")) {
      if (!boss) return json({ error: "forbidden" }, 403);
      if (q.has("wishes")) { const out = []; for (const k of await keys(store, `${R}/w/`)) out.push(await store.get(`${R}/w/${k}`, { type: "json" })); return json({ wishes: out.filter(Boolean).sort((a, b) => a.t - b.t) }); }
      return json({ phase, round: R, code: cfg.code, tickets: (await keys(store, `${R}/n/`)).map(parse).sort((a, b) => a.t - b.t) });
    }
    return json({ phase, round: R, count: (await keys(store, `${R}/n/`)).length });
  }

  let body; try { const t = await req.text(); if (t.length > 4000) return json({ error: "too large" }, 413); body = JSON.parse(t); } catch { return json({ error: "bad json" }, 400); }

  if (req.method === "POST") {
    const rid = id(body.rid); if (!rid) return json({ error: "bad request" }, 400);
    if (typeof body.wish === "string") {                       // ฝากคำอวยพรได้เฉพาะคนที่มีเลข
      const mine = await store.get(`${R}/r/${rid}`, { type: "json" }), text = clean(body.wish, 400); if (!mine || !text) return json({ error: "bad request" }, 400);
      await store.setJSON(`${R}/w/${mine.no}`, { no: mine.no, name: mine.name, text, priv: !!body.priv, t: Date.now() }); return json({ ok: true });
    }
    const was = await store.get(`${R}/r/${rid}`, { type: "json" }); if (was) return json({ no: was.no, name: was.name, round: R });
    const name = clean(body.name, 40), dev = id(body.dev); if (!name) return json({ error: "name" }, 400);
    if (!boss) {
      if (!same(String(body.t || ""), cfg.code)) return json({ error: "qr" }, 403);
      if (phase !== "open") return json({ error: phase }, 409);
      if (!dev) return json({ error: "bad request" }, 400);
    }
    const [used, mine] = await Promise.all([keys(store, `${R}/t/`), boss ? [] : keys(store, `${R}/d/${dev}/`)]);
    if (mine.length >= PER_PHONE) return json({ error: "limit" }, 429);
    const taken = new Set(used), t = Date.now(), mark = `${Buffer.from(name, "utf8").toString("base64url")}.${t.toString(36)}.${createHash("sha256").update(rid).digest("hex").slice(0, 8)}`;
    for (let n = 0; n < 200; n++) {
      const free = []; for (const d of DECK) if (!taken.has(d)) { free.push(d); if (free.length === 8) break; } if (!free.length) break;
      const no = free[randomBytes(1)[0] % free.length]; taken.add(no);                                                       // สุ่มจาก 8 เลขถัดไป คนที่กดพร้อมกันจะได้ไม่ชนกัน
      const w = await store.setJSON(`${R}/t/${no}`, { name, t, rid }, { onlyIfNew: true }); if (!w.modified) continue;
      await store.set(`${R}/n/${no}.${mark}`, "1");                                                                          // ชื่ออยู่ในคีย์ จออ่านทั้งหมดได้ในครั้งเดียว
      let seen = []; for (let k = 0; k < 8 && !seen.includes(mark); k++) { if (k) await new Promise((ok) => setTimeout(ok, 40 * k)); seen = await keys(store, `${R}/n/${no}.`); }   // รอจนเห็นของตัวเองก่อนตัดสิน
      if (seen.length !== 1) { await store.delete(`${R}/n/${no}.${mark}`); continue; }          // มีอีกคนถือเลขนี้อยู่ ถอยไปเอาเลขใหม่
      await Promise.all([store.setJSON(`${R}/r/${rid}`, { no, name }), boss ? 0 : store.set(`${R}/d/${dev}/${no}`, "1")]);
      return json({ no, name, round: R });
    }
    return json({ error: "full" }, 409);
  }

  if (req.method === "PUT") {
    if (!boss) return json({ error: "forbidden" }, 403);
    if (body.remove) { for (const k of await keys(store, `${R}/n/${String(body.remove).replace(/\D/g, "").padStart(3, "0")}.`)) await store.delete(`${R}/n/${String(body.remove).padStart(3, "0")}.${k}`); return json({ ok: true }); }
    const next = body.reset ? { ...cfg, round: code(6), open: false, opened: 0 } : { ...cfg, open: !!body.open, opened: body.open ? Date.now() : cfg.opened };
    await store.setJSON("cfg", next); return json({ ok: true, phase: next.open ? "open" : next.opened ? "closed" : "before", round: next.round });
  }
  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/lucky" };
