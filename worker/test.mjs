// Quick self-test: node worker/test.mjs
import worker from "./src/index.js";
const store = new Map();
const env = {
  WEBHOOK_PATH_SECRET: "s3cret",
  ALLOWED_ORIGINS: "https://roocase.github.io",
  DONATIONS: { get: async (k) => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); } }
};
const id = crypto.randomUUID();
const call = (method, path, body, headers = {}) =>
  worker.fetch(new Request("https://w.example" + path, { method, headers, body: body && JSON.stringify(body) }), env);
const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exit(1); } console.log("ok -", m); };

let r = await call("GET", `/status/${id}`);
assert((await r.json()).confirmed === false, "unknown id is unconfirmed");
r = await call("POST", "/webhook/wrong", { partnerDonationId: id, amount: "10.00" });
assert(r.status === 404, "wrong secret rejected");
r = await call("POST", "/webhook/s3cret", { partnerDonationId: id, amount: "25.00", netAmount: "24.10", email: "x@y.z", firstName: "Jo", toNonprofit: { name: "The Trevor Project" } });
assert(r.status === 200, "webhook accepted");
assert(!JSON.stringify([...store.values()]).includes("x@y.z"), "donor PII not stored");
r = await call("GET", `/status/${id}`, null, { Origin: "https://roocase.github.io" });
const d = await r.json();
assert(d.confirmed && d.amount === 25 && d.nonprofit === "The Trevor Project", "status confirmed with amount");
assert(r.headers.get("Access-Control-Allow-Origin") === "https://roocase.github.io", "CORS allows app origin");
r = await call("GET", "/status/not-a-uuid");
assert(r.status === 400, "bad id rejected");
r = await call("POST", "/webhook/s3cret", { amount: "5.00" });
assert(r.status === 200 && store.size === 1, "donations without an app id ignored");
