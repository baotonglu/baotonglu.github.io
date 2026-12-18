/* RetroInfer Editorial Research Page — Native SVG Charts & Interactions */
document.addEventListener("DOMContentLoaded", () => {
  // 1. Segmented Tab Switcher
  document.querySelectorAll("[data-tab-group]").forEach((group) => {
    const btns = group.querySelectorAll(":scope > .sub-bar .segmented button, :scope > .chart-head .segmented button, :scope > .segmented button");
    const tabBtns = btns.length ? btns : group.querySelectorAll("[data-tab]");
    const panels = Array.from(new Set(Array.from(tabBtns).map((b) => b.getAttribute("data-tab"))))
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        tabBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        panels.forEach((p) => p.classList.toggle("active", p.id === target));
      });
    });
  });

  // 2. Helper to render crisp native grouped bar SVG charts
  function renderGroupedBarSVG(containerId, cfg) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const W = cfg.width || 560;
    const H = cfg.height || 248;
    const pad = { top: 24, right: 16, bottom: 38, left: 42 };
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;
    const { groups, series, yMin = 0, yMax, yTicks, annotations = [] } = cfg;
    const yScale = (v) => pad.top + ph - ((v - yMin) / (yMax - yMin)) * ph;

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    // Y gridlines & ticks
    yTicks.forEach((t) => {
      const y = yScale(t).toFixed(1);
      svg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e7ecf4" stroke-width="1"/>`;
      svg += `<text x="${pad.left - 8}" y="${(parseFloat(y) + 4).toFixed(1)}" text-anchor="end" fill="#7a889e" font-family="JetBrains Mono,monospace" font-size="10.5">${t}</text>`;
    });
    // Baseline
    svg += `<line x1="${pad.left}" y1="${pad.top + ph}" x2="${W - pad.right}" y2="${pad.top + ph}" stroke="#cbd5e1" stroke-width="1.2"/>`;

    const gw = pw / groups.length;
    const n = series.length;
    const innerPad = Math.min(gw * 0.16, 18);
    const barGap = 4;
    const bw = Math.max(8, (gw - innerPad * 2 - barGap * (n - 1)) / n);

    groups.forEach((gLabel, gi) => {
      const gx = pad.left + gi * gw + innerPad;
      series.forEach((s, si) => {
        const val = s.values[gi];
        const x = gx + si * (bw + barGap);
        const y = yScale(val);
        const h = Math.max(1, pad.top + ph - y);
        const rx = Math.min(4, bw / 3);
        svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${s.color}"><title>${gLabel} · ${s.name}: ${val}</title></rect>`;

        // Optional per-bar annotation
        const ann = annotations.find((a) => a.g === gi && a.s === si);
        if (ann) {
          svg += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="${ann.color || '#1d3c94'}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${ann.text}</text>`;
        }
      });
      // Group label
      const cx = pad.left + gi * gw + gw / 2;
      svg += `<text x="${cx.toFixed(1)}" y="${H - 13}" text-anchor="middle" fill="#314059" font-family="DM Sans,sans-serif" font-size="11.5" font-weight="500">${gLabel}</text>`;
    });

    svg += "</svg>";
    el.innerHTML = svg;
  }

  // 2b. Helper to render crisp native multi-series line SVG charts
  function renderLineChartSVG(containerId, cfg) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const W = cfg.width || 560;
    const H = cfg.height || 248;
    const pad = { top: 20, right: 20, bottom: 38, left: 46 };
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;
    const { xLabels, series, yMin = 0, yMax, yTicks, xTitle = "" } = cfg;
    const xScale = (i) => pad.left + (i / (xLabels.length - 1)) * pw;
    const yScale = (v) => pad.top + ph - ((v - yMin) / (yMax - yMin)) * ph;

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    // Y gridlines & ticks
    yTicks.forEach((t) => {
      const y = yScale(t).toFixed(1);
      svg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e7ecf4" stroke-width="1"/>`;
      svg += `<text x="${pad.left - 8}" y="${(parseFloat(y) + 4).toFixed(1)}" text-anchor="end" fill="#7a889e" font-family="JetBrains Mono,monospace" font-size="10.5">${t}</text>`;
    });
    // Vertical light guides & X ticks
    xLabels.forEach((xl, i) => {
      const x = xScale(i).toFixed(1);
      svg += `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top + ph}" stroke="#f1f5f9" stroke-width="1"/>`;
      svg += `<text x="${x}" y="${pad.top + ph + 18}" text-anchor="middle" fill="#314059" font-family="JetBrains Mono,monospace" font-size="11">${xl}</text>`;
    });
    if (xTitle) {
      svg += `<text x="${(pad.left + pw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" fill="#74839a" font-family="DM Sans,sans-serif" font-size="10.5">${xTitle}</text>`;
    }
    svg += `<line x1="${pad.left}" y1="${pad.top + ph}" x2="${W - pad.right}" y2="${pad.top + ph}" stroke="#cbd5e1" stroke-width="1.2"/>`;

    // Draw series lines & markers
    series.forEach((s) => {
      const pts = s.values
        .map((v, i) => (v == null ? null : [xScale(i), yScale(v), v, xLabels[i]]))
        .filter(Boolean);
      if (pts.length >= 2) {
        const d = pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
        svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.1}" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ""}/>`;
      }
      pts.forEach((p) => {
        svg += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${s.r || 3.8}" fill="${s.color}" stroke="#ffffff" stroke-width="1.2"><title>${s.name} (B=${p[3]}): ${p[2]} tok/s</title></circle>`;
      });
      if (s.endLabel && pts.length) {
        const last = pts[pts.length - 1];
        svg += `<text x="${(last[0] - 4).toFixed(1)}" y="${(last[1] - 8).toFixed(1)}" text-anchor="end" fill="${s.color}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${s.endLabel}</text>`;
      }
    });

    svg += "</svg>";
    el.innerHTML = svg;
  }

  // Unified 6-system muted Morandi palette across all V1 charts (RetroInfer stands out cleanly)
  const V1_COL = {
    full: "#94a3b8",
    quest: "#b7d1c6",
    magicpig: "#dfd1b8",
    infinigen: "#b7cfd9",
    pqcache: "#d3c5d8",
    retro: "#2563eb"
  };

  // --- V1 Chart 1: RULER-128K Accuracy (PVLDB 2026 Fig 9, annotated vs. best sparse baseline) ---
  renderGroupedBarSVG("chart-v1-ruler", {
    width: 560, height: 242, yMin: 40, yMax: 92, yTicks: [40, 50, 60, 70, 80, 90],
    groups: ["Llama3.1-8B", "Qwen2.5-7B", "Llama3-1048K", "Qwen2.5-72B"],
    series: [
      { name: "Full Attn",     color: V1_COL.full,      values: [75.66, 68.13, 79.00, 83.90] },
      { name: "Quest",         color: V1_COL.quest,     values: [69.53, 50.97, 73.98, 79.47] },
      { name: "MagicPIG",      color: V1_COL.magicpig,  values: [69.87, 46.39, 71.81, 81.65] },
      { name: "InfiniGen",     color: V1_COL.infinigen, values: [67.75, 63.80, 74.63, 81.17] },
      { name: "PQCache",       color: V1_COL.pqcache,   values: [51.31, 46.80, 76.36, 68.68] },
      { name: "RetroInfer V1", color: V1_COL.retro,     values: [75.16, 67.11, 77.43, 83.29] }
    ],
    annotations: [
      { g: 0, s: 5, text: "+7.6%" },
      { g: 1, s: 5, text: "+5.2%" },
      { g: 2, s: 5, text: "+1.4%" },
      { g: 3, s: 5, text: "+2.0%" }
    ]
  });

  // --- V1 Chart 2: LongBench Accuracy (PVLDB 2026 Table, annotated vs. best sparse baseline) ---
  renderGroupedBarSVG("chart-v1-longbench", {
    width: 560, height: 242, yMin: 28, yMax: 42.5, yTicks: [30, 34, 38, 42],
    groups: ["Llama3.1-8B", "Qwen2.5-7B", "Llama3-1048K", "Qwen2.5-72B"],
    series: [
      { name: "Full Attn",     color: V1_COL.full,      values: [38.38, 36.24, 33.11, 39.74] },
      { name: "Quest",         color: V1_COL.quest,     values: [36.60, 34.39, 31.87, 38.48] },
      { name: "MagicPIG",      color: V1_COL.magicpig,  values: [37.97, 34.20, 31.22, 39.35] },
      { name: "InfiniGen",     color: V1_COL.infinigen, values: [37.82, 34.68, 32.77, 39.60] },
      { name: "PQCache",       color: V1_COL.pqcache,   values: [35.60, 31.37, 30.72, 36.84] },
      { name: "RetroInfer V1", color: V1_COL.retro,     values: [38.40, 36.05, 33.04, 39.30] }
    ],
    annotations: [
      { g: 0, s: 5, text: "+1.1%" },
      { g: 1, s: 5, text: "+4.0%" },
      { g: 2, s: 5, text: "+0.8%" },
      { g: 3, s: 5, text: "-0.8%", color: "#64748b" }
    ]
  });

  // --- V1 Chart 3: Throughput Scaling with Batch Size (PVLDB Fig 12c, 120K, Llama3-8B-1048K) ---
  renderLineChartSVG("chart-v1-tp-bsz", {
    width: 560, height: 248, yMin: 0, yMax: 420, yTicks: [0, 100, 200, 300, 400],
    xLabels: ["1", "2", "4", "8", "16", "32"],
    xTitle: "Batch Size (Full / Quest OOM > 4; InfiniGen OOM > 8)",
    series: [
      { name: "PQCache",       color: V1_COL.pqcache,   values: [7.9, 11.0, 15.0, 17.3, 18.6, 19.7], width: 1.7, r: 3.0 },
      { name: "InfiniGen",     color: V1_COL.infinigen, values: [14.9, 15.6, 17.6, 18.3, null, null], width: 1.7, r: 3.0 },
      { name: "MagicPIG",      color: V1_COL.magicpig,  values: [13.6, 19.4, 24.3, 27.4, 32.8, 33.2], width: 1.7, r: 3.0 },
      { name: "Full Attn",     color: V1_COL.full,      values: [47.0, 67.2, 85.2, null, null, null], dash: "4 3", width: 1.8, r: 3.2 },
      { name: "Quest",         color: V1_COL.quest,     values: [49.4, 78.3, 113.6, null, null, null], width: 1.8, r: 3.2 },
      { name: "RetroInfer V1", color: V1_COL.retro,     values: [33.9, 65.6, 120.4, 201.4, 300.9, 385.8], width: 3.1, r: 4.5 }
    ]
  });

  // --- V1 Chart 4: Max Decoding Throughput Across 4 Models (PVLDB Fig 13b, speedup vs. best baseline) ---
  renderGroupedBarSVG("chart-v1-max-tp", {
    width: 560, height: 248, yMin: 0, yMax: 630, yTicks: [0, 150, 300, 450, 600],
    groups: ["Llama3.1-8B", "Qwen2.5-7B", "Llama3-1048K", "Qwen2.5-72B (8×)"],
    series: [
      { name: "Full Attn",     color: V1_COL.full,      values: [85.3, 194.3, 85.2, 29.4] },
      { name: "Quest",         color: V1_COL.quest,     values: [113.9, 220.1, 113.6, 33.1] },
      { name: "MagicPIG",      color: V1_COL.magicpig,  values: [29.3, 38.9, 33.2, 5.7] },
      { name: "InfiniGen",     color: V1_COL.infinigen, values: [18.4, 24.2, 18.4, 3.3] },
      { name: "PQCache",       color: V1_COL.pqcache,   values: [19.5, 42.2, 19.7, 4.3] },
      { name: "RetroInfer V1", color: V1_COL.retro,     values: [315.7, 562.7, 385.8, 81.0] }
    ],
    annotations: [
      { g: 0, s: 5, text: "2.8×" },
      { g: 1, s: 5, text: "2.6×" },
      { g: 2, s: 5, text: "3.4×" },
      { g: 3, s: 5, text: "2.4×" }
    ]
  });

  // --- V2 Chart 1: Peak Decoding Throughput at 120K (A100 4 Models, unified Full/V1/V2 palette) ---
  const V2_COL = { full: "#94a3b8", v1: "#93b4e8", v2: "#2563eb" };
  renderGroupedBarSVG("chart-v2-a100", {
    width: 620, height: 252, yMin: 0, yMax: 880, yTicks: [0, 200, 400, 600, 800],
    groups: ["Llama3.1-8B", "Qwen2.5-7B", "Llama3-1048K", "Qwen2.5-72B (8×)"],
    series: [
      { name: "Full FlashAttn", color: V2_COL.full, values: [78.18, 175.99, 78.19, 29.35] },
      { name: "RetroInfer V1",  color: V2_COL.v1,   values: [315.68, 562.67, 385.83, 80.98] },
      { name: "RetroInferV2",   color: V2_COL.v2,   values: [422.85, 774.50, 501.84, 126.80] }
    ],
    annotations: [
      { g: 0, s: 2, text: "5.4×" },
      { g: 1, s: 2, text: "4.4×" },
      { g: 2, s: 2, text: "6.4×" },
      { g: 3, s: 2, text: "4.3×" }
    ]
  });

  // --- V2 Chart 2: Peak Decoding Throughput on H100 (120K) ---
  renderGroupedBarSVG("chart-v2-h100", {
    width: 310, height: 252, yMin: 0, yMax: 1020, yTicks: [0, 250, 500, 750, 1000],
    groups: ["Llama3-8B-1048K (H100)"],
    series: [
      { name: "Full FlashAttn", color: V2_COL.full, values: [139.49] },
      { name: "RetroInfer V1",  color: V2_COL.v1,   values: [534.13] },
      { name: "RetroInferV2",   color: V2_COL.v2,   values: [891.04] }
    ],
    annotations: [
      { g: 0, s: 0, text: "139.5", color: "#64748b" },
      { g: 0, s: 1, text: "534.1 (3.8×)", color: "#3b5fa8" },
      { g: 0, s: 2, text: "891.0 (6.4×)", color: "#1d3c94" }
    ]
  });

  // 3. Copy Buttons (Quick Start & BibTeX)
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.getAttribute("data-copy-target"));
      if (!target) return;
      const text = target.innerText.trim();
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1700);
    });
  });

  // 4. Image Lightbox
  const lightbox = document.createElement("div");
  lightbox.className = "lightbox";
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-label", "Enlarged figure");
  const lbImg = document.createElement("img");
  lightbox.appendChild(lbImg);
  document.body.appendChild(lightbox);
  document.querySelectorAll("img.zoomable").forEach((img) => {
    img.addEventListener("click", () => {
      lbImg.src = img.src;
      lbImg.alt = img.alt || "";
      lightbox.classList.add("open");
    });
  });
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") lightbox.classList.remove("open");
  });

  // 5. Scroll Reveal
  const reveals = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && reveals.length > 0) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("rv-in");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" }
    );
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("rv-in"));
  }

  // 6. Header Scrollspy
  const navLinks = Array.from(document.querySelectorAll('header nav a[href^="#"]'));
  const navTargets = navLinks
    .map((a) => ({ a, el: document.querySelector(a.getAttribute("href")) }))
    .filter((x) => x.el);
  if ("IntersectionObserver" in window && navTargets.length > 0) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((l) => l.classList.remove("active"));
            const found = navTargets.find((x) => x.el === entry.target);
            if (found) found.a.classList.add("active");
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );
    navTargets.forEach((x) => navObs.observe(x.el));
  }

  // 7. Dynamic copyright year
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(Math.max(2025, new Date().getFullYear()));
  }
});
