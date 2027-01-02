/* ==========================================================================
   Amreya Dry Port — Interactive 2D / 3D Canvas Topology Engine
   100% Offline • Smooth 2D <-> 3D Morph • Orbit / Pan / Zoom / Fly-To
   ========================================================================== */

window.PortMap3D = (function () {
  const WORLD_W = 1000;
  const WORLD_D = 780;

  let canvas, ctx;
  let dpr = window.devicePixelRatio || 1;
  let width = 0, height = 0;

  // Camera state (smoothly interpolated towards target)
  const cam = {
    cx: 455, cz: 315, // Look-at point on ground
    yaw: -0.32,       // Horizontal rotation (radians)
    pitch: 0.72,      // Elevation tilt (0.72 = 3D perspective, 1.565 = top-down 2D)
    zoom: 1.02,
    persp: 0.55       // Perspective strength (0 = orthographic 2D, 0.55 = 3D)
  };
  const targetCam = { ...cam };

  let viewMode = "3d"; // "3d" | "2d"
  let layers = {
    context: true,
    underground: true,
    cutaway: true,
    flow: true
  };

  let hoveredBuilding = null;
  let hoveredBeacon = null;
  let selectedBuildingId = null;
  let hitPolys = [];
  let hitBeacons = [];
  let animTime = 0;
  let rafId = null;

  // Pointer & touch interaction state
  let isDragging = false;
  let dragMode = "orbit"; // "orbit" | "pan"
  let dragMoved = false;
  let lastX = 0, lastY = 0;
  let touchStartX = 0, touchStartY = 0;
  let pinchDist = 0;
  let pinchMidX = 0, pinchMidY = 0;
  let lastTapTime = 0;
  let lastTapBuildingId = null;
  const isTouchCapable = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);

  // Callbacks
  let onSelectBuilding = null;
  let onOpenBuilding = null;
  let onOpenRack = null;

  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    onSelectBuilding = callbacks.onSelectBuilding || (() => {});
    onOpenBuilding = callbacks.onOpenBuilding || (() => {});
    onOpenRack = callbacks.onOpenRack || (() => {});

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 120));
    if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      const ro = new ResizeObserver(() => resize());
      ro.observe(canvas.parentElement);
    }
    bindEvents();
    startLoop();
  }

  function resize() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.round(rect.width * nextDpr);
    const nextH = Math.round(rect.height * nextDpr);
    if (width === rect.width && height === rect.height && dpr === nextDpr && canvas.width === nextW && canvas.height === nextH) {
      return;
    }
    width = rect.width;
    height = rect.height;
    dpr = nextDpr;
    canvas.width = nextW;
    canvas.height = nextH;
    if (ctx) render();
  }

  // 3D world (x, y_height, z) -> screen (sx, sy, depth)
  function project(x, y, z) {
    const dx = x - cam.cx;
    const dz = z - cam.cz;

    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const rx = dx * cosY - dz * sinY;
    const rz = dx * sinY + dz * cosY;

    const sinP = Math.sin(cam.pitch);
    const cosP = Math.cos(cam.pitch);

    // Camera-space coordinates
    const cy = rz * sinP - y * cosP;
    const depth = rz * cosP + y * sinP;

    // Uniform scale fitted to BOTH width & height so angles and proportions never distort on any screen
    const fitW = viewMode === "2d" ? 960 : 920;
    const fitH = viewMode === "2d" ? 760 : 680;
    const baseScale = Math.max(0.32, Math.min(width / fitW, height / fitH)) * cam.zoom;
    const fovDist = 1450;
    const pFactor = cam.persp > 0.01 ? (fovDist / Math.max(240, fovDist + depth * cam.persp)) : 1;
    const scale = baseScale * pFactor;

    return {
      x: width * 0.5 + rx * scale,
      y: height * (width < 640 ? 0.50 : 0.52) + cy * scale,
      depth: depth,
      scale: scale
    };
  }

  function setMode(mode) {
    viewMode = mode;
    if (mode === "2d") {
      targetCam.yaw = 0;
      targetCam.pitch = 1.568; // Almost pure 90 deg top-down
      targetCam.persp = 0;
      targetCam.zoom = 0.96;
      targetCam.cx = 485;
      targetCam.cz = 370;
    } else {
      targetCam.yaw = -0.34;
      targetCam.pitch = 0.72;
      targetCam.persp = 0.55;
      targetCam.zoom = 1.12;
      targetCam.cx = 470;
      targetCam.cz = 305;
    }
  }

  function resetCamera() {
    setMode(viewMode);
  }

  function focusBuilding(buildingId, zoomLevel) {
    const b = window.PORT_DATA.BUILDINGS.find(item => item.id === buildingId);
    if (!b) return;
    selectedBuildingId = buildingId;
    targetCam.cx = b.x + b.w * 0.5;
    targetCam.cz = b.z + b.d * 0.5;
    targetCam.zoom = zoomLevel || (viewMode === "3d" ? 1.85 : 1.75);
    if (viewMode === "3d") {
      targetCam.pitch = 0.66;
    }
  }

  function clearSelection() {
    selectedBuildingId = null;
  }

  function setLayer(key, val) {
    layers[key] = val;
  }

  function zoomBy(factor) {
    targetCam.zoom = Math.max(0.55, Math.min(3.4, targetCam.zoom * factor));
  }

  // =========================================================================
  // POINTER / WHEEL INTERACTIONS
  // =========================================================================
  function bindEvents() {
    const tooltip = document.getElementById("canvasTooltip");

    canvas.addEventListener("contextmenu", e => e.preventDefault());

    canvas.addEventListener("mousedown", e => {
      isDragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMode = (e.button === 2 || e.shiftKey || viewMode === "2d") ? "pan" : "orbit";
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
    });

    window.addEventListener("mousemove", e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
        lastX = e.clientX;
        lastY = e.clientY;

        if (dragMode === "orbit" && viewMode === "3d") {
          targetCam.yaw += dx * 0.0065;
          targetCam.pitch = Math.max(0.32, Math.min(1.48, targetCam.pitch + dy * 0.0055));
        } else {
          // Pan along rotated ground plane
          const panScale = 1.25 / Math.max(0.4, cam.zoom);
          const cosY = Math.cos(-cam.yaw);
          const sinY = Math.sin(-cam.yaw);
          const gdx = (-dx * cosY - -dy * sinY) * panScale;
          const gdz = (-dx * sinY + -dy * cosY) * panScale;
          targetCam.cx = Math.max(60, Math.min(940, targetCam.cx + gdx));
          targetCam.cz = Math.max(40, Math.min(740, targetCam.cz + gdz));
        }
        if (tooltip) tooltip.style.display = "none";
        return;
      }

      if (mx >= 0 && my >= 0 && mx <= width && my <= height) {
        updateHover(mx, my, tooltip);
      }
    });

    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      zoomBy(factor);
    }, { passive: false });

    canvas.addEventListener("click", e => {
      if (dragMoved) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Check rack beacons first (direct shortcut to rack!)
      const bcn = findHitBeacon(mx, my);
      if (bcn) {
        onOpenRack(bcn.rackId);
        return;
      }

      const b = findHitBuilding(mx, my);
      if (b) {
        focusBuilding(b.id);
        onSelectBuilding(b);
      }
    });

    canvas.addEventListener("dblclick", e => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const bcn = findHitBeacon(mx, my);
      if (bcn) {
        onOpenRack(bcn.rackId);
        return;
      }
      const b = findHitBuilding(mx, my);
      if (b) {
        onOpenBuilding(b.id);
      }
    });

    // Multi-touch support (1-finger orbit/pan, 2-finger pinch zoom & pan, tap / double-tap)
    function panByDelta(dx, dy) {
      const panScale = (width < 640 ? 1.85 : 1.25) / Math.max(0.4, cam.zoom);
      const cosY = Math.cos(-cam.yaw);
      const sinY = Math.sin(-cam.yaw);
      const gdx = (-dx * cosY - -dy * sinY) * panScale;
      const gdz = (-dx * sinY + -dy * cosY) * panScale;
      targetCam.cx = Math.max(60, Math.min(940, targetCam.cx + gdx));
      targetCam.cz = Math.max(40, Math.min(740, targetCam.cz + gdz));
    }

    canvas.addEventListener("touchstart", e => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        isDragging = true;
        dragMoved = false;
        lastX = touchStartX = t.clientX;
        lastY = touchStartY = t.clientY;
        dragMode = viewMode === "2d" ? "pan" : "orbit";
        pinchDist = 0;
      } else if (e.touches.length === 2) {
        isDragging = false;
        dragMoved = true;
        const t0 = e.touches[0], t1 = e.touches[1];
        pinchDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        pinchMidX = (t0.clientX + t1.clientX) * 0.5;
        pinchMidY = (t0.clientY + t1.clientY) * 0.5;
      }
      if (tooltip) tooltip.style.display = "none";
    }, { passive: true });

    canvas.addEventListener("touchmove", e => {
      if (e.touches.length === 1 && isDragging) {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - lastX;
        const dy = t.clientY - lastY;
        if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 10) {
          dragMoved = true;
        }
        lastX = t.clientX;
        lastY = t.clientY;

        if (dragMode === "orbit" && viewMode === "3d") {
          targetCam.yaw += dx * 0.0075;
          targetCam.pitch = Math.max(0.32, Math.min(1.48, targetCam.pitch + dy * 0.006));
        } else {
          panByDelta(dx, dy);
        }
      } else if (e.touches.length === 2) {
        e.preventDefault();
        dragMoved = true;
        const t0 = e.touches[0], t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;
        if (pinchDist > 10) {
          zoomBy(dist / pinchDist);
          panByDelta(midX - pinchMidX, midY - pinchMidY);
        }
        pinchDist = dist;
        pinchMidX = midX;
        pinchMidY = midY;
      }
    }, { passive: false });

    canvas.addEventListener("touchend", e => {
      if (e.touches.length === 0) {
        const wasTap = isDragging && !dragMoved;
        isDragging = false;
        pinchDist = 0;

        if (wasTap && e.changedTouches.length === 1) {
          e.preventDefault();
          const t = e.changedTouches[0];
          const rect = canvas.getBoundingClientRect();
          const mx = t.clientX - rect.left;
          const my = t.clientY - rect.top;

          const bcn = findHitBeacon(mx, my);
          if (bcn) {
            onOpenRack(bcn.rackId);
            return;
          }

          const b = findHitBuilding(mx, my);
          if (b) {
            const now = Date.now();
            if (lastTapBuildingId === b.id && (now - lastTapTime) < 340) {
              lastTapTime = 0;
              lastTapBuildingId = null;
              onOpenBuilding(b.id);
            } else {
              lastTapTime = now;
              lastTapBuildingId = b.id;
              focusBuilding(b.id);
              onSelectBuilding(b);
            }
          }
        }
      } else if (e.touches.length === 1) {
        // Returning from 2-finger pinch to 1 finger
        const t = e.touches[0];
        lastX = t.clientX;
        lastY = t.clientY;
        isDragging = true;
        pinchDist = 0;
      }
    }, { passive: false });

    canvas.addEventListener("touchcancel", () => {
      isDragging = false;
      pinchDist = 0;
    });
  }

  function updateHover(mx, my, tooltip) {
    const bcn = findHitBeacon(mx, my);
    hoveredBeacon = bcn;
    const b = bcn ? null : findHitBuilding(mx, my);
    hoveredBuilding = b;

    if (bcn) {
      canvas.style.cursor = "pointer";
      if (tooltip) {
        const rack = window.PORT_DATA.RACKS[bcn.rackId];
        tooltip.innerHTML = `<b>${bcn.label}</b><span>${rack ? rack.cabinetType : ""}</span><div style="color:#38bdf8;margin-top:3px">اضغط لفتح الراك التفاعلي مباشرة ↗</div>`;
        tooltip.style.left = Math.min(width - 260, mx + 14) + "px";
        tooltip.style.top = Math.max(12, my - 18) + "px";
        tooltip.style.display = "block";
      }
    } else if (b) {
      canvas.style.cursor = "pointer";
      if (tooltip) {
        tooltip.innerHTML = `<b>${b.code} — ${b.nameAr}</b><span>${b.statusAr}</span><div style="color:#7dd3fc;margin-top:3px">ضغطة: تركيز ومعاينة • ضغطتان: الدخول للتفاصيل الداخلية</div>`;
        tooltip.style.left = Math.min(width - 260, mx + 14) + "px";
        tooltip.style.top = Math.max(12, my - 18) + "px";
        tooltip.style.display = "block";
      }
    } else {
      canvas.style.cursor = isDragging ? "grabbing" : "grab";
      if (tooltip) tooltip.style.display = "none";
    }
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y;
      const xj = pts[j].x, yj = pts[j].y;
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-6) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function findHitBeacon(mx, my) {
    for (let i = hitBeacons.length - 1; i >= 0; i--) {
      const h = hitBeacons[i];
      const dx = mx - h.x, dy = my - h.y;
      if (dx * dx + dy * dy <= h.r * h.r) return h;
    }
    return null;
  }

  function findHitBuilding(mx, my) {
    for (let i = hitPolys.length - 1; i >= 0; i--) {
      if (pointInPoly(mx, my, hitPolys[i].pts)) return hitPolys[i].building;
    }
    return null;
  }

  // =========================================================================
  // DRAWING PRIMITIVES
  // =========================================================================
  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  function fillPoly(pts, fill, stroke, lineWidth) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
  }

  function drawQuad3D(x, z, w, d, y, fill, stroke, lw) {
    const pts = [
      project(x, y, z),
      project(x + w, y, z),
      project(x + w, y, z + d),
      project(x, y, z + d)
    ];
    fillPoly(pts, fill, stroke, lw);
    return pts;
  }

  function drawBox3D(x, z, w, d, y0, y1, colors) {
    const b0 = project(x, y0, z);
    const b1 = project(x + w, y0, z);
    const b2 = project(x + w, y0, z + d);
    const b3 = project(x, y0, z + d);

    const t0 = project(x, y1, z);
    const t1 = project(x + w, y1, z);
    const t2 = project(x + w, y1, z + d);
    const t3 = project(x, y1, z + d);

    // Side faces sorted back-to-front by average depth
    const faces = [
      { pts: [b0, b1, t1, t0], fill: colors.north || colors.side1, depth: (b0.depth + b1.depth) * 0.5 },
      { pts: [b1, b2, t2, t1], fill: colors.east || colors.side2, depth: (b1.depth + b2.depth) * 0.5 },
      { pts: [b2, b3, t3, t2], fill: colors.south || colors.side1, depth: (b2.depth + b3.depth) * 0.5 },
      { pts: [b3, b0, t0, t3], fill: colors.west || colors.side2, depth: (b3.depth + b0.depth) * 0.5 }
    ];
    faces.sort((a, b) => a.depth - b.depth);

    if (y1 - y0 > 0.5 && cam.pitch < 1.54) {
      for (const f of faces) {
        fillPoly(f.pts, f.fill, colors.stroke, 1);
      }
    }

    // Top face
    const topPts = [t0, t1, t2, t3];
    if (colors.top !== null) {
      fillPoly(topPts, colors.top, colors.topStroke || colors.stroke, colors.topLw || 1.4);
    }
    return topPts;
  }

  // =========================================================================
  // MAIN RENDER LOOP
  // =========================================================================
  function startLoop() {
    function tick() {
      animTime += 0.018;
      // Smooth camera interpolation
      const ease = 0.13;
      cam.cx += (targetCam.cx - cam.cx) * ease;
      cam.cz += (targetCam.cz - cam.cz) * ease;
      cam.yaw += (targetCam.yaw - cam.yaw) * ease;
      cam.pitch += (targetCam.pitch - cam.pitch) * ease;
      cam.zoom += (targetCam.zoom - cam.zoom) * ease;
      cam.persp += (targetCam.persp - cam.persp) * ease;

      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    hitPolys = [];
    hitBeacons = [];

    // 1. Ground slab + blueprint grid + Port perimeter wall
    drawGroundAndPerimeter();

    // 2. Context Zones (Truck Waiting Areas, Container Yard R1-R3 / F1-F3, Car Yard, GW1/GW2)
    if (layers.context) {
      drawContextZones();
    }

    // 3. Underground & Surface Backbone Network Links
    if (layers.underground) {
      drawNetworkLinks();
    }

    // 4. Active Network Buildings (sorted back-to-front by camera depth)
    const sortedBuildings = [...window.PORT_DATA.BUILDINGS].map(b => {
      const c = project(b.x + b.w * 0.5, 0, b.z + b.d * 0.5);
      return { b, depth: c.depth };
    }).sort((a, b) => a.depth - b.depth);

    for (const item of sortedBuildings) {
      drawBuilding(item.b);
    }

    // 5. Floating Rack Beacons & ISP Entry Marker
    drawISPNode();
    drawRackBeacons();
  }

  function drawGroundAndPerimeter() {
    // Port Base Platform
    drawQuad3D(48, 32, 876, 730, 0, "#0b1528", "#23395d", 2);

    // Subtle CAD grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = 80; gx <= 900; gx += 40) {
      const a = project(gx, 0, 32);
      const b = project(gx, 0, 762);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let gz = 60; gz <= 750; gz += 40) {
      const a = project(48, 0, gz);
      const b = project(924, 0, gz);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Internal Gate Fence Line separating HZ1 (outside) from inside the dry port
    const f1 = project(68, 0, 174);
    const f2 = project(904, 0, 174);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.38)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(f1.x, f1.y); ctx.lineTo(f2.x, f2.y); ctx.stroke();
    ctx.restore();

    // Outer Security Perimeter Wall with posts
    drawQuad3D(68, 52, 836, 700, 0, null, "rgba(148, 163, 184, 0.45)", 2.2);

    // Subtle zone title on top-right
    const titleP = project(790, 0, 76);
    ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
    ctx.font = "700 11px Segoe UI, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("خارج بوابة الميناء (HZ1)", titleP.x, titleP.y);
  }

  function drawContextZones() {
    for (const z of window.PORT_DATA.CONTEXT_ZONES) {
      if (z.type === "parking") {
        drawQuad3D(z.x, z.z, z.w, z.d, 0.5, "rgba(30, 41, 59, 0.35)", "rgba(100, 116, 139, 0.38)", 1);
        // Subtle truck bay slots
        const step = z.w / z.slots;
        for (let i = 0; i < z.slots; i++) {
          const sx = z.x + i * step + 5;
          drawQuad3D(sx, z.z + 10, step - 10, z.d - 20, 1, "rgba(51, 65, 85, 0.35)", "rgba(148, 163, 184, 0.18)", 0.8);
        }
        const lp = project(z.x + z.w * 0.5, 2, z.z - 6);
        ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
        ctx.font = "600 10px Segoe UI, Tahoma, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(z.label, lp.x, lp.y);
      } else if (z.type === "yard") {
        drawQuad3D(z.x, z.z, z.w, z.d, 0.5, "rgba(15, 23, 42, 0.55)", "rgba(71, 85, 105, 0.38)", 1);
        // Vertical container slot dividers
        ctx.strokeStyle = "rgba(71, 85, 105, 0.28)";
        ctx.lineWidth = 0.8;
        const step = z.w / z.cols;
        for (let i = 1; i < z.cols; i++) {
          const a = project(z.x + i * step, 1, z.z);
          const b = project(z.x + i * step, 1, z.z + z.d);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        const lp = project(z.x + z.w * 0.5, 2, z.z - 6);
        ctx.fillStyle = "rgba(100, 116, 139, 0.72)";
        ctx.font = "700 10px Consolas, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(z.label.split(" — ")[0], lp.x, lp.y);
      } else if (z.type === "zone") {
        drawQuad3D(z.x, z.z, z.w, z.d, 0.5, "rgba(30, 41, 59, 0.32)", "rgba(100, 116, 139, 0.35)", 1);
        const lp = project(z.x + z.w * 0.5, 2, z.z + z.d * 0.5);
        ctx.fillStyle = "rgba(148, 163, 184, 0.62)";
        ctx.font = "600 9.5px Segoe UI, Tahoma, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("تخزين السيارات", lp.x, lp.y);
      } else if (z.type === "warehouse") {
        drawBox3D(z.x, z.z, z.w, z.d, 0, 14, {
          top: "rgba(30, 41, 59, 0.55)",
          side1: "rgba(15, 23, 42, 0.7)",
          side2: "rgba(22, 33, 52, 0.7)",
          stroke: "rgba(100, 116, 139, 0.38)"
        });
        const lp = project(z.x + z.w * 0.5, 16, z.z + z.d * 0.5);
        ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
        ctx.font = "700 11px Consolas, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(z.label, lp.x, lp.y + 3);
      }
    }
  }

  function drawNetworkLinks() {
    for (const link of window.PORT_DATA.LINKS) {
      const yElev = link.underground ? 1.5 : (link.medium === "riser" ? 42 : 4);
      const screenPts = link.points.map(([px, pz]) => project(px, yElev, pz));

      ctx.save();
      // Outer glow
      ctx.beginPath();
      ctx.moveTo(screenPts[0].x, screenPts[0].y);
      for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
      ctx.strokeStyle = link.color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = link.underground ? 7 : 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // Core cable line
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = link.underground ? 2.6 : 2.3;
      if (link.underground) ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.restore();

      // Animated data packets along link
      if (layers.flow) {
        drawPacketsAlongPolyline(screenPts, link.color, link.underground ? 3 : 2);
      }
    }

    // Label underground trench clearly (centered between Weighbridge & CS3, clear of parking label)
    const ugLabel = project(365, 3, 294);
    ctx.save();
    ctx.fillStyle = "rgba(9, 16, 31, 0.9)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
    ctx.lineWidth = 1;
    const txt = "كابل رئيسي تحت الأرض (الميزان ⟶ CS3)";
    ctx.font = "700 10px Segoe UI, Tahoma, sans-serif";
    const tw = ctx.measureText(txt).width + 14;
    drawRoundedRect(ugLabel.x - tw * 0.5, ugLabel.y - 11, tw, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fcd34d";
    ctx.textAlign = "center";
    ctx.fillText(txt, ugLabel.x, ugLabel.y + 1.5);
    ctx.restore();
  }

  function drawPacketsAlongPolyline(pts, color, count) {
    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segs.push({ a: pts[i], b: pts[i + 1], len });
      totalLen += len;
    }
    if (totalLen < 5) return;

    for (let k = 0; k < count; k++) {
      let dist = ((animTime * 0.24 + k / count) % 1) * totalLen;
      for (const s of segs) {
        if (dist <= s.len) {
          const t = dist / (s.len || 1);
          const x = s.a.x + (s.b.x - s.a.x) * t;
          const y = s.a.y + (s.b.y - s.a.y) * t;
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.restore();
          break;
        }
        dist -= s.len;
      }
    }
  }

  function drawBuilding(b) {
    const isHov = hoveredBuilding && hoveredBuilding.id === b.id;
    const isSel = selectedBuildingId === b.id;
    const lift = isHov ? 3 : 0;

    // Ground shadow
    drawQuad3D(b.x + 6, b.z + 6, b.w, b.d, 0.2, "rgba(0,0,0,0.38)", null);

    // -----------------------------------------------------------------------
    // 1. COLD STORAGE BUILDINGS (CS1, CS2, CS3, CS4) — 4 Equal Chambers + Front Corridor!
    // -----------------------------------------------------------------------
    if (b.category === "cold_storage" || b.category === "admin_cs" || b.category === "hub_pending") {
      const baseH = b.category === "admin_cs" ? 32 : b.h;
      const isPending = b.category === "hub_pending";
      const isAdmin = b.category === "admin_cs";

      // Outer shell (semi-transparent walls if cutaway ON so 4 equal chambers show clearly!)
      const wallAlpha = layers.cutaway ? 0.34 : 0.85;
      const topFill = layers.cutaway
        ? (isAdmin ? "rgba(79, 70, 229, 0.14)" : isPending ? "rgba(100, 116, 139, 0.14)" : "rgba(14, 165, 233, 0.12)")
        : (isAdmin ? "#312e81" : isPending ? "#334155" : "#0c4a6e");

      const hitPts = drawBox3D(b.x, b.z, b.w, b.d, lift, baseH + lift, {
        top: layers.cutaway ? null : topFill,
        side1: isAdmin ? `rgba(67, 56, 202, ${wallAlpha})` : isPending ? `rgba(71, 85, 105, ${wallAlpha})` : `rgba(3, 105, 161, ${wallAlpha})`,
        side2: isAdmin ? `rgba(49, 46, 129, ${wallAlpha})` : isPending ? `rgba(51, 65, 85, ${wallAlpha})` : `rgba(12, 74, 110, ${wallAlpha})`,
        stroke: isSel ? "#ffffff" : (isHov ? "#7dd3fc" : b.accent),
        topLw: isSel || isHov ? 2.4 : 1.5
      });

      // Floor slab inside Cold Storage
      drawQuad3D(b.x + 2, b.z + 2, b.w - 4, b.d - 4, lift + 1, "rgba(9, 18, 34, 0.92)", null);

      // EXACT ARCHITECTURAL LAYOUT REQUESTED BY USER:
      // Front Corridor (طرقة في بداية كل ثلاجة) + 4 Equal Chambers (أربع أرباع: عنبرين يمين وعنبرين شمال)
      if (layers.cutaway) {
        const corrD = 22; // Front corridor along the top/front facing the truck waiting area (z .. z+corrD)
        // Wait: trucks wait at the top (z=204..280) and R1..R3 are below (z=452). Corridor at front/top (z to z+corrD) or bottom?
        // In the site plan, the 4 loading bay squares are on the bottom, while the racks (red/blue circles) are at the top-back!
        // Placing front corridor along the bottom (loading docks) and 4 equal chambers above it (2 left + 2 right) matches the site plan AND user's description!
        const pad = 5;
        const innerW = b.w - pad * 2;
        const innerD = b.d - pad * 2;
        const chAreaD = innerD - corrD - 3;
        const halfW = (innerW - 4) / 2;
        const halfD = (chAreaD - 4) / 2;
        const chH = 14;

        // Front Corridor (الطرقة الأمامية)
        drawQuad3D(b.x + pad, b.z + pad + chAreaD + 3, innerW, corrD, lift + 2, "rgba(56, 189, 248, 0.14)", "rgba(56, 189, 248, 0.4)", 1);

        // 4 Equal Cold-Storage Chambers (2 Left + 2 Right)
        const chColorTop = isPending ? "rgba(100, 116, 139, 0.32)" : (isAdmin ? "rgba(99, 102, 241, 0.28)" : "rgba(14, 165, 233, 0.26)");
        const chStroke = isPending ? "rgba(148, 163, 184, 0.55)" : "rgba(56, 189, 248, 0.65)";

        const chambers = [
          { x: b.x + pad, z: b.z + pad, n: "1" },
          { x: b.x + pad + halfW + 4, z: b.z + pad, n: "3" },
          { x: b.x + pad, z: b.z + pad + halfD + 4, n: "2" },
          { x: b.x + pad + halfW + 4, z: b.z + pad + halfD + 4, n: "4" }
        ];

        for (const ch of chambers) {
          drawBox3D(ch.x, ch.z, halfW, halfD, lift + 1.5, lift + chH, {
            top: chColorTop,
            side1: "rgba(14, 116, 144, 0.35)",
            side2: "rgba(8, 51, 68, 0.45)",
            stroke: chStroke,
            topLw: 1
          });
        }

        // Subtle roof wireframe outline
        drawQuad3D(b.x, b.z, b.w, b.d, baseH + lift, null, isSel ? "#fff" : b.accent, isSel || isHov ? 2.2 : 1.3);
      }

      // If CS2 (Safety Link Admin HQ), draw translucent 2nd Floor Admin Deck on top!
      if (isAdmin) {
        drawBox3D(b.x + 3, b.z + 3, b.w - 6, b.d - 6, baseH + lift, b.h + lift, {
          top: "rgba(99, 102, 241, 0.22)",
          side1: "rgba(79, 70, 229, 0.32)",
          side2: "rgba(67, 56, 202, 0.38)",
          stroke: isSel ? "#ffffff" : "#a5b4fc",
          topLw: isSel || isHov ? 2.4 : 1.6
        });

        // Vertical glowing blue riser connecting Lower Rack (Red) -> Upper Rack (Blue) inside CS2!
        const rLow = project(b.x + 14, lift + 18, b.z + 14);
        const rUp = project(b.x + 102, lift + b.h + 2, b.z + 14);
        ctx.save();
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(rLow.x, rLow.y);
        ctx.lineTo(rLow.x, rUp.y);
        ctx.lineTo(rUp.x, rUp.y);
        ctx.stroke();
        ctx.restore();
      }

      hitPolys.push({ building: b, pts: hitPts });

      // Building Label Floating Badge
      const lp = project(b.x + b.w * 0.5, (isAdmin ? b.h : baseH) + lift + 12, b.z + b.d * 0.52);
      drawBuildingLabel(lp.x, lp.y, b.code, isAdmin ? "ثلاجة 2 • إدارة Safety Link" : b.nameAr.replace("مبنى ", ""), b.accent, isSel || isHov);
      return;
    }

    // -----------------------------------------------------------------------
    // 2. HZ1 — LOGISTICS BUILDING + GLOWING SL SERVER ROOM CORNER + 24U RACK
    // -----------------------------------------------------------------------
    if (b.id === "hz1") {
      const hitPts = drawBox3D(b.x, b.z, b.w, b.d, lift, b.h + lift, {
        top: "rgba(14, 165, 233, 0.2)",
        side1: "rgba(12, 74, 110, 0.72)",
        side2: "rgba(7, 89, 133, 0.78)",
        stroke: isSel ? "#ffffff" : (isHov ? "#7dd3fc" : "#38bdf8"),
        topLw: isSel || isHov ? 2.5 : 1.6
      });

      // Red-highlighted SL Server Room box in top-left corner (exact match to site plan!)
      const sr = b.serverRoomBox;
      drawBox3D(b.x + sr.rx + 2, b.z + sr.rz + 2, sr.rw, sr.rd, lift + 1, b.h + lift + 2, {
        top: "rgba(239, 68, 68, 0.24)",
        side1: "rgba(185, 28, 28, 0.45)",
        side2: "rgba(153, 27, 27, 0.52)",
        stroke: "#ef4444",
        topLw: 2
      });

      // Visible 3D 24U Core Rack silhouette standing INSIDE the Server Room!
      drawBox3D(b.x + 18, b.z + 16, 22, 20, lift + 2, lift + 36, {
        top: "#1e293b",
        side1: "#0f172a",
        side2: "#1e293b",
        stroke: "#38bdf8",
        topLw: 1.4
      });
      // Tiny glowing LEDs on the 3D 24U rack front
      const ledP = project(b.x + 29, lift + 26, b.z + 36);
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.arc(ledP.x - 3, ledP.y, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(ledP.x + 3, ledP.y, 2, 0, Math.PI * 2); ctx.fill();

      hitPolys.push({ building: b, pts: hitPts });

      const lp = project(b.x + b.w * 0.58, b.h + lift + 12, b.z + b.d * 0.52);
      drawBuildingLabel(lp.x, lp.y, "HZ1", "المبنى اللوجيستي • SL Server Room", "#38bdf8", isSel || isHov);
      return;
    }

    // -----------------------------------------------------------------------
    // 3. GATE & WEIGHBRIDGE
    // -----------------------------------------------------------------------
    const hitPts = drawBox3D(b.x, b.z, b.w, b.d, lift, b.h + lift, {
      top: b.id === "gate" ? "rgba(245, 158, 11, 0.3)" : "rgba(20, 184, 166, 0.3)",
      side1: b.id === "gate" ? "rgba(180, 83, 9, 0.72)" : "rgba(15, 118, 110, 0.72)",
      side2: b.id === "gate" ? "rgba(146, 64, 14, 0.78)" : "rgba(17, 94, 89, 0.78)",
      stroke: isSel ? "#ffffff" : (isHov ? "#fef08a" : b.accent),
      topLw: isSel || isHov ? 2.4 : 1.5
    });

    if (b.booths) {
      for (const bt of b.booths) {
        drawBox3D(b.x + bt.rx, b.z + bt.rz, bt.rw, bt.rd, lift + 1, lift + 15, {
          top: "rgba(251, 191, 36, 0.45)",
          side1: "rgba(120, 53, 15, 0.8)",
          side2: "rgba(92, 40, 10, 0.8)",
          stroke: "#fde68a"
        });
      }
    }

    hitPolys.push({ building: b, pts: hitPts });
    const lp = project(b.x + b.w * 0.5, b.h + lift + 11, b.z + b.d * 0.5);
    drawBuildingLabel(lp.x, lp.y, b.code === "GATE" ? "البوابة" : "الميزان", b.id === "gate" ? "راك غرفة الأمن" : "مسار تحت الأرض", b.accent, isSel || isHov);
  }

  function drawBuildingLabel(x, y, code, sub, color, active) {
    ctx.save();
    const compact = width < 640;
    ctx.font = compact ? "800 9.5px Segoe UI, Tahoma, sans-serif" : "800 11px Segoe UI, Tahoma, sans-serif";
    const t1 = code;
    const t2 = sub;
    const w1 = ctx.measureText(t1).width;
    ctx.font = compact ? "600 8.5px Segoe UI, Tahoma, sans-serif" : "600 10px Segoe UI, Tahoma, sans-serif";
    const w2 = ctx.measureText(t2).width;
    const bw = Math.max(w1, w2) + (compact ? 14 : 20);
    const bh = compact ? 27 : 32;

    ctx.fillStyle = active ? "rgba(14, 165, 233, 0.92)" : "rgba(7, 13, 25, 0.86)";
    ctx.strokeStyle = active ? "#ffffff" : color;
    ctx.lineWidth = active ? 1.8 : 1.2;
    drawRoundedRect(x - bw * 0.5, y - bh, bw, bh, compact ? 6 : 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = compact ? "800 9.5px Consolas, Segoe UI, sans-serif" : "800 11px Consolas, Segoe UI, sans-serif";
    ctx.fillText(t1, x, y - (compact ? 15 : 18));

    ctx.fillStyle = active ? "#e0f2fe" : "#cbd5e1";
    ctx.font = compact ? "600 8.2px Segoe UI, Tahoma, sans-serif" : "600 9.5px Segoe UI, Tahoma, sans-serif";
    ctx.fillText(t2, x, y - (compact ? 5 : 6));
    ctx.restore();
  }

  function drawISPNode() {
    const p = project(58, 14, 96);
    const pulse = 9 + Math.sin(animTime * 3) * 3;
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(168, 85, 247, 0.25)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#a855f7";
    ctx.strokeStyle = "#f3e8ff";
    ctx.lineWidth = 1.8;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e9d5ff";
    ctx.font = "700 10px Segoe UI, Tahoma, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("خطوط الأرضي (ISP)", Math.max(12, p.x - 10), p.y - 13);
    ctx.restore();
  }

  function drawRackBeacons() {
    const beacons = [
      { rackId: "hz1_core", x: 139, y: 46, z: 98, color: "#ef4444", label: "الراك الرئيسي 24U (HZ1)" },
      { rackId: "gate_rack", x: 242, y: 28, z: 210, color: "#f59e0b", label: "راك غرفة الأمن 9U (البوابة)" },
      { rackId: "cs1_rack", x: 256, y: 24, z: 334, color: "#ef4444", label: "راك ثلاجة 1 (9U)" },
      { rackId: "cs2_lower", x: 396, y: 24, z: 334, color: "#ef4444", label: "ثلاجة 2 — الراك السفلي 🔴" },
      { rackId: "cs2_upper", x: 484, y: 56, z: 334, color: "#3b82f6", label: "ثلاجة 2 — الراك العلوي 🔵 (البوفيه)" },
      { rackId: "cs3_rack", x: 585, y: 24, z: 334, color: "#94a3b8", label: "ثلاجة 3 — عقدة التوزيع (قيد الاستكشاف)" },
      { rackId: "cs4_rack", x: 676, y: 24, z: 334, color: "#ef4444", label: "راك ثلاجة 4 (9U)" }
    ];

    const pulse = (Math.sin(animTime * 3.5) + 1) * 0.5;
    for (const bc of beacons) {
      const sp = project(bc.x, bc.y, bc.z);
      const isHov = hoveredBeacon && hoveredBeacon.rackId === bc.rackId;
      const baseR = width < 640 ? 9 : 8;
      const r = isHov ? baseR + 3 : baseR;

      ctx.save();
      // Pulsing outer ring
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r + 4 + pulse * 4, 0, Math.PI * 2);
      ctx.strokeStyle = bc.color;
      ctx.globalAlpha = 0.55 - pulse * 0.35;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Core rack circle pin
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = bc.color;
      ctx.shadowColor = bc.color;
      ctx.shadowBlur = isHov ? 16 : 9;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = isHov ? 2.4 : 1.6;
      ctx.stroke();

      // Tiny rack lines inside pin
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sp.x - 3.5, sp.y - 3, 7, 1.5);
      ctx.fillRect(sp.x - 3.5, sp.y - 0.5, 7, 1.5);
      ctx.fillRect(sp.x - 3.5, sp.y + 2, 7, 1.5);
      ctx.restore();

      hitBeacons.push({ ...bc, x: sp.x, y: sp.y, r: r + (isTouchCapable || width < 768 ? 14 : 6) });
    }
  }

  return {
    init,
    resize,
    setMode,
    resetCamera,
    focusBuilding,
    clearSelection,
    setLayer,
    zoomBy
  };
})();
