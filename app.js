(() => {
  const KEY = "betterBuckets.v1";
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString();

  const defaults = {
    amount: 5,
    charityId: "trevor",
    customName: "",
    customUrl: "",
    haptic: true,
    taps: [] // { t: ISO time, amount, charity, paid: bool }
  };

  let state = load();
  let pendingSettle = null;

  function load() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
    catch { return { ...defaults }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  function charity() {
    const c = CHARITIES.find((x) => x.id === state.charityId) || CHARITIES[0];
    if (c.id !== "custom") return c;
    return { ...c, name: state.customName || "your chosen charity", url: state.customUrl };
  }

  // Season = Nov 1 through Jan 31 of the current holiday season.
  function seasonStart() {
    const now = new Date();
    const y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
    return new Date(y, 10, 1);
  }

  function render() {
    const c = charity();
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
    const season = state.taps.filter((t) => new Date(t.t) >= start);
    const owed = state.taps.filter((t) => !t.paid).reduce((s, t) => s + t.amount, 0);
    const given = season.filter((t) => t.paid).reduce((s, t) => s + t.amount, 0);
    $("owed").textContent = fmt(owed);
    $("given").textContent = fmt(given);
    $("taps").textContent = season.length;
    $("settleBtn").disabled = owed <= 0 || !c.url;
    $("settleBtn").textContent = owed > 0 ? `Give ${fmt(owed)} now` : "Give now";
    $("undoBtn").hidden = !state.taps.some((t) => !t.paid);

    const list = $("history");
    list.innerHTML = "";
    [...state.taps].reverse().slice(0, 100).forEach((t) => {
      const li = document.createElement("li");
      const d = new Date(t.t);
      li.innerHTML = `<span>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
        <span>${fmt(t.amount)} · ${escapeHtml(t.charity)}</span>
        <span class="tag ${t.paid ? "paid" : ""}">${t.paid ? "given" : "pending"}</span>`;
      list.appendChild(li);
    });
    if (!state.taps.length) list.innerHTML = "<li class='empty'>No taps yet.</li>";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function tap() {
    const c = charity();
    state.taps.push({ t: new Date().toISOString(), amount: Number(state.amount), charity: c.name, paid: false });
    save();
    if (state.haptic && navigator.vibrate) navigator.vibrate(40);
    const btn = $("tapBtn");
    btn.classList.remove("ring"); void btn.offsetWidth; btn.classList.add("ring");
    toast(`+${fmt(state.amount)} for ${c.name}`);
    render();
  }

  function undo() {
    for (let i = state.taps.length - 1; i >= 0; i--) {
      if (!state.taps[i].paid) { state.taps.splice(i, 1); break; }
    }
    save(); render(); toast("Removed last tap");
  }

  function settle() {
    const c = charity();
    const unpaid = state.taps.filter((t) => !t.paid);
    const total = unpaid.reduce((s, t) => s + t.amount, 0);
    pendingSettle = unpaid.map((t) => t.t);
    // Copy the amount so it's easy to paste into the charity's form.
    navigator.clipboard?.writeText(String(total)).catch(() => {});
    window.open(c.url, "_blank", "noopener");
    $("confirmRow").hidden = false;
    toast(`${fmt(total)} copied. Enter it on the donation page.`);
  }

  function confirmSettle() {
    if (pendingSettle) {
      const ids = new Set(pendingSettle);
      state.taps.forEach((t) => { if (ids.has(t.t)) t.paid = true; });
      save();
    }
    pendingSettle = null;
    $("confirmRow").hidden = true;
    render();
    toast("Thank you! 🏳️‍🌈");
  }

  function exportCsv() {
    const rows = [["time", "amount", "charity", "status"],
      ...state.taps.map((t) => [t.t, t.amount, t.charity, t.paid ? "given" : "pending"])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "better-buckets.csv";
    a.click();
  }

  // Wire up
  CHARITIES.forEach((c) => {
    const o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    $("charitySelect").appendChild(o);
  });
  $("tapBtn").addEventListener("click", tap);
  $("undoBtn").addEventListener("click", undo);
  $("settleBtn").addEventListener("click", settle);
  $("confirmBtn").addEventListener("click", confirmSettle);
  $("cancelBtn").addEventListener("click", () => { pendingSettle = null; $("confirmRow").hidden = true; });
  $("amountInput").addEventListener("change", (e) => {
    const v = Math.max(1, Number(e.target.value) || defaults.amount);
    state.amount = v; save(); render();
  });
  $("charitySelect").addEventListener("change", (e) => { state.charityId = e.target.value; save(); render(); });
  $("customName").addEventListener("change", (e) => { state.customName = e.target.value.trim(); save(); render(); });
  $("customUrl").addEventListener("change", (e) => { state.customUrl = e.target.value.trim(); save(); render(); });
  $("hapticInput").addEventListener("change", (e) => { state.haptic = e.target.checked; save(); });
  $("exportBtn").addEventListener("click", exportCsv);
  $("resetBtn").addEventListener("click", () => {
    if (confirm("Delete all taps and settings on this device?")) { state = { ...defaults, taps: [] }; save(); render(); }
  });

  render();

  // One-press entry point: open ".../?tap" from a home-screen shortcut,
  // iOS Shortcut / Back Tap, or an NFC tag and a tap is logged immediately.
  const params = new URLSearchParams(location.search);
  if (params.has("tap")) {
    tap();
    history.replaceState(null, "", location.pathname);
  }

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
