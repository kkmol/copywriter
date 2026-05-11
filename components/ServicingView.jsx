
// Servicing batch view — 172 templated emails with bulk management

const CATEGORIES = [
  { id: "account", label: "Account management", count: 42 },
  { id: "transactions", label: "Transactions", count: 31 },
  { id: "regulatory", label: "Regulatory notices", count: 28 },
  { id: "product", label: "Product updates", count: 24 },
  { id: "security", label: "Security alerts", count: 18 },
  { id: "tax", label: "Tax documents", count: 17 },
  { id: "welcome", label: "Welcome & onboarding", count: 12 },
];

const TEMPLATE_STATUS = {
  "up-to-date": { label: "Up to date", color: "#5B8A6B", bg: "rgba(91,138,107,0.08)" },
  "needs-review": { label: "Needs review", color: "#C28A3D", bg: "rgba(194,138,61,0.08)" },
  "fca-flagged": { label: "FCA flagged", color: "#B0463C", bg: "rgba(176,70,60,0.08)" },
  "ai-updated": { label: "AI updated", color: "#0F6479", bg: "rgba(15,100,121,0.08)" },
};

const SAMPLE_TEMPLATES = [
  { id: "t1", name: "Account statement ready", category: "account", status: "up-to-date", lastEdited: "2 Jan 2025", fcaStatus: "ok", channel: "Email" },
  { id: "t2", name: "Direct debit confirmation", category: "transactions", status: "up-to-date", lastEdited: "15 Jan 2025", fcaStatus: "ok", channel: "Email" },
  { id: "t3", name: "Fund switch completed", category: "transactions", status: "needs-review", lastEdited: "3 Dec 2024", fcaStatus: "review", channel: "Email + App" },
  { id: "t4", name: "ISA transfer received", category: "account", status: "ai-updated", lastEdited: "Today", fcaStatus: "review", channel: "Email" },
  { id: "t5", name: "Annual pension statement", category: "regulatory", status: "fca-flagged", lastEdited: "1 Nov 2024", fcaStatus: "flagged", channel: "Email + Post" },
  { id: "t6", name: "Suspicious login attempt", category: "security", status: "up-to-date", lastEdited: "20 Jan 2025", fcaStatus: "ok", channel: "Email + SMS" },
  { id: "t7", name: "Dividend payment notification", category: "transactions", status: "needs-review", lastEdited: "5 Dec 2024", fcaStatus: "review", channel: "Email" },
  { id: "t8", name: "Tax year summary", category: "tax", status: "up-to-date", lastEdited: "10 Apr 2024", fcaStatus: "ok", channel: "Email" },
  { id: "t9", name: "Password reset", category: "security", status: "up-to-date", lastEdited: "12 Jan 2025", fcaStatus: "ok", channel: "Email" },
  { id: "t10", name: "Welcome to HL", category: "welcome", status: "ai-updated", lastEdited: "Today", fcaStatus: "ok", channel: "Email" },
  { id: "t11", name: "Key investor information (KIID)", category: "regulatory", status: "fca-flagged", lastEdited: "3 Oct 2024", fcaStatus: "flagged", channel: "Email" },
  { id: "t12", name: "Junior ISA transfer in", category: "account", status: "needs-review", lastEdited: "8 Nov 2024", fcaStatus: "review", channel: "Email" },
];

function BatchStatusBadge({ status }) {
  const cfg = TEMPLATE_STATUS[status] || TEMPLATE_STATUS["up-to-date"];
  return (
    <span style={{
      fontSize: 11, padding: "2px 8px", borderRadius: 999,
      background: cfg.bg, color: cfg.color,
      fontFamily: "var(--font-sans)", fontWeight: 500, whiteSpace: "nowrap",
    }}>{cfg.label}</span>
  );
}

function FCADot({ status }) {
  const colors = { ok: "#5B8A6B", review: "#C28A3D", flagged: "#B0463C" };
  const icons = { ok: "shield-check", review: "shield-alert", flagged: "shield-x" };
  const col = colors[status] || colors.ok;
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 4, color: col, fontSize: 11, fontFamily: "var(--font-sans)" }}>
      <i data-lucide={icons[status] || "shield"} style={{ width: 12, height: 12 }}></i>
      {status === "ok" ? "Passed" : status === "review" ? "In review" : "Flagged"}
    </span>
  );
}

function ServicingView({ onOpenTemplate }) {
  const [activeCategory, setActiveCategory] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState(new Set());
  const [sortBy, setSortBy] = React.useState("name");

  const filtered = SAMPLE_TEMPLATES.filter(t => {
    const matchCat = activeCategory === "all" || t.category === activeCategory;
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const allSelected = filtered.length > 0 && filtered.every(t => selected.has(t.id));

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(filtered.map(t => t.id)));
  }

  function toggleOne(id) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const flaggedCount = SAMPLE_TEMPLATES.filter(t => t.fcaStatus === "flagged").length;
  const reviewCount = SAMPLE_TEMPLATES.filter(t => t.fcaStatus === "review").length;
  const aiUpdatedCount = SAMPLE_TEMPLATES.filter(t => t.status === "ai-updated").length;

  return (
    <div style={{ flex: 1, display: "flex", minWidth: 0, overflow: "hidden" }}>
      {/* Category sidebar */}
      <div style={{ width: 200, borderRight: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "16px 16px 8px" }}>
          <div style={{ fontSize: 10, fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8 }}>Categories</div>
          <button onClick={() => setActiveCategory("all")} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            width: "100%", padding: "7px 10px", borderRadius: 6, border: 0,
            background: activeCategory === "all" ? "rgba(15,100,121,0.10)" : "transparent",
            color: "var(--fg)", fontSize: 13, fontFamily: "var(--font-sans)", cursor: "pointer",
          }}>
            <span>All templates</span>
            <span style={{ fontSize: 11, color: "var(--fg-3)" }}>172</span>
          </button>
          {CATEGORIES.map(cat => (
            <button key={cat.id} onClick={() => setActiveCategory(cat.id)} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              width: "100%", padding: "7px 10px", borderRadius: 6, border: 0,
              background: activeCategory === cat.id ? "rgba(15,100,121,0.10)" : "transparent",
              color: activeCategory === cat.id ? "var(--fg)" : "var(--fg-1)",
              fontSize: 13, fontFamily: "var(--font-sans)", cursor: "pointer", textAlign: "left",
            }}>
              <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{cat.label}</span>
              <span style={{ fontSize: 11, color: "var(--fg-3)", flexShrink: 0, marginLeft: 4 }}>{cat.count}</span>
            </button>
          ))}
        </div>

        {/* FCA quick filters */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", marginTop: "auto" }}>
          <div style={{ fontSize: 10, fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8 }}>FCA status</div>
          <button style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", padding: "5px 0", border: 0, background: "transparent", cursor: "pointer", fontSize: 12, color: "#B0463C", fontFamily: "var(--font-sans)" }}>
            <i data-lucide="shield-x" style={{ width: 12, height: 12 }}></i>
            {flaggedCount} flagged
          </button>
          <button style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", padding: "5px 0", border: 0, background: "transparent", cursor: "pointer", fontSize: 12, color: "#C28A3D", fontFamily: "var(--font-sans)" }}>
            <i data-lucide="shield-alert" style={{ width: 12, height: 12 }}></i>
            {reviewCount} in review
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        {/* Toolbar */}
        <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", background: "var(--bg)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
            <i data-lucide="search" style={{ width: 14, height: 14, position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--fg-3)" }}></i>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search templates…"
              style={{
                width: "100%", padding: "7px 12px 7px 32px",
                border: "1px solid var(--border)", borderRadius: 7,
                fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)",
                background: "var(--bg-raised)", outline: "none",
              }}
            />
          </div>

          {selected.size > 0 && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{selected.size} selected</span>
              <button style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                <i data-lucide="sparkles" style={{ width: 12, height: 12 }}></i>
                AI update all
              </button>
              <button style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                <i data-lucide="shield-check" style={{ width: 12, height: 12 }}></i>
                FCA review
              </button>
            </div>
          )}

          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            {aiUpdatedCount > 0 && (
              <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 999, background: "rgba(15,100,121,0.08)", color: "var(--accent)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                <i data-lucide="sparkles" style={{ width: 11, height: 11 }}></i>
                {aiUpdatedCount} AI-updated today
              </span>
            )}
          </div>
        </div>

        {/* Table header */}
        <div style={{
          display: "grid", gridTemplateColumns: "36px 2fr 120px 100px 120px 100px 40px",
          padding: "0 20px", height: 36,
          background: "var(--bg-raised)", borderBottom: "1px solid var(--border)",
          alignItems: "center", flexShrink: 0,
        }}>
          <input type="checkbox" checked={allSelected} onChange={toggleAll} style={{ cursor: "pointer" }} />
          {["Template name", "Status", "FCA", "Channel", "Last edited", ""].map((h, i) => (
            <div key={i} style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{h}</div>
          ))}
        </div>

        {/* Template rows */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {filtered.map(t => (
            <div key={t.id} onClick={() => onOpenTemplate && onOpenTemplate(t.id)} style={{
              display: "grid", gridTemplateColumns: "36px 2fr 120px 100px 120px 100px 40px",
              padding: "0 20px", height: 48, alignItems: "center",
              borderBottom: "1px solid var(--border)",
              background: selected.has(t.id) ? "var(--hl-teal-50)" : "var(--bg)",
              cursor: "pointer", transition: "background 120ms",
            }}
            onMouseEnter={e => { if (!selected.has(t.id)) e.currentTarget.style.background = "var(--bg-raised)"; }}
            onMouseLeave={e => { if (!selected.has(t.id)) e.currentTarget.style.background = "var(--bg)"; }}
            >
              <input type="checkbox" checked={selected.has(t.id)} onClick={e => e.stopPropagation()} onChange={() => toggleOne(t.id)} style={{ cursor: "pointer" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <i data-lucide="file-text" style={{ width: 13, height: 13, color: "var(--fg-3)", flexShrink: 0 }}></i>
                <span style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</span>
              </div>
              <BatchStatusBadge status={t.status} />
              <FCADot status={t.fcaStatus} />
              <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{t.channel}</span>
              <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{t.lastEdited}</span>
              <button onClick={e => e.stopPropagation()} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4, borderRadius: 4, display: "flex" }}>
                <i data-lucide="more-horizontal" style={{ width: 14, height: 14 }}></i>
              </button>
            </div>
          ))}
        </div>

        <div style={{ padding: "10px 20px", borderTop: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", alignItems: "center", flexShrink: 0 }}>
          <span style={{ fontSize: 12, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Showing {filtered.length} of 172 templates</span>
        </div>
      </div>
    </div>
  );
}

window.ServicingView = ServicingView;
