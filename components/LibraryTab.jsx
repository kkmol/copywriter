
// Library tab for Settings modal
// Unified view: Audiences · Knowledge base · Email components · Style rules
// Each resource has a scope badge (Team / Personal), promote flow, and actions

const { useState, useRef } = React;

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const LIBRARY_AUDIENCES = [
  { id: "la1", name: "Active investors",      scope: "team",     source: "braze",  count: "98.2k", synced: "2h ago",   desc: "Traded in last 90 days",              color: "#0F6479" },
  { id: "la2", name: "Dormant accounts",      scope: "team",     source: "braze",  count: "43.8k", synced: "2h ago",   desc: "No login in 180+ days, ISA balance > £0", color: "#C28A3D" },
  { id: "la3", name: "Cash ISA holders",      scope: "team",     source: "braze",  count: "31.5k", synced: "2h ago",   desc: "ISA type = Cash, no S&S ISA held",    color: "#5B8A6B" },
  { id: "la4", name: "High-value prospects",  scope: "personal", source: "manual", count: "12.4k", synced: null,       desc: "Portfolio > £50k, no ISA top-up this year", color: "#4A6C8C", owner: "Sarah K." },
  { id: "la5", name: "JISA eligible parents", scope: "personal", source: "manual", count: "8.1k",  synced: null,       desc: "Customers with children under 18, no JISA", color: "#6B6A60", owner: "Priya M.", pendingPromotion: true },
];

const LIBRARY_KB = [
  { id: "kb1", name: "FCA Handbook — COBS 4",    scope: "team",     type: "rulebook", icon: "shield",    size: "2.4 MB", updated: "Today",        version: "v2.4", desc: "Financial promotions rules and risk warning guidance" },
  { id: "kb2", name: "HL Brand guidelines",       scope: "team",     type: "brand",    icon: "bookmark",  size: "8.1 MB", updated: "15 Apr 2025",  version: "v3.1", desc: "Voice, tone, visual identity, copywriting rules" },
  { id: "kb3", name: "ISA product terms 2025–26", scope: "team",     type: "product",  icon: "file-text", size: "1.2 MB", updated: "1 Apr 2025",   version: "v1",   desc: "Stocks & Shares ISA, Cash ISA, JISA terms" },
  { id: "kb4", name: "SIPP product terms",        scope: "personal", type: "product",  icon: "file-text", size: "0.9 MB", updated: "10 Jan 2025",  version: "v1",   desc: "Self-invested personal pension T&Cs", owner: "Sarah K." },
  { id: "kb5", name: "ISA Season 2025 brief",     scope: "personal", type: "brief",    icon: "clipboard", size: "0.2 MB", updated: "3 Mar 2025",   version: null,   desc: "Campaign brief uploaded for ISA Season 2025", owner: "Sarah K." },
];

const LIBRARY_COMPONENTS = [
  {
    id: "ec1", name: "HL Email header",          scope: "team",     source: "braze",  category: "Layout",
    desc: "Standard HL header with logo, nav links, and teal band. Responsive.",
    lastUsed: "Today", usedIn: 8,
    html: `<table width="100%" cellpadding="0" cellspacing="0" style="background:#062F3D;">
  <tr>
    <td style="padding:14px 24px;">
      <img src="https://hl.co.uk/logo.png" height="28" alt="Hargreaves Lansdown"/>
    </td>
  </tr>
</table>`,
  },
  {
    id: "ec2", name: "Legal footer",             scope: "team",     source: "braze",  category: "Layout",
    desc: "Risk warning, unsubscribe link, registered address. Required on all emails.",
    lastUsed: "Today", usedIn: 8,
    html: `<table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eee;margin-top:32px;">
  <tr>
    <td style="padding:20px 24px;font-size:10px;color:#999;line-height:1.5;">
      Capital at risk. The value of investments can fall as well as up.<br/>
      Hargreaves Lansdown, One College Square South, Bristol, BS1 5HL.<br/>
      <a href="{{unsubscribe_url}}">Unsubscribe</a>
    </td>
  </tr>
</table>`,
  },
  {
    id: "ec3", name: "Primary CTA button",       scope: "team",     source: "custom", category: "Button",
    desc: "Teal filled button, full-width on mobile. Accepts {{cta_text}} and {{cta_url}} merge tags.",
    lastUsed: "2d ago", usedIn: 12,
    html: `<table width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td align="center" style="padding:24px 0;">
      <a href="{{cta_url}}" style="display:inline-block;padding:12px 28px;background:#0F6479;color:#fff;text-decoration:none;border-radius:7px;font-family:sans-serif;font-size:14px;font-weight:500;">
        {{cta_text}}
      </a>
    </td>
  </tr>
</table>`,
  },
  {
    id: "ec4", name: "ISA allowance countdown",  scope: "personal", source: "custom", category: "Dynamic",
    desc: "Personalised remaining allowance block. Uses {{remaining_allowance}} Braze merge tag.",
    lastUsed: "1w ago", usedIn: 2,
    owner: "Sarah K.",
    html: `<table width="100%" cellpadding="0" cellspacing="0" style="background:#E6F1F4;border-radius:8px;">
  <tr>
    <td style="padding:16px 20px;">
      <div style="font-size:12px;color:#0F6479;font-weight:600;margin-bottom:4px;">YOUR REMAINING ALLOWANCE</div>
      <div style="font-size:28px;font-weight:700;color:#062F3D;">£{{remaining_allowance}}</div>
      <div style="font-size:12px;color:#6B6A60;margin-top:4px;">for the 2024–25 tax year, expires 5 April</div>
    </td>
  </tr>
</table>`,
  },
  {
    id: "ec5", name: "Social proof block",       scope: "personal", source: "custom", category: "Content",
    desc: "Award badge + trust signal. Pending team promotion.",
    lastUsed: "5d ago", usedIn: 1,
    owner: "Priya M.", pendingPromotion: true,
    html: `<table width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td style="padding:12px 0;text-align:center;font-size:12px;color:#6B6A60;">
      Voted best investment platform 2024 · 1.8 million clients
    </td>
  </tr>
</table>`,
  },
];

const LIBRARY_STYLE_RULES = [
  { id: "sr1", name: "HL Core tone of voice",   scope: "team",     rules: 8,  desc: "The canonical HL brand voice ruleset — sentence case, no exclamation marks, plain language.", locked: true },
  { id: "sr2", name: "FCA compliance rules",    scope: "team",     rules: 6,  desc: "Regulatory style requirements — risk warning prominence, no absolute claims.", locked: true },
  { id: "sr3", name: "ISA campaign 2025",       scope: "personal", rules: 4,  desc: "Allowance urgency copy rules specific to the ISA season campaign.", locked: false, owner: "Sarah K." },
  { id: "sr4", name: "Pension communications", scope: "personal", rules: 5,  desc: "Conservative tone rules for pension-related content.", locked: false, owner: "Priya M.", pendingPromotion: true },
];

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────

function ScopeBadge({ scope, pendingPromotion }) {
  if (pendingPromotion) return (
    <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(194,138,61,0.1)", color: "#C28A3D", fontFamily: "var(--font-sans)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 3 }}>
      <i data-lucide="clock" style={{ width: 8, height: 8 }}></i>
      Pending
    </span>
  );
  if (scope === "team") return (
    <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(15,100,121,0.1)", color: "var(--accent)", fontFamily: "var(--font-sans)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 3 }}>
      <i data-lucide="users" style={{ width: 8, height: 8 }}></i>
      Team
    </span>
  );
  return (
    <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(107,106,96,0.1)", color: "#6B6A60", fontFamily: "var(--font-sans)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 3 }}>
      <i data-lucide="user" style={{ width: 8, height: 8 }}></i>
      Personal
    </span>
  );
}

function PromoteButton({ item, currentRole, onPromote }) {
  if (item.scope === "team") return null;
  if (item.pendingPromotion) return (
    <span style={{ fontSize: 11, color: "#C28A3D", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4 }}>
      <i data-lucide="clock" style={{ width: 11, height: 11 }}></i>
      Awaiting admin
    </span>
  );
  const label = currentRole === "admin" ? "Make team" : "Suggest to team";
  return (
    <button onClick={() => onPromote(item.id)} style={{
      padding: "4px 10px", borderRadius: 6, fontSize: 11, cursor: "pointer",
      border: "1px solid var(--border)", background: "transparent",
      color: "var(--fg-2)", fontFamily: "var(--font-sans)",
      display: "flex", alignItems: "center", gap: 4, transition: "all 120ms",
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--fg-2)"; }}
    >
      <i data-lucide="arrow-up-circle" style={{ width: 11, height: 11 }}></i>
      {label}
    </button>
  );
}

function SectionHeader({ title, count, onAdd, addLabel }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{title}</span>
        <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 999, background: "var(--bg-quiet)", color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{count}</span>
      </div>
      {onAdd && (
        <button onClick={onAdd} style={{
          padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)",
          background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer",
          fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4,
        }}>
          <i data-lucide="plus" style={{ width: 11, height: 11 }}></i>
          {addLabel || "Add"}
        </button>
      )}
    </div>
  );
}

// ─── COMPONENT EDITOR ─────────────────────────────────────────────────────────

function ComponentEditor({ component, onClose }) {
  const [html, setHtml] = useState(component.html);
  const [activePane, setActivePane] = useState("split");

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(31,30,27,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 3000, padding: 32,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: "min(900px, 100%)", height: "min(600px, 90vh)",
        background: "var(--bg)", borderRadius: 14,
        border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
        display: "flex", flexDirection: "column", overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{ padding: "12px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--fg)", letterSpacing: "-0.01em", flex: 1 }}>{component.name}</span>
          <ScopeBadge scope={component.scope} />
          {/* View tabs */}
          <div style={{ display: "flex", gap: 2 }}>
            {["split","html","preview"].map(t => (
              <button key={t} onClick={() => setActivePane(t)} style={{
                padding: "4px 10px", borderRadius: 5, border: 0,
                background: activePane === t ? "var(--bg-quiet)" : "transparent",
                color: activePane === t ? "var(--fg)" : "var(--fg-2)",
                fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)",
                textTransform: "capitalize",
              }}>{t}</button>
            ))}
          </div>
          <div style={{ width: 1, height: 16, background: "var(--border)" }} />
          <button style={{ padding: "5px 12px", borderRadius: 6, border: 0, background: "var(--accent)", color: "#fff", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>Save</button>
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="x" style={{ width: 14, height: 14 }}></i>
          </button>
        </div>

        {/* Editor body */}
        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          {/* HTML source */}
          {(activePane === "split" || activePane === "html") && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: activePane === "split" ? "1px solid var(--border)" : "none" }}>
              <div style={{ padding: "5px 14px", background: "var(--bg-raised)", borderBottom: "1px solid var(--border)", fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                <i data-lucide="code-2" style={{ width: 10, height: 10 }}></i> HTML source
              </div>
              <textarea
                value={html}
                onChange={e => setHtml(e.target.value)}
                spellCheck={false}
                style={{
                  flex: 1, padding: "16px", border: 0, outline: "none", resize: "none",
                  fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.7,
                  background: "var(--bg-raised)", color: "var(--fg-1)",
                }}
              />
            </div>
          )}
          {/* Preview */}
          {(activePane === "split" || activePane === "preview") && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ padding: "5px 14px", background: "var(--bg)", borderBottom: "1px solid var(--border)", fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                <i data-lucide="eye" style={{ width: 10, height: 10 }}></i> rendered preview
              </div>
              <div style={{ flex: 1, overflowY: "auto", padding: "20px", background: "var(--bg)" }}>
                <div style={{ maxWidth: 500, margin: "0 auto", background: "#fff", borderRadius: 6, border: "1px solid var(--border)", padding: "8px", boxShadow: "var(--shadow-sm)" }}>
                  <div dangerouslySetInnerHTML={{ __html: html }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── LIBRARY TAB ──────────────────────────────────────────────────────────────

function LibraryTab({ currentRole }) {
  const [activeSection, setActiveSection] = useState("components");
  const [audiences, setAudiences] = useState(LIBRARY_AUDIENCES);
  const [kbItems, setKbItems] = useState(LIBRARY_KB);
  const [components, setComponents] = useState(LIBRARY_COMPONENTS);
  const [styleRules, setStyleRules] = useState(LIBRARY_STYLE_RULES);
  const [editingComponent, setEditingComponent] = useState(null);
  const [importingBraze, setImportingBraze] = useState(false);
  const [importDone, setImportDone] = useState(false);

  const pendingCount = [
    ...audiences, ...kbItems, ...components, ...styleRules
  ].filter(r => r.pendingPromotion).length;

  function promote(collection, setCollection, id) {
    setCollection(prev => prev.map(item =>
      item.id === id
        ? currentRole === "admin"
          ? { ...item, scope: "team", pendingPromotion: false }
          : { ...item, pendingPromotion: true }
        : item
    ));
  }

  function simulateBrazeImport() {
    setImportingBraze(true);
    setTimeout(() => { setImportingBraze(false); setImportDone(true); }, 1800);
  }

  const SECTIONS = [
    { id: "components", label: "Email components", icon: "layout-template", count: components.length },
    { id: "audiences",  label: "Audiences",        icon: "users",           count: audiences.length },
    { id: "knowledge",  label: "Knowledge base",   icon: "database",        count: kbItems.length },
    { id: "style",      label: "Style rules",      icon: "book-open",       count: styleRules.length },
  ];

  return (
    <div style={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>
      {/* Section nav */}
      <div style={{ width: 200, borderRight: "1px solid var(--border)", padding: "12px 8px", flexShrink: 0, display: "flex", flexDirection: "column" }}>
        {SECTIONS.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
            display: "flex", alignItems: "center", gap: 8,
            width: "100%", padding: "8px 10px", borderRadius: 6, border: 0,
            background: activeSection === s.id ? "rgba(15,100,121,0.1)" : "transparent",
            color: activeSection === s.id ? "var(--fg)" : "var(--fg-1)",
            fontSize: 13, fontFamily: "var(--font-sans)", cursor: "pointer",
            fontWeight: activeSection === s.id ? 500 : 400, textAlign: "left",
            transition: "all 120ms",
          }}>
            <i data-lucide={s.icon} style={{ width: 14, height: 14, color: activeSection === s.id ? "var(--accent)" : "var(--fg-3)" }}></i>
            <span style={{ flex: 1 }}>{s.label}</span>
            <span style={{ fontSize: 11, color: "var(--fg-3)" }}>{s.count}</span>
          </button>
        ))}

        {pendingCount > 0 && currentRole === "admin" && (
          <div style={{ marginTop: "auto", padding: "10px", borderRadius: 8, background: "rgba(194,138,61,0.08)", border: "1px solid rgba(194,138,61,0.2)" }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: "#C28A3D", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
              <i data-lucide="clock" style={{ width: 11, height: 11 }}></i>
              {pendingCount} pending promotion{pendingCount > 1 ? "s" : ""}
            </div>
            <div style={{ fontSize: 10, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 3 }}>Review requests from editors</div>
          </div>
        )}
      </div>

      {/* Section content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>

        {/* ── EMAIL COMPONENTS ── */}
        {activeSection === "components" && (
          <div>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Email components</div>
                <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
                  Reusable HTML blocks injected into generated emails. Team components are available to everyone; personal ones are yours only.
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <button onClick={simulateBrazeImport} style={{
                  padding: "7px 12px", borderRadius: 7, border: "1px solid var(--border)",
                  background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer",
                  fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5,
                }}>
                  {importingBraze ? (
                    <><div style={{ width: 12, height: 12, borderRadius: 999, border: "2px solid var(--border)", borderTopColor: "var(--accent)", animation: "spin 600ms linear infinite" }} />Importing…</>
                  ) : importDone ? (
                    <><i data-lucide="check" style={{ width: 12, height: 12, color: "#5B8A6B" }}></i>Braze synced</>
                  ) : (
                    <><i data-lucide="send" style={{ width: 12, height: 12 }}></i>Import from Braze</>
                  )}
                </button>
                <button style={{ padding: "7px 12px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 5 }}>
                  <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
                  New component
                </button>
              </div>
            </div>

            {/* Group by category */}
            {[...new Set(components.map(c => c.category))].map(cat => (
              <div key={cat} style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 8 }}>{cat}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {components.filter(c => c.category === cat).map(comp => (
                    <div key={comp.id} style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "12px 14px", borderRadius: 10,
                      border: `1px solid ${comp.pendingPromotion ? "rgba(194,138,61,0.3)" : "var(--border)"}`,
                      background: comp.pendingPromotion ? "rgba(194,138,61,0.04)" : "var(--bg)",
                    }}>
                      {/* HTML preview chip */}
                      <div style={{ width: 48, height: 36, borderRadius: 6, background: "var(--bg-quiet)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
                        <i data-lucide="layout-template" style={{ width: 16, height: 16, color: "var(--fg-3)" }}></i>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{comp.name}</span>
                          <ScopeBadge scope={comp.scope} pendingPromotion={comp.pendingPromotion} />
                          <span style={{ fontSize: 10, padding: "1px 5px", borderRadius: 999, background: "var(--bg-quiet)", color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
                            {comp.source === "braze" ? "Braze" : "Custom"}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{comp.desc}</div>
                        <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 2 }}>Used in {comp.usedIn} emails · Last used {comp.lastUsed}{comp.owner ? ` · ${comp.owner}` : ""}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                        <PromoteButton item={comp} currentRole={currentRole} onPromote={id => promote(components, setComponents, id)} />
                        <button onClick={() => setEditingComponent(comp)} style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4 }}>
                          <i data-lucide="code-2" style={{ width: 11, height: 11 }}></i>
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── AUDIENCES ── */}
        {activeSection === "audiences" && (
          <div>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Audiences</div>
                <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Braze segments sync automatically. Manual segments can be promoted to team resources.</div>
              </div>
              <button style={{ padding: "7px 12px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
                Add segment
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {audiences.map(aud => (
                <div key={aud.id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10,
                  border: `1px solid ${aud.pendingPromotion ? "rgba(194,138,61,0.3)" : "var(--border)"}`,
                  background: aud.pendingPromotion ? "rgba(194,138,61,0.04)" : "var(--bg)",
                }}>
                  <span style={{ width: 10, height: 10, borderRadius: 999, background: aud.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{aud.name}</span>
                      <ScopeBadge scope={aud.scope} pendingPromotion={aud.pendingPromotion} />
                      {aud.source === "braze" && (
                        <span style={{ fontSize: 10, padding: "1px 5px", borderRadius: 999, background: "rgba(91,138,107,0.08)", color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>
                          <i data-lucide="refresh-cw" style={{ width: 8, height: 8, display: "inline" }}></i> Synced {aud.synced}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{aud.desc}{aud.owner ? ` · ${aud.owner}` : ""}</div>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", flexShrink: 0 }}>{aud.count}</span>
                  <PromoteButton item={aud} currentRole={currentRole} onPromote={id => promote(audiences, setAudiences, id)} />
                  <button style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
                    <i data-lucide="more-horizontal" style={{ width: 14, height: 14 }}></i>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── KNOWLEDGE BASE ── */}
        {activeSection === "knowledge" && (
          <div>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Knowledge base</div>
                <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Documents the AI references when generating and reviewing content. Team docs are available to all users.</div>
              </div>
              <button style={{ padding: "7px 12px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                <i data-lucide="upload" style={{ width: 12, height: 12 }}></i>
                Upload document
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {kbItems.map(kb => (
                <div key={kb.id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10,
                  border: "1px solid var(--border)", background: "var(--bg)",
                }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--bg-quiet)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <i data-lucide={kb.icon} style={{ width: 16, height: 16, color: "var(--fg-3)" }}></i>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{kb.name}</span>
                      <ScopeBadge scope={kb.scope} />
                      {kb.version && <span style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-mono)" }}>{kb.version}</span>}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{kb.desc}</div>
                    <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 2 }}>{kb.size} · Updated {kb.updated}{kb.owner ? ` · ${kb.owner}` : ""}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                    <PromoteButton item={kb} currentRole={currentRole} onPromote={id => promote(kbItems, setKbItems, id)} />
                    <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>View</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── STYLE RULES ── */}
        {activeSection === "style" && (
          <div>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Style rule sets</div>
                <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Saved collections of style rules. Team rule sets apply to everyone; personal ones are yours only.</div>
              </div>
              <button style={{ padding: "7px 12px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
                New rule set
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {styleRules.map(sr => (
                <div key={sr.id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10,
                  border: `1px solid ${sr.pendingPromotion ? "rgba(194,138,61,0.3)" : "var(--border)"}`,
                  background: sr.pendingPromotion ? "rgba(194,138,61,0.04)" : "var(--bg)",
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{sr.name}</span>
                      <ScopeBadge scope={sr.scope} pendingPromotion={sr.pendingPromotion} />
                      {sr.locked && <i data-lucide="lock" style={{ width: 10, height: 10, color: "var(--fg-3)" }}></i>}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{sr.desc}</div>
                    <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 2 }}>{sr.rules} rules{sr.owner ? ` · ${sr.owner}` : ""}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                    <PromoteButton item={sr} currentRole={currentRole} onPromote={id => promote(styleRules, setStyleRules, id)} />
                    {!sr.locked && <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Edit</button>}
                    <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Use</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Component editor modal */}
      {editingComponent && (
        <ComponentEditor component={editingComponent} onClose={() => setEditingComponent(null)} />
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

window.LibraryTab = LibraryTab;
