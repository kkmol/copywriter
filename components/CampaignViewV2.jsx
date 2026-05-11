
// Enhanced Campaign view — multi-variant emails, audience management

const AUDIENCES = [
  { id: "aud-1", name: "Active investors", source: "braze", count: 98200, desc: "Customers who have traded in the last 90 days", color: "#0F6479" },
  { id: "aud-2", name: "Dormant accounts", source: "braze", count: 43800, desc: "No login in 180+ days, ISA balance > £0", color: "#C28A3D" },
  { id: "aud-3", name: "Cash ISA holders", source: "braze", count: 31500, desc: "ISA type = Cash, no stocks & shares ISA held", color: "#4A6C8C" },
  { id: "aud-4", name: "High-value prospects", source: "manual", count: 12400, desc: "Portfolio > £50k, no ISA top-up this year", color: "#5B8A6B" },
];

const CAMPAIGN_V2 = {
  name: "ISA Season 2025",
  goal: "Drive ISA top-ups before 5 April tax year end",
  emails: [
    {
      id: "e1", name: "Warm-up: allowance reminder", sendDate: "10 Mar", status: "sent",
      variants: [
        { audienceId: "aud-1", subject: "Your ISA allowance — act before 5 April", openRate: "41.2%", clickRate: "13.8%", status: "sent" },
        { audienceId: "aud-2", subject: "You still have £8,200 of ISA allowance left", openRate: "28.4%", clickRate: "7.2%", status: "sent" },
        { audienceId: "aud-3", subject: "Is your cash ISA working as hard as it could?", openRate: "35.1%", clickRate: "9.4%", status: "sent" },
      ],
    },
    {
      id: "e2", name: "Mid-campaign: why invest now", sendDate: "20 Mar", status: "draft",
      variants: [
        { audienceId: "aud-1", subject: "Markets are up — your ISA isn't going to fill itself", openRate: null, clickRate: null, status: "draft", fcaFlag: true },
        { audienceId: "aud-4", subject: "High-value ISA strategies for 2025–26", openRate: null, clickRate: null, status: "draft" },
      ],
    },
    {
      id: "e3", name: "Urgency: 2 weeks left", sendDate: "22 Mar", status: "planned",
      variants: [
        { audienceId: "aud-1", subject: "14 days to use your £20,000 ISA allowance", openRate: null, clickRate: null, status: "planned" },
        { audienceId: "aud-2", subject: "Still haven't used your ISA? Here's why now", openRate: null, clickRate: null, status: "planned" },
        { audienceId: "aud-3", subject: "Switch to a stocks & shares ISA before April", openRate: null, clickRate: null, status: "planned" },
      ],
    },
    {
      id: "e4", name: "Last chance: 48hrs", sendDate: "3 Apr", status: "planned",
      variants: [
        { audienceId: "aud-1", subject: "48 hours left to use your ISA allowance", openRate: null, clickRate: null, status: "planned" },
        { audienceId: "aud-2", subject: "Last chance — your ISA allowance expires Friday", openRate: null, clickRate: null, status: "planned" },
      ],
    },
  ],
};

const AUDIENCE_COLORS = Object.fromEntries(AUDIENCES.map(a => [a.id, a.color]));

function AudienceTag({ audienceId, small }) {
  const aud = AUDIENCES.find(a => a.id === audienceId);
  if (!aud) return null;
  const col = aud.color;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: small ? "1px 6px" : "3px 8px",
      borderRadius: 999, fontSize: small ? 10 : 11,
      background: col + "18", color: col,
      border: `1px solid ${col}30`,
      fontFamily: "var(--font-sans)", fontWeight: 500,
      whiteSpace: "nowrap",
    }}>
      <span style={{ width: 5, height: 5, borderRadius: 999, background: col, flexShrink: 0 }} />
      {small ? aud.name.split(" ")[0] : aud.name}
    </span>
  );
}

// Audience management panel
function AudiencePanel({ onClose }) {
  const [showAdd, setShowAdd] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newDesc, setNewDesc] = React.useState("");

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(31,30,27,0.45)",
      display: "flex", alignItems: "flex-start", justifyContent: "flex-end",
      zIndex: 1500,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: 420, height: "100%", background: "var(--bg)",
        borderLeft: "1px solid var(--border)",
        display: "flex", flexDirection: "column",
        boxShadow: "var(--shadow-lg)",
        animation: "slideInRight 200ms var(--ease-standard)",
      }}>
        <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em" }}>Audience segments</div>
            <div style={{ fontSize: 12, color: "var(--fg-2)", marginTop: 2, fontFamily: "var(--font-sans)" }}>Manage who receives each email variant</div>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="x" style={{ width: 16, height: 16 }}></i>
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
          {/* Braze-connected segments */}
          <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8, fontFamily: "var(--font-sans)" }}>
            <i data-lucide="send" style={{ width: 10, height: 10, display: "inline-block", marginRight: 4 }}></i>
            Imported from Braze
          </div>
          {AUDIENCES.filter(a => a.source === "braze").map(aud => (
            <div key={aud.id} style={{
              padding: "14px 16px", marginBottom: 8, borderRadius: 10,
              background: "var(--bg-raised)", border: "1px solid var(--border)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: aud.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", flex: 1 }}>{aud.name}</span>
                <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{(aud.count / 1000).toFixed(0)}k</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.5, marginBottom: 8 }}>{aud.desc}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "rgba(91,138,107,0.08)", color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>
                  <i data-lucide="refresh-cw" style={{ width: 9, height: 9, display: "inline-block", marginRight: 3 }}></i>
                  Synced 2h ago
                </span>
              </div>
            </div>
          ))}

          {/* Manually defined segments */}
          <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", margin: "16px 0 8px", fontFamily: "var(--font-sans)" }}>Manual segments</div>
          {AUDIENCES.filter(a => a.source === "manual").map(aud => (
            <div key={aud.id} style={{
              padding: "14px 16px", marginBottom: 8, borderRadius: 10,
              background: "var(--bg-raised)", border: "1px solid var(--border)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: aud.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", flex: 1 }}>{aud.name}</span>
                <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{(aud.count / 1000).toFixed(0)}k</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>{aud.desc}</div>
            </div>
          ))}

          {/* Add new */}
          {showAdd ? (
            <div style={{ padding: "14px 16px", borderRadius: 10, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
              <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Segment name" style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 13, fontFamily: "var(--font-sans)", background: "var(--bg)", marginBottom: 8, outline: "none" }} />
              <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Filter logic or description…" rows={2} style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", marginBottom: 8, resize: "none", outline: "none" }} />
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "7px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", color: "var(--fg-1)" }}>Cancel</button>
                <button style={{ flex: 1, padding: "7px", borderRadius: 6, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>Add segment</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAdd(true)} style={{
              width: "100%", padding: "10px 16px", borderRadius: 10,
              border: "1px dashed var(--border)", background: "transparent",
              color: "var(--fg-2)", fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)",
              display: "flex", alignItems: "center", gap: 8, justifyContent: "center",
            }}>
              <i data-lucide="plus" style={{ width: 14, height: 14 }}></i>
              Add segment
            </button>
          )}
        </div>
        <style>{`@keyframes slideInRight { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
      </div>
    </div>
  );
}

// Email node with expandable variants
function EmailNode({ email, onOpenVariant, isExpanded, onToggle }) {
  const sentVariants = email.variants.filter(v => v.status === "sent");
  const avgOpen = sentVariants.length > 0
    ? (sentVariants.reduce((s, v) => s + parseFloat(v.openRate), 0) / sentVariants.length).toFixed(1) + "%"
    : null;
  const hasFcaFlag = email.variants.some(v => v.fcaFlag);

  const STATUS_CFG = {
    sent: { color: "#5B8A6B", label: "Sent" },
    draft: { color: "#0F6479", label: "Draft" },
    planned: { color: "#B8B4A4", label: "Planned" },
  };
  const st = STATUS_CFG[email.status] || STATUS_CFG.planned;

  return (
    <div style={{ marginBottom: 8 }}>
      {/* Email header row */}
      <div
        onClick={onToggle}
        style={{
          display: "grid", gridTemplateColumns: "28px 1fr 100px 80px 70px 80px",
          alignItems: "center", gap: 0,
          padding: "0 24px", height: 52,
          background: isExpanded ? "var(--hl-teal-50)" : "var(--bg)",
          borderTop: "1px solid var(--border)",
          borderBottom: isExpanded ? "none" : "1px solid var(--border)",
          cursor: "pointer", transition: "background 120ms",
        }}
        onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = "var(--bg-raised)"; }}
        onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = "var(--bg)"; }}
      >
        <i data-lucide={isExpanded ? "chevron-down" : "chevron-right"} style={{ width: 14, height: 14, color: "var(--fg-3)" }}></i>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <i data-lucide="mail" style={{ width: 14, height: 14, color: "var(--fg-3)", flexShrink: 0 }}></i>
          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{email.name}</span>
          {hasFcaFlag && <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 999, background: "rgba(176,70,60,0.08)", color: "#B0463C", fontFamily: "var(--font-sans)", fontWeight: 500, flexShrink: 0 }}>FCA</span>}
          <span style={{ fontSize: 11, padding: "2px 7px", borderRadius: 999, background: "var(--bg-quiet)", color: "var(--fg-3)", fontFamily: "var(--font-sans)", flexShrink: 0 }}>{email.variants.length} variants</span>
        </div>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, color: st.color, background: st.color + "15", fontFamily: "var(--font-sans)", fontWeight: 500, width: "fit-content" }}>{st.label}</span>
        <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{email.sendDate}</span>
        <span style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-sans)", fontWeight: avgOpen ? 500 : 400 }}>{avgOpen || "—"}</span>
        <button onClick={e => { e.stopPropagation(); }} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4, borderRadius: 4, display: "flex" }}>
          <i data-lucide="more-horizontal" style={{ width: 14, height: 14 }}></i>
        </button>
      </div>

      {/* Variants */}
      {isExpanded && (
        <div style={{ background: "var(--bg-raised)", borderBottom: "1px solid var(--border)" }}>
          {email.variants.map((variant, i) => {
            const aud = AUDIENCES.find(a => a.id === variant.audienceId);
            return (
              <div key={i}
                onClick={() => onOpenVariant(email.id, variant.audienceId)}
                style={{
                  display: "grid", gridTemplateColumns: "28px 1fr 100px 80px 70px 80px",
                  alignItems: "center", gap: 0,
                  padding: "0 24px", height: 44,
                  borderTop: "1px solid var(--border)",
                  cursor: "pointer", transition: "background 120ms",
                }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(15,100,121,0.04)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <div /> {/* indent spacer */}
                <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, paddingLeft: 18 }}>
                  <span style={{ width: 1, height: 24, background: "var(--border)", flexShrink: 0 }} />
                  <AudienceTag audienceId={variant.audienceId} small />
                  <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{variant.subject}</span>
                  {variant.fcaFlag && <i data-lucide="shield-alert" style={{ width: 12, height: 12, color: "#C28A3D", flexShrink: 0 }}></i>}
                </div>
                <div />
                <div />
                <span style={{ fontSize: 12, color: variant.openRate ? "var(--fg)" : "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
                  {variant.openRate || "—"}
                </span>
                <button onClick={e => { e.stopPropagation(); onOpenVariant(email.id, variant.audienceId); }} style={{
                  padding: "4px 10px", borderRadius: 6, border: "1px solid var(--border)",
                  background: "var(--bg)", color: "var(--fg-1)",
                  fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)",
                }}>Edit</button>
              </div>
            );
          })}

          {/* Add variant */}
          <div style={{ padding: "8px 24px 10px 72px" }}>
            <button style={{
              padding: "5px 12px", borderRadius: 6,
              border: "1px dashed var(--border)", background: "transparent",
              color: "var(--fg-3)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
              Add variant for another audience
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CampaignViewV2({ onOpenEmail, analyticsMode }) {
  const [expandedEmails, setExpandedEmails] = React.useState(new Set(["e1", "e2"]));
  const [showAudiencePanel, setShowAudiencePanel] = React.useState(false);
  const [analyticsEmailId, setAnalyticsEmailId] = React.useState("e1");

  function toggleEmail(id) {
    setExpandedEmails(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const totalReach = AUDIENCES.reduce((s, a) => s + a.count, 0);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
      {/* Campaign header */}
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 10, fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 4 }}>Campaign · ISA Season 2025</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, color: "var(--fg)", letterSpacing: "-0.01em" }}>{CAMPAIGN_V2.goal}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowAudiencePanel(true)} style={{
              padding: "7px 14px", borderRadius: 7, border: "1px solid var(--border)",
              background: "transparent", color: "var(--fg-1)",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <i data-lucide="users" style={{ width: 13, height: 13 }}></i>
              Manage audiences
            </button>
            <button style={{
              padding: "7px 14px", borderRadius: 7, border: 0,
              background: "var(--accent)", color: "#fff",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <i data-lucide="plus" style={{ width: 13, height: 13 }}></i>
              Add email
            </button>
          </div>
        </div>

        {/* Audience pills + stats */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {AUDIENCES.filter(a => CAMPAIGN_V2.emails.some(e => e.variants.some(v => v.audienceId === a.id))).map(aud => (
            <AudienceTag key={aud.id} audienceId={aud.id} />
          ))}
          <span style={{ fontSize: 12, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginLeft: 4 }}>
            · {(AUDIENCES.filter(a => CAMPAIGN_V2.emails.some(e => e.variants.some(v => v.audienceId === a.id))).reduce((s, a) => s + a.count, 0) / 1000).toFixed(0)}k total reach
          </span>
        </div>
      </div>

      {/* Table header */}
      <div style={{
        display: "grid", gridTemplateColumns: "28px 1fr 100px 80px 70px 80px",
        padding: "0 24px", height: 36,
        background: "var(--bg-raised)", borderBottom: "1px solid var(--border)",
        alignItems: "center", flexShrink: 0,
      }}>
        <div />
        {["Email / variant", "Status", "Send date", "Avg open", ""].map((h, i) => (
          <div key={i} style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{h}</div>
        ))}
      </div>

      {/* Email nodes */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {CAMPAIGN_V2.emails.map(email => (
          <EmailNode
            key={email.id}
            email={email}
            isExpanded={expandedEmails.has(email.id)}
            onToggle={() => toggleEmail(email.id)}
            onOpenVariant={(emailId, audienceId) => {
              setAnalyticsEmailId(emailId);
              onOpenEmail && onOpenEmail(emailId);
            }}
          />
        ))}
      </div>

      {/* Analytics panel — shown for sent emails */}
      {analyticsEmailId && typeof AnalyticsPanel !== "undefined" && (
        <AnalyticsPanel
          emailId={analyticsEmailId}
          onClose={() => setAnalyticsEmailId(null)}
        />
      )}

      {/* Insights bar */}
      <div style={{ padding: "10px 24px", borderTop: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <i data-lucide="trending-up" style={{ width: 13, height: 13, color: "var(--fg-3)" }}></i>
        <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
          Active investor variants outperform dormant by 12.8pp on open rate. Consider stronger re-engagement hook for dormant send 2.
        </span>
        <button style={{ marginLeft: "auto", fontSize: 12, color: "var(--accent)", background: "transparent", border: 0, cursor: "pointer", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4 }}>
          <i data-lucide="sparkles" style={{ width: 12, height: 12 }}></i>
          Apply AI suggestion
        </button>
      </div>

      {showAudiencePanel && <AudiencePanel onClose={() => setShowAudiencePanel(false)} />}
    </div>
  );
}

window.CampaignViewV2 = CampaignViewV2;
