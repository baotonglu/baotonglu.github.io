(() => {
  const canvas = document.getElementById("pub-galaxy-canvas");
  const stage = document.getElementById("pub-galaxy-stage");
  if (!canvas || !stage) return;

  const map = document.querySelector(".pub-galaxy-shell");
  const ctx = canvas.getContext("2d");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const VENUE_LABEL = {
    vldb: "VLDB",
    sigmod: "SIGMOD",
    neurips: "NeurIPS",
    iclr: "ICLR",
    emnlp: "EMNLP",
    ppopp: "PPoPP",
    aaai: "AAAI",
    preprint: "Preprint",
  };

  // World coordinate system: 1000 x 520
  const WORLD_W = 1000;
  const WORLD_H = 520;

  const CLUSTERS = {
    agent:   { name: "Agents & memory", short: "Agents", cx: 235, cy: 155 },
    llm:     { name: "Long-context LLMs", short: "LLMs", cx: 545, cy: 160 },
    systems: { name: "AI for Systems", short: "AI for Systems", cx: 837, cy: 155 },
    vector:  { name: "Vector & ML systems", short: "ML systems", cx: 765, cy: 365 },
    db:      { name: "Databases & memory", short: "Databases", cx: 270, cy: 375 },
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
    scale:     { x: 654, y: 190 },
    // AI for Systems
    aces:      { x: 837, y: 155 },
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
    ["spin", "scale", false],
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
  const nodes = items.map((el) => {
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
      venueText: venueEl ? venueEl.textContent.trim() : "",
      year: el.dataset.year || "",
      award: el.dataset.award === "1",
      title: link ? link.textContent.trim() : "",
      href: link ? link.getAttribute("href") : "#",
      authors: authorEl ? authorEl.textContent.trim() : "",
      note: notes,
      x: pos.x,
      y: pos.y,
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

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
  const topicZoom = () => Math.min(2.4, Math.max(1.65, 0.82 / baseScale()));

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
    inspVenue.className = `pub-venue venue-${node.venueKey}`;
    inspVenue.textContent = node.venueText;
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
      node.el.querySelector("h3 a").focus({ preventScroll: true });
    });
  }

  // Topic filtering + camera focus
  const filterButtons = Array.from(document.querySelectorAll(".topic-chip"));
  const groupLists = Array.from(document.querySelectorAll(".publication-list[data-group]"));
  const groupHeadings = Array.from(document.querySelectorAll(".publication-heading[data-group]"));

  const setTopic = (topic) => {
    hideInspector();
    activeTopic = topic;
    filterButtons.forEach((btn) => {
      const active = btn.dataset.topic === topic;
      btn.setAttribute("aria-pressed", String(active));
    });

    // Focus camera on cluster or reset to full galaxy
    if (topic === "all") {
      targetCam.x = WORLD_W / 2;
      targetCam.y = WORLD_H / 2;
      targetCam.zoom = 1;
    } else if (CLUSTERS[topic]) {
      targetCam.x = CLUSTERS[topic].cx;
      targetCam.y = CLUSTERS[topic].cy;
      targetCam.zoom = topicZoom();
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
  document.getElementById("paper-count").textContent = `(${items.length})`;
  document.querySelector(".topic-filters").hidden = false;
  if (!ctx) return;
  map.hidden = false;

  // Zoom controls
  const clampZoom = (z) => Math.max(0.75, Math.min(4, z));
  const zoomInBtn = document.getElementById("galaxy-zoom-in");
  const zoomOutBtn = document.getElementById("galaxy-zoom-out");
  const resetBtn = document.getElementById("galaxy-reset");

  if (zoomInBtn) zoomInBtn.addEventListener("click", () => { targetCam.zoom = clampZoom(targetCam.zoom * 1.25); });
  if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => { targetCam.zoom = clampZoom(targetCam.zoom / 1.25); });
  if (resetBtn) resetBtn.addEventListener("click", () => setTopic("all"));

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
  const draw = () => {
    const ease = reducedMotion.matches ? 1 : 0.12;
    cam.x += (targetCam.x - cam.x) * ease;
    cam.y += (targetCam.y - cam.y) * ease;
    cam.zoom += (targetCam.zoom - cam.zoom) * ease;

    ctx.clearRect(0, 0, width, height);

    // Topic labels
    const s = baseScale() * cam.zoom;
    for (const [key, cl] of Object.entries(CLUSTERS)) {
      const c = worldToScreen(cl.cx, cl.cy);
      const dimmed = activeTopic !== "all" && activeTopic !== key;
      ctx.save();
      ctx.globalAlpha = dimmed ? 0.22 : 1;
      ctx.font = '600 12px Inter, Arial, sans-serif';
      ctx.fillStyle = "#285f86";
      ctx.textAlign = "center";
      const label = s < 0.55 ? cl.short : cl.name;
      const margin = ctx.measureText(label).width / 2 + 2;
      if (c.x >= 0 && c.x <= width) {
        ctx.fillText(label, Math.min(width - margin, Math.max(margin, c.x)), c.y - 55 * s - 16);
      }
      ctx.restore();
    }

    // Thematic links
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
      ctx.strokeStyle = isHighlighted ? "#285f86" : inTopic ? "#9cb4c4" : "#e1e6e9";
      ctx.lineWidth = isHighlighted ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.restore();
    }

    // Paper markers
    for (const n of nodes) {
      const p = worldToScreen(n.x, n.y);
      const venueLabel = VENUE_LABEL[n.venueKey] || "Preprint";
      const isPreprint = n.venueKey === "preprint";
      const isHovered = hoveredId === n.id;
      const isSelected = selectedId === n.id;
      const isActive = isHovered || isSelected;
      const dimmed = activeTopic !== "all" && n.topic !== activeTopic && !isActive;

      const r = (n.award ? 5.8 : isPreprint ? 4.4 : 4.7) * Math.min(1.25, Math.sqrt(cam.zoom)) + (isActive ? 2.0 : 0);

      ctx.save();
      ctx.globalAlpha = dimmed ? 0.2 : 1;

      ctx.strokeStyle = "#285f86";
      if (n.award || isActive) {
        ctx.lineWidth = isActive ? 1.4 : 1.05;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isPreprint ? "#fafaf8" : "#285f86";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Reveal detail as the markers spread out on zoom.
      if (s < 0.62 && !isActive) {
        ctx.restore();
        continue;
      }
      const fontSize = Math.max(11, Math.min(13.5, 11.5 * Math.sqrt(cam.zoom)));
      ctx.font = `${isActive ? "600" : "500"} ${fontSize}px "Inter", Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isActive ? "#285f86" : "#202629";
      ctx.fillText(n.short, p.x, p.y + r + 15);

      ctx.font = `400 10px "SFMono-Regular", Consolas, monospace`;
      ctx.fillStyle = "#59636a";
      if (s >= 0.82) ctx.fillText(`${venueLabel} ${n.year}`, p.x, p.y + r + 27);

      ctx.restore();
    }

    rafId = requestAnimationFrame(draw);
  };

  const updateMap = () => {
    cancelAnimationFrame(rafId);
    if (!map.open || document.hidden) return;
    resize();
    if (activeTopic !== "all") targetCam.zoom = topicZoom();
    draw();
  };
  map.addEventListener("toggle", updateMap);
  window.addEventListener("resize", updateMap);
  document.addEventListener("visibilitychange", updateMap);
  updateMap();
})();
