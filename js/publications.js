(() => {
  const canvas = document.getElementById("pub-galaxy-canvas");
  const stage = document.getElementById("pub-galaxy-stage");
  if (!canvas || !stage) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const VENUE_STYLE = {
    vldb:     { color: "#f43f5e", glow: "rgba(244, 63, 94, 0.45)",  badge: "V",   label: "VLDB" },
    sigmod:   { color: "#3b82f6", glow: "rgba(59, 130, 246, 0.45)", badge: "S",   label: "SIGMOD" },
    neurips:  { color: "#a78bfa", glow: "rgba(167, 139, 250, 0.45)",badge: "N",   label: "NeurIPS" },
    emnlp:    { color: "#34d399", glow: "rgba(52, 211, 153, 0.45)", badge: "E",   label: "EMNLP" },
    ppopp:    { color: "#f59e0b", glow: "rgba(245, 158, 11, 0.45)", badge: "P",   label: "PPoPP" },
    aaai:     { color: "#818cf8", glow: "rgba(129, 140, 248, 0.45)",badge: "A",   label: "AAAI" },
    preprint: { color: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", badge: "arX", label: "Preprint" },
  };

  // World coordinate system: 1000 x 520
  const WORLD_W = 1000;
  const WORLD_H = 520;

  const CLUSTERS = {
    agent:  { name: "AGENTIC AI & MEMORY", cx: 235, cy: 155, rx: 145, ry: 95,  tint: "rgba(52, 211, 153, 0.08)" },
    llm:    { name: "LONG-CONTEXT LLM",    cx: 545, cy: 160, rx: 155, ry: 95,  tint: "rgba(167, 139, 250, 0.09)" },
    vector: { name: "VECTOR & ML SYSTEMS", cx: 765, cy: 365, rx: 175, ry: 105, tint: "rgba(56, 189, 248, 0.08)" },
    db:     { name: "DATABASE & MEMORY",   cx: 270, cy: 375, rx: 185, ry: 100, tint: "rgba(244, 63, 94, 0.08)" },
  };

  // Hand-tuned star positions within each cluster for crisp constellation geometry
  const POSITIONS = {
    // Agentic AI & Memory
    prismem:   { x: 185, y: 122 },
    mage:      { x: 272, y: 156 },
    dualspec:  { x: 192, y: 205 },
    // Long-Context LLM
    spin:      { x: 618, y: 122 },
    retroinfer:{ x: 548, y: 182 },
    retrieval: { x: 465, y: 142 },
    // Vector & ML Systems
    aker:      { x: 675, y: 325 },
    rdma:      { x: 785, y: 318 },
    attr:      { x: 868, y: 375 },
    sgdrc:     { x: 742, y: 412 },
    mobile:    { x: 642, y: 425 },
    // Database & Memory
    dex:       { x: 372, y: 342 },
    learned:   { x: 295, y: 330 },
    apex:      { x: 280, y: 405 },
    pmhash:    { x: 190, y: 358 },
    dash:      { x: 132, y: 410 },
  };

  // Research lineage and thematic links
  const EDGES = [
    ["mage", "prismem", false],
    ["mage", "dualspec", false],
    ["retrieval", "retroinfer", false],
    ["retroinfer", "spin", false],
    ["aker", "rdma", false],
    ["rdma", "attr", false],
    ["aker", "sgdrc", false],
    ["sgdrc", "mobile", false],
    ["dash", "pmhash", false],
    ["pmhash", "apex", false],
    ["apex", "learned", false],
    ["learned", "dex", false],
    // Cross-cluster bridges (dashed)
    ["retroinfer", "aker", true],
    ["spin", "mage", true],
    ["dex", "rdma", true],
  ];

  // Parse publications directly from the DOM list
  const items = Array.from(document.querySelectorAll(".publication-list li[data-id]"));
  const nodes = items.map((el, idx) => {
    const id = el.dataset.id;
    const pos = POSITIONS[id] || { x: 500, y: 260 };
    const link = el.querySelector("h3 a");
    const venueEl = el.querySelector(".pub-venue");
    const authorEl = el.querySelector("div > p");
    const notes = Array.from(el.querySelectorAll(".pub-note")).map((n) => n.textContent.trim()).join(" · ");
    return {
      id,
      el,
      domId: el.id,
      short: el.dataset.short || id,
      topic: el.dataset.topic || "db",
      venueKey: el.dataset.venue || "preprint",
      venueText: venueEl ? venueEl.textContent.replace(/^(arX|V|S|N|E|P|A)/, "").trim() : "",
      year: el.dataset.year || "",
      award: el.dataset.award === "1",
      title: link ? link.textContent.trim() : "",
      href: link ? link.getAttribute("href") : "#",
      authors: authorEl ? authorEl.textContent.trim() : "",
      note: notes,
      x: pos.x,
      y: pos.y,
      phase: idx * 0.85,
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // Ambient background stars in world coordinates
  const fieldStars = Array.from({ length: 70 }, (_, i) => {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    return {
      x: (s1 - Math.floor(s1)) * WORLD_W,
      y: (s2 - Math.floor(s2)) * WORLD_H,
      r: 0.65 + (i % 3) * 0.25,
      phase: i * 0.7,
    };
  });

  // Camera state (pan/zoom in world coordinates)
  let width = 1000;
  let height = 460;
  const cam = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1 };
  const targetCam = { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1 };
  let activeTopic = "all";
  let hoveredId = null;
  let selectedId = null;
  let dragging = false;
  let dragMoved = false;
  let dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  let rafId = 0;

  const baseScale = () => Math.min(width / WORLD_W, height / WORLD_H) * 0.96;

  const worldToScreen = (wx, wy) => {
    const s = baseScale() * cam.zoom;
    return {
      x: (wx - cam.x) * s + width / 2,
      y: (wy - cam.y) * s + height / 2,
    };
  };

  const screenToWorld = (sx, sy) => {
    const s = baseScale() * cam.zoom;
    return {
      x: (sx - width / 2) / s + cam.x,
      y: (sy - height / 2) / s + cam.y,
    };
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = stage.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // Inspector panel elements
  const inspector = document.getElementById("galaxy-inspector");
  const inspVenue = document.getElementById("inspector-venue");
  const inspTitle = document.getElementById("inspector-title");
  const inspAuthors = document.getElementById("inspector-authors");
  const inspNote = document.getElementById("inspector-note");
  const inspPaper = document.getElementById("inspector-paper");
  const inspJump = document.getElementById("inspector-jump");
  const inspClose = document.getElementById("inspector-close");

  const showInspector = (node) => {
    if (!inspector || !node) return;
    selectedId = node.id;
    const vs = VENUE_STYLE[node.venueKey] || VENUE_STYLE.preprint;
    inspVenue.className = `pub-venue venue-${node.venueKey}`;
    inspVenue.innerHTML = `<span class="venue-mark" aria-hidden="true">${vs.badge}</span>${node.venueText}`;
    inspTitle.textContent = node.title;
    inspAuthors.textContent = node.authors;
    if (node.note) {
      inspNote.textContent = node.note;
      inspNote.hidden = false;
    } else {
      inspNote.hidden = true;
    }
    inspPaper.href = node.href;
    inspector.hidden = false;
  };

  const hideInspector = () => {
    selectedId = null;
    if (inspector) inspector.hidden = true;
  };

  if (inspClose) inspClose.addEventListener("click", hideInspector);

  if (inspJump) {
    inspJump.addEventListener("click", () => {
      const node = nodeMap.get(selectedId);
      if (!node) return;
      if (activeTopic !== "all" && node.topic !== activeTopic) {
        setTopic("all");
      }
      node.el.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
      node.el.classList.remove("is-flash");
      void node.el.offsetWidth;
      node.el.classList.add("is-flash");
    });
  }

  // Topic filtering + camera focus
  const filterButtons = Array.from(document.querySelectorAll(".topic-chip"));
  const groupLists = Array.from(document.querySelectorAll(".publication-list[data-group]"));
  const groupHeadings = Array.from(document.querySelectorAll(".publication-heading[data-group]"));

  const setTopic = (topic) => {
    activeTopic = topic;
    filterButtons.forEach((btn) => {
      const active = btn.dataset.topic === topic;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    // Focus camera on cluster or reset to full galaxy
    if (topic === "all") {
      targetCam.x = WORLD_W / 2;
      targetCam.y = WORLD_H / 2;
      targetCam.zoom = 1;
    } else if (CLUSTERS[topic]) {
      targetCam.x = CLUSTERS[topic].cx;
      targetCam.y = CLUSTERS[topic].cy;
      targetCam.zoom = 1.65;
    }

    // Filter publication list below
    nodes.forEach((n) => {
      const visible = topic === "all" || n.topic === topic;
      n.el.hidden = !visible;
    });

    groupLists.forEach((list) => {
      const group = list.dataset.group;
      const hasVisible = Array.from(list.children).some((li) => !li.hidden);
      list.hidden = !hasVisible;
      const heading = groupHeadings.find((h) => h.dataset.group === group);
      if (heading) heading.hidden = !hasVisible;
    });
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => setTopic(btn.dataset.topic || "all"));
  });

  // Zoom controls
  const clampZoom = (z) => Math.max(0.75, Math.min(2.6, z));
  const zoomInBtn = document.getElementById("galaxy-zoom-in");
  const zoomOutBtn = document.getElementById("galaxy-zoom-out");
  const resetBtn = document.getElementById("galaxy-reset");

  if (zoomInBtn) zoomInBtn.addEventListener("click", () => { targetCam.zoom = clampZoom(targetCam.zoom * 1.25); });
  if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => { targetCam.zoom = clampZoom(targetCam.zoom / 1.25); });
  if (resetBtn) resetBtn.addEventListener("click", () => { setTopic("all"); hideInspector(); });

  // Pointer hit test
  const hitNode = (sx, sy) => {
    let best = null;
    let bestDist = 24;
    for (const n of nodes) {
      const p = worldToScreen(n.x, n.y);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  };

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragMoved = false;
    dragStart = { x: e.clientX, y: e.clientY, camX: targetCam.x, camY: targetCam.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (dragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 4) dragMoved = true;
      const s = baseScale() * cam.zoom;
      targetCam.x = dragStart.camX - dx / s;
      targetCam.y = dragStart.camY - dy / s;
      return;
    }

    const hit = hitNode(sx, sy);
    hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? "pointer" : "grab";
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = hoveredId ? "pointer" : "grab";
    if (!dragMoved) {
      const rect = canvas.getBoundingClientRect();
      const hit = hitNode(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        showInspector(hit);
        targetCam.x = hit.x;
        targetCam.y = hit.y;
        targetCam.zoom = Math.max(targetCam.zoom, 1.45);
      }
    }
  });

  canvas.addEventListener("pointerleave", () => {
    if (!dragging) hoveredId = null;
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const before = screenToWorld(sx, sy);
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    const nextZoom = clampZoom(targetCam.zoom * factor);
    targetCam.zoom = nextZoom;
    // Zoom smoothly toward cursor
    const sNext = baseScale() * nextZoom;
    targetCam.x = before.x - (sx - width / 2) / sNext;
    targetCam.y = before.y - (sy - height / 2) / sNext;
  }, { passive: false });

  // Render loop
  const draw = (t) => {
    const ease = reducedMotion.matches ? 1 : 0.12;
    cam.x += (targetCam.x - cam.x) * ease;
    cam.y += (targetCam.y - cam.y) * ease;
    cam.zoom += (targetCam.zoom - cam.zoom) * ease;

    ctx.clearRect(0, 0, width, height);

    // 1. Subtle background stars
    for (const s of fieldStars) {
      const p = worldToScreen(s.x, s.y);
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) continue;
      const a = reducedMotion.matches ? 0.16 : 0.11 + 0.08 * Math.sin(t * 0.0012 + s.phase);
      ctx.fillStyle = `rgba(186, 230, 253, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Soft topic nebulae + cluster labels
    const s = baseScale() * cam.zoom;
    for (const [key, cl] of Object.entries(CLUSTERS)) {
      const c = worldToScreen(cl.cx, cl.cy);
      const dimmed = activeTopic !== "all" && activeTopic !== key;
      const rx = cl.rx * s;
      const ry = cl.ry * s;

      ctx.save();
      ctx.globalAlpha = dimmed ? 0.25 : 1;
      const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(rx, ry));
      grad.addColorStop(0, cl.tint);
      grad.addColorStop(1, "rgba(7, 10, 15, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cluster title
      ctx.font = `500 ${Math.max(10, Math.min(12, 10.5 * Math.sqrt(cam.zoom)))}px "SFMono-Regular", Consolas, monospace`;
      ctx.fillStyle = activeTopic === key ? "rgba(125, 211, 252, 0.9)" : "rgba(148, 163, 184, 0.52)";
      ctx.textAlign = "center";
      ctx.fillText(cl.name, c.x, c.y - ry * 0.78);
      ctx.restore();
    }

    // 3. Constellation edges
    for (const [aId, bId, dashed] of EDGES) {
      const a = nodeMap.get(aId);
      const b = nodeMap.get(bId);
      if (!a || !b) continue;
      const pa = worldToScreen(a.x, a.y);
      const pb = worldToScreen(b.x, b.y);
      const focusNode = hoveredId || selectedId;
      const isHighlighted = focusNode && (a.id === focusNode || b.id === focusNode);
      const inTopic = activeTopic === "all" || (a.topic === activeTopic && b.topic === activeTopic);

      ctx.save();
      if (dashed) ctx.setLineDash([4, 5]);
      ctx.strokeStyle = isHighlighted
        ? "rgba(125, 211, 252, 0.72)"
        : inTopic
          ? "rgba(125, 211, 252, 0.2)"
          : "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = isHighlighted ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Paper stars + venue colors + labels
    for (const n of nodes) {
      const p = worldToScreen(n.x, n.y);
      const vs = VENUE_STYLE[n.venueKey] || VENUE_STYLE.preprint;
      const isHovered = hoveredId === n.id;
      const isSelected = selectedId === n.id;
      const isActive = isHovered || isSelected;
      const dimmed = activeTopic !== "all" && n.topic !== activeTopic && !isActive;

      const breathe = reducedMotion.matches ? 0 : Math.sin(t * 0.002 + n.phase) * 0.5;
      const r = (n.award ? 6.2 : 4.8) * Math.min(1.25, Math.sqrt(cam.zoom)) + (isActive ? 2.2 : 0);

      ctx.save();
      ctx.globalAlpha = dimmed ? 0.22 : 1;

      // Halo glow
      const haloR = r * (isActive ? 4.4 : 3.0) + breathe;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
      grad.addColorStop(0, vs.glow);
      grad.addColorStop(1, "rgba(7, 10, 15, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Award ring or active selection ring
      if (n.award || isActive) {
        ctx.strokeStyle = isActive ? "#e0f2fe" : vs.color;
        ctx.lineWidth = isActive ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Star core
      ctx.fillStyle = vs.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Bright inner highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.38, 0, Math.PI * 2);
      ctx.fill();

      // Paper short label + year
      const fontSize = Math.max(11, Math.min(13.5, 11.5 * Math.sqrt(cam.zoom)));
      ctx.font = `${isActive ? "600" : "500"} ${fontSize}px "Inter", Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isActive ? "#ffffff" : "rgba(226, 238, 250, 0.88)";
      ctx.fillText(n.short, p.x, p.y + r + 15);

      ctx.font = `400 10px "SFMono-Regular", Consolas, monospace`;
      ctx.fillStyle = isActive ? vs.color : "rgba(148, 163, 184, 0.72)";
      ctx.fillText(`${vs.label} ${n.year}`, p.x, p.y + r + 27);

      ctx.restore();
    }

    rafId = requestAnimationFrame(draw);
  };

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(rafId);
    else rafId = requestAnimationFrame(draw);
  });

  resize();
  rafId = requestAnimationFrame(draw);
})();
