/* ==========================================================================
   Amreya Dry Port (Safety Link) — Interactive 2D/3D Network Topology Data
   Verified directly from site plans, rack photos, and field video
   ========================================================================== */

window.PORT_DATA = (function () {
  function makeRangePorts(unitId, count, fn) {
    const arr = [];
    for (let i = 1; i <= count; i++) {
      const d = (fn ? fn(i) : null) || {};
      arr.push({
        key: `${unitId}:P${i}`,
        label: String(i),
        isSfp: false,
        defaultCable: d.cable || "empty",
        defaultStatus: d.status || null,
        defaultLocation: d.location || "",
        defaultPeer: d.peer || "",
        defaultDeviceType: d.deviceType || "",
        defaultNotes: d.notes || ""
      });
    }
    return arr;
  }

  function makeSwitchPorts(unitId, rjCount, sfpCount, rjFn, sfpFn, sfpLabels) {
    const arr = [];
    for (let i = 1; i <= rjCount; i++) {
      const d = (rjFn ? rjFn(i) : null) || {};
      arr.push({
        key: `${unitId}:P${i}`,
        label: String(i),
        isSfp: false,
        poe: !!d.poe,
        ledActive: !!d.ledActive,
        defaultCable: d.cable || "empty",
        defaultStatus: d.status || null,
        defaultLocation: d.location || "",
        defaultPeer: d.peer || "",
        defaultDeviceType: d.deviceType || "",
        defaultNotes: d.notes || ""
      });
    }
    for (let s = 1; s <= sfpCount; s++) {
      const d = (sfpFn ? sfpFn(s) : null) || {};
      const lbl = (sfpLabels && sfpLabels[s - 1]) ? sfpLabels[s - 1] : `F${s}`;
      arr.push({
        key: `${unitId}:SFP${s}`,
        label: lbl,
        isSfp: true,
        isCopperUplink: !!d.isCopperUplink,
        ledActive: !!d.ledActive,
        defaultCable: d.cable || "empty",
        defaultStatus: d.status || null,
        defaultLocation: d.location || "",
        defaultPeer: d.peer || "",
        defaultDeviceType: d.deviceType || "",
        defaultNotes: d.notes || ""
      });
    }
    return arr;
  }

  function makeFortiGatePorts() {
    const list = [
      { id: "HA", label: "HA", cable: "empty" },
      { id: "MGMT", label: "MGMT", cable: "white", deviceType: "كمبيوتر / مكتب (PC)", location: "HP EliteDesk إدارة", notes: "كابل أبيض إلى جهاز الإدارة HP EliteDesk" }
    ];
    for (let i = 1; i <= 16; i++) {
      let cfg = { id: `P${i}`, label: String(i), cable: "empty" };
      if (i === 1) cfg = { id: "P1", label: "1", cable: "white", ledActive: true, deviceType: "خط إنترنت خارجي (ISP WAN)", location: "خط إنترنت VODA (العامرية)", notes: "ملصق VODA على الكابل الأبيض — لمبة خضراء فعالة" };
      if (i === 2) cfg = { id: "P2", label: "2", cable: "white", ledActive: true, deviceType: "خط إنترنت خارجي (ISP WAN)", location: "خط إنترنت Int / Injection", notes: "ملصق Int على الكابل الأبيض — لمبة خضراء فعالة" };
      if (i === 3) cfg = { id: "P3", label: "3", cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", location: "Uplink / ISP خط ثالث", notes: "كابل أبيض متصل — لمبة خضراء فعالة" };
      if (i === 15) cfg = { id: "P15", label: "15", cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", peer: "SW1-U19 / P43", notes: "كابل Uplink أبيض للسويتشات — لمبة خضراء" };
      if (i === 16) cfg = { id: "P16", label: "16", cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", peer: "SW2-U14 / P48", notes: "كابل Uplink أبيض للسويتشات — لمبة خضراء" };
      list.push(cfg);
    }
    for (let s = 17; s <= 24; s++) {
      list.push({ id: `SFP${s}`, label: `S${s}`, cable: "empty", isSfp: true });
    }
    return list.map(item => ({
      key: `FW-U22:${item.id}`,
      label: item.label,
      isSfp: !!item.isSfp,
      ledActive: !!item.ledActive,
      defaultCable: item.cable,
      defaultLocation: item.location || "",
      defaultDeviceType: item.deviceType || "",
      defaultNotes: item.notes || "",
      defaultPeer: item.peer || ""
    }));
  }

  // =========================================================================
  // COMPANY & PORT METADATA (Safety Link & Amreya Dry Port)
  // =========================================================================
  const COMPANY_INFO = {
    operatorEn: "Safety Link for Shipping & Trade",
    operatorAr: "شركة سيفتي لينك للشحن والتجارة (Safety Link)",
    portNameAr: "ميناء العامرية الجاف — الإسكندرية",
    portNameEn: "Amreya Dry Port (ADP)",
    concession: "عقد إدارة وتشغيل لمدة 25 عاماً",
    owner: "جهاز مشروعات الخدمة الوطنية (الشركة الوطنية للتبريد والتوريدات)",
    area: "146,000 م² (~34.82 فدان)",
    location: "طريق القاهرة – الإسكندرية الصحراوي (منطقة العامرية)",
    distances: "22 كم من ميناء الإسكندرية • 18 كم من ميناء الدخيلة • 16 كم من مطار برج العرب",
    containerYard: "75,000 م² (سعة +3,000 حاوية TEU/FEU — بلاطة خرسانية 32 سم)",
    coldStorage: "4 مجمعات ثلاجات بسعة ~10,000 طن (تبريد وتجميد حتى -23°م — 4 عنابر بكل ثلاجة)",
    reeferPlugs: "+800 مخرج حاوية مبردة (Reefer) مع فحص PTI",
    digitalSystems: "ربط إلكتروني كامل بمنصة نافذة (Nafeza) للتخليص الجمركي والموازين الإلكترونية",
    hqAddress: "9 عمارات الشرطة، الدور الثامن، محطة مصر، الإسكندرية (+20 3 4958674)",
    adminBuildingNote: "مبنى ثلاجة 2 (CS2) يضم المقر الإداري التشغيلي لشركة Safety Link داخل الميناء الجاف ويحتوي على راكين شبكة (سفلي في ظهر المبنى وعلوي بمكاتب الإدارة)."
  };

  // =========================================================================
  // BUILDINGS & NODES (Coordinates in Port World Space: X: 0..1000, Z: 0..760)
  // =========================================================================
  const BUILDINGS = [
    {
      id: "hz1",
      code: "HZ1",
      nameAr: "المبنى اللوجيستي — السيرفر روم",
      nameEn: "Logistics Building & SL Server Room",
      category: "core",
      status: "mapped",
      statusAr: "موثّق بالكامل (24U Core)",
      x: 110, z: 72, w: 230, d: 86, h: 42,
      color: "#0ea5e9",
      accent: "#38bdf8",
      rackIds: ["hz1_core"],
      serverRoomBox: { rx: 0, rz: 0, rw: 66, rd: 56 }, // Top-left red box in user's site plan
      summary: "نقطة البداية الرئيسية لشبكة الميناء الجاف (خارج البوابة). يستقبل خطوط الإنترنت الأرضية (VODA / Int) عبر راوترات Huawei VDSL ويديرها عبر FortiGate 120G و4 سويتشات Cisco Catalyst 1300 داخل راك 24U رئيسي.",
      highlights: [
        "موقع السيرفر روم: الركن الشمالي الغربي من المبنى اللوجيستي HZ1 (المربع الأحمر)",
        "بداية دخول خطوط الإنترنت الأرضي: VODA + Int + خط ثالث على FortiGate 120G",
        "إجمالي نقاط الباتش بانل: 144 بورت نحاس (111 موصل) + 24 بورت فايبر Legrand",
        "يخرج منه كابل الربط الرئيسي المتجه إلى راك غرفة الأمن بالبوابة"
      ],
      hasRoomView: true
    },
    {
      id: "gate",
      code: "GATE",
      nameAr: "البوابة الرئيسية — غرفة الأمن",
      nameEn: "Main Port Gate & Security Room",
      category: "transit",
      status: "mapped",
      statusAr: "موثّق من الصور (9U Fiber)",
      x: 222, z: 186, w: 86, d: 44, h: 24,
      color: "#f59e0b",
      accent: "#fbbf24",
      rackIds: ["gate_rack"],
      booths: [{ rx: 8, rz: 24, rw: 16, rd: 14 }, { rx: 62, rz: 24, rw: 16, rd: 14 }],
      summary: "بوابة الدخول والخروج الرئيسية للميناء الجاف. تضم راك حائطي 9U بغرفة الأمن يحتوي على باتش بانل فايبر Legrand 24p وباتش بانل Schneider Actassi 24p وسويتش Cisco Catalyst 1300 (24p + 4× SFP) بوصلتي فايبر Single-Mode صفراوين نشطتين (من HZ1 وإلى الميزان/CS3).",
      highlights: [
        "راك حائطي 9U بمروحة سقفية داخل غرفة الأمن بالبوابة الرئيسية",
        "سويتش Cisco Catalyst 1300 (24p + 4× SFP): وصلتا فايبر Single-Mode نشطتان على SFP1 و SFP3 (لمبات خضراء)",
        "باتش بانل فايبر Legrand (24p Duplex LC) + باتش بانل نحاس Schneider Electric Actassi (6 بورتات موصلة)",
        "ملاحظة ميدانية: وجود زوج فايبر LC أصفر متدلي غير موصل أمام SFP1 يحتاج مراجعة"
      ],
      hasRoomView: true
    },
    {
      id: "scale",
      code: "SCALE",
      nameAr: "الميزان الإلكتروني",
      nameEn: "Electronic Weighbridge",
      category: "transit",
      status: "transit",
      statusAr: "نقطة عبور تحت الأرض",
      x: 152, z: 236, w: 74, d: 34, h: 16,
      color: "#14b8a6",
      accent: "#2dd4bf",
      rackIds: [],
      summary: "محطة الميزان الإلكتروني للشاحنات عند مدخل الميناء. يمر عبرها الكابل الأرضي القادم من راك البوابة، وتستكمل المسار المدفون تحت الأرض مباشرة نحو راك التوزيع الرئيسي في ثلاجة 3 (CS3).",
      highlights: [
        "مسار كابلات مدفون تحت الأرض (Underground Conduit) من البوابة",
        "ربط بيانات الميزان بالشبكة ومنصة التخليص",
        "يمتد منه الكابل الرئيسي تحت الأرض مباشرة إلى مبنى ثلاجة 3 (CS3)"
      ],
      hasRoomView: true
    },
    {
      id: "cs1",
      code: "CS1",
      nameAr: "مبنى ثلاجة 1",
      nameEn: "Cold Storage Building 1",
      category: "cold_storage",
      status: "mapped",
      statusAr: "موثّق من الصور (9U)",
      x: 242, z: 320, w: 126, d: 96, h: 36,
      color: "#0284c7",
      accent: "#38bdf8",
      rackIds: ["cs1_rack"],
      rackMarkers: [
        { rackId: "cs1_rack", rx: 14, rz: 14, color: "#ef4444", floor: "أرضي", label: "راك CS1" }
      ],
      summary: "مخزن تبريد مقسم لطرقة أمامية و4 عنابر متساوية (عنبرين يمين وعنبرين شمال). يحتوي على راك حائطي CONTEG 9U في الركن الخلفي الأيسر (الدائرة الحمراء) يضم Brocade ICX 6430-C12 وسويتش Aruba 1930 احتياطي وسويتش TP-Link LS1005.",
      highlights: [
        "التقسيم الداخلي: طرقة أمامية + 4 عنابر متساوية (2 يمين + 2 شمال)",
        "يستقبل التغذية القادمة من مركز التوزيع في ثلاجة 3 (CS3)",
        "تنبيه فني: وجود سويتش TP-Link LS1005 بسرعة 10/100Mbps يحد سرعة الوصلة إلى 100Mbps",
        "سويتش Aruba Instant On 1930 PoE مثبت بالراك ولكنه فارغ وغير مستخدم حالياً"
      ],
      hasRoomView: true
    },
    {
      id: "cs2",
      code: "CS2",
      nameAr: "مبنى ثلاجة 2 — الإدارة (Safety Link)",
      nameEn: "Cold Storage 2 & Safety Link Admin HQ",
      category: "admin_cs",
      status: "mapped",
      statusAr: "مقر الإدارة • راكين (سفلي + علوي)",
      x: 382, z: 320, w: 126, d: 96, h: 52, // Taller 2-story building!
      floors: 2,
      color: "#6366f1",
      accent: "#818cf8",
      rackIds: ["cs2_lower", "cs2_upper"],
      rackMarkers: [
        { rackId: "cs2_lower", rx: 14, rz: 14, color: "#ef4444", floor: "أرضي (ظهر المبنى)", label: "الراك السفلي 🔴" },
        { rackId: "cs2_upper", rx: 102, rz: 14, color: "#3b82f6", floor: "علوي (البوفيه — الإدارة)", label: "الراك العلوي 🔵 (البوفيه)" }
      ],
      summary: "المبنى الأهم داخل الميناء: يضم 4 عنابر تبريد بالدور الأرضي والمقر الإداري التشغيلي لشركة Safety Link بالدور العلوي. يحتوي على راكين موثّقين بالصور: الراك السفلي في ظهر المبنى (دائرة حمراء — Brocade 6430-24 + فايبر OM3 + Microsemi PoE+) والراك العلوي فوق البوفيه بالدور الإداري (دائرة زرقاء — Brocade ICX 6450-24 + PDU علوي).",
      highlights: [
        "المقر الإداري لشركة Safety Link (مشغّل ميناء العامرية الجاف)",
        "الراك السفلي (🔴): CONTEG 9U به Brocade ICX 6430-24 ووصلة فايبر OM3 فعالة على F2 وحاقن Microsemi PoE+",
        "الراك العلوي — فوق البوفيه (🔵): سويتش Brocade ICX 6450-24 (24p + 4× SFP/SFP+) متصل بـ 21 كابل مباشر مرقّم بأصفر + PDU علوي 6 مخارج",
        "التقسيم الأرضي: طرقة أمامية + 4 عنابر تبريد متساوية (2 يمين + 2 شمال)"
      ],
      hasRoomView: true
    },
    {
      id: "cs3",
      code: "CS3",
      nameAr: "مبنى ثلاجة 3 — نقطة التوزيع الرئيسية",
      nameEn: "Cold Storage 3 (Distribution Hub)",
      category: "hub_pending",
      status: "skipped",
      statusAr: "نقطة توزيع • لم يُدخل بعد",
      x: 522, z: 320, w: 126, d: 96, h: 36,
      color: "#64748b",
      accent: "#94a3b8",
      rackIds: ["cs3_rack"],
      rackMarkers: [
        { rackId: "cs3_rack", rx: 63, rz: 14, color: "#f59e0b", floor: "أرضي (قيد الاستكشاف)", label: "راك التوزيع CS3" }
      ],
      summary: "عقدة التوزيع المركزية للثلاجات: يستقبل الخط الرئيسي المدفون تحت الأرض القادم من الميزان، ويوزع التوصيلات منه إلى راكات ثلاجة 1 و2 و4. لم يتم الدخول وتصوير الراك الداخلي حتى الآن (مؤجل للمرحلة القادمة).",
      highlights: [
        "التقسيم الداخلي: طرقة أمامية + 4 عنابر تبريد متساوية (2 يمين + 2 شمال)",
        "يستقبل الكابل الرئيسي المدفون تحت الأرض القادم من الميزان",
        "يوزع الخطوط الفرعية إلى كل من: ثلاجة 1 (CS1) وثلاجة 2 (CS2) وثلاجة 4 (CS4)",
        "الحالة: قيد الاستكشاف — جاهز لإضافة تفاصيل الراك فور الدخول والتصوير"
      ],
      hasRoomView: true
    },
    {
      id: "cs4",
      code: "CS4",
      nameAr: "مبنى ثلاجة 4",
      nameEn: "Cold Storage Building 4",
      category: "cold_storage",
      status: "mapped",
      statusAr: "موثّق من الصور والفيديو (9U)",
      x: 662, z: 320, w: 126, d: 96, h: 36,
      color: "#0284c7",
      accent: "#38bdf8",
      rackIds: ["cs4_rack"],
      rackMarkers: [
        { rackId: "cs4_rack", rx: 14, rz: 14, color: "#ef4444", floor: "أرضي", label: "راك CS4" }
      ],
      summary: "مخزن تبريد مقسم لطرقة أمامية و4 عنابر متساوية (عنبرين يمين وعنبرين شمال). يحتوي على راك CONTEG 9U في الركن الخلفي الأيسر (الدائرة الحمراء) يضم Brocade ICX 6430-C12 ممتلئ بالكامل (6 أبيض علوي + 6 أزرق سفلي) وباتش بانل CommScope M2000.",
      highlights: [
        "التقسيم الداخلي: طرقة أمامية + 4 عنابر متساوية (2 يمين + 2 شمال)",
        "سويتش Brocade ICX 6430-C12: الصف العلوي كابلات بيضاء (Port 1 لمبة خضراء)، والصف السفلي كابلات زرقاء (Port 10 لمبة خضراء)",
        "ملاحظة ميدانية: تم رصد 4 كابلات بيضاء مفصولة ومتدلية أمام السويتش تحتاج مراجعة وتنظيم",
        "مدخل ماسورة الكابلات الصاعدة من الحائط الخلفي معزول بالفوم خلف الراك"
      ],
      hasRoomView: true
    }
  ];

  // Context zones (subtle background so the user recognizes the exact port map without clutter)
  const CONTEXT_ZONES = [
    { id: "truck_ext", type: "parking", label: "منطقة انتظار الشاحنات (خارج الميناء)", x: 360, z: 72, w: 320, d: 76, slots: 12 },
    { id: "truck_reefer", type: "parking", label: "منطقة انتظار الثلاجات (12 شاحنة)", x: 344, z: 204, w: 360, d: 76, slots: 12 },
    { id: "r1", type: "yard", label: "R1 — حاويات مبردة (Reefer)", x: 266, z: 452, w: 320, d: 34, cols: 24 },
    { id: "r2", type: "yard", label: "R2 — حاويات مبردة (Reefer)", x: 266, z: 504, w: 320, d: 34, cols: 24 },
    { id: "r3", type: "yard", label: "R3 — حاويات مبردة (Reefer)", x: 274, z: 556, w: 320, d: 34, cols: 24 },
    { id: "f1", type: "yard", label: "F1 — ساحة الحاويات الجافة", x: 282, z: 626, w: 316, d: 32, cols: 22 },
    { id: "f2", type: "yard", label: "F2 — ساحة الحاويات الجافة", x: 282, z: 672, w: 316, d: 32, cols: 22 },
    { id: "f3", type: "yard", label: "F3 — ساحة الحاويات الرئيسية", x: 246, z: 718, w: 496, d: 32, cols: 36 },
    { id: "car_yard", type: "zone", label: "ساحة تخزين السيارات", x: 822, z: 268, w: 58, d: 162 },
    { id: "gw1", type: "warehouse", label: "GW1", sub: "مخزن جاف 1", x: 822, z: 444, w: 58, d: 112 },
    { id: "gw2", type: "warehouse", label: "GW2", sub: "مخزن جاف 2", x: 822, z: 568, w: 58, d: 112 }
  ];

  // =========================================================================
  // NETWORK LINKS / BACKBONE TOPOLOGY PATHS
  // =========================================================================
  const LINKS = [
    {
      id: "link_isp_hz1",
      from: "isp",
      to: "hz1",
      label: "خطوط الإنترنت الأرضية (VODA / Int)",
      medium: "isp",
      underground: false,
      color: "#a855f7",
      points: [[44, 96], [116, 96]]
    },
    {
      id: "link_hz1_gate",
      from: "hz1",
      to: "gate",
      label: "وصلة فايبر Single-Mode: السيرفر روم HZ1 ⟶ راك غرفة الأمن بالبوابة (Cisco 1300 SFP1)",
      medium: "backbone",
      underground: false,
      color: "#38bdf8",
      points: [[142, 128], [142, 174], [250, 174], [250, 198]]
    },
    {
      id: "link_gate_scale",
      from: "gate",
      to: "scale",
      label: "فايبر/كابل مدفون تحت الأرض: راك البوابة (Cisco 1300 SFP3) ⟶ الميزان الإلكتروني",
      medium: "underground",
      underground: true,
      color: "#f59e0b",
      points: [[232, 212], [190, 212], [190, 236]]
    },
    {
      id: "link_scale_cs3",
      from: "scale",
      to: "cs3",
      label: "كابل رئيسي تحت الأرض: الميزان ⟶ مركز التوزيع بثلاجة 3 (CS3)",
      medium: "underground",
      underground: true,
      color: "#f59e0b",
      points: [[190, 270], [190, 296], [585, 296], [585, 334]]
    },
    {
      id: "link_cs3_cs1",
      from: "cs3",
      to: "cs1",
      label: "تفريعة توزيع: ثلاجة 3 (CS3) ⟶ راك ثلاجة 1 (CS1)",
      medium: "distribution",
      underground: true,
      color: "#22d3ee",
      points: [[578, 332], [578, 306], [256, 306], [256, 334]]
    },
    {
      id: "link_cs3_cs2",
      from: "cs3",
      to: "cs2",
      label: "تفريعة فايبر/توزيع: ثلاجة 3 (CS3) ⟶ الراك السفلي بثلاجة 2 (CS2)",
      medium: "fiber",
      underground: true,
      color: "#06b6d4",
      points: [[582, 332], [582, 311], [396, 311], [396, 334]]
    },
    {
      id: "link_cs2_up",
      from: "cs2_lower",
      to: "cs2_upper",
      label: "وصلة صاعدة داخل ثلاجة 2: الراك السفلي 🔴 ⟶ الراك العلوي 🔵 (الإدارة)",
      medium: "riser",
      underground: false,
      color: "#60a5fa",
      points: [[396, 334], [484, 334]]
    },
    {
      id: "link_cs3_cs4",
      from: "cs3",
      to: "cs4",
      label: "تفريعة توزيع: ثلاجة 3 (CS3) ⟶ راك ثلاجة 4 (CS4)",
      medium: "distribution",
      underground: true,
      color: "#22d3ee",
      points: [[592, 332], [592, 308], [676, 308], [676, 334]]
    }
  ];

  // =========================================================================
  // ALL INTERACTIVE RACKS BLUEPRINTS
  // =========================================================================
  const RACKS = {
    hz1_core: {
      id: "hz1_core",
      buildingId: "hz1",
      nameAr: "الراك الرئيسي (24U Core Rack) — السيرفر روم HZ1",
      nameEn: "HZ1 Main 24U Standing Core Rack",
      cabinetType: "24U Floor-Standing Steel Cabinet (19\")",
      badgeColor: "#ef4444",
      status: "verified",
      statusAr: "موثّق بالكامل • 24U",
      subtitle: "FortiGate 120G • 4× Cisco Catalyst 1300 • 6× Patch Panels (144p) • Legrand Fiber • Hikvision NVR",
      topOfRack: [
        { icon: "📡", title: "راوترات Huawei VDSL (خطوط الأرضي)", detail: "ملصقات: VODA + Int (بيانات وإنترنت العامرية) — كابلات بيضاء نازلة إلى FortiGate 120G", led: "green" },
        { icon: "🖥️", title: "HP EliteDesk PC + شاشة HP", detail: "جهاز الإدارة المحلية متصل بكابل أبيض بمنفذ MGMT في الفايروول", led: "blue" },
        { icon: "🔊", title: "نظام الصوتيات (1240 Music Distribution)", detail: "مثبت بجوار الراك داخل غرفة السيرفر روم", led: "amber" }
      ],
      notes: [
        { type: "warn", title: "تنبيه باور FortiGate 120G", text: "لمبة STATUS خضراء وسليمة، لكن لمبة POWER مضيئة بالأحمر (يعني مزود طاقة واحد فقط موصّل — يُوصى بتوصيل الباور الاحتياطي الثاني بمصدر UPS)." },
        { type: "info", title: "سعة السويتشات الفعلية (Cisco Catalyst 1300)", text: "SW1-U19 و SW2-U14: موديل 48 بورت + 4 SFP | SW3-U7 و SW4-U4: موديل 24 بورت + 4 SFP." },
        { type: "info", title: "ربط الفايبر السفلي (SW3 ↔ SW4)", text: "كابل فايبر أصفر Single-Mode يخرج من SW3-U7 (SFP1) ويمر عبر الفتحة الفارغة (22–24) في PP6-U6 ليدخل في SW4-U4 (SFP1)." },
        { type: "info", title: "ترانسيفر Brocade 1GE SX SFP", text: "تم رصد موديول Finisar/Brocade 33210-100 (1GE SX SFP — 850nm Multi-Mode) ضمن متعلقات السيرفر روم." }
      ],
      photos: [
        { title: "منظر كامل للراك الرئيسي 24U", path: "المبنى اللوجيستي-HZ1/SL Server Room/WhatsApp Image 2026-12-12 at 11.15.46 AM.jpeg" },
        { title: "الجزء العلوي: Legrand Fiber + FortiGate 120G + SW1", path: "المبنى اللوجيستي-HZ1/SL Server Room/WhatsApp Image 2026-12-12 at 11.15.47 AM.jpeg" },
        { title: "الجزء الأوسط: SW2 + Hikvision NVR + PP5", path: "المبنى اللوجيستي-HZ1/SL Server Room/WhatsApp Image 2026-12-12 at 11.15.48 AM.jpeg" },
        { title: "توصيلات FortiGate 120G وملصقات VODA / Int", path: "المبنى اللوجيستي-HZ1/SL Server Room/IMG_20261214_135006.jpg" },
        { title: "راوتر الإنترنت الأرضي Huawei VDSL (العامرية)", path: "المبنى اللوجيستي-HZ1/SL Server Room/IMG_20261214_134146.jpg" },
        { title: "الجانب الخلفي للراك وشاشة HP", path: "assets/photos/hz1_rear_monitor.jpg" }
      ],
      units: [
        { u: "U24", id: "PASS-U24", type: "pass", name: "مساحة تمرير كابلات علوية (Top Cable Pass-through)", span: 1 },
        {
          u: "U23", id: "FPP-U23", type: "fiber", name: "باتش بانل فايبر Legrand (24 Port Duplex LC)", span: 1,
          ports: makeRangePorts("FPP-U23", 24, p => ({
            cable: (p <= 2) ? "yellow" : "empty",
            deviceType: (p <= 2) ? "فايبر رئيسي (Fiber Uplink)" : "",
            notes: (p <= 2) ? "كابل فايبر أصفر متصل (Single-Mode LC)" : ""
          }))
        },
        {
          u: "U22", id: "FW-U22", type: "fortigate", name: "فايروول FortiGate 120G (الكور الرئيسي)", span: 1,
          ports: makeFortiGatePorts()
        },
        {
          u: "U21", id: "PP1-U21", type: "pp", name: "باتش بانل نحاس 1 (24 Port)", span: 1,
          ports: makeRangePorts("PP1-U21", 24, () => ({ cable: "red", peer: "SW1-U19" }))
        },
        { u: "U20", id: "CM-U20", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U19", id: "SW1-U19", type: "switch", brand: "cisco", modelPorts: 48, name: "سويتش Cisco Catalyst 1300 (48 Port + 4 SFP)", span: 1,
          ports: makeSwitchPorts("SW1-U19", 48, 4, p => {
            if (p <= 38) return { cable: "red" };
            if (p === 43) return { cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", peer: "FW-U22 / P15", notes: "كابل Uplink أبيض قادم من FortiGate" };
            if (p === 47) return { cable: "white", deviceType: "سويتش / Uplink / فايروول", notes: "كابل Uplink أبيض نازل" };
            return { cable: "empty" };
          }, s => (s === 3 ? { cable: "yellow", ledActive: true, deviceType: "فايبر رئيسي (Fiber Uplink)", notes: "كابل فايبر أصفر متصل (لمبة خضراء)" } : { cable: "empty" }))
        },
        { u: "U18", id: "CM-U18", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U17", id: "PP2-U17", type: "pp", name: "باتش بانل نحاس 2 (24 Port)", span: 1,
          ports: makeRangePorts("PP2-U17", 24, p => ({ cable: (p <= 13) ? "red" : "empty", peer: (p <= 13) ? "SW1-U19" : "" }))
        },
        {
          u: "U16", id: "PP3-U16", type: "pp", name: "باتش بانل نحاس 3 (24 Port)", span: 1,
          ports: makeRangePorts("PP3-U16", 24, () => ({ cable: "red", peer: "SW2-U14" }))
        },
        { u: "U15", id: "CM-U15", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U14", id: "SW2-U14", type: "switch", brand: "cisco", modelPorts: 48, name: "سويتش Cisco Catalyst 1300 (48 Port + 4 SFP)", span: 1,
          ports: makeSwitchPorts("SW2-U14", 48, 4, p => {
            if (p <= 30 || p === 47) return { cable: "red" };
            if (p === 48) return { cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", peer: "FW-U22 / P16", notes: "كابل Uplink أبيض" };
            return { cable: "empty" };
          }, () => ({ cable: "empty" }))
        },
        { u: "U13", id: "CM-U13", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U12", id: "PP4-U12", type: "pp", name: "باتش بانل نحاس 4 (24 Port)", span: 1,
          ports: makeRangePorts("PP4-U12", 24, p => ({ cable: (p <= 6) ? "red" : "empty", peer: (p <= 6) ? "SW2-U14" : "" }))
        },
        {
          u: "U11–U10", id: "NVR-U11", type: "nvr", name: "جهاز تسجيل كاميرات Hikvision NVR (ارتفاع 2U)", span: 2,
          meta: "لمبات POWER / HDD / Tx-Rx زرقاء (يعمل بحالة طبيعية)"
        },
        {
          u: "U9", id: "PP5-U9", type: "pp", name: "باتش بانل نحاس 5 (24 Port)", span: 1,
          ports: makeRangePorts("PP5-U9", 24, p => ({ cable: (p === 17) ? "empty" : "red", peer: (p === 17) ? "" : "SW3-U7" }))
        },
        { u: "U8", id: "CM-U8", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U7", id: "SW3-U7", type: "switch", brand: "cisco", modelPorts: 24, name: "سويتش Cisco Catalyst 1300 (24 Port + 4 SFP)", span: 1,
          ports: makeSwitchPorts("SW3-U7", 24, 4, p => {
            if (p <= 23) return { cable: "red" };
            return { cable: "white", deviceType: "سويتش / Uplink / فايروول", notes: "كابل Uplink أبيض" };
          }, s => {
            if (s === 1) return { cable: "yellow", deviceType: "فايبر رئيسي (Fiber Uplink)", peer: "SW4-U4 / SFP1", notes: "وصلة فايبر صفراء مباشرة إلى SW4-U4" };
            if (s === 4) return { cable: "yellow", deviceType: "فايبر رئيسي (Fiber Uplink)", notes: "كابل فايبر أصفر صاعد للأعلى" };
            return { cable: "empty" };
          })
        },
        {
          u: "U6", id: "PP6-U6", type: "pp", name: "باتش بانل نحاس 6 (24 Port)", span: 1,
          ports: makeRangePorts("PP6-U6", 24, p => {
            if (p <= 21) return { cable: "red", peer: "SW4-U4" };
            return { cable: "empty", notes: (p >= 23) ? "فتحة فارغة يمر من أمامها كابل الفايبر الأصفر بين SW3 و SW4" : "" };
          })
        },
        { u: "U5", id: "CM-U5", type: "cm", name: "منظم كابلات أفقي — Premium Line", span: 1 },
        {
          u: "U4", id: "SW4-U4", type: "switch", brand: "cisco", modelPorts: 24, name: "سويتش Cisco Catalyst 1300 (24 Port + 4 SFP)", span: 1,
          ports: makeSwitchPorts("SW4-U4", 24, 4, p => {
            if (p <= 21) return { cable: "red" };
            return { cable: "empty" };
          }, s => {
            if (s === 1) return { cable: "yellow", deviceType: "فايبر رئيسي (Fiber Uplink)", peer: "SW3-U7 / SFP1", notes: "وصلة فايبر صفراء قادمة من SW3-U7" };
            return { cable: "empty" };
          })
        },
        { u: "U3–U1", id: "ENTRY-BOT", type: "entry", name: "خراطيم فليكسبل رمادية سفلية لدخول كابلات المبنى اللوجيستي", span: 3 }
      ]
    },

    // =========================================================================
    // RACK CS1 — Cold Storage 1 (CONTEG 9U Wall-Mounted)
    // =========================================================================
    cs1_rack: {
      id: "cs1_rack",
      buildingId: "cs1",
      nameAr: "راك مبنى ثلاجة 1 (CONTEG 9U Wall-Mounted)",
      nameEn: "CS1 Wall-Mounted 9U Distribution Rack",
      cabinetType: "CONTEG 9U Wall-Mounted Glass-Door Cabinet",
      badgeColor: "#ef4444",
      status: "verified",
      statusAr: "موثّق من الصور • 9U",
      subtitle: "CONTEG 3-Fan • Aruba Instant On 1930 (Spare) • CommScope M2000 • Brocade ICX 6430-C12 • TP-Link LS1005 • CONTEG PDU",
      topOfRack: [],
      notes: [
        { type: "warn", title: "عنق زجاجة (100Mbps Bottleneck) — TP-Link LS1005", text: "تم رصد سويتش مكتبي TP-Link LiteWave LS1005 (10/100Mbps فقط — SN: 22041E6008870) يستقبل كابل Uplink أبيض (ملصق 40/17 AC) على Port 1 ويوزع 4 كابلات زرقاء منها كابلان إلى سويتش Brocade الجيجابت! يُنصح بالاستغناء عنه وتوصيل الـ Uplink مباشرة على Brocade أو Aruba." },
        { type: "info", title: "سويتش HPE Aruba Instant On 1930 8G PoE+ (U8)", text: "مثبت بالراك (8 بورت PoE + 2 SFP) لكنه مطفأ وجميع بورتاته فارغة حالياً (جاهز للاستغلال كـ PoE أو بديل احتياطي)." },
        { type: "info", title: "تطابق الباتش بانل مع Brocade ICX 6430-C12", text: "جميع الكابلات البيضاء الـ 8 الخارجة من CommScope M2000 (بورتات 1–7 وبورت 23) متصلة مباشرة في بورتات 5–12 بسويتش Brocade." }
      ],
      photos: [
        { title: "منظر كامل لراك ثلاجة 1 (CONTEG 9U)", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 1.59.42 PM.jpeg" },
        { title: "الراك مع الباب الزجاجي والخرطوم السفلي", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 1.59.42 PM (1).jpeg" },
        { title: "الجزء العلوي: مراوح CONTEG + Aruba 1930 + CommScope M2000", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 2.02.46 PM.jpeg" },
        { title: "سويتش Brocade ICX 6430-C12 وتوزيع الكابلات", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 2.03.10 PM.jpeg" },
        { title: "سويتش TP-Link LS1005 (10/100Mbps) والرقم التسلسلي", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 2.09.55 PM.jpeg" },
        { title: "لمبات التشغيل على TP-Link LS1005 (Port 1 نشط)", path: "راك ثلاجه 1/WhatsApp Image 2026-12-24 at 2.09.56 PM.jpeg" }
      ],
      units: [
        { u: "U9", id: "CS1-FAN", type: "fan", name: "وحدة تهوية 3 مراوح — CONTEG (مفتاح طاقة أحمر)", span: 1, fanOn: false },
        {
          u: "U8", id: "CS1-ARUBA", type: "switch", brand: "aruba", modelPorts: 8, name: "سويتش HPE Aruba Instant On 1930 (8p PoE+ / 2 SFP) — غير مستخدم", span: 1,
          ports: makeSwitchPorts("CS1-ARUBA", 8, 2, () => ({ cable: "empty", notes: "فارغ حالياً (السويتش مطفأ/احتياطي)" }), () => ({ cable: "empty" }), ["SFP9", "SFP10"])
        },
        {
          u: "U7", id: "CS1-PP1", type: "pp_m2000", name: "باتش بانل CommScope M2000 (24 Port — 2×12)", span: 1,
          ports: makeRangePorts("CS1-PP1", 24, p => {
            if (p <= 7 || p === 23) {
              return { cable: "white", peer: "CS1-BROCADE", notes: p === 23 ? "كابل أبيض على المنفذ 23 متصل بـ Brocade" : `كابل أبيض متصل بـ Brocade ICX 6430-C12` };
            }
            return { cable: "empty" };
          })
        },
        { u: "U6", id: "CS1-GAP", type: "pass", name: "فراغ تمرير كابلات (1U Open Space)", span: 1 },
        {
          u: "U5", id: "CS1-BROCADE", type: "brocade_c12", name: "سويتش Brocade ICX 6430-C12 (12p PoE+ + 2× GE + 2× SFP)", span: 1,
          ports: makeSwitchPorts("CS1-BROCADE", 12, 4, p => {
            if (p === 1) return { cable: "blue", poe: true, deviceType: "سويتش / Uplink / فايروول", peer: "CS1-TPLINK", notes: "كابل أزرق قادم من سويتش TP-Link LS1005" };
            if (p === 3) return { cable: "blue", poe: true, deviceType: "سويتش / Uplink / فايروول", peer: "CS1-TPLINK", notes: "كابل أزرق ثاني متصل بـ TP-Link LS1005" };
            if (p >= 5 && p <= 12) return { cable: "white", peer: "CS1-PP1", notes: "كابل أبيض من باتش بانل CommScope M2000 (1–7 & 23)" };
            return { cable: "empty", poe: p <= 4 };
          }, s => ({ cable: "empty", isCopperUplink: s <= 2 }), ["C1", "C2", "F1", "F2"])
        },
        {
          u: "U4–U3", id: "CS1-TPLINK", type: "mini_switch", name: "سويتش مكتبي TP-Link LiteWave LS1005 (5p 10/100Mbps — SN: 22041E6008870)", span: 1,
          ports: makeRangePorts("CS1-TPLINK", 5, p => {
            if (p === 1) return { cable: "white", status: "warn", deviceType: "سويتش / Uplink / فايروول", location: "Uplink من CS3 (ملصق 40/17 AC)", notes: "⚠️ لمبة خضراء نشطة — يعمل بسرعة 100Mbps كحد أقصى بسبب نوع السويتش!" };
            return { cable: "blue", status: "warn", peer: p <= 3 ? "CS1-BROCADE" : "نقطة داخلية CS1", notes: "كابل أزرق (10/100Mbps)" };
          })
        },
        { u: "U1", id: "CS1-PDU", type: "pdu", name: "مشترك كهرباء CONTEG 1U (8 مخارج Schuko — مفتاح أخضر ON)", span: 1, switchSide: "left", activeOutlets: [3, 4, 6] }
      ]
    },

    // =========================================================================
    // RACK CS2 LOWER — Cold Storage 2 Back Ground Floor (CONTEG 9U)
    // =========================================================================
    cs2_lower: {
      id: "cs2_lower",
      buildingId: "cs2",
      nameAr: "الراك السفلي — ثلاجة 2 / المبنى الإداري Safety Link (🔴 ظهر المبنى)",
      nameEn: "CS2 Lower Rack — Ground Floor Rear (CONTEG 9U)",
      cabinetType: "CONTEG 9U Wall-Mounted Glass-Door Cabinet",
      badgeColor: "#ef4444",
      status: "verified",
      statusAr: "موثّق بالكامل • فايبر OM3 + PoE+",
      subtitle: "CONTEG 3-Fan (ON) • CommScope M2000 • Brocade ICX 6430-24 (SN: BZN3246L033) • Microsemi PoE+ • 1U Fiber ODF • CONTEG PDU",
      topOfRack: [],
      notes: [
        { type: "info", title: "وصلة فايبر OM3/OM4 فعالة (Aqua LC Duplex)", text: "سويتش Brocade ICX 6430-24 (P/N: 80-1006002-05 | SN: BZN3246L033) متصل عبر المنفذ F2 بكابل فايبر Multi-Mode أزرق فاتح (Aqua) نازل إلى باتش بانل الفايبر 1U ODF بالأسفل — لمبة F2 خضراء ونشطة." },
        { type: "info", title: "تغذية الراك العلوي بالمبنى الإداري (Safety Link)", text: "مجموعة الكابلات الزرقاء والبيضاء على البورتات 13–18 في سويتش Brocade تصعد عبر فتحة الحائط الخلفية لتغذية الراك العلوي (الدائرة الزرقاء) ومكاتب إدارة شركة Safety Link." },
        { type: "info", title: "حاقن طاقة Microsemi PD-9001GR/AT/AC PoE+", text: "مثبت أعلى علبة الفايبر (55V / 0.6A / 30W Gigabit PoE+ — لمبة خضراء نشطة) ومغذي بكابل أبيض من البورت 23 بسويتش Brocade." },
        { type: "info", title: "كابلات CommScope SYSTIMAX أصلية", text: "الكابلات البيضاء الموصلة بين باتش بانل M2000 (1–12) وسويتش Brocade (1–12) تحمل كود CPC3392 Cat6." }
      ],
      photos: [
        { title: "منظر كامل للراك السفلي بثلاجة 2", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.15.36 PM.jpeg" },
        { title: "الراك بالكامل مع فيشة الكهرباء الجانبية", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.15.36 PM (1).jpeg" },
        { title: "مراوح CONTEG (مضيئة) + باتش بانل CommScope M2000", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.16.41 PM.jpeg" },
        { title: "سويتش Brocade ICX 6430-24 والفايبر والتفريعات", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.16.49 PM.jpeg" },
        { title: "زوم على منفذ الفايبر F2 ولمبات التشغيل الخضراء", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.19.32 PM.jpeg" },
        { title: "حاقن Microsemi PD-9001GR/AT/AC PoE+", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.17.44 PM.jpeg" },
        { title: "باتش بانل الفايبر 1U ODF ومشترك CONTEG PDU", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.17.15 PM.jpeg" },
        { title: "الرقم التسلسلي لسويتش Brocade ICX 6430-24", path: "راك ثلاجه 2/WhatsApp Image 2026-12-24 at 2.21.04 PM.jpeg" }
      ],
      units: [
        { u: "U9", id: "CS2L-FAN", type: "fan", name: "وحدة تهوية 3 مراوح — CONTEG (شغالة ON)", span: 1, fanOn: true },
        {
          u: "U8", id: "CS2L-PP1", type: "pp_m2000", name: "باتش بانل CommScope M2000 (24 Port — 2×12)", span: 1,
          ports: makeRangePorts("CS2L-PP1", 24, p => {
            if (p <= 12) return { cable: "white", peer: `CS2L-BROCADE:P${p}`, notes: "كابل CommScope CPC3392 Cat6 أبيض" };
            if (p === 24) return { cable: "white", peer: "CS2L-BROCADE", notes: "كابل أبيض على المنفذ 24 (الزاوية السفلية اليمنى)" };
            return { cable: "empty" };
          })
        },
        { u: "U7", id: "CS2L-GAP1", type: "pass", name: "فراغ تمرير كابلات (1U)", span: 1 },
        {
          u: "U6", id: "CS2L-BROCADE", type: "brocade_24", name: "سويتش Brocade ICX 6430-24 (SN: BZN3246L033 — 24p GE + 4 SFP)", span: 1,
          ports: makeSwitchPorts("CS2L-BROCADE", 24, 4, p => {
            if (p <= 12) return { cable: "white", peer: `CS2L-PP1:P${p}`, notes: "كابل أبيض CPC3392 من باتش بانل M2000" };
            if (p === 13 || p === 14 || p === 16 || p === 17) return { cable: "blue", deviceType: "سويتش / Uplink / فايروول", location: "صاعد للراك العلوي (الإدارة)", peer: "CS2 Upper Rack", notes: "كابل أزرق صاعد عبر الحائط إلى الدور العلوي" };
            if (p === 15 || p === 18) return { cable: "white", deviceType: "سويتش / Uplink / فايروول", location: "صاعد للإدارة / مكتب CS2", notes: "كابل أبيض (ملصق 08F003 / 43/17 AC)" };
            if (p === 23) return { cable: "white", ledActive: true, deviceType: "أكسس بوينت (Wi-Fi AP)", peer: "CS2L-POE", notes: "لمبة خضراء نشطة — متصل بحاقن Microsemi PoE+" };
            return { cable: "empty" };
          }, s => {
            if (s === 2) return { cable: "aqua", ledActive: true, status: "ok", deviceType: "فايبر رئيسي (Fiber Uplink)", location: "Backbone Fiber Uplink", peer: "CS2L-ODF:P1", notes: "وصلة فايبر OM3/OM4 Aqua نشطة (لمبة F2 خضراء)" };
            return { cable: "empty" };
          }, ["F1", "F2", "F3", "F4"])
        },
        { u: "U4", id: "CS2L-POE", type: "poe_injector", name: "حاقن طاقة Microsemi PD-9001GR/AT/AC Gigabit PoE+ (55V / 30W)", span: 1, meta: "لمبة خضراء نشطة • يغذي جهاز PoE عبر كابل أبيض من Brocade P23" },
        {
          u: "U2", id: "CS2L-ODF", type: "fiber_odf", name: "باتش بانل فايبر 1U ODF/LIU (2× Aqua Duplex LC)", span: 1,
          ports: makeRangePorts("CS2L-ODF", 4, p => {
            if (p === 1) return { cable: "aqua", status: "ok", deviceType: "فايبر رئيسي (Fiber Uplink)", peer: "CS2L-BROCADE:SFP2", notes: "أدابتر Aqua LC نشط متصل بـ F2 في Brocade" };
            if (p === 2) return { cable: "empty", notes: "أدابتر Aqua LC احتياطي (مركّب ومغطى)" };
            return { cable: "empty", notes: "فتحة فارغة قابلة للتوسعة" };
          })
        },
        { u: "U1", id: "CS2L-PDU", type: "pdu", name: "مشترك كهرباء CONTEG 1U (8 مخارج Schuko — مفتاح أخضر ON)", span: 1, switchSide: "left", activeOutlets: [1, 2, 6] }
      ]
    },

    // =========================================================================
    // RACK CS2 UPPER — Safety Link Admin Offices Upstairs (Buffet Wall Rack)
    // =========================================================================
    cs2_upper: {
      id: "cs2_upper",
      buildingId: "cs2",
      nameAr: "الراك العلوي (فوق البوفيه) — الدور الإداري لشركة Safety Link (🔵 ثلاجة 2)",
      nameEn: "CS2 Upper Admin Rack (Buffet Wall) — Brocade ICX 6450-24",
      cabinetType: "Compact Wall-Mounted Black Steel Cabinet (فوق البوفيه — الدور العلوي)",
      badgeColor: "#3b82f6",
      status: "verified",
      statusAr: "موثّق من الصور • Brocade 6450-24",
      subtitle: "1U 6-Outlet PDU (مفتاح أحمر ON) • Brocade ICX 6450-24 (24p GE + 4× SFP/SFP+ X1–X4) • كابلات Cat6 مباشرة بترقيم أصفر",
      topOfRack: [],
      notes: [
        { type: "info", title: "سويتش Brocade ICX 6450-24 (موثّق من الصور)", text: "مثبت أسفل الكابينة الحائطية فوق البوفيه بالدور الإداري العلوي لمبنى ثلاجة 2: 24 بورت جيجابت (21 بورت متصل: كابل أبيض على P2 + 20 كابل أزرق Cat6) + 4 منافذ SFP/SFP+ (X1–X4) فارغة للتوسعة، ولمبة PWR خضراء نشطة." },
        { type: "info", title: "توصيل مباشر بدون باتش بانل (Direct Termination)", text: "تدخل حزمة كابلات Cat6 الزرقاء والأبيض مباشرة من فتحة الحائط أعلى الكابينة ومُرقّمة بحلقات صفراء، ومكبوّسة مباشرة بـ RJ45 داخل السويتش دون Patch Panel." },
        { type: "warn", title: "كابل أزرق مفصول ومتدلي أمام السويتش", text: "تم رصد كابل Cat6 أزرق بطرف RJ45 وحلقة ترقيم صفراء مفصول ومتدلي أمام الجزء الأيسر للسويتش (قرب البورتات 1–4) — يُنصح بفحص النقطة المرتبطة به وتنظيم الكابلات." },
        { type: "info", title: "وحدة الطاقة العلوية (1U 6-Outlet PDU)", text: "مشترك كهرباء أسود 1U بـ 6 مخارج ثلاثية ومفتاح تشغيل أحمر مضيء يميناً؛ المخرج الأيسر (رقم 1) يغذي سويتش Brocade." }
      ],
      photos: [
        { title: "منظر مباشر لراك البوفيه العلوي (PDU + Brocade ICX 6450-24)", path: "راك ثلاجه 2/راك البوفيه فوق المبنى/WhatsApp Image 2027-01-02 at 12.50.45 PM.jpeg" },
        { title: "مدخل حزمة الكابلات الزرقاء من الحائط أعلى راك البوفيه", path: "راك ثلاجه 2/راك البوفيه فوق المبنى/WhatsApp Image 2027-01-02 at 12.50.45 PM (1).jpeg" }
      ],
      units: [
        { u: "U4", id: "CS2U-ENTRY", type: "entry", name: "فتحة دخول حزمة كابلات Cat6 من الحائط أعلى الراك (كابلات زرقاء وأبيض مرقّمة بأصفر — بدون باتش بانل)", span: 1 },
        { u: "U3", id: "CS2U-PDU", type: "pdu", name: "مشترك كهرباء علوي 1U (6 مخارج ثلاثية — مفتاح أحمر ON يمين)", span: 1, switchSide: "right", activeOutlets: [1] },
        { u: "U2", id: "CS2U-GAP", type: "pass", name: "مساحة تجميع وتنظيم الكابلات (يوجد كابل أزرق مفصول بطرف RJ45 متدلي للأمام)", span: 1 },
        {
          u: "U1", id: "CS2U-BROCADE", type: "brocade_24", name: "سويتش Brocade ICX 6450-24 (24p GE + 4× SFP/SFP+ X1–X4 — لمبة PWR خضراء)", span: 1,
          ports: makeSwitchPorts("CS2U-BROCADE", 24, 4, p => {
            if (p === 1) return { cable: "empty", notes: "فارغ حالياً" };
            if (p === 2) return { cable: "white", ledActive: true, deviceType: "سويتش / Uplink / فايروول", location: "كابل أبيض — Uplink صاعد من الراك السفلي CS2", peer: "CS2L-BROCADE", notes: "كابل أبيض مميز داخل إلى البورت 2 من حزمة الصاعد" };
            if (p === 3) return { cable: "blue", ledActive: true, deviceType: "كمبيوتر / مكتب (PC)", location: "مكتب إداري — الدور العلوي CS2", notes: "كابل Cat6 أزرق مباشر" };
            if (p === 4) return { cable: "empty", notes: "فارغ (قرب الكابل الأزرق المفصول المتدلي أمام السويتش)" };
            if (p >= 5 && p <= 12) return { cable: "blue", ledActive: (p === 5 || p === 11), deviceType: "كمبيوتر / مكتب (PC)", location: "مكتب إداري — الدور العلوي CS2", notes: p >= 7 && p <= 10 ? "كابل Cat6 أزرق مباشر مرقّم بحلقة صفراء" : "كابل Cat6 أزرق مباشر" };
            if (p >= 13 && p <= 23) return { cable: "blue", ledActive: (p === 13 || p === 23), deviceType: "كمبيوتر / مكتب (PC)", location: "مكتب إداري — الدور العلوي CS2", notes: (p === 13 || p === 23) ? "كابل Cat6 أزرق مرقّم بحلقة صفراء — لمبة Link خضراء مرصودة" : "كابل Cat6 أزرق مباشر مرقّم بحلقة صفراء" };
            return { cable: "empty", notes: "فارغ (Spare)" };
          }, () => ({ cable: "empty", notes: "منفذ SFP/SFP+ فارغ وجاهز للتوسعة بالفايبر" }), ["X1", "X2", "X3", "X4"])
        }
      ]
    },

    // =========================================================================
    // RACK CS4 — Cold Storage 4 (CONTEG 9U Wall-Mounted — Photos + Video)
    // =========================================================================
    cs4_rack: {
      id: "cs4_rack",
      buildingId: "cs4",
      nameAr: "راك مبنى ثلاجة 4 (CONTEG 9U Wall-Mounted)",
      nameEn: "CS4 Wall-Mounted 9U Distribution Rack",
      cabinetType: "CONTEG 9U Wall-Mounted Glass-Door Cabinet",
      badgeColor: "#ef4444",
      status: "verified",
      statusAr: "موثّق من الصور والفيديو • 9U",
      subtitle: "CONTEG 3-Fan (ON) • CommScope M2000 • Brocade ICX 6430-C12 (12/12 Full) • CONTEG PDU",
      topOfRack: [],
      notes: [
        { type: "info", title: "نتائج تحليل الفيديو الميداني (Brocade ICX 6430-C12)", text: "تم التحقق من جميع البورتات الـ 12: الصف العلوي (1, 3, 5, 7, 9, 11) بالكامل كابلات بيضاء (لمبة Port 1 خضراء ونشطة)، والصف السفلي (2, 4, 6, 8, 10, 12) بالكامل كابلات زرقاء (لمبة Port 10 خضراء ونشطة)." },
        { type: "warn", title: "4 كابلات بيضاء مفصولة ومتدلية (Loose Patch Cords)", text: "يوجد كابل أبيض مفصول متدلي أسفل CommScope M2000 (قرب منفذ 9/10) و3 أطراف RJ45 بيضاء معلقة أمام سويتش Brocade — تحتاج مراجعة إذا كانت لنقاط غير مستخدمة أو تحتاج إعادة توصيل." },
        { type: "info", title: "فتحة دخول الكابلات من الحائط الخلفي", text: "تظهر علبة حائط مربعة خلف السويتش بداخلها ماسورة PVC معزولة بالفوم يخرج منها كابلان أبيضان صاعدان." }
      ],
      photos: [
        { title: "منظر كامل لراك ثلاجة 4 (CONTEG 9U)", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.03.56 PM.jpeg" },
        { title: "تفاصيل CommScope M2000 وسويتش Brocade ICX 6430-C12", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.05.02 PM.jpeg" },
        { title: "مراوح CONTEG المضيئة وصف الباتش بانل", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.05.02 PM (3).jpeg" },
        { title: "لمبات التشغيل (PWR + ID 1 خضراء) على Brocade", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.05.02 PM (1).jpeg" },
        { title: "الكابلات المتدلية ومشترك CONTEG PDU", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.05.02 PM (2).jpeg" },
        { title: "علبة دخول الكابلات من الحائط الخلفي (معزولة بالفوم)", path: "راك ثلاجه 4/WhatsApp Image 2026-12-24 at 3.12.57 PM.jpeg" }
      ],
      units: [
        { u: "U9", id: "CS4-FAN", type: "fan", name: "وحدة تهوية 3 مراوح — CONTEG (شغالة ON)", span: 1, fanOn: true },
        {
          u: "U8", id: "CS4-PP1", type: "pp_m2000", name: "باتش بانل CommScope M2000 (24 Port — 2×12)", span: 1,
          ports: makeRangePorts("CS4-PP1", 24, p => {
            if (p <= 9) return { cable: "white", peer: "CS4-BROCADE", notes: p === 9 ? "كابل أبيض على المنفذ 9 (مع وجود كابل متدلي مجاور)" : "كابل Cat6 أبيض متصل" };
            return { cable: "empty" };
          })
        },
        { u: "U7", id: "CS4-GAP1", type: "pass", name: "فراغ تمرير كابلات (1U)", span: 1 },
        {
          u: "U6", id: "CS4-BROCADE", type: "brocade_c12", name: "سويتش Brocade ICX 6430-C12 (12/12 Full — 6 أبيض علوي + 6 أزرق سفلي)", span: 1,
          ports: makeSwitchPorts("CS4-BROCADE", 12, 4, p => {
            const isTopOdd = (p % 2 === 1);
            if (p === 1) return { cable: "white", poe: true, ledActive: true, status: "ok", deviceType: "سويتش / Uplink / فايروول", location: "Link نشط (لمبة خضراء)", notes: "تم التحقق من الفيديو: كابل أبيض + لمبة LINK خضراء شغالة!" };
            if (p === 10) return { cable: "blue", ledActive: true, status: "ok", location: "Link نشط (لمبة خضراء)", notes: "تم التحقق من الفيديو: كابل أزرق + لمبة LINK خضراء شغالة!" };
            return {
              cable: isTopOdd ? "white" : "blue",
              poe: p <= 4,
              peer: isTopOdd ? "CS4-PP1" : "نقطة داخلية CS4",
              notes: isTopOdd ? "الصف العلوي — كابل أبيض (Cat6)" : "الصف السفلي — كابل أزرق (Cat6)"
            };
          }, s => ({ cable: "empty", isCopperUplink: s <= 2 }), ["C1", "C2", "F1", "F2"])
        },
        { u: "U3–U2", id: "CS4-WALL", type: "entry", name: "علبة الحائط الخلفية وماسورة الكابلات الصاعدة (PVC + فوم عازل)", span: 2 },
        { u: "U1", id: "CS4-PDU", type: "pdu", name: "مشترك كهرباء CONTEG 1U (8 مخارج Schuko — المفتاح الأخضر يمين)", span: 1, switchSide: "right", activeOutlets: [1, 4, 6] }
      ]
    },

    // =========================================================================
    // GATE RACK — Main Gate Security Room (9U Wall-Mounted Fiber + Cisco 1300)
    // =========================================================================
    gate_rack: {
      id: "gate_rack",
      buildingId: "gate",
      nameAr: "راك البوابة الرئيسية — غرفة الأمن (9U Wall-Mounted Fiber)",
      nameEn: "Main Gate Security Room 9U Rack",
      cabinetType: "9U Wall-Mounted Black Glass-Door Cabinet + Top Roof Fan",
      badgeColor: "#f59e0b",
      status: "verified",
      statusAr: "موثّق من الصور • 9U + فايبر SM",
      subtitle: "مروحة سقفية • Legrand 24p Fiber LC • Schneider Actassi 24p + Manager • Cisco Catalyst 1300 (24p + 4× SFP) • PDU",
      topOfRack: [],
      notes: [
        { type: "info", title: "وصلتا فايبر Single-Mode نشطتان (Cisco Catalyst 1300)", text: "سويتش Cisco Catalyst 1300 (24 بورت + 4 SFP — لمبة SYS خضراء) يعمل بوصلتي فايبر أصفر Single-Mode نشطتين على المنفذين SFP1 و SFP3 (لمبتا Link خضراوان) عبر باتش بانل الفايبر Legrand 24p LC — إحداهما قادمة من السيرفر روم HZ1 والأخرى متجهة للميزان ومركز توزيع CS3." },
        { type: "warn", title: "زوج فايبر أصفر LC متدلي غير موصل أمام SFP1", text: "يوجد طرفا فايبر أصفر Single-Mode (رؤوس LC زرقاء بـ boots سوداء وحمراء) نازلان من باتش بانل Legrand ومتدليان دون توصيل أمام المنفذ SFP1 — يُنصح بفحصهما وتغطية الأطراف بـ Dust Caps للحماية من الأتربة." },
        { type: "info", title: "باتش بانل Schneider Electric Actassi 24p (U7)", text: "البورتات 01–06 موصلة بكابلات بيضاء مباشرة إلى سويتش Cisco، والبورتان 07–08 مركّب بهما Keystones فارغة جاهزة للتوصيل، بينما البورتات 09–24 فارغة بدون Keystones." },
        { type: "info", title: "سعة التوسعة المتاحة في سويتش غرفة الأمن", text: "إجمالي البورتات النحاسية المتصلة حالياً 9 بورتات فقط (6 أبيض من الباتش بانل + 3 أزرق من الخراطيم السفلية)، ويتبقى 15 بورت جيجابت فارغاً (10–24) ومنفذا SFP (2 و 4) جاهزان لأي توسعة مستقبلية عند البوابة." }
      ],
      photos: [
        { title: "منظر كامل لراك غرفة الأمن 9U بالبوابة الرئيسية", path: "راك غرفة الامن/WhatsApp Image 2027-01-02 at 12.25.46 PM.jpeg" },
        { title: "تفاصيل Legrand Fiber + Actassi + سويتش Cisco Catalyst 1300 ولمبات الفايبر", path: "راك غرفة الامن/WhatsApp Image 2027-01-02 at 12.25.46 PM (1).jpeg" }
      ],
      units: [
        { u: "U9", id: "GATE-FAN", type: "fan", name: "مروحة تهوية سقفية بالراك (Top Roof Exhaust Fan)", span: 1, fanOn: true },
        {
          u: "U8", id: "GATE-FPP", type: "fiber", name: "باتش بانل فايبر Legrand (24 Port Duplex LC — Single-Mode)", span: 1,
          ports: makeRangePorts("GATE-FPP", 24, p => {
            if (p === 1 || p === 2) return { cable: "yellow", status: "ok", deviceType: "فايبر رئيسي (Fiber Uplink)", peer: "GATE-SW1 / HZ1 Core", notes: `كابل فايبر أصفر Single-Mode متصل (منفذ ${p})` };
            if (p === 21 || p === 23) return { cable: "yellow", deviceType: "فايبر رئيسي (Fiber Uplink)", peer: "GATE-SW1 / SCALE-CS3", notes: p === 21 ? "كابل فايبر أصفر متصل (أحد الأطراف متدلي أمام SFP1 — يُرجى المراجعة)" : "كابل فايبر أصفر Single-Mode متصل" };
            return { cable: "empty" };
          })
        },
        {
          u: "U7", id: "GATE-PP1", type: "pp", name: "باتش بانل نحاس Schneider Electric Actassi (24 Port Modular)", span: 1,
          ports: makeRangePorts("GATE-PP1", 24, p => {
            if (p <= 6) return { cable: "white", peer: "GATE-SW1", notes: "كابل أبيض Cat6 متصل بسويتش Cisco Catalyst 1300" };
            if (p === 7 || p === 8) return { cable: "empty", notes: "Keystone مركّب وفارغ (جاهز للتوصيل)" };
            return { cable: "empty", notes: "فتحة فارغة بدون Keystone" };
          })
        },
        { u: "U6", id: "GATE-CM", type: "cm", name: "منظم كابلات أفقي — Schneider Electric Actassi 1U", span: 1 },
        { u: "U5–U4", id: "GATE-GAP", type: "pass", name: "مساحة تمرير وتوزيع الكابلات (2U Open Space)", span: 1 },
        {
          u: "U3", id: "GATE-SW1", type: "switch", brand: "cisco", modelPorts: 24, name: "سويتش Cisco Catalyst 1300 (24 Port + 4× SFP — لمبة SYS خضراء)", span: 1,
          ports: makeSwitchPorts("GATE-SW1", 24, 4, p => {
            if (p === 1 || p === 2 || p === 3 || p === 5 || p === 7 || p === 9) {
              return { cable: "white", ledActive: (p === 2), peer: "GATE-PP1", location: "نقطة باتش بانل غرفة الأمن", notes: "كابل أبيض قادم من باتش بانل Schneider Actassi (01–06)" };
            }
            if (p === 4 || p === 6 || p === 8) {
              return { cable: "blue", location: "نقطة شبكة / كاميرا بالبوابة", notes: "كابل Cat6 أزرق قادم من الخراطيم السفلية" };
            }
            return { cable: "empty" };
          }, s => {
            if (s === 1) return { cable: "yellow", ledActive: true, status: "ok", deviceType: "فايبر رئيسي (Fiber Uplink)", location: "فايبر Uplink وارد من السيرفر روم HZ1", peer: "GATE-FPP / HZ1 Core", notes: "ترانسيفر SFP + فايبر أصفر SM — لمبة Link خضراء نشطة!" };
            if (s === 2) return { cable: "empty", notes: "فارغ (يوجد زوج فايبر LC أصفر متدلي أمام SFP1 غير موصل)" };
            if (s === 3) return { cable: "yellow", ledActive: true, status: "ok", deviceType: "فايبر رئيسي (Fiber Uplink)", location: "فايبر صادر تحت الأرض نحو الميزان ⟶ CS3", peer: "GATE-FPP / SCALE-CS3", notes: "ترانسيفر SFP + فايبر أصفر SM — لمبة Link خضراء نشطة!" };
            return { cable: "empty" };
          }, ["SFP1", "SFP2", "SFP3", "SFP4"])
        },
        { u: "U2", id: "GATE-PDU", type: "pdu", name: "مشترك كهرباء خلفي 1U (مفتاح أحمر مضيء ON)", span: 1, switchSide: "left", activeOutlets: [1, 2] },
        { u: "U1", id: "GATE-ENTRY", type: "entry", name: "خراطيم فليكسبل رمادي وأحمر سفلية لدخول كابلات البوابة والفايبر", span: 1 }
      ]
    },

    cs3_rack: {
      id: "cs3_rack",
      buildingId: "cs3",
      nameAr: "راك التوزيع الرئيسي — ثلاجة 3 (CS3 — لم يُدخل بعد)",
      nameEn: "CS3 Central Cold-Storage Distribution Rack (Pending)",
      cabinetType: "Distribution Hub Rack (قيد الاستكشاف)",
      badgeColor: "#94a3b8",
      status: "skipped",
      statusAr: "مؤجل حالياً • عقدة التوزيع المركزية",
      subtitle: "يستقبل الكابل الرئيسي المدفون تحت الأرض القادم من الميزان ويوزّع منه إلى ثلاجة 1 و2 و4",
      topOfRack: [],
      notes: [
        { type: "warn", title: "لم يتم الدخول إلى مبنى ثلاجة 3 حتى الآن", text: "تم تمثيل الراك كعقدة توزيع رئيسية معروفة المسار (وارد من الميزان ⟶ صادر إلى CS1 و CS2 و CS4). فور دخولك وتصويره يمكن تحديث أجهزته وبورتاته مباشرة." }
      ],
      photos: [],
      units: [
        {
          u: "U6", id: "CS3-CORE", type: "switch", brand: "cisco", modelPorts: 24, name: "سويتش التوزيع المركزي CS3 (قالب مبدئي — قيد الاستكشاف)", span: 1,
          ports: makeSwitchPorts("CS3-CORE", 24, 4, p => {
            if (p === 1) return { cable: "white", deviceType: "سويتش / Uplink / فايروول", location: "الخط الرئيسي القادم تحت الأرض من الميزان", peer: "SCALE / GATE" };
            if (p === 2) return { cable: "white", deviceType: "سويتش / Uplink / فايروول", location: "تفريعة متجهة إلى ثلاجة 1 (CS1)", peer: "CS1-TPLINK / P1" };
            if (p === 3) return { cable: "aqua", deviceType: "فايبر رئيسي (Fiber Uplink)", location: "تفريعة متجهة إلى ثلاجة 2 (CS2)", peer: "CS2L-ODF" };
            if (p === 4) return { cable: "white", deviceType: "سويتش / Uplink / فايروول", location: "تفريعة متجهة إلى ثلاجة 4 (CS4)", peer: "CS4-BROCADE" };
            return { cable: "empty" };
          }, () => ({ cable: "empty" }), ["F1", "F2", "F3", "F4"])
        }
      ]
    }
  };

  return { COMPANY_INFO, BUILDINGS, CONTEXT_ZONES, LINKS, RACKS };
})();
