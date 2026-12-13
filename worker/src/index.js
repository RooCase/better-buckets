// Better Buckets confirmation relay.
//
// POST /webhook/<WEBHOOK_PATH_SECRET>  <- Every.org Partner Webhook
// GET  /status/<partnerDonationId>     <- the app, to see if a gift went through
//
// Stores only the donation id, amount, nonprofit name and date. Donor name,
// email and address in the webhook body are dropped, never written anywhere.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL_SECONDS = 60 * 60 * 24 * 120; // keep confirmations ~4 months

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (request.method === "POST" && parts[0] === "webhook") {
      if (!env.WEBHOOK_PATH_SECRET || parts[1] !== env.WEBHOOK_PATH_SECRET) {
        return new Response("Not found", { status: 404 });
      }
      let body;
      try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
      const id = body.partnerDonationId;
      // Donations made outside the app carry no id; acknowledge and ignore.
      if (!id || !UUID.test(id)) return new Response("Ignored", { status: 200 });
      const record = {
        amount: Number(body.amount) || 0,
        netAmount: Number(body.netAmount) || 0,
        nonprofit: body.toNonprofit?.name || "",
        date: body.donationDate || new Date().toISOString()
      };
      await env.DONATIONS.put(`d:${id.toLowerCase()}`, JSON.stringify(record), { expirationTtl: TTL_SECONDS });
      return new Response("OK", { status: 200 });
    }

    if (request.method === "GET" && parts[0] === "status" && parts.length === 2) {
      const id = parts[1];
      if (!UUID.test(id)) return json({ error: "bad id" }, 400, cors);
      const raw = await env.DONATIONS.get(`d:${id.toLowerCase()}`);
      if (!raw) return json({ confirmed: false }, 200, cors);
      return json({ confirmed: true, ...JSON.parse(raw) }, 200, cors);
    }

    return new Response("Not found", { status: 404, headers: cors });
  }
};

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : allowed[0] || "null",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store"
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json" } });
}
