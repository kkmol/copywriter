
// Audit trail drawer — floating history button + full compliance log
// Tabs: Timeline · FCA log · Versions · Approvals
// Includes approval workflow (simple + multi-stage)

const { useState, useEffect } = React;

// ─── MOCK AUDIT DATA ──────────────────────────────────────────────────────────

const AUDIT_TIMELINE = [
  { id: "ev-1",  ts: "Today, 14:32", user: "Sarah K.", avatar: "SK", action: "Submitted for FCA review", type: "submit", icon: "send" },
  { id: "ev-2",  ts: "Today, 14:28", user: "Sarah K.", avatar: "SK", action: "Accepted FCA fix — COBS 4.5.2 paragraph 1", type: "fca-fix", icon: "shield-check" },
  { id: "ev-3",  ts: "Today, 14:25", user: "Sarah K.", avatar: "SK", action: "Rejected variant 1, selected variant 2 for COBS 4.2.1", type: "fca-fix", icon: "shield-check" },
  { id: "ev-4",  ts: "Today, 14:20", user: "Priya M.", avatar: "PM", action: "Edited paragraph 2 — 'yours to keep, every year, for life' revised", type: "edit", icon: "pencil" },
  { id: "ev-5",  ts: "Today, 14:08", user: "Priya M.", avatar: "PM", action: "FCA scan completed — 2 issues found (1 high, 1 medium)", type: "scan", icon: "shield-alert" },
  { id: "ev-6",  ts: "Today, 13:55", user: "Priya M.", avatar: "PM", action: "Draft created from brief — ISA Season 2025 urgency email", type: "create", icon: "file-plus" },
  { id: "ev-7",  ts: "Today, 13:40", user: "Priya M.", avatar: "PM", action: "AI generation started — FCA scan + email drafting prompts used", type: "ai", icon: "sparkles" },
];

const FCA_LOG = [
  {
    id: "fca-log-1",
    rule: "COBS 4.5.2",
    severity: "high",
    issue: "Risk not prominently disclosed",
    offendingText: "Once 5 April passes, that allowance is gone for good — you cannot carry it forward.",
    flaggedBy: "AI scan",
    flaggedAt: "Today, 14:08",
    status: "resolved",
    resolvedBy: "Sarah K.",
    resolvedAt: "Today, 14:28",
    variantChosen: 2,
    acceptedText: "Your 2024–25 ISA allowance expires on 5 April and cannot be rolled over. As with all investments, your capital is at risk.",
  },
  {
    id: "fca-log-2",
    rule: "COBS 4.2.1",
    severity: "medium",
    issue: "Absolute benefit claim without qualification",
    offendingText: "Any growth inside your ISA is yours to keep, every year, for life.",
    flaggedBy: "AI scan",
    flaggedAt: "Today, 14:08",
    status: "resolved",
    resolvedBy: "Sarah K.",
    resolvedAt: "Today, 14:25",
    variantChosen: 1,
    acceptedText: "Returns inside your ISA are generally sheltered from income tax and capital gains tax — though tax rules can change and depend on your circumstances.",
  },
  {
    id: "fca-log-3",
    rule: "Style — Tone",
    severity: "low",
    issue: "Informal language: 'gone for good'",
    offendingText: "that allowance is gone for good",
    flaggedBy: "Style guide check",
    flaggedAt: "Today, 14:08",
    status: "dismissed",
    resolvedBy: "Sarah K.",
    resolvedAt: "Today, 14:30",
    variantChosen: null,
    acceptedText: null,
  },
];

const VERSIONS = [
  {
    v: "v4", ts: "Today, 14:32", author: "Sarah K.", label: "Submitted for review",
    wordCount: 187, changeDesc: "FCA fixes applied to paragraphs 1 and 2",
    active: true,
  },
  {
    v: "v3", ts: "Today, 14:20", author: "Priya M.", label: "Post-edit",
    wordCount: 193, changeDesc: "Paragraph 2 manually revised",
    active: false,
  },
  {
    v: "v2", ts: "Today, 14:08", author: "AI", label: "After FCA scan",
    wordCount: 198, changeDesc: "No changes — pre-fix snapshot",
    active: false,
  },
  {
    v: "v1", ts: "Today, 13:55", author: "AI", label: "Initial draft",
    wordCount: 201, changeDesc: "Generated from brief",
    active: false,
  },
];

// ─── APPROVAL WORKFLOW DATA ───────────────────────────────────────────────────

const SIMPLE_WORKFLOW = {
  stages: ["Draft", "In review", "Approved"],
  current: 1, // In review
};

const MULTI_WORKFLOW = {
  stages: ["Draft", "FCA review", "Legal sign-off", "Approved", "Published"],
  current: 1, // FCA review
  assignees: {
    "FCA review": { name: "James O.", avatar: "JO", role: "Senior compliance" },
    "Legal sign-off": { name: "Maya R.", avatar: "MR", role: "Legal counsel" },
    "Approved": { name: "Sarah K.", avatar: "SK", role: "Head of marketing" },
  },
};

// ─── TIMELINE TAB ─────────────────────────────────────────────────────────────

function TimelineTab() {
  const TYPE_COLORS = {
    submit: "#0F6479", "fca-fix": "#5B8A6B", edit: "#6B6A60",
    scan: "#C28A3D", create: "#4A6C8C", ai: "#0F6479",
  };

  return (
    <div style={{ padding: "16px 20px", overflowY: "auto", flex: 1 }}>
      <div style={{ position: "relative" }}>
        {/* Vertical line */}
        <div style={{ position: "absolute", left: 11, top: 8, bottom: 0, width: 1, background: "var(--border)" }} />
        {AUDIT_TIMELINE.map((ev, i) => (
          <div key={ev.id} style={{ display: "flex", gap: 14, marginBottom: 16, position: "relative" }}>
            {/* Icon */}
            <div style={{
              width: 24, height: 24, borderRadius: 999, flexShrink: 0,
              background: TYPE_COLORS[ev.type] + "15",
              border: `1px solid ${TYPE_COLORS[ev.type]}30`,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: 1, background: "var(--bg)",
            }}>
              <i data-lucide={ev.icon} style={{ width: 11, height: 11, color: TYPE_COLORS[ev.type] }}></i>
            </div>
            <div style={{ flex: 1, paddingTop: 2 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                <div style={{ width: 18, height: 18, borderRadius: 999, background: "var(--hl-teal-700)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontFamily: "var(--font-sans)", fontWeight: 600 }}>{ev.avatar}</div>
                <span style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{ev.user}</span>
                <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{ev.ts}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>{ev.action}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── FCA LOG TAB ──────────────────────────────────────────────────────────────

function FCALogTab() {
  const [expanded, setExpanded] = useState("fca-log-1");
  const SEV_COLORS = {
    high:   { color: "#B0463C", bg: "rgba(176,70,60,0.08)", label: "High" },
    medium: { color: "#C28A3D", bg: "rgba(194,138,61,0.08)", label: "Medium" },
    low:    { color: "#6B6A60", bg: "rgba(107,106,96,0.08)", label: "Low" },
  };
  const STATUS_CFG = {
    resolved:  { color: "#5B8A6B", icon: "check-circle-2", label: "Resolved" },
    dismissed: { color: "#B8B4A4", icon: "x-circle", label: "Dismissed" },
    open:      { color: "#C28A3D", icon: "alert-circle", label: "Open" },
  };

  return (
    <div style={{ overflowY: "auto", flex: 1 }}>
      {/* Summary row */}
      <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", gap: 20 }}>
        {[
          { label: "Total flagged", value: FCA_LOG.length },
          { label: "Resolved", value: FCA_LOG.filter(f => f.status === "resolved").length },
          { label: "Dismissed", value: FCA_LOG.filter(f => f.status === "dismissed").length },
          { label: "Open", value: FCA_LOG.filter(f => f.status === "open").length },
        ].map(s => (
          <div key={s.label}>
            <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 2 }}>{s.label}</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{s.value}</div>
          </div>
        ))}
      </div>

      {FCA_LOG.map(entry => {
        const sev = SEV_COLORS[entry.severity] || SEV_COLORS.low;
        const st = STATUS_CFG[entry.status] || STATUS_CFG.open;
        const isExpanded = expanded === entry.id;
        return (
          <div key={entry.id} style={{ borderBottom: "1px solid var(--border)" }}>
            <div onClick={() => setExpanded(isExpanded ? null : entry.id)} style={{
              padding: "12px 20px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
              background: isExpanded ? "var(--bg-raised)" : "var(--bg)", transition: "background 120ms",
            }}>
              <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: sev.bg, color: sev.color, fontFamily: "var(--font-sans)", fontWeight: 500 }}>{entry.rule}</span>
              <span style={{ flex: 1, fontSize: 12, color: "var(--fg)", fontFamily: "var(--font-sans)", fontWeight: 500 }}>{entry.issue}</span>
              <span style={{ fontSize: 11, color: st.color, fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4 }}>
                <i data-lucide={st.icon} style={{ width: 11, height: 11 }}></i>
                {st.label}
              </span>
              <i data-lucide={isExpanded ? "chevron-up" : "chevron-down"} style={{ width: 13, height: 13, color: "var(--fg-3)" }}></i>
            </div>
            {isExpanded && (
              <div style={{ padding: "0 20px 14px", background: "var(--bg-raised)" }}>
                <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 8 }}>
                  Flagged by {entry.flaggedBy} at {entry.flaggedAt}
                  {entry.resolvedBy && ` · ${st.label} by ${entry.resolvedBy} at ${entry.resolvedAt}`}
                </div>
                <div style={{ padding: "8px 10px", borderRadius: 6, background: sev.bg, border: `1px solid ${sev.color}20`, fontSize: 12, fontFamily: "var(--font-serif)", color: "var(--fg-1)", fontStyle: "italic", marginBottom: 8 }}>
                  "{entry.offendingText}"
                </div>
                {entry.acceptedText && (
                  <>
                    <div style={{ fontSize: 10, fontWeight: 500, color: "var(--fg-3)", letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "var(--font-sans)", marginBottom: 4 }}>
                      Accepted fix (option {entry.variantChosen})
                    </div>
                    <div style={{ padding: "8px 10px", borderRadius: 6, background: "rgba(91,138,107,0.08)", border: "1px solid rgba(91,138,107,0.2)", fontSize: 12, fontFamily: "var(--font-serif)", color: "var(--fg-1)", fontStyle: "italic" }}>
                      "{entry.acceptedText}"
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── VERSIONS TAB ─────────────────────────────────────────────────────────────

function VersionsTab() {
  const [comparing, setComparing] = useState(null);
  return (
    <div style={{ overflowY: "auto", flex: 1 }}>
      {VERSIONS.map((ver, i) => (
        <div key={ver.v} style={{
          padding: "12px 20px", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", gap: 12,
          background: ver.active ? "var(--hl-teal-50)" : "var(--bg)",
        }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: ver.active ? "var(--hl-teal-100)" : "var(--bg-quiet)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: ver.active ? "var(--accent)" : "var(--fg-3)", fontFamily: "var(--font-mono)" }}>{ver.v}</span>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{ver.label}</span>
              {ver.active && <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 999, background: "rgba(15,100,121,0.1)", color: "var(--accent)", fontFamily: "var(--font-sans)", fontWeight: 600 }}>Current</span>}
            </div>
            <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
              {ver.author} · {ver.ts} · {ver.wordCount} words
            </div>
            <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 1 }}>{ver.changeDesc}</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {!ver.active && (
              <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Restore</button>
            )}
            <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>View</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── APPROVALS TAB ────────────────────────────────────────────────────────────

function ApprovalsTab({ workflowStyle }) {
  const wf = workflowStyle === "multi" ? MULTI_WORKFLOW : SIMPLE_WORKFLOW;
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div style={{ overflowY: "auto", flex: 1, padding: "20px" }}>
      {/* Workflow stages */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 12, fontFamily: "var(--font-sans)" }}>Approval pipeline</div>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          {wf.stages.map((stage, i) => {
            const isDone = i < wf.current;
            const isCurrent = i === wf.current;
            const isPending = i > wf.current;
            const assignee = workflowStyle === "multi" ? wf.assignees?.[stage] : null;
            return (
              <React.Fragment key={stage}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 999, marginBottom: 6,
                    background: isDone ? "var(--accent)" : isCurrent ? "var(--hl-teal-50)" : "var(--bg-quiet)",
                    border: `2px solid ${isDone ? "var(--accent)" : isCurrent ? "var(--accent)" : "var(--border)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 200ms",
                  }}>
                    {isDone
                      ? <i data-lucide="check" style={{ width: 14, height: 14, color: "#fff" }}></i>
                      : isCurrent
                        ? <div style={{ width: 10, height: 10, borderRadius: 999, background: "var(--accent)" }} />
                        : <div style={{ width: 8, height: 8, borderRadius: 999, background: "var(--border)" }} />
                    }
                  </div>
                  <div style={{ fontSize: 11, fontWeight: isCurrent ? 600 : 400, color: isCurrent ? "var(--fg)" : isDone ? "var(--fg-2)" : "var(--fg-3)", fontFamily: "var(--font-sans)", textAlign: "center" }}>{stage}</div>
                  {assignee && (
                    <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 2, textAlign: "center" }}>{assignee.name}</div>
                  )}
                </div>
                {i < wf.stages.length - 1 && (
                  <div style={{ flex: "0 0 24px", height: 2, background: i < wf.current ? "var(--accent)" : "var(--border)", marginTop: -18 }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Current stage action */}
      <div style={{ padding: "16px", borderRadius: 10, background: "var(--bg-raised)", border: "1px solid var(--border)", marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", marginBottom: 4 }}>
          {workflowStyle === "multi" ? "Awaiting FCA review" : "Awaiting approval"}
        </div>
        <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.5, marginBottom: 12 }}>
          {workflowStyle === "multi"
            ? "Assigned to James O. (Senior compliance). All 2 FCA issues resolved before submission."
            : "Submitted for review by Sarah K. at 14:32 today. Awaiting approval from any Admin."}
        </div>
        {!submitted ? (
          <>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Add a review comment (optional)…"
              rows={2}
              style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 12, background: "var(--bg)", resize: "none", outline: "none", marginBottom: 10 }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button style={{ padding: "7px 14px", borderRadius: 7, border: "1px solid rgba(176,70,60,0.3)", background: "rgba(176,70,60,0.06)", color: "#B0463C", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>
                Request changes
              </button>
              <button onClick={() => setSubmitted(true)} style={{ padding: "7px 14px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                <i data-lucide="check" style={{ width: 12, height: 12 }}></i>
                Approve
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px", borderRadius: 7, background: "rgba(91,138,107,0.08)", border: "1px solid rgba(91,138,107,0.2)" }}>
            <i data-lucide="check-circle-2" style={{ width: 14, height: 14, color: "#5B8A6B" }}></i>
            <span style={{ fontSize: 12, color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>
              {workflowStyle === "multi" ? "FCA review approved — moving to Legal sign-off" : "Content approved — ready to publish to Braze"}
            </span>
          </div>
        )}
      </div>

      {/* Export */}
      <button style={{
        width: "100%", padding: "10px", borderRadius: 8,
        border: "1px solid var(--border)", background: "transparent",
        color: "var(--fg-1)", fontSize: 12, cursor: "pointer",
        fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}>
        <i data-lucide="download" style={{ width: 13, height: 13 }}></i>
        Export compliance PDF report
      </button>
    </div>
  );
}

// ─── MAIN AUDIT DRAWER ────────────────────────────────────────────────────────

function AuditDrawer({ onClose, workflowStyle }) {
  const [activeTab, setActiveTab] = useState("timeline");

  const TABS = [
    { id: "timeline",  label: "Timeline",  icon: "clock" },
    { id: "fca",       label: "FCA log",   icon: "shield-check" },
    { id: "versions",  label: "Versions",  icon: "git-branch" },
    { id: "approvals", label: "Approvals", icon: "check-square" },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(31,30,27,0.3)", zIndex: 900 }}
      />
      {/* Drawer */}
      <div style={{
        position: "fixed", right: 0, top: 0, bottom: 0,
        width: 480, background: "var(--bg)",
        borderLeft: "1px solid var(--border)",
        boxShadow: "var(--shadow-lg)",
        zIndex: 1000, display: "flex", flexDirection: "column",
        animation: "slideInRight 220ms var(--ease-standard)",
      }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <i data-lucide="clock" style={{ width: 15, height: 15, color: "var(--accent)" }}></i>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--fg)", letterSpacing: "-0.01em" }}>Audit trail</div>
            <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 1 }}>ISA Season 2025 · Urgency: 2 weeks left</div>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="x" style={{ width: 15, height: 15 }}></i>
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--border)", padding: "0 8px", flexShrink: 0 }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: "8px 12px", border: 0, background: "transparent",
              borderBottom: activeTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent",
              color: activeTab === tab.id ? "var(--fg)" : "var(--fg-2)",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
              fontWeight: activeTab === tab.id ? 500 : 400,
              display: "flex", alignItems: "center", gap: 5,
            }}>
              <i data-lucide={tab.icon} style={{ width: 12, height: 12 }}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          {activeTab === "timeline" && <TimelineTab />}
          {activeTab === "fca" && <FCALogTab />}
          {activeTab === "versions" && <VersionsTab />}
          {activeTab === "approvals" && <ApprovalsTab workflowStyle={workflowStyle} />}
        </div>
      </div>
      <style>{`
        @keyframes slideInRight { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </>
  );
}

// ─── FLOATING HISTORY BUTTON ──────────────────────────────────────────────────

function AuditButton({ onClick, hasPendingApproval }) {
  return (
    <button
      onClick={onClick}
      title="Audit trail & approvals"
      style={{
        position: "fixed", right: 20, bottom: 48,
        display: "flex", alignItems: "center", gap: 7,
        padding: "8px 14px", borderRadius: 999,
        background: hasPendingApproval ? "var(--accent)" : "var(--bg)",
        border: `1px solid ${hasPendingApproval ? "var(--accent)" : "var(--border)"}`,
        boxShadow: "var(--shadow-md)",
        color: hasPendingApproval ? "#fff" : "var(--fg-1)",
        fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
        zIndex: 800, transition: "all 150ms",
      }}
    >
      <i data-lucide="clock" style={{ width: 13, height: 13 }}></i>
      Audit trail
      {hasPendingApproval && (
        <span style={{ width: 7, height: 7, borderRadius: 999, background: "#fff", display: "inline-block" }} />
      )}
    </button>
  );
}

window.AuditDrawer = AuditDrawer;
window.AuditButton = AuditButton;
