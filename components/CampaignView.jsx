
// Campaign orchestration view — multi-email, multi-audience

const CAMPAIGN_DATA = {
  name: "ISA Season 2025",
  goal: "Drive top-ups before April 5 tax year end",
  startDate: "10 Mar 2025",
  endDate: "5 Apr 2025",
  audiences: ["Active investors", "Dormant accounts", "Cash ISA holders"],
  emails: [
    {
      id: "e1", name: "Warm-up: allowance reminder", sendDate: "10 Mar", status: "sent",
      audiences: ["Active investors", "Dormant accounts"],
      metrics: { sent: 142000, opens: "38.2%", clicks: "12.4%", fcaStatus: "ok" },
    },
    {
      id: "e2", name: "Mid-campaign: why invest now", sendDate: "20 Mar", status: "sent",
      audiences: ["Active investors"],
      metrics: { sent: 98000, opens: "34.7%", clicks: "9.8%", fcaStatus: "ok" },
    },
    {
      id: "e3", name: "Urgency: 2 weeks left", sendDate: "22 Mar", status: "draft",
      audiences: ["Active investors", "Cash ISA holders"],
      metrics: null, fcaStatus: "review",
    },
    {
      id: "e4", name: "Last chance: 48hrs", sendDate: "3 Apr", status: "draft",
      audiences: ["Active investors", "Dormant accounts", "Cash ISA holders"],
      metrics: null, fcaStatus: "not-started",
    },
    {
      id: "e5", name: "Re-engagement: missed allowance", sendDate: "8 Apr", status: "planned",
      audiences: ["Dormant accounts"],
      metrics: null, fcaStatus: "not-started",
    },
  ],
};

const STATUS_CONFIG = {
  sent: { label: "Sent", color: "#5B8A6B", bg: "rgba(91,138,107,0.1)", icon: "check-circle" },
  draft: { label: "Draft", color: "#0F6479", bg: "rgba(15,100,121,0.08)", icon: "file-edit" },
  planned: { label: "Planned", color: "#B8B4A4", bg: "rgba(184,180,164,0.15)", icon: "calendar" },
  "fca-review": { label: "FCA review", color: "#C28A3D", bg: "rgba(194,138,61,0.1)", icon: "shield" },
};

const FCA_STATUS = {
  ok: { label: "Passed", color: "#5B8A6B", icon: "shield-check" },
  review: { label: "In review", color: "#C28A3D", icon: "shield-alert" },
  "not-started": { label: "Not started", color: "#B8B4A4", icon: "shield-off" },
};

function AudiencePill({ name }) {
  return (
    <span style={{
      padding: "2px 8px", borderRadius: 999,
      background: "var(--bg-quiet)", border: "1px solid var(--border)",
      fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)",
      whiteSpace: "nowrap",
    }}>{name}</span>
  );
}

function EmailRow({ email, onOpen, isSelected }) {
  const st = STATUS_CONFIG[email.status] || STATUS_CONFIG.planned;
  const fca = FCA_STATUS[email.fcaStatus || "not-started"];

  return (
    <div onClick={() => onOpen(email.id)} style={{
      display: "grid",
      gridTemplateColumns: "2fr 100px 1fr 90px 80px 80px 40px",
      alignItems: "center", gap: 0,
      padding: "0 24px", height: 52,
      borderBottom: "1px solid var(--border)",
      background: isSelected ? "var(--hl-teal-50)" : "var(--bg)",
      cursor: "pointer",
      transition: "background 120ms",
    }}
    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "var(--bg-raised)"; }}
    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "var(--bg)"; }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <i data-lucide="mail" style={{ width: 14, height: 14, color: "var(--fg-3)", flexShrink: 0 }}></i>
        <span style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{email.name}</span>
      </div>
      <div>
        <span style={{
          fontSize: 11, padding: "3px 8px", borderRadius: 999,
          background: st.bg, color: st.color,
          fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 4, width: "fit-content",
        }}>
          <i data-lucide={st.icon} style={{ width: 10, height: 10 }}></i>
          {st.label}
        </span>
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {email.audiences.map(a => <AudiencePill key={a} name={a.split(" ")[0]} />)}
      </div>
      <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
        {email.sendDate}
      </div>
      <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)" }}>
        {email.metrics ? email.metrics.opens : "—"}
      </div>
      <div>
        <span style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4, color: fca.color }}>
          <i data-lucide={fca.icon} style={{ width: 11, height: 11 }}></i>
          {fca.label}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <button onClick={e => e.stopPropagation()} style={{
          background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4, borderRadius: 4,
        }}>
          <i data-lucide="more-horizontal" style={{ width: 14, height: 14 }}></i>
        </button>
      </div>
    </div>
  );
}

function CampaignView({ onOpenEmail }) {
  const [selectedEmail, setSelectedEmail] = React.useState(null);
  const [activeAudience, setActiveAudience] = React.useState("all");

  const filtered = activeAudience === "all"
    ? CAMPAIGN_DATA.emails
    : CAMPAIGN_DATA.emails.filter(e => e.audiences.some(a => a.toLowerCase().includes(activeAudience)));

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
      {/* Campaign header */}
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 10, fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 4 }}>Campaign</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, color: "var(--fg)", letterSpacing: "-0.01em" }}>{CAMPAIGN_DATA.name}</div>
            <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 4 }}>{CAMPAIGN_DATA.goal}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{CAMPAIGN_DATA.startDate} → {CAMPAIGN_DATA.endDate}</div>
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

        {/* Stats row */}
        <div style={{ display: "flex", gap: 24 }}>
          {[
            { label: "Emails", value: "5" },
            { label: "Audiences", value: "3" },
            { label: "Avg open rate", value: "36.5%" },
            { label: "Avg click rate", value: "11.1%" },
            { label: "FCA status", value: "2 issues" },
          ].map(stat => (
            <div key={stat.label}>
              <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 2 }}>{stat.label}</div>
              <div style={{ fontSize: 16, color: "var(--fg)", fontFamily: "var(--font-sans)", fontWeight: 500 }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Audience filter tabs */}
      <div style={{ padding: "0 24px", borderBottom: "1px solid var(--border)", display: "flex", gap: 4, background: "var(--bg)", flexShrink: 0 }}>
        {["all", "active", "dormant", "cash"].map(tab => (
          <button key={tab} onClick={() => setActiveAudience(tab)} style={{
            padding: "10px 14px", border: 0, background: "transparent",
            borderBottom: activeAudience === tab ? "2px solid var(--accent)" : "2px solid transparent",
            color: activeAudience === tab ? "var(--fg)" : "var(--fg-2)",
            fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)",
            fontWeight: activeAudience === tab ? 500 : 400, textTransform: "capitalize",
          }}>{tab === "all" ? "All audiences" : tab}</button>
        ))}
      </div>

      {/* Table header */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "2fr 100px 1fr 90px 80px 80px 40px",
        padding: "0 24px", height: 36,
        background: "var(--bg-raised)", borderBottom: "1px solid var(--border)",
        alignItems: "center", flexShrink: 0,
      }}>
        {["Email", "Status", "Audiences", "Send date", "Opens", "FCA", ""].map((h, i) => (
          <div key={i} style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{h}</div>
        ))}
      </div>

      {/* Email rows */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {filtered.map(email => (
          <EmailRow key={email.id} email={email} isSelected={selectedEmail === email.id}
            onOpen={id => { setSelectedEmail(id); onOpenEmail && onOpenEmail(id); }} />
        ))}
      </div>

      {/* Campaign insights bar */}
      <div style={{ padding: "12px 24px", borderTop: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
        <i data-lucide="bar-chart-2" style={{ width: 14, height: 14, color: "var(--fg-3)" }}></i>
        <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Based on prior ISA campaigns: subject lines with "allowance" outperform by 14%</span>
        <button style={{ marginLeft: "auto", fontSize: 12, color: "var(--accent)", background: "transparent", border: 0, cursor: "pointer", fontFamily: "var(--font-sans)" }}>View insights</button>
      </div>
    </div>
  );
}

window.CampaignView = CampaignView;
