/* ==========================================================================
   Level 2 — Interactive Building & Room Interior Views
   - HZ1 SL Server Room (Exterior / Cutaway Room View -> Clickable 24U Rack)
   - Cold Storage CS1..CS4 (Exact 4 Equal Chambers + Front Corridor + Racks)
   - CS2 Safety Link Admin HQ (Ground Floor + Upper Floor Switcher + Company Info)
   - Gate & Weighbridge (Underground Trunk Schematic)
   ========================================================================== */

window.RoomInteriorView = (function () {
  let currentBuildingId = null;
  let cs2FloorMode = "both"; // "ground" | "upper" | "both"
  let hz1ViewAngle = "cutaway"; // "cutaway" | "exterior"

  function render(buildingId) {
    currentBuildingId = buildingId;
    const b = window.PORT_DATA.BUILDINGS.find(item => item.id === buildingId);
    if (!b) return;

    const container = document.getElementById("interiorContainer");
    if (!container) return;

    const isCS = b.category === "cold_storage" || b.category === "admin_cs" || b.category === "hub_pending";
    const isHZ1 = b.id === "hz1";
    const isCS2 = b.id === "cs2";

    let toolbarControls = "";
    if (isHZ1) {
      toolbarControls = `
        <div class="view-tabs">
          <button class="tab-btn ${hz1ViewAngle === "cutaway" ? "active" : ""}" onclick="RoomInteriorView.setHz1Mode('cutaway')">🚪 داخل السيرفر روم (Cutaway)</button>
          <button class="tab-btn ${hz1ViewAngle === "exterior" ? "active" : ""}" onclick="RoomInteriorView.setHz1Mode('exterior')">🏢 الغرفة من خارج HZ1</button>
        </div>`;
    } else if (isCS2) {
      toolbarControls = `
        <div class="view-tabs">
          <button class="tab-btn ${cs2FloorMode === "both" ? "active" : ""}" onclick="RoomInteriorView.setCs2Floor('both')">🏢 الدورين والربط الرأسي</button>
          <button class="tab-btn ${cs2FloorMode === "ground" ? "active" : ""}" onclick="RoomInteriorView.setCs2Floor('ground')">❄️ الدور الأرضي (الثلاجة 🔴)</button>
          <button class="tab-btn ${cs2FloorMode === "upper" ? "active" : ""}" onclick="RoomInteriorView.setCs2Floor('upper')">💼 الدور العلوي (إدارة Safety Link 🔵)</button>
        </div>`;
    }

    const svgDiagram = isHZ1
      ? buildHZ1ServerRoomSVG()
      : isCS
        ? buildColdStorageSVG(b)
        : buildTransitSVG(b);

    const racksHtml = (b.rackIds && b.rackIds.length)
      ? b.rackIds.map(rid => {
          const r = window.PORT_DATA.RACKS[rid];
          const colorCls = r.badgeColor === "#3b82f6" ? "blue" : r.badgeColor === "#f59e0b" ? "amber" : "red";
          return `
            <div class="rack-launch-card ${colorCls}" onclick="App.openRack('${r.id}')">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;">
                <strong style="color:#fff;font-size:0.86rem;">🖥️ ${r.nameAr}</strong>
                <span class="badge-pill live">${r.statusAr}</span>
              </div>
              <div style="font-size:0.74rem;color:#94a3b8;margin-bottom:8px;">${r.subtitle}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:0.72rem;color:#7dd3fc;">${r.cabinetType}</span>
                <span class="btn btn-primary btn-sm">فتح الراك التفاعلي ←</span>
              </div>
            </div>`;
        }).join("")
      : `<div class="detail-card" style="background:rgba(20,184,166,0.08);border-color:rgba(20,184,166,0.35);">
           <div style="font-size:0.82rem;color:#5eead4;font-weight:700;">نقطة عبور أرضية (بدون راك مستقل)</div>
           <p style="font-size:0.76rem;color:#cbd5e1;margin-top:5px;">يمر عبر الميزان الإلكتروني الكابل الرئيسي المدفون تحت الأرض القادم من راك غرفة الأمن بالبوابة والمتجه مباشرة إلى راك التوزيع المركزي في ثلاجة 3 (CS3).</p>
         </div>`;

    const companyHtml = isCS2 ? buildSafetyLinkAdminCard() : "";

    const chambersHtml = isCS ? `
      <div class="detail-card">
        <h3>❄️ التقسيم المعماري للثلاجة (4 عنابر متساوية + طرقة)</h3>
        <div class="chamber-grid-mini">
          <div class="chamber-pill"><b>عنبر 1 (شمال خلفي)</b><span>ربع مساحة التخزين • تبريد/تجميد</span></div>
          <div class="chamber-pill"><b>عنبر 3 (يمين خلفي)</b><span>ربع مساحة التخزين • تبريد/تجميد</span></div>
          <div class="chamber-pill"><b>عنبر 2 (شمال أمامي)</b><span>ربع مساحة التخزين • مخرج للطرقة</span></div>
          <div class="chamber-pill"><b>عنبر 4 (يمين أمامي)</b><span>ربع مساحة التخزين • مخرج للطرقة</span></div>
        </div>
        <div style="margin-top:8px;font-size:0.73rem;color:#94a3b8;background:rgba(56,189,248,0.08);padding:7px 10px;border-radius:8px;border:1px solid rgba(56,189,248,0.2);">
          🚪 <b>الطرقة الأمامية:</b> ممر التحميل والاستلام الممتد ببداية المبنى أمام العنابر الأربعة (عنبرين يمين وعنبرين شمال).
        </div>
      </div>` : "";

    container.innerHTML = `
      <div class="interior-header">
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="node-code" style="font-size:0.84rem;padding:3px 9px;">${b.code}</span>
            <h2 style="font-size:1.25rem;color:#fff;">${b.nameAr}</h2>
            <span class="badge-pill">${b.statusAr}</span>
          </div>
          <p style="font-size:0.82rem;color:#94a3b8;margin-top:4px;">${b.summary}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn" onclick="App.goToMap()">🗺️ العودة للخريطة 2D/3D</button>
          ${b.rackIds && b.rackIds.length ? `<button class="btn btn-primary" onclick="App.openRack('${b.rackIds[0]}')">🖥️ فتح الراك مباشرة</button>` : ""}
        </div>
      </div>

      <div class="interior-grid">
        <div class="blueprint-card">
          <div class="blueprint-toolbar">
            <div>
              <strong style="color:#fff;font-size:0.9rem;">📐 المخطط التفاعلي للمبنى ومواقع الراكات</strong>
              <div style="font-size:0.73rem;color:#94a3b8;">اضغط على أي راك داخل الرسم لفتح تفاصيله التفاعلية وبورتاته</div>
            </div>
            ${toolbarControls}
          </div>
          <div class="blueprint-stage">${svgDiagram}</div>
        </div>

        <div class="info-panel-stack">
          <div class="detail-card">
            <h3>🔌 الراكات المتوفرة داخل ${b.code}</h3>
            ${racksHtml}
          </div>
          ${companyHtml}
          ${chambersHtml}
          <div class="detail-card">
            <h3>📌 تفاصيل الشبكة والربط</h3>
            <ul class="info-list">
              ${b.highlights.map(h => `<li>${h}</li>`).join("")}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  function setHz1Mode(mode) {
    hz1ViewAngle = mode;
    render("hz1");
  }

  function setCs2Floor(mode) {
    cs2FloorMode = mode;
    render("cs2");
  }

  // =========================================================================
  // SVG 1: HZ1 LOGISTICS BUILDING & SL SERVER ROOM DIORAMA
  // =========================================================================
  function buildHZ1ServerRoomSVG() {
    if (hz1ViewAngle === "exterior") {
      return `
      <svg viewBox="0 0 760 440" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="hzWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e3a5f"/><stop offset="100%" stop-color="#0f1d36"/>
          </linearGradient>
          <linearGradient id="srGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="rgba(239,68,68,0.28)"/><stop offset="100%" stop-color="rgba(56,189,248,0.18)"/>
          </linearGradient>
        </defs>
        <!-- Outer HZ1 Logistics Building Blueprint -->
        <rect x="34" y="42" width="692" height="330" rx="14" fill="url(#hzWall)" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="480" y="92" fill="#e2e8f0" font-size="22" font-weight="800" text-anchor="middle">المبنى اللوجيستي — HZ1 (خارج بوابة الميناء)</text>
        <text x="480" y="118" fill="#94a3b8" font-size="13" text-anchor="middle">مكاتب العمليات اللوجيستية • نقطة دخول خطوط الإنترنت الأرضي الرئيسية</text>

        <!-- Offices / Logistics halls schematic -->
        <rect x="290" y="145" width="405" height="195" rx="10" fill="rgba(7,13,25,0.45)" stroke="#334155" stroke-dasharray="6 4"/>
        <text x="492" y="246" fill="#64748b" font-size="15" font-weight="700" text-anchor="middle">مكاتب وقاعات المبنى اللوجيستي (111 نقطة شبكة متصلة بالسيرفر روم)</text>

        <!-- SL Server Room Box (Exact Red Corner Highlight) -->
        <g class="svg-clickable" onclick="RoomInteriorView.setHz1Mode('cutaway')">
          <rect x="46" y="54" width="224" height="236" rx="12" fill="url(#srGlow)" stroke="#ef4444" stroke-width="3"/>
          <text x="158" y="80" fill="#fca5a5" font-size="14" font-weight="800" text-anchor="middle">SL SERVER ROOM</text>
          <text x="158" y="98" fill="#e2e8f0" font-size="11" text-anchor="middle">غرفة السيرفرات (المربع الأحمر بالخريطة)</text>

          <!-- Visible Large 24U Rack inside the room from outside -->
          <g class="svg-clickable" onclick="event.stopPropagation(); App.openRack('hz1_core')">
            <rect x="98" y="115" width="120" height="154" rx="7" fill="#0b101b" stroke="#38bdf8" stroke-width="2.5"/>
            <rect x="108" y="125" width="100" height="12" rx="2" fill="#1e293b"/>
            <rect x="108" y="141" width="100" height="14" rx="2" fill="#e2e8f0"/>
            <circle cx="116" cy="148" r="2.5" fill="#22c55e"/><circle cx="124" cy="148" r="2.5" fill="#ef4444"/>
            <rect x="108" y="159" width="100" height="10" rx="2" fill="#991b1b"/>
            <rect x="108" y="173" width="100" height="12" rx="2" fill="#cbd5e1"/>
            <rect x="108" y="189" width="100" height="10" rx="2" fill="#991b1b"/>
            <rect x="108" y="203" width="100" height="12" rx="2" fill="#cbd5e1"/>
            <rect x="108" y="219" width="100" height="20" rx="2" fill="#1e293b"/>
            <circle cx="152" cy="229" r="2.2" fill="#3b82f6"/><circle cx="164" cy="229" r="2.2" fill="#3b82f6"/>
            <text x="158" y="261" fill="#38bdf8" font-size="11" font-weight="800" text-anchor="middle">الراك الرئيسي 24U ↗</text>
          </g>
        </g>

        <!-- Incoming ISP Landlines -->
        <path d="M 16 185 L 96 185" stroke="#a855f7" stroke-width="4" stroke-dasharray="8 4"/>
        <circle cx="22" cy="185" r="7" fill="#a855f7"/>
        <rect x="28" y="302" width="218" height="28" rx="8" fill="rgba(126,34,206,0.28)" stroke="#a855f7"/>
        <text x="137" y="320" fill="#e9d5ff" font-size="11.5" font-weight="700" text-anchor="middle">خطوط الأرضي (VODA / Int)</text>

        <!-- Outgoing Backbone to Gate -->
        <path d="M 158 330 L 158 408" stroke="#38bdf8" stroke-width="4" stroke-dasharray="8 5"/>
        <polygon points="158,420 150,404 166,404" fill="#38bdf8"/>
        <text x="435" y="408" fill="#7dd3fc" font-size="12" font-weight="700" text-anchor="middle">كابل الربط الرئيسي ⟶ راك البوابة (غرفة الأمن) ⟶ الميزان ⟶ CS3</text>
      </svg>`;
    }

    // Cutaway Inside SL Server Room View (based on actual photos!)
    return `
      <svg viewBox="0 0 760 440" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="roomFloor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#17253f"/><stop offset="100%" stop-color="#0b1324"/>
          </linearGradient>
          <linearGradient id="svgRackBodyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#151d2e"/><stop offset="100%" stop-color="#070b14"/>
          </linearGradient>
        </defs>

        <!-- Isometric / Architectural Room Shell -->
        <polygon points="85,55 675,55 725,380 35,380" fill="url(#roomFloor)" stroke="#334155" stroke-width="2"/>
        <!-- Back Wall & Right Window (just like IMG_20261214_135826.jpg) -->
        <rect x="85" y="25" width="590" height="190" fill="#0f1b33" stroke="#334155" stroke-width="2"/>
        <!-- Side Window Frame on Right -->
        <rect x="545" y="45" width="110" height="90" rx="4" fill="rgba(56,189,248,0.12)" stroke="#475569" stroke-width="3"/>
        <line x1="600" y1="45" x2="600" y2="135" stroke="#475569" stroke-width="2"/>
        <text x="600" y="154" fill="#64748b" font-size="10" text-anchor="middle">نافذة الغرفة</text>

        <!-- Left Wall: Incoming ISP Landlines + Huawei VDSL Routers -->
        <rect x="108" y="75" width="136" height="98" rx="10" fill="#131e36" stroke="#a855f7" stroke-width="2"/>
        <text x="176" y="96" fill="#e9d5ff" font-size="11.5" font-weight="800" text-anchor="middle">مدخل خطوط الأرضي (ISP)</text>
        <rect x="122" y="106" width="108" height="24" rx="5" fill="#f8fafc" stroke="#94a3b8"/>
        <circle cx="132" cy="118" r="3" fill="#22c55e"/><circle cx="142" cy="118" r="3" fill="#22c55e"/>
        <text x="182" y="122" fill="#0f172a" font-size="10" font-weight="700" text-anchor="middle">Huawei VDSL #1</text>
        <rect x="122" y="136" width="108" height="24" rx="5" fill="#f8fafc" stroke="#94a3b8"/>
        <circle cx="132" cy="148" r="3" fill="#22c55e"/><circle cx="142" cy="148" r="3" fill="#22c55e"/>
        <text x="182" y="152" fill="#0f172a" font-size="10" font-weight="700" text-anchor="middle">Huawei VDSL #2</text>

        <!-- Cable from ISP Routers to Top of 24U Rack -->
        <path d="M 244 128 C 280 128, 285 95, 325 95" fill="none" stroke="#e2e8f0" stroke-width="3"/>
        <text x="278" y="88" fill="#cbd5e1" font-size="9.5" font-weight="700" text-anchor="middle">VODA / Int</text>

        <!-- PA Audio System 1240 (observed in photos) -->
        <rect x="108" y="232" width="138" height="68" rx="8" fill="#141b29" stroke="#475569" stroke-width="1.5"/>
        <text x="177" y="256" fill="#cbd5e1" font-size="11" font-weight="700" text-anchor="middle">1240 Music Distribution</text>
        <text x="177" y="274" fill="#64748b" font-size="10" text-anchor="middle">نظام الصوتيات بالمبنى</text>
        <circle cx="136" cy="288" r="4" fill="#334155"/><circle cx="156" cy="288" r="4" fill="#334155"/><circle cx="176" cy="288" r="4" fill="#334155"/><circle cx="196" cy="288" r="4" fill="#334155"/>

        <!-- CENTERPIECE: CLICKABLE 24U STANDING CORE RACK -->
        <g class="svg-clickable" onclick="App.openRack('hz1_core')">
          <!-- Top of Rack: HP EliteDesk PC + ISP Modem -->
          <rect x="330" y="64" width="130" height="24" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
          <circle cx="344" cy="76" r="3" fill="#3b82f6"/>
          <text x="402" y="80" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle">HP EliteDesk + Modem</text>

          <!-- Main 24U Steel Cabinet -->
          <rect x="305" y="90" width="180" height="270" rx="8" fill="url(#svgRackBodyGrad)" stroke="#38bdf8" stroke-width="3"/>
          <!-- Side rails -->
          <rect x="313" y="98" width="9" height="252" fill="#64748b"/>
          <rect x="468" y="98" width="9" height="252" fill="#64748b"/>

          <!-- Hardware Units Inside 24U Silhouette -->
          <rect x="324" y="102" width="142" height="14" rx="2" fill="#1e293b"/><text x="395" y="112" fill="#fde047" font-size="8.5" text-anchor="middle">U23 Legrand Fiber (24p LC)</text>
          <rect x="324" y="119" width="142" height="18" rx="2" fill="#e2e8f0"/><circle cx="332" cy="128" r="2.5" fill="#22c55e"/><circle cx="340" cy="128" r="2.5" fill="#ef4444"/><text x="400" y="131" fill="#0f172a" font-size="9" font-weight="800" text-anchor="middle">U22 FortiGate 120G</text>
          <rect x="324" y="140" width="142" height="12" rx="2" fill="#7f1d1d"/>
          <rect x="324" y="155" width="142" height="16" rx="2" fill="#cbd5e1"/><text x="395" y="166" fill="#0f172a" font-size="8.5" font-weight="700" text-anchor="middle">U19 Cisco 1300 (48p)</text>
          <rect x="324" y="174" width="142" height="12" rx="2" fill="#7f1d1d"/>
          <rect x="324" y="189" width="142" height="12" rx="2" fill="#7f1d1d"/>
          <rect x="324" y="204" width="142" height="16" rx="2" fill="#cbd5e1"/><text x="395" y="215" fill="#0f172a" font-size="8.5" font-weight="700" text-anchor="middle">U14 Cisco 1300 (48p)</text>
          <rect x="324" y="223" width="142" height="28" rx="2" fill="#1f242d" stroke="#334155"/><circle cx="385" cy="237" r="2.5" fill="#3b82f6"/><circle cx="395" cy="237" r="2.5" fill="#3b82f6"/><circle cx="405" cy="237" r="2.5" fill="#3b82f6"/><text x="395" y="248" fill="#94a3b8" font-size="8" text-anchor="middle">U11 Hikvision NVR (2U)</text>
          <rect x="324" y="254" width="142" height="12" rx="2" fill="#7f1d1d"/>
          <rect x="324" y="269" width="142" height="15" rx="2" fill="#cbd5e1"/><text x="395" y="279" fill="#0f172a" font-size="8.5" font-weight="700" text-anchor="middle">U7 Cisco 1300 (24p)</text>
          <rect x="324" y="287" width="142" height="12" rx="2" fill="#7f1d1d"/>
          <rect x="324" y="302" width="142" height="15" rx="2" fill="#cbd5e1"/><text x="395" y="312" fill="#0f172a" font-size="8.5" font-weight="700" text-anchor="middle">U4 Cisco 1300 (24p)</text>
          <rect x="324" y="320" width="142" height="30" rx="3" fill="#1e293b" stroke="#475569" stroke-dasharray="4 2"/><text x="395" y="338" fill="#94a3b8" font-size="8.5" text-anchor="middle">خراطيم فليكسبل سفلية (U3-U1)</text>

          <!-- CTA Pill on Rack -->
          <rect x="318" y="370" width="154" height="28" rx="14" fill="#0284c7" stroke="#7dd3fc"/>
          <text x="395" y="388" fill="#ffffff" font-size="11.5" font-weight="800" text-anchor="middle">🔍 افتح الراك التفاعلي 24U</text>
        </g>

        <!-- HP Monitor beside the rack (as seen in IMG_20261214_135826.jpg) -->
        <rect x="530" y="232" width="110" height="72" rx="6" fill="#0b101b" stroke="#475569" stroke-width="3"/>
        <rect x="538" y="240" width="94" height="54" rx="2" fill="#11223d"/>
        <text x="585" y="271" fill="#38bdf8" font-size="10" font-weight="700" text-anchor="middle">شاشة الإدارة HP</text>
        <rect x="576" y="304" width="18" height="16" fill="#334155"/>
        <rect x="556" y="318" width="58" height="6" rx="3" fill="#475569"/>

        <!-- Outgoing Trunk Conduit towards Port Gate -->
        <path d="M 485 338 L 690 338 L 690 405" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-dasharray="7 4"/>
        <polygon points="690,416 683,402 697,402" fill="#38bdf8"/>
        <text x="595" y="418" fill="#7dd3fc" font-size="11" font-weight="700" text-anchor="middle">خروج كابل الشبكة الرئيسي ⟶ راك البوابة (غرفة الأمن)</text>
      </svg>`;
  }

  // =========================================================================
  // SVG 2: COLD STORAGE BUILDING FLOOR PLAN (4 EQUAL CHAMBERS + CORRIDOR)
  // =========================================================================
  function buildColdStorageSVG(b) {
    const isCS2 = b.id === "cs2";
    const isCS3 = b.id === "cs3";
    const accent = b.accent || "#38bdf8";

    if (isCS2 && cs2FloorMode === "upper") {
      return `
      <svg viewBox="0 0 760 440" xmlns="http://www.w3.org/2000/svg">
        <rect x="55" y="45" width="650" height="340" rx="14" fill="#121836" stroke="#818cf8" stroke-width="3"/>
        <text x="380" y="78" fill="#ffffff" font-size="18" font-weight="800" text-anchor="middle">الدور العلوي — المقر الإداري لشركة Safety Link (مبنى CS2)</text>
        <text x="380" y="99" fill="#a5b4fc" font-size="12" text-anchor="middle">إدارة وتشغيل ميناء العامرية الجاف • التخليص الجمركي • منصة نافذة (Nafeza)</text>

        <!-- Admin Offices Layout -->
        <rect x="80" y="122" width="185" height="115" rx="8" fill="rgba(79,70,229,0.16)" stroke="#6366f1"/>
        <text x="172" y="185" fill="#c7d2fe" font-size="13" font-weight="700" text-anchor="middle">مكتب الإدارة العامة</text>

        <rect x="280" y="122" width="185" height="115" rx="8" fill="rgba(79,70,229,0.16)" stroke="#6366f1"/>
        <text x="372" y="185" fill="#c7d2fe" font-size="13" font-weight="700" text-anchor="middle">العمليات والتخليص الجمركي</text>

        <rect x="80" y="255" width="385" height="105" rx="8" fill="rgba(56,189,248,0.1)" stroke="#38bdf8" stroke-dasharray="6 4"/>
        <text x="272" y="312" fill="#7dd3fc" font-size="13" font-weight="700" text-anchor="middle">مكاتب الحسابات / خدمة العملاء / شاشات المتابعة</text>

        <!-- Incoming Vertical Riser from Ground Floor Lower Rack -->
        <path d="M 120 385 L 120 422 L 580 422 L 580 250" fill="none" stroke="#60a5fa" stroke-width="3.5" stroke-dasharray="7 4"/>
        <text x="350" y="414" fill="#93c5fd" font-size="11.5" font-weight="700" text-anchor="middle">كابلات صاعدة (Risers) من الراك السفلي 🔴 (Brocade ICX 6430-24)</text>

        <!-- BLUE CIRCLE UPPER RACK -->
        <g class="svg-clickable" onclick="App.openRack('cs2_upper')">
          <rect x="490" y="122" width="190" height="175" rx="12" fill="rgba(59,130,246,0.22)" stroke="#3b82f6" stroke-width="3"/>
          <circle cx="585" cy="162" r="24" fill="#2563eb" stroke="#bfdbfe" stroke-width="2.5"/>
          <text x="585" y="167" fill="#fff" font-size="16" font-weight="800" text-anchor="middle">🔵</text>
          <text x="585" y="208" fill="#ffffff" font-size="13.5" font-weight="800" text-anchor="middle">الراك العلوي (فوق البوفيه)</text>
          <text x="585" y="228" fill="#93c5fd" font-size="11" text-anchor="middle">Brocade ICX 6450-24 + PDU</text>
          <rect x="520" y="248" width="130" height="30" rx="15" fill="#2563eb"/>
          <text x="585" y="267" fill="#fff" font-size="11" font-weight="700" text-anchor="middle">فتح الراك الموثّق ←</text>
        </g>
      </svg>`;
    }

    // Standard Ground Floor Cold Storage View: 4 Equal Chambers (2 Right + 2 Left) + Front Corridor!
    const rackLeftId = b.rackIds && b.rackIds[0] ? b.rackIds[0] : null;
    const rackLeftTitle = isCS2 ? "الراك السفلي 🔴 (ظهر المبنى)" : isCS3 ? "راك التوزيع المركزي CS3" : `راك ${b.code} (CONTEG 9U)`;
    const rackLeftSub = isCS2 ? "Brocade 24p + فايبر OM3 + PoE+" : isCS3 ? "قيد الاستكشاف (مؤجل حالياً)" : b.id === "cs1" ? "Brocade C12 + Aruba + TP-Link" : "Brocade C12 (12/12) + M2000";

    return `
      <svg viewBox="0 0 760 470" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="csBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f213b"/><stop offset="100%" stop-color="#081224"/>
          </linearGradient>
        </defs>

        <!-- Outer Building Walls -->
        <rect x="44" y="34" width="672" height="402" rx="14" fill="url(#csBg)" stroke="${accent}" stroke-width="3"/>

        <!-- Back / Top Service Wall Band (Dedicated space for wall-mounted racks so zero overlap with chambers!) -->
        <text x="380" y="22" fill="#94a3b8" font-size="11.5" font-weight="700" text-anchor="middle">ظهر المبنى (جهة منطقة انتظار الثلاجات) — موقع تعليق الراكات</text>

        <!-- 4 EQUAL COLD STORAGE CHAMBERS (Exact 2x2 Quarters: 2 Left + 2 Right!) -->
        <!-- Chamber 1 (Top-Left) -->
        <rect x="64" y="134" width="308" height="108" rx="8" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="218" y="182" fill="#e0f2fe" font-size="15" font-weight="800" text-anchor="middle">عنبر 1 (شمال خلفي)</text>
        <text x="218" y="204" fill="#7dd3fc" font-size="11" text-anchor="middle">ربع المساحة • وحدة تبريد وتجميد</text>

        <!-- Chamber 3 (Top-Right) -->
        <rect x="388" y="134" width="308" height="108" rx="8" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="542" y="182" fill="#e0f2fe" font-size="15" font-weight="800" text-anchor="middle">عنبر 3 (يمين خلفي)</text>
        <text x="542" y="204" fill="#7dd3fc" font-size="11" text-anchor="middle">ربع المساحة • وحدة تبريد وتجميد</text>

        <!-- Chamber 2 (Bottom-Left) -->
        <rect x="64" y="254" width="308" height="108" rx="8" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="218" y="302" fill="#e0f2fe" font-size="15" font-weight="800" text-anchor="middle">عنبر 2 (شمال أمامي)</text>
        <text x="218" y="324" fill="#7dd3fc" font-size="11" text-anchor="middle">ربع المساحة • باب مباشر للطرقة</text>

        <!-- Chamber 4 (Bottom-Right) -->
        <rect x="388" y="254" width="308" height="108" rx="8" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="542" y="302" fill="#e0f2fe" font-size="15" font-weight="800" text-anchor="middle">عنبر 4 (يمين أمامي)</text>
        <text x="542" y="324" fill="#7dd3fc" font-size="11" text-anchor="middle">ربع المساحة • باب مباشر للطرقة</text>

        <!-- Central Thermal Insulation Divider Cross -->
        <line x1="380" y1="134" x2="380" y2="362" stroke="#0ea5e9" stroke-width="2" stroke-dasharray="5 3"/>
        <line x1="64" y1="248" x2="696" y2="248" stroke="#0ea5e9" stroke-width="2" stroke-dasharray="5 3"/>

        <!-- FRONT CORRIDOR (الطرقة الأمامية ببداية الثلاجة) -->
        <rect x="64" y="372" width="632" height="50" rx="8" fill="rgba(56,189,248,0.18)" stroke="#7dd3fc" stroke-width="2"/>
        <text x="380" y="402" fill="#ffffff" font-size="13.5" font-weight="800" text-anchor="middle">الطرقة الأمامية وممر الاستلام والتحميل (مدخل العنابر الأربعة: 2 يمين + 2 شمال)</text>

        <!-- Cold-Room Doors opening into Corridor -->
        <rect x="193" y="360" width="50" height="12" rx="3" fill="#0284c7"/>
        <rect x="517" y="360" width="50" height="12" rx="3" fill="#0284c7"/>

        <!-- INCOMING / OUTGOING BACKBONE CABLE -->
        ${isCS3 ? `
          <text x="380" y="458" fill="#fcd34d" font-size="12" font-weight="700" text-anchor="middle">⬇ وارد تحت الأرض من الميزان ⟶ يوزع إلى CS1 و CS2 و CS4 ⬇</text>
        ` : `
          <text x="380" y="458" fill="#67e8f9" font-size="11.5" font-weight="700" text-anchor="middle">⚡ تغذية الكابل الشبكي قادمة من مركز التوزيع في ثلاجة 3 (CS3)</text>
        `}

        <!-- PRIMARY WALL-MOUNTED RACK (Cleanly positioned in back service wall above Chambers) -->
        ${rackLeftId ? `
        <g class="svg-clickable" onclick="App.openRack('${rackLeftId}')">
          <rect x="${isCS3 ? 255 : 64}" y="48" width="234" height="72" rx="11" fill="rgba(11,19,36,0.96)" stroke="${isCS3 ? '#f59e0b' : '#ef4444'}" stroke-width="2.6"/>
          <circle cx="${isCS3 ? 280 : 89}" cy="84" r="15" fill="${isCS3 ? '#d97706' : '#dc2626'}" stroke="#fff" stroke-width="2"/>
          <text x="${isCS3 ? 280 : 89}" y="88" fill="#fff" font-size="10.5" font-weight="800" text-anchor="middle">9U</text>
          <text x="${isCS3 ? 392 : 201}" y="73" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle">${rackLeftTitle}</text>
          <text x="${isCS3 ? 392 : 201}" y="91" fill="#cbd5e1" font-size="9.8" text-anchor="middle">${rackLeftSub}</text>
          <text x="${isCS3 ? 392 : 201}" y="108" fill="#38bdf8" font-size="10" font-weight="700" text-anchor="middle">اضغط لفتح الراك التفاعلي ↗</text>
        </g>` : ""}

        <!-- CS2 SECOND RACK (BLUE CIRCLE — UPPER ADMIN FLOOR RISER) -->
        ${(isCS2 && cs2FloorMode === "both") ? `
          <path d="M 298 84 L 460 84" stroke="#60a5fa" stroke-width="3.2" stroke-dasharray="7 4"/>
          <text x="380" y="75" fill="#93c5fd" font-size="10.5" font-weight="800" text-anchor="middle">وصلة صاعدة للدور العلوي ⟶</text>
          <g class="svg-clickable" onclick="App.openRack('cs2_upper')">
            <rect x="462" y="48" width="234" height="72" rx="11" fill="rgba(11,19,36,0.96)" stroke="#3b82f6" stroke-width="2.6"/>
            <circle cx="487" cy="84" r="15" fill="#2563eb" stroke="#fff" stroke-width="2"/>
            <text x="487" y="88" fill="#fff" font-size="10" font-weight="800" text-anchor="middle">UP</text>
            <text x="599" y="73" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle">الراك العلوي 🔵 (فوق البوفيه)</text>
            <text x="599" y="91" fill="#bfdbfe" font-size="9.8" text-anchor="middle">Brocade 6450-24 + PDU • Safety Link</text>
            <text x="599" y="108" fill="#60a5fa" font-size="10" font-weight="700" text-anchor="middle">اضغط لفتح الراك الموثّق ↗</text>
          </g>
        ` : ""}
      </svg>`;
  }

  // =========================================================================
  // SVG 3: GATE & WEIGHBRIDGE UNDERGROUND TRANSIT SCHEMATIC
  // =========================================================================
  function buildTransitSVG(b) {
    return `
      <svg viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg">
        <!-- Step 1: HZ1 Source -->
        <g class="svg-clickable" onclick="App.openBuilding('hz1')">
          <rect x="40" y="60" width="165" height="90" rx="12" fill="#102542" stroke="#38bdf8" stroke-width="2.5"/>
          <text x="122" y="98" fill="#fff" font-size="14" font-weight="800" text-anchor="middle">HZ1 السيرفر روم</text>
          <text x="122" y="120" fill="#7dd3fc" font-size="11" text-anchor="middle">نقطة الانطلاق (24U Core)</text>
        </g>

        <path d="M 205 105 L 285 105" stroke="#38bdf8" stroke-width="4" stroke-dasharray="7 4"/>

        <!-- Step 2: Gate Security Room + Wall Rack -->
        <g class="svg-clickable" onclick="App.openRack('gate_rack')">
          <rect x="285" y="48" width="210" height="122" rx="12" fill="${b.id === 'gate' ? 'rgba(245,158,11,0.22)' : '#1a2234'}" stroke="#f59e0b" stroke-width="3"/>
          <text x="390" y="78" fill="#fef08a" font-size="15" font-weight="800" text-anchor="middle">البوابة الرئيسية (غرفة الأمن)</text>
          <rect x="315" y="94" width="150" height="58" rx="8" fill="#0b101b" stroke="#fbbf24" stroke-width="2"/>
          <text x="390" y="118" fill="#fff" font-size="11.5" font-weight="700" text-anchor="middle">راك 9U • Legrand Fiber + Cisco 1300</text>
          <text x="390" y="138" fill="#fcd34d" font-size="10.5" text-anchor="middle">موثّق من الصور — اضغط للفتح ↗</text>
        </g>

        <!-- Underground Trench Down to Weighbridge -->
        <path d="M 390 170 L 390 232" stroke="#f59e0b" stroke-width="4.5" stroke-dasharray="8 5"/>
        <text x="485" y="206" fill="#fcd34d" font-size="11.5" font-weight="700" text-anchor="middle">كابل مدفون تحت الأرض</text>

        <!-- Step 3: Electronic Weighbridge -->
        <rect x="275" y="232" width="230" height="84" rx="12" fill="${b.id === 'scale' ? 'rgba(20,184,166,0.25)' : '#122634'}" stroke="#14b8a6" stroke-width="3"/>
        <text x="390" y="268" fill="#5eead4" font-size="15" font-weight="800" text-anchor="middle">الميزان الإلكتروني (Weighbridge)</text>
        <text x="390" y="292" fill="#cbd5e1" font-size="11" text-anchor="middle">نقطة عبور وربط إلكتروني • مسار مدفون تحت الأرض</text>

        <!-- Underground Trunk Continuing to CS3 -->
        <path d="M 505 274 L 585 274" stroke="#f59e0b" stroke-width="4.5" stroke-dasharray="8 5"/>

        <!-- Step 4: CS3 Hub -->
        <g class="svg-clickable" onclick="App.openBuilding('cs3')">
          <rect x="585" y="226" width="145" height="96" rx="12" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
          <text x="657" y="264" fill="#fff" font-size="14" font-weight="800" text-anchor="middle">ثلاجة 3 (CS3)</text>
          <text x="657" y="286" fill="#94a3b8" font-size="10.5" text-anchor="middle">التوزيع إلى CS1/2/4</text>
        </g>
      </svg>`;
  }

  function buildSafetyLinkAdminCard() {
    const c = window.PORT_DATA.COMPANY_INFO;
    return `
      <div class="detail-card" style="background:linear-gradient(145deg,rgba(49,46,129,0.4),rgba(17,28,50,0.95));border-color:rgba(129,140,248,0.45);">
        <h3>🏛️ ${c.operatorAr}</h3>
        <p style="font-size:0.76rem;color:#cbd5e1;line-height:1.6;margin-bottom:10px;">${c.adminBuildingNote}</p>
        <div class="company-stats">
          <div class="cstat"><b>${c.area}</b><span>إجمالي مساحة الميناء الجاف</span></div>
          <div class="cstat"><b>25 عاماً</b><span>عقد الإدارة والتشغيل</span></div>
          <div class="cstat"><b>~10,000 طن</b><span>سعة مجمع الثلاجات (-23°م)</span></div>
          <div class="cstat"><b>+3,000 TEU</b><span>ساحة الحاويات (75,000 م²)</span></div>
        </div>
        <div style="margin-top:9px;font-size:0.72rem;color:#a5b4fc;line-height:1.55;">
          📍 <b>الموقع:</b> ${c.location} (${c.distances})<br>
          🔗 <b>الأنظمة الرقمية:</b> ${c.digitalSystems}<br>
          🏢 <b>المقر الرئيسي بالإسكندرية:</b> ${c.hqAddress}
        </div>
      </div>`;
  }

  return { render, setHz1Mode, setCs2Floor };
})();
