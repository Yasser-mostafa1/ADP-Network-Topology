/* ==========================================================================
   Level 3 — Upgraded Multi-Rack Interactive Hardware & Port Mapper
   Supports ALL Port Racks (HZ1 24U, CS1, CS2 Lower/Upper, CS4, Gate, CS3)
   Auto-migrates legacy data from 'logistics_24u_rack_mapper_v1'
   ========================================================================== */

window.RackViewer = (function () {
  const STORAGE_KEY = "amreya_port_all_racks_v2";
  const LEGACY_HZ1_KEY = "logistics_24u_rack_mapper_v1";

  let allState = {}; // { rackId: { portKey: { status, location, ... } } }
  let currentRackId = "hz1_core";
  let currentSubView = "rack"; // "rack" | "table"
  let activeFilter = "all";
  let editingKey = null;
  let modalStatus = "untested";

  function init() {
    loadState();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        allState = JSON.parse(raw) || {};
      }
      // Seamless auto-migration from previous HZ1 Interactive_Rack_Mapper.html
      const legacy = localStorage.getItem(LEGACY_HZ1_KEY);
      if (legacy && (!allState.hz1_core || Object.keys(allState.hz1_core).length === 0)) {
        const parsedLegacy = JSON.parse(legacy);
        if (parsedLegacy && typeof parsedLegacy === "object") {
          allState.hz1_core = parsedLegacy;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(allState));
        }
      }
    } catch (e) {
      allState = {};
    }
  }

  function saveState(msg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(allState));
      // Mirror HZ1 edits back to legacy key for full backward compatibility
      if (allState.hz1_core) {
        localStorage.setItem(LEGACY_HZ1_KEY, JSON.stringify(allState.hz1_core));
      }
      const ind = document.getElementById("rackSaveIndicator");
      if (ind) ind.textContent = "● محفوظ (" + new Date().toLocaleTimeString("ar-EG") + ")";
      if (msg && window.App) window.App.toast(msg);
    } catch (e) {
      if (window.App) window.App.toast("تعذر الحفظ في المتصفح!");
    }
  }

  function getRackState(rackId) {
    if (!allState[rackId]) allState[rackId] = {};
    return allState[rackId];
  }

  function getPortMeta(rackId, portDef) {
    const saved = getRackState(rackId)[portDef.key] || {};
    const cable = saved.cable !== undefined ? saved.cable : portDef.defaultCable;
    const defaultStatus = portDef.defaultStatus || (cable === "empty" ? "empty" : "untested");
    return {
      key: portDef.key,
      label: portDef.label,
      isSfp: !!portDef.isSfp,
      poe: !!portDef.poe,
      ledActive: !!portDef.ledActive,
      cable: cable,
      status: saved.status || defaultStatus,
      location: saved.location !== undefined ? saved.location : (portDef.defaultLocation || ""),
      deviceType: saved.deviceType !== undefined ? saved.deviceType : (portDef.defaultDeviceType || ""),
      peer: saved.peer !== undefined ? saved.peer : (portDef.defaultPeer || ""),
      vlan: saved.vlan || "",
      ip: saved.ip || "",
      notes: saved.notes !== undefined ? saved.notes : (portDef.defaultNotes || "")
    };
  }

  function findUnitAndPort(rackId, key) {
    const rack = window.PORT_DATA.RACKS[rackId];
    if (!rack) return null;
    for (const u of rack.units) {
      if (!u.ports) continue;
      const p = u.ports.find(x => x.key === key);
      if (p) return { unit: u, portDef: p };
    }
    return null;
  }

  function open(rackId) {
    if (!window.PORT_DATA.RACKS[rackId]) return;
    currentRackId = rackId;
    activeFilter = "all";
    currentSubView = "rack";
    renderAll();
  }

  function renderAll() {
    const rack = window.PORT_DATA.RACKS[currentRackId];
    if (!rack) return;

    renderSwitcher();
    renderHeader(rack);
    renderKPIs(rack);
    renderTopOfRack(rack);
    renderCabinet(rack);
    renderSideInfo(rack);
    renderTable(rack);
    applyFilters();
  }

  function renderSwitcher() {
    const el = document.getElementById("rackSwitcher");
    if (!el) return;
    const order = ["hz1_core", "cs1_rack", "cs2_lower", "cs2_upper", "cs4_rack", "gate_rack", "cs3_rack"];
    const shortLabels = {
      hz1_core: "🔴 HZ1 السيرفر روم (24U)",
      cs1_rack: "🔴 ثلاجة 1 (CS1)",
      cs2_lower: "🔴 ثلاجة 2 سفلي (CS2)",
      cs2_upper: "🔵 ثلاجة 2 علوي (البوفيه)",
      cs4_rack: "🔴 ثلاجة 4 (CS4)",
      gate_rack: "🟠 البوابة (غرفة الأمن 9U)",
      cs3_rack: "⚪ ثلاجة 3 (قيد الاستكشاف)"
    };
    el.innerHTML = order.map(id => `
      <button class="rswitch-btn ${id === currentRackId ? "active" : ""}" onclick="App.openRack('${id}')">${shortLabels[id]}</button>
    `).join("");
  }

  function renderHeader(rack) {
    const el = document.getElementById("rackTopHeader");
    if (!el) return;
    el.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h2 style="font-size:1.12rem;color:#fff;">${rack.nameAr}</h2>
          <span class="badge-pill live">${rack.statusAr}</span>
          <span id="rackSaveIndicator" class="badge-pill" style="color:#86efac;border-color:rgba(34,197,94,0.35);">● حفظ تلقائي</span>
        </div>
        <p style="font-size:0.78rem;color:#94a3b8;margin-top:3px;">${rack.subtitle}</p>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <button class="btn btn-sm" onclick="App.openBuilding('${rack.buildingId}')">🏢 العودة للمبنى</button>
        <button class="btn btn-sm" onclick="App.goToMap()">🗺️ الخريطة 2D/3D</button>
        <button class="btn btn-success btn-sm" onclick="RackViewer.exportCSV(false)">📥 Excel لهذا الراك</button>
        <button class="btn btn-primary btn-sm" onclick="document.getElementById('csvFileInput').click()">📂 استيراد LLDP CSV</button>
        <button class="btn btn-sm" onclick="RackViewer.exportJSON()">💾 نسخ احتياطي</button>
        <button class="btn btn-sm" onclick="document.getElementById('jsonFileInput').click()">♻️ استعادة</button>
        <button class="btn btn-danger btn-sm" onclick="RackViewer.resetRack()">↺ ضبط الراك</button>
      </div>
    `;
  }

  function renderKPIs(rack) {
    let totalPorts = 0, patched = 0, tested = 0, ok = 0, warn = 0, fail = 0, mapped = 0;

    for (const u of rack.units) {
      if (!u.ports) continue;
      for (const p of u.ports) {
        totalPorts++;
        const m = getPortMeta(currentRackId, p);
        const isPatched = (m.cable !== "empty" || m.status !== "empty");
        if (isPatched) {
          patched++;
          if (m.status === "ok" || m.status === "warn" || m.status === "fail") tested++;
        }
        if (m.status === "ok") ok++;
        if (m.status === "warn") warn++;
        if (m.status === "fail") fail++;
        if (m.location.trim()) mapped++;
      }
    }

    const pct = patched ? Math.round((tested / patched) * 100) : 0;
    document.getElementById("kpiPatched").textContent = `${patched} / ${totalPorts}`;
    document.getElementById("kpiProgressText").textContent = `تم التحقق من ${tested} من ${patched} بورت متصل (${pct}%)`;
    document.getElementById("kpiProgressBar").style.width = `${pct}%`;
    document.getElementById("kpiOk").textContent = ok;
    document.getElementById("kpiWarn").textContent = warn;
    document.getElementById("kpiFail").textContent = fail;
    document.getElementById("kpiMapped").textContent = mapped;
  }

  function renderTopOfRack(rack) {
    const el = document.getElementById("torShelf");
    if (!el) return;
    if (!rack.topOfRack || !rack.topOfRack.length) {
      el.style.display = "none";
      return;
    }
    el.style.display = "flex";
    el.innerHTML = rack.topOfRack.map(item => `
      <div class="tor-device">
        <span class="led led-${item.led || "green"}" style="margin-top:4px;flex-shrink:0;"></span>
        <div>
          <b>${item.icon} ${item.title}</b>
          <span>${item.detail}</span>
        </div>
      </div>
    `).join("");
  }

  function renderCabinet(rack) {
    const cab = document.getElementById("rackCabinet");
    const body = document.getElementById("rackBody");
    const brandBar = document.getElementById("rackCabinetBrand");
    if (!body || !cab) return;

    cab.classList.toggle("wall-mount", rack.id !== "hz1_core");
    if (brandBar) {
      brandBar.innerHTML = `
        <span>🗄️ <b>${rack.cabinetType}</b></span>
        <span style="font-family:Consolas,monospace;color:#38bdf8;direction:ltr;">${rack.id.toUpperCase()} • 19" EIA-310</span>
      `;
    }

    body.innerHTML = "";
    for (const unit of rack.units) {
      const row = document.createElement("div");
      row.className = "rack-row" + (unit.span === 2 ? " u2" : unit.span === 3 ? " u3" : "");

      const rail = `<div class="rail">${unit.u}</div>`;
      let inner = "";

      if (unit.type === "pass") {
        inner = `<div class="unit-slot unit-pass"><div class="dev-header"><span class="dev-title" style="color:#64748b">⬆️ ${unit.name}</span><span class="dev-code">${unit.id}</span></div></div>`;
      } else if (unit.type === "cm") {
        inner = `<div class="unit-slot unit-cm"><div class="dev-header"><span class="dev-title" style="color:#a1a1aa;font-size:0.73rem">━━ ${unit.name}</span><span class="dev-code" style="color:#a1a1aa;border-color:#3f3f46">${unit.id}</span></div></div>`;
      } else if (unit.type === "fan") {
        inner = `<div class="unit-slot unit-fan">
          <div class="dev-header">
            <span class="dev-title">🌀 ${unit.name} <span class="dev-code">${unit.id}</span></span>
            <span class="dev-meta"><span class="led ${unit.fanOn ? "led-red" : ""}" style="${unit.fanOn ? "" : "background:#475569"}"></span> ${unit.fanOn ? "مفتاح التشغيل مضيء ON" : "مطفأ OFF"}</span>
          </div>
          <div class="fan-blades">
            <div class="fan-circle ${unit.fanOn ? "spinning" : ""}"></div>
            <div class="fan-circle ${unit.fanOn ? "spinning" : ""}"></div>
            <div class="fan-circle ${unit.fanOn ? "spinning" : ""}"></div>
          </div>
        </div>`;
      } else if (unit.type === "pdu") {
        const outlets = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<div class="pdu-socket ${(unit.activeOutlets || []).includes(n) ? "plugged" : ""}" title="مخرج #${n}"></div>`).join("");
        const sw = `<div class="pdu-switch" title="مفتاح الطاقة ON"></div>`;
        inner = `<div class="unit-slot unit-pdu">
          <div class="dev-header">
            <span class="dev-title" style="color:#0f172a">⚡ ${unit.name} <span class="dev-code">${unit.id}</span></span>
          </div>
          <div class="pdu-bar">
            ${unit.switchSide === "right" ? `${outlets}${sw}` : `${sw}${outlets}`}
          </div>
        </div>`;
      } else if (unit.type === "poe_injector") {
        inner = `<div class="unit-slot unit-poe">
          <div class="dev-header">
            <span class="dev-title">🔋 ${unit.name} <span class="dev-code">${unit.id}</span></span>
            <span class="dev-meta"><span class="led led-green"></span> PoE+ 55V ACTIVE</span>
          </div>
          <div style="direction:rtl;font-size:0.73rem;color:#94a3b8;">${unit.meta || ""}</div>
        </div>`;
      } else if (unit.type === "nvr") {
        inner = `<div class="unit-slot unit-nvr">
          <div class="dev-header">
            <span class="dev-title">📹 ${unit.name} <span class="dev-code">${unit.id}</span></span>
            <span class="dev-meta"><span class="led led-blue"></span> POWER <span class="led led-blue"></span> HDD <span class="led led-blue"></span> Tx/Rx</span>
          </div>
          <div style="direction:rtl;font-size:0.74rem;color:#94a3b8;margin-top:3px;">${unit.meta || ""}</div>
        </div>`;
      } else if (unit.type === "entry") {
        inner = `<div class="unit-slot unit-entry"><div class="dev-header"><span class="dev-title">🌀 ${unit.name} <span class="dev-code">${unit.id}</span></span><span class="dev-meta">مسار دخول الكابلات</span></div></div>`;
      } else {
        inner = renderInteractiveUnit(unit);
      }

      row.innerHTML = rail + inner + rail;
      body.appendChild(row);
    }
  }

  function renderInteractiveUnit(unit) {
    let cls = "unit-pp";
    if (unit.type === "fiber" || unit.type === "fiber_odf") cls = "unit-fiber";
    else if (unit.type === "fortigate") cls = "unit-fortigate";
    else if (unit.type === "pp_m2000") cls = "unit-pp-m2000";
    else if (unit.type === "brocade_c12") cls = "unit-brocade-c12";
    else if (unit.type === "brocade_24") cls = "unit-brocade-24";
    else if (unit.type === "mini_switch") cls = "unit-mini";
    else if (unit.type === "switch") cls = unit.brand === "aruba" ? "unit-aruba" : "unit-switch";

    let activeCnt = 0, okCnt = 0, warnCnt = 0, failCnt = 0;
    for (const p of unit.ports) {
      const m = getPortMeta(currentRackId, p);
      if (m.cable !== "empty" || m.status !== "empty") activeCnt++;
      if (m.status === "ok") okCnt++;
      if (m.status === "warn") warnCnt++;
      if (m.status === "fail") failCnt++;
    }

    let extraLeds = "";
    if (unit.type === "fortigate") {
      extraLeds = `<span><span class="led led-green"></span> STATUS</span> <span title="مزود طاقة واحد فقط موصّل"><span class="led led-red"></span> PSU</span>`;
    } else if (unit.type === "brocade_c12" || unit.type === "brocade_24") {
      extraLeds = `<span><span class="led led-green"></span> PWR</span> <span><span class="led led-green"></span> ID1</span>`;
    } else if (unit.type === "mini_switch") {
      extraLeds = `<span style="color:#b45309">⚠️ 10/100Mbps</span>`;
    }

    return `<div class="unit-slot ${cls}">
      <div class="dev-header">
        <span class="dev-title">${unit.name} <span class="dev-code">${unit.id}</span></span>
        <span class="dev-meta">
          ${extraLeds}
          <span>متصل: <b>${activeCnt}</b>/${unit.ports.length}</span>
          ${okCnt ? `<span style="color:#16a34a;font-weight:700">✓${okCnt}</span>` : ""}
          ${warnCnt ? `<span style="color:#d97706;font-weight:700">!${warnCnt}</span>` : ""}
          ${failCnt ? `<span style="color:#dc2626;font-weight:700">✕${failCnt}</span>` : ""}
        </span>
      </div>
      ${renderUnitPortsHtml(unit)}
    </div>`;
  }

  function renderUnitPortsHtml(unit) {
    if (unit.type === "pp" || unit.type === "fiber") {
      let html = `<div class="port-strip">`;
      for (let g = 0; g < unit.ports.length; g += 6) {
        html += `<div class="port-group">`;
        for (let i = g; i < Math.min(g + 6, unit.ports.length); i++) {
          html += renderPortButton(unit.ports[i], false);
        }
        html += `</div>`;
      }
      html += `</div>`;
      return html;
    }

    if (unit.type === "pp_m2000") {
      // Exact CommScope M2000 2-row x 12-column odd/even grid!
      return `<div class="port-strip">
        <div class="port-group"><div class="sw-grid">${unit.ports.slice(0, 12).map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${unit.ports.slice(12, 24).map(p => renderPortButton(p, false)).join("")}</div></div>
      </div>`;
    }

    if (unit.type === "fiber_odf" || unit.type === "mini_switch") {
      return `<div class="port-strip"><div class="port-group">${unit.ports.map(p => renderPortButton(p, false)).join("")}</div></div>`;
    }

    if (unit.type === "fortigate") {
      const mgmt = unit.ports.slice(0, 2);
      const blk1 = unit.ports.slice(2, 10);
      const blk2 = unit.ports.slice(10, 18);
      const sfps = unit.ports.slice(18);
      return `<div class="port-strip">
        <div class="port-group"><div class="sw-grid">${mgmt.map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${blk1.map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${blk2.map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${sfps.map(p => renderPortButton(p, false)).join("")}</div></div>
      </div>`;
    }

    if (unit.type === "brocade_c12") {
      const rj = unit.ports.filter(p => !p.isSfp);
      const uplinks = unit.ports.filter(p => p.isSfp);
      return `<div class="port-strip">
        <div class="port-group" title="بورتات 1–4 تدعم PoE+"><div class="sw-grid">${rj.slice(0, 4).map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${rj.slice(4, 12).map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${uplinks.map(p => renderPortButton(p, false)).join("")}</div></div>
      </div>`;
    }

    if (unit.type === "brocade_24") {
      const rj = unit.ports.filter(p => !p.isSfp);
      const sfps = unit.ports.filter(p => p.isSfp);
      // Physical order on ICX 6430-24: SFP F1-F4 on LEFT, then 1-12, 13-18, 19-24!
      return `<div class="port-strip">
        <div class="port-group"><div class="sw-grid">${sfps.map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${rj.slice(0, 12).map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${rj.slice(12, 18).map(p => renderPortButton(p, false)).join("")}</div></div>
        <div class="port-group"><div class="sw-grid">${rj.slice(18, 24).map(p => renderPortButton(p, false)).join("")}</div></div>
      </div>`;
    }

    // Standard Cisco / Aruba Switch
    const rjPorts = unit.ports.filter(p => !p.isSfp);
    const sfpPorts = unit.ports.filter(p => p.isSfp);
    const is48 = rjPorts.length === 48;
    const isSingleRow = rjPorts.length <= 8;
    let html = `<div class="port-strip">`;
    if (isSingleRow) {
      html += `<div class="port-group">${rjPorts.map(p => renderPortButton(p, false)).join("")}</div>`;
    } else {
      for (let start = 0; start < rjPorts.length; start += 12) {
        const slice = rjPorts.slice(start, start + 12);
        html += `<div class="port-group"><div class="sw-grid">${slice.map(p => renderPortButton(p, is48)).join("")}</div></div>`;
      }
    }
    if (sfpPorts.length) {
      html += `<div class="port-group">${is48 ? '<div class="sw-grid">' : ''}${sfpPorts.map(p => renderPortButton(p, false)).join("")}${is48 ? '</div>' : ''}</div>`;
    }
    html += `</div>`;
    return html;
  }

  function renderPortButton(portDef, compact) {
    const m = getPortMeta(currentRackId, portDef);
    const classes = ["port-btn"];
    if (compact) classes.push("sm");
    if (m.isSfp) classes.push("sfp");
    if (m.poe) classes.push("poe-zone");
    classes.push("cable-" + m.cable);
    if (m.status === "ok") classes.push("status-ok");
    else if (m.status === "warn") classes.push("status-warn");
    else if (m.status === "fail") classes.push("status-fail");
    if (m.ledActive) classes.push("led-on");
    if (m.location.trim()) classes.push("has-loc");

    const tooltip = [
      portDef.key,
      m.location ? `المكان: ${m.location}` : "",
      m.deviceType ? `الجهاز: ${m.deviceType}` : "",
      m.peer ? `المقابل: ${m.peer}` : "",
      m.vlan ? `VLAN: ${m.vlan}` : "",
      `الحالة: ${statusLabelAr(m.status)}`
    ].filter(Boolean).join(" | ");

    return `<button class="${classes.join(" ")}" data-key="${portDef.key}" title="${escapeAttr(tooltip)}" onclick="RackViewer.openPortModal('${portDef.key}')">${m.label}</button>`;
  }

  function renderSideInfo(rack) {
    const ppEl = document.getElementById("rackPpSummary");
    const notesEl = document.getElementById("rackNotesList");
    const photosCard = document.getElementById("rackPhotosCard");
    const photosGrid = document.getElementById("rackPhotosGrid");

    // Device summary rows
    const summaryRows = [];
    for (const u of rack.units) {
      if (!u.ports) continue;
      let active = 0, ok = 0, warn = 0, fail = 0;
      for (const p of u.ports) {
        const m = getPortMeta(currentRackId, p);
        if (m.cable !== "empty" || m.status !== "empty") active++;
        if (m.status === "ok") ok++;
        if (m.status === "warn") warn++;
        if (m.status === "fail") fail++;
      }
      summaryRows.push(`<div class="pp-summary-row">
        <span><strong>${u.id}</strong> (${u.u})</span>
        <span>متصل: <b>${active}</b>/${u.ports.length} &nbsp;|&nbsp; <span style="color:#4ade80">✓${ok}</span> <span style="color:#fbbf24">!${warn}</span> <span style="color:#f87171">✕${fail}</span></span>
      </div>`);
    }
    if (ppEl) ppEl.innerHTML = summaryRows.join("");

    // Technical Field Notes
    if (notesEl) {
      notesEl.innerHTML = (rack.notes || []).map(n => `
        <li class="${n.type === "warn" ? "warn-box" : ""}">
          <b>${n.type === "warn" ? "⚠️ " : "🔹 "}${n.title}</b>
          ${n.text}
        </li>
      `).join("");
    }

    // Real Field Photos Gallery
    if (photosCard && photosGrid) {
      if (rack.photos && rack.photos.length) {
        photosCard.style.display = "block";
        photosGrid.innerHTML = rack.photos.map(ph => `
          <div class="photo-thumb" onclick="RackViewer.openPhoto('${escapeAttr(ph.path)}', '${escapeAttr(ph.title)}')">
            <img src="${encodeURI(ph.path)}" alt="${escapeAttr(ph.title)}" loading="lazy" onerror="this.parentElement.style.display='none'">
            <span>${escapeHtml(ph.title)}</span>
          </div>
        `).join("");
      } else {
        photosCard.style.display = "none";
      }
    }
  }

  function renderTable(rack) {
    const tbody = document.getElementById("rackTableBody");
    if (!tbody) return;
    const query = (document.getElementById("rackSearchInput")?.value || "").trim().toLowerCase();
    const rows = [];

    for (const unit of rack.units) {
      if (!unit.ports) continue;
      for (const p of unit.ports) {
        const m = getPortMeta(currentRackId, p);
        if (!matchesFilter(unit, p, m, query)) continue;

        const sbClass = m.status === "ok" ? "sb-ok" :
                        m.status === "warn" ? "sb-warn" :
                        m.status === "fail" ? "sb-fail" :
                        m.status === "empty" ? "sb-empty" : "sb-untested";

        rows.push(`<tr>
          <td><b>${unit.u}</b></td>
          <td style="font-family:Consolas,monospace;direction:ltr;text-align:right">${unit.id}</td>
          <td style="font-family:Consolas,monospace;direction:ltr;text-align:right">${p.isSfp ? m.label : "Port " + m.label}</td>
          <td>${cableLabelAr(m.cable)}</td>
          <td><span class="status-badge ${sbClass}">${statusLabelAr(m.status)}</span></td>
          <td>${escapeHtml(m.location) || '<span style="color:#64748b">—</span>'}</td>
          <td>${escapeHtml(m.deviceType) || '<span style="color:#64748b">—</span>'}</td>
          <td style="direction:ltr;text-align:right">${escapeHtml(m.peer) || '<span style="color:#64748b">—</span>'}</td>
          <td style="direction:ltr;text-align:right">${escapeHtml([m.vlan, m.ip].filter(Boolean).join(" / ")) || '<span style="color:#64748b">—</span>'}</td>
          <td>${escapeHtml(m.notes) || '<span style="color:#64748b">—</span>'}</td>
          <td><button class="btn btn-sm" onclick="RackViewer.openPortModal('${p.key}')">تعديل</button></td>
        </tr>`);
      }
    }

    tbody.innerHTML = rows.length ? rows.join("") : `<tr><td colspan="11" style="text-align:center;padding:24px;color:#94a3b8">لا توجد بورتات مطابقة للفلتر أو البحث الحالي.</td></tr>`;
  }

  function matchesFilter(unit, portDef, meta, query) {
    if (activeFilter !== "all" && meta.status !== activeFilter) return false;
    if (!query) return true;
    const hay = [
      unit.u, unit.id, unit.name, portDef.key, meta.label,
      meta.location, meta.deviceType, meta.peer, meta.vlan, meta.ip, meta.notes,
      statusLabelAr(meta.status)
    ].join(" ").toLowerCase();
    return hay.includes(query);
  }

  function applyFilters() {
    const query = (document.getElementById("rackSearchInput")?.value || "").trim().toLowerCase();
    const hasFilter = (activeFilter !== "all" || query !== "");

    document.querySelectorAll("#rackBody .port-btn").forEach(btn => {
      const key = btn.getAttribute("data-key");
      const found = findUnitAndPort(currentRackId, key);
      if (!found) return;
      const m = getPortMeta(currentRackId, found.portDef);
      const match = matchesFilter(found.unit, found.portDef, m, query);
      btn.classList.toggle("dimmed", hasFilter && !match);
      btn.classList.toggle("highlight", hasFilter && match);
    });

    const rack = window.PORT_DATA.RACKS[currentRackId];
    if (currentSubView === "table" && rack) renderTable(rack);
  }

  function setStatusFilter(val, el) {
    activeFilter = val;
    document.querySelectorAll("#rackFilterPills .pill").forEach(p => p.classList.remove("active"));
    if (el) el.classList.add("active");
    applyFilters();
  }

  function switchSubView(v) {
    currentSubView = v;
    document.getElementById("tabRackVisual").classList.toggle("active", v === "rack");
    document.getElementById("tabRackTable").classList.toggle("active", v === "table");
    document.getElementById("rackVisualWorkspace").style.display = (v === "rack") ? "grid" : "none";
    document.getElementById("rackTableView").classList.toggle("active", v === "table");
    if (v === "table") renderTable(window.PORT_DATA.RACKS[currentRackId]);
  }

  // =========================================================================
  // PORT EDITOR MODAL
  // =========================================================================
  function openPortModal(key) {
    const found = findUnitAndPort(currentRackId, key);
    if (!found) return;
    editingKey = key;
    const m = getPortMeta(currentRackId, found.portDef);

    document.getElementById("modalTitle").innerHTML =
      `<span>تحرير البورت:</span> <span class="dev-code">${found.unit.id} • ${found.portDef.isSfp ? m.label : "Port " + m.label}</span>`;

    document.getElementById("fLocation").value = m.location;
    document.getElementById("fDeviceType").value = m.deviceType;
    document.getElementById("fPeerPort").value = m.peer;
    document.getElementById("fCableColor").value = m.cable;
    document.getElementById("fVlan").value = m.vlan;
    document.getElementById("fIp").value = m.ip;
    document.getElementById("fNotes").value = m.notes;

    selectModalStatus(m.status);
    document.getElementById("portModal").classList.add("open");
    setTimeout(() => document.getElementById("fLocation").focus(), 40);
  }

  function selectModalStatus(st) {
    modalStatus = st;
    document.querySelectorAll("#statusChoices .st-choice").forEach(el => {
      el.className = "st-choice";
      if (el.getAttribute("data-val") === st) el.classList.add("selected-" + st);
    });
  }

  function closeModal() {
    document.getElementById("portModal").classList.remove("open");
    editingKey = null;
  }

  function saveModalPort() {
    if (!editingKey) return;
    const state = getRackState(currentRackId);
    state[editingKey] = {
      status: modalStatus,
      location: document.getElementById("fLocation").value.trim(),
      deviceType: document.getElementById("fDeviceType").value,
      peer: document.getElementById("fPeerPort").value.trim(),
      cable: document.getElementById("fCableColor").value,
      vlan: document.getElementById("fVlan").value.trim(),
      ip: document.getElementById("fIp").value.trim(),
      notes: document.getElementById("fNotes").value.trim(),
      updatedAt: new Date().toISOString()
    };
    saveState("تم حفظ بيانات البورت " + editingKey);
    closeModal();
    renderAll();
  }

  function clearCurrentPort() {
    if (!editingKey) return;
    delete getRackState(currentRackId)[editingKey];
    saveState("تمت إعادة البورت للوضع الافتراضي");
    closeModal();
    renderAll();
  }

  // =========================================================================
  // PHOTO LIGHTBOX
  // =========================================================================
  function openPhoto(path, title) {
    document.getElementById("photoModalTitle").textContent = "📷 " + title;
    document.getElementById("photoModalImg").src = encodeURI(path);
    document.getElementById("photoModal").classList.add("open");
  }

  function closePhoto() {
    document.getElementById("photoModal").classList.remove("open");
  }

  // =========================================================================
  // IMPORT / EXPORT (CSV / JSON)
  // =========================================================================
  function exportCSV(allRacks) {
    const headers = [
      "Rack_ID", "Rack_Name", "Rack_U", "Device_ID", "Device_Name", "Port",
      "Cable_Color", "Test_Status", "Point_Code_Location", "Connected_Device",
      "Peer_Switch_or_PP", "VLAN", "IP_Address", "Notes"
    ];
    const lines = [headers.join(",")];
    const rackIds = allRacks ? Object.keys(window.PORT_DATA.RACKS) : [currentRackId];

    for (const rid of rackIds) {
      const rack = window.PORT_DATA.RACKS[rid];
      for (const unit of rack.units) {
        if (!unit.ports) continue;
        for (const p of unit.ports) {
          const m = getPortMeta(rid, p);
          const row = [
            rid, rack.nameAr, unit.u, unit.id, unit.name, p.isSfp ? m.label : ("Port " + m.label),
            cableLabelAr(m.cable), statusLabelAr(m.status),
            m.location, m.deviceType, m.peer, m.vlan, m.ip, m.notes
          ].map(v => `"${String(v || "").replace(/"/g, '""')}"`);
          lines.push(row.join(","));
        }
      }
    }

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, `Amreya_Port_${allRacks ? "ALL_RACKS" : currentRackId}_${new Date().toISOString().slice(0, 10)}.csv`);
    window.App.toast("تم تصدير ملف Excel / CSV بنجاح!");
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), allState }, null, 2)], { type: "application/json" });
    downloadBlob(blob, `Amreya_Port_Network_Backup_${new Date().toISOString().slice(0, 10)}.json`);
    window.App.toast("تم حفظ النسخة الاحتياطية JSON لجميع راكات الميناء!");
  }

  function importJSON(evt) {
    const file = evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.allState) allState = parsed.allState;
        else if (parsed.portState) allState.hz1_core = parsed.portState;
        else allState[currentRackId] = parsed;
        saveState("تمت استعادة النسخة الاحتياطية بنجاح!");
        renderAll();
      } catch (err) {
        alert("ملف JSON غير صالح!");
      }
    };
    reader.readAsText(file, "UTF-8");
    evt.target.value = "";
  }

  function importScriptCSV(evt) {
    const file = evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target.result.replace(/^\uFEFF/, "");
      const rows = parseCsvRows(text);
      if (rows.length < 2) { alert("ملف CSV فارغ!"); return; }

      const headers = rows[0].map(h => h.trim());
      const idx = name => headers.indexOf(name);
      const rack = window.PORT_DATA.RACKS[currentRackId];
      const state = getRackState(currentRackId);
      let matched = 0;

      for (let r = 1; r < rows.length; r++) {
        const cols = rows[r];
        if (!cols || cols.length < 3) continue;
        const loc = (cols[idx("Point_Code_Location")] || "").trim();
        const verdict = (cols[idx("Verdict")] || "").trim();
        const speed = (cols[idx("Link_Speed")] || "").trim();
        const ip = (cols[idx("IP_Address")] || "").trim();
        const swName = (cols[idx("Switch_Name")] || "").trim().toUpperCase();
        const swPortRaw = (cols[idx("Switch_Port")] || "").trim();
        const vlan = (cols[idx("VLAN_ID")] || "").trim();
        const notes = (cols[idx("Notes")] || "").trim();

        const swUnit = rack.units.find(u => u.ports && (swName === u.id.toUpperCase() || swName.startsWith(u.id.split("-")[0].toUpperCase())));
        const portNumMatch = swPortRaw.match(/(\d+)\s*$/);
        if (swUnit && portNumMatch) {
          const key = `${swUnit.id}:P${parseInt(portNumMatch[1], 10)}`;
          const found = findUnitAndPort(currentRackId, key);
          if (found) {
            let st = "ok";
            if (/FAIL|No Link/i.test(verdict)) st = "fail";
            else if (/100\s*Mbps|WARN/i.test(verdict) || /100\s*Mbps/i.test(speed)) st = "warn";
            const existing = getPortMeta(currentRackId, found.portDef);
            state[key] = {
              status: st,
              location: loc || existing.location,
              deviceType: existing.deviceType || "كمبيوتر / مكتب (PC)",
              peer: existing.peer,
              cable: existing.cable === "empty" ? "red" : existing.cable,
              vlan: vlan ? ("VLAN " + vlan) : existing.vlan,
              ip: ip || existing.ip,
              notes: [notes, speed ? `Speed: ${speed}` : ""].filter(Boolean).join(" | "),
              updatedAt: new Date().toISOString()
            };
            matched++;
          }
        }
      }
      saveState(`تم استيراد ${matched} بورت تلقائياً داخل ${currentRackId}!`);
      renderAll();
    };
    reader.readAsText(file, "UTF-8");
    evt.target.value = "";
  }

  function resetRack() {
    if (!confirm("هل أنت متأكد من مسح تعديلات هذا الراك والعودة للوضع الافتراضي الموثّق من الصور؟")) return;
    delete allState[currentRackId];
    saveState("تمت إعادة ضبط الراك للوضع الافتراضي");
    renderAll();
  }

  function parseCsvRows(text) {
    const rows = []; let row = [], val = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i], next = text[i + 1];
      if (inQuotes) {
        if (c === '"' && next === '"') { val += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else val += c;
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(val); val = ""; }
        else if (c === '\r' && next === '\n') { row.push(val); rows.push(row); row = []; val = ""; i++; }
        else if (c === '\n') { row.push(val); rows.push(row); row = []; val = ""; }
        else val += c;
      }
    }
    if (val.length || row.length) { row.push(val); rows.push(row); }
    return rows;
  }

  function statusLabelAr(st) {
    switch (st) {
      case "ok": return "شغالة 1Gbps";
      case "warn": return "صيانة / 100Mbps";
      case "fail": return "فاصلة";
      case "empty": return "فارغ";
      default: return "غير مختبرة";
    }
  }

  function cableLabelAr(c) {
    switch (c) {
      case "red": return "أحمر (نحاس)";
      case "white": return "أبيض (Cat6 / Uplink)";
      case "blue": return "أزرق (Cat6 / Riser)";
      case "yellow": return "أصفر (فايبر SM)";
      case "aqua": return "أكوا (فايبر OM3/OM4)";
      default: return "فارغ";
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 300);
  }

  function escapeHtml(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function escapeAttr(s) { return escapeHtml(s).replace(/"/g, "&quot;"); }

  return {
    init,
    open,
    switchSubView,
    setStatusFilter,
    applyFilters,
    openPortModal,
    selectModalStatus,
    closeModal,
    saveModalPort,
    clearCurrentPort,
    openPhoto,
    closePhoto,
    exportCSV,
    exportJSON,
    importJSON,
    importScriptCSV,
    resetRack
  };
})();
