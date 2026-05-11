
// Sidebar v2 — scope-aware navigation (Mine / Team)
// Clean hierarchy, collapsible sections, inline quick-add

const { useState } = React;

// ─── NAV DATA ─────────────────────────────────────────────────────────────────

const NAV_DATA = {
  mine: {
    label: "My work",
    sections: [
      {
        id: "my-campaigns", label: "Campaigns", icon: "layout-template",
        items: [
          { id: "campaign-1", label: "ISA Season 2025", meta: "8 emails", status: "active" },
          { id: "campaign-2", label: "Pension Transfer Drive", meta: "5 emails", status: "draft" },
        ],
      },
      {
        id: "my-oneoff", label: "One-off comms", icon: "file-text",
        items: [
          { id: "oneoff-1", label: "Market volatility notice", meta: "Sent", status: "sent" },
          { id: "oneoff-2", label: "Platform downtime alert", meta: "Draft", status: "draft" },
        ],
      },
    ],
  },
  team: {
    label: "Team",
    sections: [
      {
        id: "team-campaigns", label: "Campaigns", icon: "layout-template",
        items: [
          { id: "campaign-3", label: "Junior ISA Launch", meta: "3 emails", status: "fca-review" },
        ],
      },
      {
        id: "team-oneoff", label: "One-off comms", icon: "file-text",
        items: [
          { id: "oneoff-3", label: "Fee change notice", meta: "Approved", status: "sent" },
        ],
      },
      {
        id: "servicing", label: "Servicing", icon: "layers",
        items: [
          { id: "servicing-1", label: "Batch templates", meta: "172", status: "batch" },
        ],
      },
    ],
  },
};

const STATUS_COLORS = {
  active:       "#0F6479",
  draft:        "#B8B4A4",
  "fca-review": "#C28A3D",
  sent:         "#5B8A6B",
  batch:        "#4A6C8C",
};

const STATUS_LABELS = {
  active:       "Active",
  draft:        "Draft",
  "fca-review": "FCA review",
  sent:         "Sent",
  batch:        "Batch",
};

// ─── NAV ITEM ─────────────────────────────────────────────────────────────────

function NavItem({ item, isActive, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const col = STATUS_COLORS[item.status] || "#B8B4A4";

  return (
    <button
      onClick={() => onSelect(item.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "center", gap: 8,
        width: "100%", textAlign: "left",
        padding: "6px 10px 6px 22px",
        borderRadius: 6, border: 0,
        background: isActive ? "rgba(15,100,121,0.10)" : hovered ? "rgba(31,30,27,0.04)" : "transparent",
        color: "var(--fg-1)",
        fontSize: 12, fontFamily: "var(--font-sans)",
        cursor: "pointer", transition: "background 100ms",
      }}>
      {/* Status dot */}
      <span style={{ width: 6, height: 6, borderRadius: 999, background: col, flexShrink: 0 }} />
      <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontWeight: isActive ? 500 : 400, color: isActive ? "var(--fg)" : "var(--fg-1)" }}>
        {item.label}
      </span>
      <span style={{ fontSize: 10, color: "var(--fg-3)", flexShrink: 0 }}>{item.meta}</span>
    </button>
  );
}

// ─── SECTION ──────────────────────────────────────────────────────────────────

function NavSection({ section, activeId, onSelect, onNew, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  const [hoveringHeader, setHoveringHeader] = useState(false);

  return (
    <div style={{ marginBottom: 2 }}>
      {/* Section header */}
      <div
        style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 8px 3px", cursor: "pointer" }}
        onMouseEnter={() => setHoveringHeader(true)}
        onMouseLeave={() => setHoveringHeader(false)}
      >
        <button onClick={() => setOpen(o => !o)} style={{
          display: "flex", alignItems: "center", gap: 5, flex: 1,
          background: "transparent", border: 0, cursor: "pointer", padding: 0,
        }}>
          <i data-lucide={open ? "chevron-down" : "chevron-right"} style={{ width: 11, height: 11, color: "var(--fg-3)", flexShrink: 0 }}></i>
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
            {section.label}
          </span>
        </button>
        {hoveringHeader && (
          <button
            onClick={e => { e.stopPropagation(); onNew && onNew(section.id); }}
            title={`New ${section.label.toLowerCase()}`}
            style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 2, borderRadius: 4, display: "flex" }}>
            <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
          </button>
        )}
      </div>

      {/* Items */}
      {open && (
        <div>
          {section.items.map(item => (
            <NavItem key={item.id} item={item} isActive={activeId === item.id} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SCOPE BLOCK ──────────────────────────────────────────────────────────────

function ScopeBlock({ scopeKey, data, activeId, onSelect, onNew, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  const isTeam = scopeKey === "team";

  return (
    <div style={{ marginBottom: 8 }}>
      {/* Scope header */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          width: "100%", padding: "8px 10px 6px", border: 0,
          background: "transparent", cursor: "pointer",
          textAlign: "left",
        }}>
        <div style={{
          width: 16, height: 16, borderRadius: 5, flexShrink: 0,
          background: isTeam ? "rgba(15,100,121,0.12)" : "var(--bg-quiet)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i data-lucide={isTeam ? "users" : "user"} style={{ width: 9, height: 9, color: isTeam ? "var(--accent)" : "var(--fg-3)" }}></i>
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: isTeam ? "var(--fg-1)" : "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
          {data.label}
        </span>
        <i data-lucide={open ? "chevron-down" : "chevron-right"} style={{ width: 11, height: 11, color: "var(--fg-3)", marginLeft: "auto" }}></i>
      </button>

      {open && (
        <div style={{ paddingLeft: 4 }}>
          {data.sections.map(section => (
            <NavSection
              key={section.id}
              section={section}
              activeId={activeId}
              onSelect={onSelect}
              onNew={onNew}
              defaultOpen={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── MAIN SIDEBAR ─────────────────────────────────────────────────────────────

function Sidebar({ activeId, onSelect, onJourneyChange, journey, currentRole, onOpenSettings }) {
  const [collapsed, setCollapsed] = useState(false);

  function handleNew(sectionId) {
    onJourneyChange && onJourneyChange("new");
  }

  return (
    <aside style={{
      width: collapsed ? 48 : 232,
      flexShrink: 0,
      background: "var(--bg-raised)",
      borderRight: "1px solid var(--border)",
      display: "flex", flexDirection: "column", height: "100%",
      transition: "width 200ms var(--ease-standard)",
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{
        height: 44, padding: "0 10px",
        display: "flex", alignItems: "center", gap: 8,
        borderBottom: "1px solid var(--border)", flexShrink: 0,
      }}>
        {!collapsed && (
          <button
            onClick={() => onJourneyChange && onJourneyChange("new")}
            style={{
              flex: 1, padding: "6px 10px",
              background: "var(--accent)", color: "#fff",
              border: 0, borderRadius: 7,
              fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 500,
              display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
            }}>
            <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
            New
          </button>
        )}
        {collapsed && (
          <button onClick={() => onJourneyChange && onJourneyChange("new")} title="New content" style={{ padding: 8, background: "transparent", border: 0, cursor: "pointer", color: "var(--accent)", display: "flex", borderRadius: 6 }}>
            <i data-lucide="plus" style={{ width: 16, height: 16 }}></i>
          </button>
        )}
        <button onClick={() => setCollapsed(c => !c)} style={{
          background: "transparent", border: 0, padding: 6, cursor: "pointer",
          color: "var(--fg-3)", borderRadius: 4, flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i data-lucide={collapsed ? "panel-left-open" : "panel-left-close"} style={{ width: 13, height: 13 }}></i>
        </button>
      </div>

      {/* Nav content */}
      {!collapsed && (
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 4px" }}>
          <ScopeBlock scopeKey="mine" data={NAV_DATA.mine} activeId={activeId} onSelect={onSelect} onNew={handleNew} defaultOpen={true} />
          <div style={{ height: 1, background: "var(--border)", margin: "4px 8px 8px" }} />
          <ScopeBlock scopeKey="team" data={NAV_DATA.team} activeId={activeId} onSelect={onSelect} onNew={handleNew} defaultOpen={true} />
        </div>
      )}

      {/* Collapsed icon nav */}
      {collapsed && (
        <div style={{ flex: 1, padding: "8px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          {[...NAV_DATA.mine.sections, ...NAV_DATA.team.sections].map(section => {
            const hasActive = section.items.some(i => i.id === activeId);
            return (
              <button key={section.id} onClick={() => section.items[0] && onSelect(section.items[0].id)} title={section.label} style={{
                width: 32, height: 32, borderRadius: 7, border: 0,
                background: hasActive ? "rgba(15,100,121,0.10)" : "transparent",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                color: hasActive ? "var(--accent)" : "var(--fg-3)",
              }}>
                <i data-lucide={section.icon} style={{ width: 15, height: 15 }}></i>
              </button>
            );
          })}
        </div>
      )}

      {/* User footer */}
      <div style={{
        padding: collapsed ? "10px 0" : "10px 12px",
        borderTop: "1px solid var(--border)",
        display: "flex", alignItems: "center",
        gap: 8, flexShrink: 0,
        justifyContent: collapsed ? "center" : "flex-start",
      }}>
        <button onClick={onOpenSettings} title="Settings" style={{
          width: 28, height: 28, borderRadius: 999, border: 0,
          background: "var(--hl-teal-700)", color: "#fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "var(--font-sans)", fontSize: 10, fontWeight: 600,
          cursor: "pointer", flexShrink: 0,
        }}>S</button>
        {!collapsed && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, color: "var(--fg)", fontWeight: 500, fontFamily: "var(--font-sans)" }}>Sarah K.</div>
            <div style={{ fontSize: 10, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Senior copywriter</div>
          </div>
        )}
      </div>
    </aside>
  );
}

window.Sidebar = Sidebar;
