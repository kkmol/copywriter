
// Analytics insight cards — AI-first, tied to email/segment performance
// Shown in campaign view (per email) and editor (inline suggestions)

const { useState, useEffect } = React;

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const EMAIL_METRICS = {
  "e1": {
    emailName: "Warm-up: allowance reminder",
    sendDate: "10 Mar 2025",
    totalSent: 173500,
    variants: [
      {
        audienceId: "aud-1", audienceName: "Active investors",
        sent: 98200, openRate: 41.2, clickRate: 13.8, unsubRate: 0.4,
        subject: "Your ISA allowance — act before 5 April",
        topClickElement: "Top up your ISA → CTA",
        copySnippet: "act before 5 April",
      },
      {
        audienceId: "aud-2", audienceName: "Dormant accounts",
        sent: 43800, openRate: 28.4, clickRate: 7.2, unsubRate: 0.9,
        subject: "You still have £8,200 of ISA allowance left",
        topClickElement: "Top up your ISA → CTA",
        copySnippet: "You still have",
      },
      {
        audienceId: "aud-3", audienceName: "Cash ISA holders",
        sent: 31500, openRate: 35.1, clickRate: 9.4, unsubRate: 0.6,
        subject: "Is your cash ISA working as hard as it could?",
        topClickElement: "Top up your ISA → CTA",
        copySnippet: "working as hard as it could",
      },
    ],
  },
  "e2": {
    emailName: "Mid-campaign: why invest now",
    sendDate: "20 Mar 2025",
    totalSent: 98000,
    variants: [
      {
        audienceId: "aud-1", audienceName: "Active investors",
        sent: 98000, openRate: 34.7, clickRate: 9.8, unsubRate: 0.3,
        subject: "Markets are up — your ISA isn't going to fill itself",
        topClickElement: "Top up your ISA → CTA",
        copySnippet: "isn't going to fill itself",
      },
    ],
  },
};

const AI_INSIGHTS = {
  "e1": [
    {
      id: "ins-1", mode: ["active", "directive"],
      type: "winner",
      icon: "trending-up",
      color: "#5B8A6B",
      bg: "rgba(91,138,107,0.08)",
      title: "Urgency framing outperforms by 12.8pp",
      body: "Active investors opened at 41.2% vs dormant at 28.4%. The subject line 'act before 5 April' drove the gap — deadline framing resonates significantly more with engaged customers.",
      action: "Apply urgency framing to email 3 subject lines",
      applyTarget: "subject",
      segment: "Active investors",
      metric: "+12.8pp open rate",
    },
    {
      id: "ins-2", mode: ["active", "directive"],
      type: "insight",
      icon: "mouse-pointer-click",
      color: "#0F6479",
      bg: "rgba(15,100,121,0.08)",
      title: "CTA click rate drops 6.6pp for dormant segment",
      body: "Cash ISA and dormant audiences clicked at 7–9% vs 13.8% for active investors. Consider a softer CTA for re-engagement: 'See your options' instead of 'Top up your ISA'.",
      action: "Generate dormant-optimised CTA variants",
      applyTarget: "cta",
      segment: "Dormant accounts",
      metric: "-6.6pp click rate",
    },
    {
      id: "ins-3", mode: ["active"],
      type: "warning",
      icon: "alert-triangle",
      color: "#C28A3D",
      bg: "rgba(194,138,61,0.08)",
      title: "Unsubscribe rate elevated for dormant segment",
      body: "Dormant accounts unsubscribed at 0.9% — double the active rate. High-pressure ISA copy may be alienating lapsed customers. Tone down urgency language for this segment.",
      action: null,
      segment: "Dormant accounts",
      metric: "0.9% unsub rate",
    },
    {
      id: "ins-4", mode: ["active", "directive"],
      type: "pattern",
      icon: "sparkles",
      color: "#4A6C8C",
      bg: "rgba(74,108,140,0.08)",
      title: "Question-format subjects work well for Cash ISA",
      body: "'Is your cash ISA working as hard as it could?' opened at 35.1% — 6.7pp above the dormant segment average. Question framing creates curiosity without pressure.",
      action: "Use question format for Cash ISA email 3",
      applyTarget: "subject",
      segment: "Cash ISA holders",
      metric: "+6.7pp vs segment avg",
    },
  ],
  "e2": [
    {
      id: "ins-5", mode: ["active"],
      type: "warning",
      icon: "alert-circle",
      color: "#B0463C",
      bg: "rgba(176,70,60,0.08)",
      title: "Informal tone may have suppressed clicks",
      body: "'Your ISA isn't going to fill itself' generated 34.7% opens but only 9.8% clicks — lower conversion than email 1. The colloquial tone may have reduced trust for a financial CTA.",
      action: null,
      segment: "Active investors",
      metric: "9.8% click rate (↓4pp)",
    },
  ],
};

// ─── INSIGHT CARD ─────────────────────────────────────────────────────────────

function InsightCard({ insight, mode, onApply, compact }) {
  const [applied, setApplied] = useState(false);

  if (!insight.mode.includes(mode)) return null;

  return (
    <div style={{
      padding: compact ? "10px 12px" : "14px 16px",
      borderRadius: 10, marginBottom: compact ? 6 : 8,
      background: insight.bg,
      border: `1px solid ${insight.color}25`,
      transition: "all 150ms",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <div style={{
          width: compact ? 24 : 28, height: compact ? 24 : 28,
          borderRadius: 6, flexShrink: 0,
          background: insight.color + "20",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i data-lucide={insight.icon} style={{ width: compact ? 12 : 13, height: compact ? 12 : 13, color: insight.color }}></i>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
            <div style={{ fontSize: compact ? 12 : 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", lineHeight: 1.3 }}>{insight.title}</div>
            <span style={{
              fontSize: 10, padding: "1px 7px", borderRadius: 999, flexShrink: 0,
              background: insight.color + "20", color: insight.color,
              fontFamily: "var(--font-sans)", fontWeight: 600,
            }}>{insight.metric}</span>
          </div>
          {!compact && (
            <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.55, marginBottom: insight.action ? 10 : 0 }}>{insight.body}</div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: compact ? 4 : 0 }}>
            <span style={{ fontSize: 10, color: insight.color, fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4 }}>
              <i data-lucide="users" style={{ width: 9, height: 9 }}></i>
              {insight.segment}
            </span>
            {insight.action && mode === "directive" && (
              applied ? (
                <span style={{ fontSize: 11, color: "#5B8A6B", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4, marginLeft: "auto" }}>
                  <i data-lucide="check-circle" style={{ width: 11, height: 11 }}></i>
                  Applied
                </span>
              ) : (
                <button onClick={() => { setApplied(true); onApply && onApply(insight); }} style={{
                  marginLeft: "auto", padding: "4px 10px", borderRadius: 6,
                  border: `1px solid ${insight.color}40`,
                  background: insight.color + "10", color: insight.color,
                  fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
                  display: "flex", alignItems: "center", gap: 5,
                }}>
                  <i data-lucide="sparkles" style={{ width: 10, height: 10 }}></i>
                  {insight.action}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ANALYTICS PANEL (campaign email expansion) ───────────────────────────────

function AnalyticsPanel({ emailId, onClose }) {
  const [insightMode, setInsightMode] = useState("active");
  const metrics = EMAIL_METRICS[emailId];
  const insights = AI_INSIGHTS[emailId] || [];

  if (!metrics) return null;

  const MODES = [
    { id: "passive", label: "Data", icon: "bar-chart-2" },
    { id: "active",  label: "Insights", icon: "sparkles" },
    { id: "directive", label: "Suggestions", icon: "wand-2" },
  ];

  return (
    <div style={{
      background: "var(--bg)", borderTop: "1px solid var(--border)",
      animation: "slideUp 200ms var(--ease-standard)",
    }}>
      {/* Panel header */}
      <div style={{ padding: "12px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12 }}>
        <i data-lucide="bar-chart-2" style={{ width: 14, height: 14, color: "var(--accent)" }}></i>
        <span style={{ fontFamily: "var(--font-serif)", fontSize: 15, color: "var(--fg)", letterSpacing: "-0.01em" }}>{metrics.emailName}</span>
        <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{metrics.sendDate} · {(metrics.totalSent / 1000).toFixed(0)}k sent</span>

        {/* Mode switcher */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 4, alignItems: "center" }}>
          {MODES.map(m => (
            <button key={m.id} onClick={() => setInsightMode(m.id)} style={{
              padding: "5px 10px", borderRadius: 6, border: 0,
              background: insightMode === m.id ? "var(--bg-quiet)" : "transparent",
              color: insightMode === m.id ? "var(--fg)" : "var(--fg-2)",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
              display: "flex", alignItems: "center", gap: 5,
              fontWeight: insightMode === m.id ? 500 : 400,
            }}>
              <i data-lucide={m.icon} style={{ width: 12, height: 12 }}></i>
              {m.label}
            </button>
          ))}
          <div style={{ width: 1, height: 16, background: "var(--border)", margin: "0 4px" }} />
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="chevron-up" style={{ width: 14, height: 14 }}></i>
          </button>
        </div>
      </div>

      <div style={{ display: "flex", maxHeight: 320, overflow: "hidden" }}>
        {/* Variant metrics table */}
        <div style={{ flex: "0 0 420px", borderRight: "1px solid var(--border)", overflowY: "auto" }}>
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 60px 60px 56px",
            padding: "0 20px", height: 32, alignItems: "center",
            background: "var(--bg-raised)", borderBottom: "1px solid var(--border)",
          }}>
            {["Variant", "Opens", "Clicks", "Unsub"].map((h, i) => (
              <div key={i} style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{h}</div>
            ))}
          </div>
          {metrics.variants.map((v, i) => {
            const isTop = v.openRate === Math.max(...metrics.variants.map(x => x.openRate));
            return (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "1fr 60px 60px 56px",
                padding: "0 20px", height: 52, alignItems: "center",
                borderBottom: "1px solid var(--border)",
                background: isTop ? "rgba(91,138,107,0.04)" : "transparent",
              }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: ["#0F6479","#C28A3D","#5B8A6B","#4A6C8C"][i], flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{v.audienceName}</span>
                    {isTop && <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 999, background: "rgba(91,138,107,0.12)", color: "#5B8A6B", fontFamily: "var(--font-sans)", fontWeight: 600 }}>TOP</span>}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 200 }}>{v.subject}</div>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{v.openRate}%</div>
                  <div style={{ height: 3, borderRadius: 999, background: "var(--border)", marginTop: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "#0F6479", borderRadius: 999, width: `${(v.openRate / 50) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{v.clickRate}%</div>
                  <div style={{ height: 3, borderRadius: 999, background: "var(--border)", marginTop: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "#5B8A6B", borderRadius: 999, width: `${(v.clickRate / 20) * 100}%` }} />
                  </div>
                </div>
                <div style={{ fontSize: 12, color: v.unsubRate > 0.7 ? "#B0463C" : "var(--fg-2)", fontFamily: "var(--font-sans)", fontWeight: v.unsubRate > 0.7 ? 500 : 400 }}>{v.unsubRate}%</div>
              </div>
            );
          })}
        </div>

        {/* AI insight cards */}
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>
          {insightMode === "passive" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 4 }}>Raw performance data — no AI analysis. Switch to Insights or Suggestions to see AI interpretation.</div>
              {metrics.variants.map((v, i) => (
                <div key={i} style={{ padding: "12px 14px", borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", marginBottom: 6 }}>{v.audienceName}</div>
                  <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.6 }}>
                    {(v.sent / 1000).toFixed(0)}k sent · Opens {v.openRate}% · Clicks {v.clickRate}% · Unsub {v.unsubRate}%<br />
                    Top performing element: {v.topClickElement}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div>
              {insights.filter(ins => ins.mode.includes(insightMode)).length === 0 && (
                <div style={{ fontSize: 12, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>No insights available for this mode.</div>
              )}
              {insights.map(ins => (
                <InsightCard key={ins.id} insight={ins} mode={insightMode} compact={false} />
              ))}
              {insightMode === "directive" && (
                <div style={{ marginTop: 8, padding: "10px 14px", borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)", fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 8 }}>
                  <i data-lucide="info" style={{ width: 13, height: 13, color: "var(--fg-3)" }}></i>
                  Suggestions apply directly to the email copy. Open the email to see changes in context.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes slideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}

// ─── EDITOR INSIGHT STRIP (compact, shown below toolbar) ──────────────────────

function EditorInsightStrip({ emailId, mode, onApply }) {
  const insights = (AI_INSIGHTS[emailId] || []).filter(i => i.mode.includes(mode) && (mode === "directive" ? i.action : true)).slice(0, 2);
  if (insights.length === 0 || mode === "passive") return null;

  return (
    <div style={{
      borderBottom: "1px solid var(--border)",
      background: "var(--hl-teal-50)", padding: "8px 16px",
      display: "flex", alignItems: "flex-start", gap: 8, flexShrink: 0,
      flexWrap: "wrap",
    }}>
      <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--accent)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5, flexShrink: 0, marginTop: 2 }}>
        <i data-lucide="sparkles" style={{ width: 10, height: 10 }}></i>
        From prior sends
      </span>
      {insights.map(ins => (
        <div key={ins.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 999, background: ins.bg, border: `1px solid ${ins.color}25` }}>
          <span style={{ fontSize: 11, color: ins.color, fontFamily: "var(--font-sans)", fontWeight: 500 }}>{ins.metric}</span>
          <span style={{ fontSize: 11, color: "var(--fg-1)", fontFamily: "var(--font-sans)" }}>{ins.title}</span>
          {ins.action && mode === "directive" && (
            <button onClick={() => onApply && onApply(ins)} style={{
              padding: "2px 8px", borderRadius: 999, border: `1px solid ${ins.color}40`,
              background: ins.color + "15", color: ins.color,
              fontSize: 10, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
            }}>Apply</button>
          )}
        </div>
      ))}
    </div>
  );
}

window.AnalyticsPanel = AnalyticsPanel;
window.EditorInsightStrip = EditorInsightStrip;
window.InsightCard = InsightCard;
window.AI_INSIGHTS = AI_INSIGHTS;
window.EMAIL_METRICS = EMAIL_METRICS;
