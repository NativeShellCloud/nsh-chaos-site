// The charts below the home page's opening, from assets/sheet.json: the failing run of seed 2, the 18 presets as seed 2 draws them, which of the
// 1,000 seeds failed each check, and how many requests each made.

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
}, { rootMargin: "0px 0px -18% 0px" });
document.querySelectorAll(".sweep").forEach((n) => seen.observe(n));

// The still picture at the foot of the page is fetched only by those who get near it.
const dusk = document.querySelector(".dusk");
if (dusk) {
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { dusk.classList.add("near"); near.disconnect(); } }, { rootMargin: "0px 0px 150% 0px" });
  near.observe(dusk);
}

try {
  const res = await fetch("assets/sheet.json");
  if (!res.ok) throw new Error(`sheet.json: ${res.status}`);
  const { presets, checks, requests, seed2 } = await res.json();

  // Seed 2, all 60 s of it. What the failure needs is drawn strong, the rest faint.
  {
    const [from, to] = seed2.needed, pc = (t) => `${(t / 60000) * 100}%`, put = (id, html) => (document.getElementById(id).innerHTML = html);
    const band = (a, b, cls, text = "") => `<i class="w ${cls}" style="left:${pc(a)};width:${pc(b - a)}">${text}</i>`;
    const [errors, busy, hang, slow] = seed2.faults;
    put("seed-server", `<div>${band(errors[1], busy[2], "after", "errors: 503, then 429")}${band(from, to, "need")}</div><div>${band(hang[1], hang[2], "", "half unanswered")}</div><div>${band(slow[1], slow[2], "", "slow: 5–20 s")}</div>`);
    // The tap the failure needs comes first; the one after it, in the same second, does not matter.
    const tap = seed2.taps.find((t) => t >= from);
    put("seed-user", seed2.taps.map((t) => `<i class="t ${t === tap ? "need" : ""}" style="left:${pc(t)}"></i>`).join(""));
    put("seed-app", seed2.requests.map((t) => `<i class="q ${t >= from && t <= to ? "need" : ""}" style="left:${pc(t)}"></i>`).join(""));
  }

  // The lane is the first 40 s; the last 20 s, where nothing goes wrong, hold the text.
  const LANE = 40000, at = (t) => `${(Math.min(t, LANE) / LANE) * 100}%`;
  for (const row of document.querySelectorAll("[data-preset]")) {
    const p = presets[row.dataset.preset];
    if (!p) continue;
    const { windows = [], taps = [], device = [] } = p;
    const span = (kind, [a, b]) => `<i class="${kind}${b > LANE ? " on" : ""}" style="left:${at(a)};width:${((Math.min(b, LANE) - a) / LANE) * 100}%"></i>`;
    row.querySelector(".lane").innerHTML = windows.map((w) => span("w", w)).join("") + device.map((d) => span("d", d)).join("") +
      taps.map((t) => `<i class="t" style="left:${at(t)}"></i>`).join("") +
      // The storm from the opening, circled with the same pen.
      (row.classList.contains("seen") ? `<svg style="left:calc(${at(windows[0][0])} - 1.6%);width:${((windows[1][1] - windows[0][0]) / LANE) * 100 + 3.2}%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M60 9C30 -3 2 14 1 50c0 32 26 47 52 47 28 0 46-16 46-47C99 14 74 -2 45 1" fill="none" stroke="#c2342b" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>` : "");
  }

  const strips = [...document.querySelectorAll("[data-check]")], skyline = document.getElementById("skyline");
  let drawn = "", resizeRaf = 0;
  function bars() {
    // A phone's address bar sliding away is a resize too, but nothing here changes size.
    const dpr = Math.min(devicePixelRatio || 1, 2), size = `${innerWidth} ${dpr}`;
    if (size === drawn) return;
    drawn = size;
    // Read every size before changing any, so the page is laid out once.
    const sizes = new Map([...strips, skyline].map((c) => [c, [Math.round(c.clientWidth * dpr), Math.round(c.clientHeight * dpr)]]));
    const open = (c) => { const [w, h] = sizes.get(c); if (!w || !h) return null; c.width = w; c.height = h; return [w, h, c.getContext("2d")]; };
    for (const c of strips) {
      const ctx = open(c);
      if (!ctx) continue;
      const [w, h, g] = ctx;
      const hex = checks[c.dataset.check];
      if (!hex) continue;
      const failed = (i) => (parseInt(hex[i >> 2], 16) >> (3 - (i & 3))) & 1;
      const bw = Math.max(1, (w / 1000) * 0.72), passY = h * 0.72, passH = h * 0.28;
      // Batch by color: two fill() calls instead of 1,000 fillRect() + fillStyle changes per chart.
      g.fillStyle = "#b3c1b6";
      g.beginPath();
      for (let i = 0; i < 1000; i++) if (!failed(i)) g.rect((i / 1000) * w, passY, bw, passH);
      g.fill();
      g.fillStyle = "#c2342b";
      g.beginPath();
      for (let i = 0; i < 1000; i++) if (failed(i)) g.rect((i / 1000) * w, 0, bw, h);
      g.fill();
    }
    // The edge of the night: a needle for each seed.
    const sky = open(skyline);
    if (sky) {
      const [w, h, g] = sky;
      const step = w / requests.length, cw = Math.ceil(step), most = Math.sqrt(Math.max(...requests));
      g.fillStyle = "#0a111c";
      g.beginPath();
      for (let i = 0; i < requests.length; i++) {
        const y = Math.max(2, (Math.sqrt(requests[i]) / most) * h);
        g.rect(Math.floor(i * step), h - y, cw, y);
      }
      g.fill();
    }
  }
  bars();
  addEventListener("resize", () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; bars(); });
  });
} catch (err) {
  console.warn("nsh-chaos: failed to load chart data.", err);
}
