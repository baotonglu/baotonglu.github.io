const motionToggle = document.querySelector(".motion-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (motionToggle) {
  document.body.classList.add("motion-ready");
  const updateMotionControl = () => {
    motionToggle.hidden = reducedMotion.matches;
    const paused = document.body.classList.contains("motion-paused");
    motionToggle.setAttribute("aria-pressed", String(paused));
    motionToggle.textContent = paused ? "Resume animations" : "Pause animations";
  };

  motionToggle.addEventListener("click", () => {
    document.body.classList.toggle("motion-paused");
    updateMotionControl();
  });

  reducedMotion.addEventListener("change", updateMotionControl);
  updateMotionControl();
}

// Northern sky constellation canvas behind homepage hero:
// Big Dipper (Ursa Major) -> Polaris + Cassiopeia
const heroCanvas = document.getElementById("hero-canvas");
if (heroCanvas) {
  const ctx = heroCanvas.getContext("2d");
  const heroSection = heroCanvas.closest(".hero");
  if (ctx && heroSection) {
    let width = 0;
    let height = 0;
    let rafId = 0;
    let ambientStars = [];
    const pointer = { x: -9999, y: -9999, active: false };

    // Sky coordinates in a 100 x 44 aspect-preserving frame
    const SKY_W = 100;
    const SKY_H = 44;

    const constellations = [
      {
        id: "big-dipper",
        stars: [
          { u: 16.5, v: 10.2, mag: 1.0 },  // Alkaid
          { u: 24.0, v: 7.0,  mag: 1.0 },  // Mizar
          { u: 31.5, v: 8.2,  mag: 1.1 },  // Alioth
          { u: 39.6, v: 10.5, mag: 0.85 }, // Megrez
          { u: 36.8, v: 14.2, mag: 0.95 }, // Phecda
          { u: 44.0, v: 17.0, mag: 1.0 },  // Merak
          { u: 48.5, v: 14.5, mag: 1.15 }, // Dubhe
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      },
      {
        id: "polaris",
        stars: [
          { u: 61.0, v: 7.5, mag: 1.35, beacon: true }, // Polaris
        ],
        edges: [],
      },
      {
        id: "cassiopeia",
        stars: [
          { u: 53.5, v: 32.5, mag: 0.95 }, // Caph
          { u: 57.8, v: 36.8, mag: 1.05 }, // Schedar
          { u: 62.0, v: 32.8, mag: 1.05 }, // Gamma Cas
          { u: 66.6, v: 36.4, mag: 0.95 }, // Ruchbah
          { u: 70.8, v: 31.2, mag: 0.85 }, // Segin
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      },
    ];

    const project = (u, v) => {
      const scale = Math.min(width / SKY_W, height / SKY_H);
      const ox = (width - SKY_W * scale) * 0.5;
      const oy = (height - SKY_H * scale) * 0.42;
      return { x: ox + u * scale, y: oy + v * scale };
    };

    const init = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = heroSection.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      heroCanvas.width = Math.max(1, Math.floor(width * dpr));
      heroCanvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deterministic-feeling sparse ambient field stars with gentle drift
      const count = Math.min(34, Math.max(16, Math.floor((width * height) / 34000)));
      ambientStars = Array.from({ length: count }, (_, idx) => {
        const s1 = Math.sin(idx * 127.1 + 311.7) * 43758.5453;
        const s2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453;
        const angle = ((idx * 1.6180339) % 1) * Math.PI * 2;
        return {
          x: (s1 - Math.floor(s1)) * width,
          y: (s2 - Math.floor(s2)) * height,
          vx: Math.cos(angle) * 0.12,
          vy: Math.sin(angle) * 0.12,
          r: 0.7 + (idx % 3) * 0.25,
          phase: idx * 0.9,
        };
      });
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Faint background stars + interactive cursor lines
      for (let i = 0; i < ambientStars.length; i++) {
        const s = ambientStars[i];
        if (!reducedMotion.matches) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < 0 || s.x > width) s.vx *= -1;
          if (s.y < 0 || s.y > height) s.vy *= -1;
        }
        let boost = 0;
        if (pointer.active) {
          const pd = Math.hypot(s.x - pointer.x, s.y - pointer.y);
          if (pd < 155) {
            boost = 1 - pd / 155;
            ctx.strokeStyle = `rgba(125, 211, 252, ${(boost * 0.28).toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
        const twinkle = reducedMotion.matches ? 0.22 : 0.16 + 0.12 * Math.sin(t * 0.0012 + s.phase);
        ctx.fillStyle = `rgba(186, 230, 253, ${Math.min(0.9, twinkle + boost * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + boost * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute projected points and hover proximity per constellation
      const projected = constellations.map((c) => {
        const pts = c.stars.map((s, idx) => ({ ...project(s.u, s.v), mag: s.mag, beacon: s.beacon, phase: idx * 1.1 }));
        let hover = 0;
        if (pointer.active) {
          let minD = Infinity;
          for (const p of pts) {
            const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            if (d < minD) minD = d;
          }
          if (minD < 190) hover = 1 - minD / 190;
        }
        return { id: c.id, pts, edges: c.edges, hover };
      });

      const dipper = projected[0];
      const polaris = projected[1];

      // 2. Subtle dashed pointer line: Merak -> Dubhe -> Polaris
      const pointerBoost = Math.max(dipper.hover, polaris.hover);
      const dubhe = dipper.pts[6];
      const polarisPt = polaris.pts[0];
      ctx.save();
      ctx.setLineDash([3, 6]);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.12 + pointerBoost * 0.24).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(dubhe.x, dubhe.y);
      ctx.lineTo(polarisPt.x, polarisPt.y);
      ctx.stroke();
      ctx.restore();

      // 3. Constellation edges, cursor-to-star lines, and stars
      for (const c of projected) {
        const edgeAlpha = 0.18 + c.hover * 0.34;
        ctx.strokeStyle = `rgba(56, 189, 248, ${edgeAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.95 + c.hover * 0.4;
        for (const [aIdx, bIdx] of c.edges) {
          const a = c.pts[aIdx];
          const b = c.pts[bIdx];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        for (const p of c.pts) {
          let starBoost = 0;
          if (pointer.active) {
            const pd = Math.hypot(p.x - pointer.x, p.y - pointer.y);
            if (pd < 190) {
              starBoost = 1 - pd / 190;
              ctx.strokeStyle = `rgba(125, 211, 252, ${(starBoost * 0.38).toFixed(3)})`;
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }

          const breathe = reducedMotion.matches ? 0 : 0.12 * Math.sin(t * 0.0016 + p.phase);
          const alpha = Math.min(0.98, 0.56 + breathe + Math.max(c.hover * 0.36, starBoost * 0.4));
          const radius = (p.beacon ? 2.4 : 1.75) * p.mag + Math.max(c.hover, starBoost) * 0.7;

          // Soft ice-blue glow halo
          const glowR = radius * (p.beacon ? 5.2 : 3.4);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
          grad.addColorStop(0, `rgba(125, 211, 252, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Crisp star core
          ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion.matches) {
        rafId = requestAnimationFrame(draw);
      }
    };

    heroSection.addEventListener("pointermove", (e) => {
      const rect = heroSection.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      if (reducedMotion.matches) draw(0);
    });

    heroSection.addEventListener("pointerleave", () => {
      pointer.active = false;
      if (reducedMotion.matches) draw(0);
    });

    const onVisibility = () => {
      if (reducedMotion.matches) return;
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    };

    window.addEventListener("resize", () => {
      init();
      if (reducedMotion.matches) draw(0);
    });
    document.addEventListener("visibilitychange", onVisibility);

    init();
    if (reducedMotion.matches) {
      draw(0);
    } else {
      rafId = requestAnimationFrame(draw);
    }
  }
}

