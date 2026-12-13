(() => {
  const KEY = "betterBuckets.v1";
  const CFG = window.BB_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString();
  const APP_URL = location.origin + location.pathname;

  const defaults = {
    amount: 5,
    charityId: "trevor",
    customName: "",
    customUrl: "",
    haptic: true,
    taps: [],    // { t: ISO time, amount, charity, paid }
    gifts: [],   // { id, t, amount, charity, via: "every.org" | "return" | "manual" }
    pending: null // { id, total, charity, tapTimes: [], startedAt }
  };

  let state = load();

  function load() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
    catch { return { ...defaults }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  // ---- Charity / donation target --------------------------------------------

  function charity() {
    const c = CHARITIES.find((x) => x.id === state.charityId) || CHARITIES[0];
    if (c.id !== "custom") return c;
    return { ...c, name: state.customName || "your chosen charity", ...parseCustom(state.customUrl) };
  }

  // Accepts an Every.org URL, a bare EIN, or any other donation URL.
  function parseCustom(raw) {
    const v = (raw || "").trim();
    if (!v) return { everyorg: "", url: "" };
    if (/^\d{2}-?\d{7}$/.test(v)) return { everyorg: v.includes("-") ? v : v.slice(0, 2) + "-" + v.slice(2), url: "" };
    const m = v.match(/every\.org\/([^/?#@][^/?#]*)/i);
    if (m) return { everyorg: decodeURIComponent(m[1]), url: "" };
    const url = /^https?:\/\//i.test(v) ? v : "https://" + v;
    return { everyorg: "", url };
  }

  function donateLink(c, total, pid) {
    if (!c.everyorg) return c.url;
    const q = new URLSearchParams({
      amount: String(total),
      frequency: "ONCE",
      partner_donation_id: pid,
      success_url: `${APP_URL}?settled=${pid}`,
      exit_url: APP_URL
    });
    if (CFG.webhookToken) q.set("webhook_token", CFG.webhookToken);
    return `https://www.every.org/${encodeURIComponent(c.everyorg)}?${q}#donate`;
  }

  // ---- Season helpers ---------------------------------------------------------

  // Season = Nov 1 through the following Oct 31; kettle season is Nov-Dec.
  function seasonStart() {
    const now = new Date();
    const y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
    return new Date(y, 10, 1);
  }

  // ---- Rendering --------------------------------------------------------------

  function render() {
    const c = charity();
    const auto = !!c.everyorg;
    $("amountLabel").textContent = fmt(state.amount);
    $("charityLabel").textContent = c.name;
    $("amountInput").value = state.amount;
    $("charitySelect").value = state.charityId;
    $("customFields").hidden = state.charityId !== "custom";
    $("customName").value = state.customName;
    $("customUrl").value = state.customUrl;
    $("charityBlurb").textContent = CHARITIES.find((x) => x.id === state.charityId)?.blurb || "";
    $("hapticInput").checked = state.haptic;

    const start = seasonStart();
    const pendingSet = new Set(state.pending?.tapTimes || []);
    const owedTaps = state.taps.filter((t) => !t.paid && !pendingSet.has(t.t));
    const owed = owedTaps.reduce((s, t) => s + t.amount, 0);
    const given = state.gifts.filter((g) => new Date(g.t) >= start).reduce((s, g) => s + g.amount, 0);
    $("owed").textContent = fmt(owed);
    $("given").textContent = fmt(given);
    $("taps").textContent = state.taps.filter((t) => new Date(t.t) >= start).length;

    const settle = $("settleBtn");
    settle.disabled = owed <= 0 || !(c.everyorg || c.url) || !!state.pending;
    settle.textContent = owed > 0 ? `Give ${fmt(owed)} now` : "Give now";
    $("settleHint").textContent = auto
      ? "Opens Every.org with your total filled in. Pay with card, Apple Pay, PayPal, Venmo or bank, and your tally clears once the donation goes through."
      : "Opens the charity's donation page and copies your total. Come back and confirm once you've paid.";
    $("undoBtn").hidden = owedTaps.length === 0;

    const p = state.pending;
    $("pendingNote").hidden = !p;
    $("confirmRow").hidden = !p;
    if (p) {
      $("pendingNote").textContent = auto && CFG.workerUrl
        ? `Waiting for Every.org to confirm your ${fmt(p.total)} gift to ${p.charity}…`
        : `Did your ${fmt(p.total)} gift to ${p.charity} go through?`;
    }

    renderHistory();
  }

  function renderHistory() {
    const items = [
      ...state.taps.map((t) => ({ t: t.t, html: `<span>${fmt(t.amount)} · ${esc(t.charity)}</span><span class="tag ${t.paid ? "paid" : ""}">${t.paid ? "given" : "pending"}</span>` })),
      ...state.gifts.map((g) => ({ t: g.t, html: `<span><strong>Gave ${fmt(g.amount)}</strong> · ${esc(g.charity)}</span><span class="tag paid">${g.via === "every.org" ? "confirmed" : "✓"}</span>` }))
    ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 150);
    const list = $("history");
    list.innerHTML = items.length ? "" : "<li class='empty'>No taps yet.</li>";
    for (const it of items) {
      const d = new Date(it.t);
      const li = document.createElement("li");
      li.innerHTML = `<span>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>${it.html}`;
      list.appendChild(li);
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---- Actions ----------------------------------------------------------------

  function tap() {
    const c = charity();
    state.taps.push({ t: new Date().toISOString(), amount: Number(state.amount), charity: c.name, paid: false });
    save();
    if (state.haptic && navigator.vibrate) { try { navigator.vibrate(40); } catch {} }
    const btn = $("tapBtn");
    btn.classList.remove("ring"); void btn.offsetWidth; btn.classList.add("ring");
    toast(`+${fmt(state.amount)} for ${c.name}`);
    render();
  }

  function undo() {
    const pendingSet = new Set(state.pending?.tapTimes || []);
    for (let i = state.taps.length - 1; i >= 0; i--) {
      if (!state.taps[i].paid && !pendingSet.has(state.taps[i].t)) { state.taps.splice(i, 1); break; }
    }
    save(); render(); toast("Removed last tap");
  }

  function startSettle() {
    const c = charity();
    const unpaid = state.taps.filter((t) => !t.paid);
    const total = unpaid.reduce((s, t) => s + t.amount, 0);
    if (!total) return;
    const id = crypto.randomUUID();
    state.pending = { id, total, charity: c.name, tapTimes: unpaid.map((t) => t.t), startedAt: new Date().toISOString() };
    save();
    if (!c.everyorg) navigator.clipboard?.writeText(String(total)).catch(() => {});
    window.open(donateLink(c, total, id), "_blank", "noopener");
    render();
  }

  // Marks the pending taps as given and records the gift.
  function completeSettle(amount, via) {
    const p = state.pending;
    if (!p) return;
    const times = new Set(p.tapTimes);
    state.taps.forEach((t) => { if (times.has(t.t)) t.paid = true; });
    state.gifts.push({ id: p.id, t: new Date().toISOString(), amount: Number(amount) || p.total, charity: p.charity, via });
    state.pending = null;
    save(); render();
    toast(via === "every.org" ? `Every.org confirmed your ${fmt(amount)} gift. Thank you! 🏳️‍🌈` : "Thank you! 🏳️‍🌈");
  }

  function cancelSettle() { state.pending = null; save(); render(); }

  // Asks the Worker whether Every.org's webhook has reported this donation.
  async function checkStatus() {
    const p = state.pending;
    if (!p || !CFG.workerUrl) return false;
    try {
      const r = await fetch(`${CFG.workerUrl}/status/${p.id}`, { cache: "no-store" });
      if (!r.ok) return false;
      const d = await r.json();
      if (d.confirmed && state.pending?.id === p.id) { completeSettle(d.amount, "every.org"); return true; }
    } catch {}
    return false;
  }

  // Every.org sends the donor back to ?settled=<id> after a completed gift.
  // The webhook can lag a few seconds, so poll briefly before trusting the return.
  async function handleReturn(pid) {
    const p = state.pending;
    if (!p || p.id !== pid) return;
    if (CFG.workerUrl) {
      for (let i = 0; i < 6; i++) {
        if (await checkStatus()) return;
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
    if (state.pending?.id === pid) completeSettle(p.total, "return");
  }

  function exportCsv() {
    const rows = [["type", "time", "amount", "charity", "status"],
      ...state.taps.map((t) => ["tap", t.t, t.amount, t.charity, t.paid ? "given" : "pending"]),
      ...state.gifts.map((g) => ["gift", g.t, g.amount, g.charity, g.via])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "better-buckets.csv";
    a.click();
  }

  // ---- Wire up ----------------------------------------------------------------

  CHARITIES.forEach((c) => {
    const o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    $("charitySelect").appendChild(o);
  });
  $("tapBtn").addEventListener("click", tap);
  $("undoBtn").addEventListener("click", undo);
  $("settleBtn").addEventListener("click", startSettle);
  $("confirmBtn").addEventListener("click", () => completeSettle(state.pending?.total, "manual"));
  $("cancelBtn").addEventListener("click", cancelSettle);
  $("amountInput").addEventListener("change", (e) => {
    state.amount = Math.max(1, Number(e.target.value) || defaults.amount); save(); render();
  });
  $("charitySelect").addEventListener("change", (e) => { state.charityId = e.target.value; save(); render(); });
  $("customName").addEventListener("change", (e) => { state.customName = e.target.value.trim(); save(); render(); });
  $("customUrl").addEventListener("change", (e) => { state.customUrl = e.target.value.trim(); save(); render(); });
  $("hapticInput").addEventListener("change", (e) => { state.haptic = e.target.checked; save(); });
  $("exportBtn").addEventListener("click", exportCsv);
  $("resetBtn").addEventListener("click", () => {
    if (confirm("Delete all taps, gifts and settings on this device?")) { state = { ...defaults, taps: [], gifts: [] }; save(); render(); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkStatus(); });

  render();

  const params = new URLSearchParams(location.search);
  const settled = params.get("settled");
  if (params.has("tap") || settled) history.replaceState(null, "", location.pathname);
  // One-press entry point: open ".../?tap" from a home-screen shortcut,
  // iOS Shortcut, Back Tap, Action Button, or an NFC tag.
  if (params.has("tap")) tap();
  if (settled) handleReturn(settled); else checkStatus();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
