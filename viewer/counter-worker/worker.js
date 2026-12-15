/**
 * 3F4D Site Viewer - visit counter (Cloudflare Worker + KV)
 *  POST /hit  {"id": "<random device id>"}  -> counts one visit; a new id also counts one unique device
 *  GET  /     -> {"ok":true,"visits":N,"unique":M,"since":"YYYY-MM-DD"}
 * No IP address, no cookie and nothing personal is stored: only the counts and the random device ids.
 * Bindings: KV namespace "COUNTER" (required). Optional text variable ALLOWED_ORIGINS (comma separated).
 */
const DEFAULT_ALLOWED = ["https://akamiyat-cyber.github.io", "http://localhost", "http://127.0.0.1"];

function allowed(origin, env) {
  const list = env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean) : DEFAULT_ALLOWED;
  return !origin || list.some((a) => origin === a || origin.startsWith(a + ":"));
}
function cors(origin, env) {
  return {
    "Access-Control-Allow-Origin": origin && allowed(origin, env) ? origin : "https://akamiyat-cyber.github.io",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}
function json(data, status, origin, env) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin, env) } });
}
async function counts(env) {
  const [v, u, s] = await Promise.all([env.COUNTER.get("visits"), env.COUNTER.get("unique"), env.COUNTER.get("since")]);
  return { visits: parseInt(v || "0", 10), unique: parseInt(u || "0", 10), since: s || "" };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin, env) });
    if (!env.COUNTER) return json({ ok: false, error: "KV binding COUNTER is missing" }, 500, origin, env);
    if (origin && !allowed(origin, env)) return json({ ok: false, error: "Origin not allowed" }, 403, origin, env);
    const url = new URL(request.url);
    if (request.method === "GET") return json({ ok: true, ...(await counts(env)) }, 200, origin, env);
    if (request.method !== "POST" || url.pathname !== "/hit") return json({ ok: false, error: "Not found" }, 404, origin, env);

    let id = "";
    try { id = String((await request.json()).id || ""); } catch (e) {}
    if (!/^[A-Za-z0-9-]{16,64}$/.test(id)) return json({ ok: false, error: "bad id" }, 400, origin, env);

    const c = await counts(env);
    const writes = [];
    if (!c.since) { c.since = new Date().toISOString().slice(0, 10); writes.push(env.COUNTER.put("since", c.since)); }
    c.visits += 1; writes.push(env.COUNTER.put("visits", String(c.visits)));
    if (!(await env.COUNTER.get("u:" + id))) {
      c.unique += 1;
      writes.push(env.COUNTER.put("unique", String(c.unique)), env.COUNTER.put("u:" + id, "1"));
    }
    await Promise.all(writes);
    return json({ ok: true, ...c }, 200, origin, env);
  },
};
