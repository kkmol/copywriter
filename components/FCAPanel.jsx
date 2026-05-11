
// Right panel: FCA Review, AI assistant, integrations

function FCAPanel({ visible, issueCount }) {
  const [activeIssue, setActiveIssue] = React.useState(0);

  const issues = [
    {
      id: 0,
      severity: "high",
      rule: "COBS 4.5.2",
      title: "Risk not prominently disclosed",
      location: "Paragraph 1",
      text: "The end of the tax year is approaching. You have £8,200 remaining in your ISA allowance for 2024–25.",
      explanation: "Risk warnings must be presented prominently, with equal or greater prominence than any benefit claim. This paragraph leads with a benefit claim and defers the risk warning to the legal footer.",
      variants: window.VARIANT_MAP?.["risk-warning"]?.variants || [],
    },
    {
      id: 1,
      severity: "medium",
      rule: "COBS 4.2.1",
      title: "Absolute benefit claim without qualification",
      location: "Why it matters section",
      text: "Any growth inside your ISA is yours to keep, every year, for life.",
      explanation: "Benefit claims must not be absolute or guaranteed in nature. The phrase 'yours to keep, every year, for life' implies certainty of outcome which may be misleading.",
      variants: window.VARIANT_MAP?.["claim"]?.variants || [],
    },
    {
      id: 2,
      severity: "ok",
      rule: null,
      title: "Legal disclaimer",
      location: "Footer",
      text: "Capital at risk. The value of investments can go down as well as up.",
      explanation: "Risk disclosure correctly placed and appropriately worded.",
      variants: [],
    },
  ];

  const sevColors = {
    high: { bg: "rgba(176,70,60,0.08)", border: "#B0463C", label: "#B0463C", icon: "alert-circle" },
    medium: { bg: "rgba(194,138,61,0.09)", border: "#C28A3D", label: "#C28A3D", icon: "alert-triangle" },
    ok: { bg: "rgba(91,138,107,0.08)", border: "#5B8A6B", label: "#5B8A6B", icon: "check-circle" },
  };

  const [selectedVariant, setSelectedVariant] = React.useState({});
  const [resolved, setResolved] = React.useState({});

  return (
    <aside style={{
      width: visible ? 320 : 0, flexShrink: 0,
      borderLeft: "1px solid var(--border)",
      background: "var(--bg-raised)",
      display: "flex", flexDirection: "column",
      overflow: "hidden",
      transition: "width 200ms var(--ease-standard)",
    }}>
      <div style={{ minWidth: 320 }}>
        {/* Panel header */}
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <i data-lucide="shield-check" style={{ width: 15, height: 15, color: "var(--accent)" }}></i>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>FCA review</span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "rgba(176,70,60,0.1)", color: "#B0463C", fontFamily: "var(--font-sans)", fontWeight: 500 }}>1 high</span>
            <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "rgba(194,138,61,0.1)", color: "#C28A3D", fontFamily: "var(--font-sans)", fontWeight: 500 }}>1 medium</span>
          </div>
        </div>

        {/* Issue tabs */}
        <div style={{ borderBottom: "1px solid var(--border)", padding: "6px 12px 0", display: "flex", gap: 4, overflowX: "auto" }}>
          {issues.map((issue, i) => {
            const col = sevColors[issue.severity];
            return (
              <button key={i} onClick={() => setActiveIssue(i)} style={{
                padding: "6px 10px", borderRadius: "6px 6px 0 0", border: 0,
                borderBottom: activeIssue === i ? "2px solid var(--accent)" : "2px solid transparent",
                background: "transparent", cursor: "pointer",
                color: activeIssue === i ? "var(--fg)" : "var(--fg-2)",
                fontSize: 12, fontFamily: "var(--font-sans)", fontWeight: activeIssue === i ? 500 : 400,
                display: "flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
              }}>
                <i data-lucide={col.icon} style={{ width: 11, height: 11, color: resolved[i] ? "#5B8A6B" : col.label }}></i>
                {issue.severity === "ok" ? "✓ Footer" : `Issue ${i + 1}`}
              </button>
            );
          })}
        </div>

        {/* Active issue */}
        {(() => {
          const issue = issues[activeIssue];
          const col = sevColors[issue.severity];
          return (
            <div style={{ overflowY: "auto", maxHeight: "calc(100vh - 200px)" }}>
              {/* Issue card */}
              <div style={{ margin: 12, padding: 14, borderRadius: 10, background: col.bg, border: `1px solid ${col.border}20` }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                  <i data-lucide={col.icon} style={{ width: 14, height: 14, color: col.label, flexShrink: 0, marginTop: 2 }}></i>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{issue.title}</div>
                    <div style={{ fontSize: 11, color: col.label, fontFamily: "var(--font-sans)", marginTop: 2 }}>
                      {issue.rule} · {issue.location}
                    </div>
                  </div>
                </div>
                {/* Offending text */}
                {issue.text && (
                  <div style={{
                    padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.6)",
                    border: `1px solid ${col.border}30`, fontSize: 12, fontFamily: "var(--font-serif)",
                    color: "var(--fg-1)", lineHeight: 1.5, fontStyle: "italic", marginBottom: 8,
                  }}>
                    "{issue.text}"
                  </div>
                )}
                <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.55 }}>
                  {issue.explanation}
                </div>
              </div>

              {/* Variants */}
              {issue.variants.length > 0 && !resolved[activeIssue] && (
                <div style={{ padding: "0 12px 12px" }}>
                  <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8, fontFamily: "var(--font-sans)" }}>Suggested rewrites</div>
                  {issue.variants.map((v, i) => (
                    <button key={i} onClick={() => setSelectedVariant(prev => ({ ...prev, [activeIssue]: i }))} style={{
                      display: "block", width: "100%", textAlign: "left",
                      padding: "10px 12px", marginBottom: 6, borderRadius: 8,
                      border: `1px solid ${selectedVariant[activeIssue] === i ? "var(--accent)" : "var(--border)"}`,
                      background: selectedVariant[activeIssue] === i ? "var(--hl-teal-50)" : "var(--bg)",
                      cursor: "pointer", fontSize: 12, lineHeight: 1.55,
                      color: "var(--fg-1)", fontFamily: "var(--font-sans)",
                      transition: "all 120ms",
                    }}>
                      <div style={{ fontSize: 10, fontWeight: 600, color: selectedVariant[activeIssue] === i ? "var(--accent)" : "var(--fg-3)", marginBottom: 4, letterSpacing: "0.05em" }}>OPTION {i + 1}</div>
                      {v}
                    </button>
                  ))}
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button onClick={() => setResolved(prev => ({ ...prev, [activeIssue]: false }))} style={{
                      flex: 1, padding: "8px", borderRadius: 7, border: "1px solid var(--border)",
                      background: "transparent", color: "var(--fg-2)",
                      fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
                    }}>Reject</button>
                    <button
                      onClick={() => selectedVariant[activeIssue] !== undefined && setResolved(prev => ({ ...prev, [activeIssue]: true }))}
                      style={{
                        flex: 1, padding: "8px", borderRadius: 7, border: 0,
                        background: selectedVariant[activeIssue] !== undefined ? "var(--accent)" : "var(--bg-quiet)",
                        color: selectedVariant[activeIssue] !== undefined ? "#fff" : "var(--fg-3)",
                        fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
                      }}>Accept fix</button>
                  </div>
                </div>
              )}

              {resolved[activeIssue] && (
                <div style={{ margin: "0 12px 12px", padding: "12px", borderRadius: 8, background: "rgba(91,138,107,0.08)", border: "1px solid rgba(91,138,107,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
                  <i data-lucide="check-circle-2" style={{ width: 14, height: 14, color: "#5B8A6B" }}></i>
                  <span style={{ fontSize: 12, color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>Fix accepted — content updated</span>
                </div>
              )}

              {issue.severity === "ok" && (
                <div style={{ margin: "0 12px 12px", padding: "12px", borderRadius: 8, background: "rgba(91,138,107,0.08)", display: "flex", alignItems: "center", gap: 8 }}>
                  <i data-lucide="check-circle" style={{ width: 14, height: 14, color: "#5B8A6B" }}></i>
                  <span style={{ fontSize: 12, color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>This section passes FCA review</span>
                </div>
              )}

              {/* Integrations quick access */}
              <div style={{ margin: "0 12px 12px", padding: "12px 0", borderTop: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8, fontFamily: "var(--font-sans)" }}>Integrations</div>
                {[
                  { icon: "search", label: "Web search", hint: "Research regulation" },
                  { icon: "database", label: "Knowledge base", hint: "FCA rulebook" },
                  { icon: "bar-chart-2", label: "Braze data", hint: "Prior campaign clicks" },
                ].map(item => (
                  <button key={item.icon} style={{
                    width: "100%", display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 0", border: 0, background: "transparent",
                    cursor: "pointer", borderRadius: 6,
                  }}>
                    <i data-lucide={item.icon} style={{ width: 14, height: 14, color: "var(--fg-3)" }}></i>
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontSize: 12, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{item.label}</div>
                      <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{item.hint}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </aside>
  );
}

window.FCAPanel = FCAPanel;
