
// Editor v3 — inline dual-pane issue highlights + citations + style guide review
// FCA and style issues are annotated in both the markdown gutter AND rendered preview

const { useState, useEffect, useRef, useCallback } = React;

// ─── DATA ────────────────────────────────────────────────────────────────────

const SAMPLE_MARKDOWN = `## Subject: Your ISA allowance — act before 5 April

**Preview text:** You have £8,200 remaining. Don't let it go to waste.

---

Dear [first_name],

The end of the tax year is approaching. You have **£8,200** remaining in your ISA allowance for 2024–25. Once 5 April passes, that allowance is gone for good — you cannot carry it forward.

### Why it matters

An ISA shields your returns from income tax and capital gains tax. Any growth inside your ISA is yours to keep, every year, for life.

### What you can do now

- Log in and top up in minutes
- Choose from our full range of funds, shares, and cash options
- Set up a direct debit so you never miss an allowance again

[**Top up your ISA →**](https://hl.co.uk/isa/topup)

---

*Capital at risk. The value of investments can go down as well as up. Tax treatment depends on individual circumstances and may change.*`;

// Inline issues — each maps to a span of text in both markdown and rendered
const ISSUES = [
  {
    id: "fca-1",
    type: "fca",
    severity: "high",
    rule: "COBS 4.5.2",
    title: "Risk not prominently disclosed",
    // text to find in markdown
    markdownMatch: "Once 5 April passes, that allowance is gone for good — you cannot carry it forward.",
    // text to highlight in rendered
    renderedMatch: "Once 5 April passes, that allowance is gone for good — you cannot carry it forward.",
    explanation: "Risk warnings must appear with equal or greater prominence than any benefit claim. This sentence follows a benefit claim with no co-located risk disclosure.",
    variants: [
      "Once 5 April passes, that allowance is gone — it cannot be carried forward. As with all investments, your capital is at risk.",
      "Your 2024–25 ISA allowance expires on 5 April and cannot be rolled over. Remember: the value of investments can fall as well as rise.",
      "After 5 April, unused allowance is lost. Please note that the value of investments can go down as well as up and you may get back less than you invest.",
    ],
    sources: [
      { type: "rule", label: "COBS 4.5.2 — Prominence of risk warnings", url: "#" },
      { type: "web", label: "FCA guidance: Fair, clear and not misleading — March 2025", url: "#" },
    ],
  },
  {
    id: "fca-2",
    type: "fca",
    severity: "medium",
    rule: "COBS 4.2.1",
    title: "Absolute benefit claim",
    markdownMatch: "Any growth inside your ISA is yours to keep, every year, for life.",
    renderedMatch: "Any growth inside your ISA is yours to keep, every year, for life.",
    explanation: "The phrase 'every year, for life' implies certainty of outcome. Benefits must not be described in absolute terms.",
    variants: [
      "Returns inside your ISA are generally sheltered from income tax and capital gains tax — though tax rules can change and depend on your circumstances.",
      "An ISA can protect your returns from income tax and capital gains tax, depending on your individual tax position, which may change.",
      "Inside an ISA, growth is typically tax-free — though the tax treatment depends on your personal circumstances and may change in future.",
    ],
    sources: [
      { type: "rule", label: "COBS 4.2.1 — Fair, clear and not misleading", url: "#" },
    ],
  },
  {
    id: "style-1",
    type: "style",
    severity: "medium",
    rule: "Tone of voice",
    title: "Urgency language — 'gone for good'",
    markdownMatch: "gone for good",
    renderedMatch: "gone for good",
    explanation: "Brand voice is calm and plain-spoken. 'Gone for good' is informal and slightly alarmist — inconsistent with the considered, research-lab tone.",
    variants: [
      "lost permanently",
      "gone — it cannot be recovered",
      "forfeited for the year",
    ],
    sources: [
      { type: "brand", label: "HL Brand guidelines — Voice & tone, p.12", url: "#" },
    ],
  },
  {
    id: "style-2",
    type: "style",
    severity: "low",
    rule: "Sentence length",
    title: "Long sentence — consider splitting",
    markdownMatch: "Choose from our full range of funds, shares, and cash options",
    renderedMatch: "Choose from our full range of funds, shares, and cash options",
    explanation: "At 12 words this list item is fine, but 'full range' is filler — brand guidelines prefer precise over expansive.",
    variants: [
      "Browse funds, shares, and cash options",
      "Pick from thousands of investments",
      "Invest in funds, shares, or cash",
    ],
    sources: [
      { type: "brand", label: "HL Brand guidelines — Content fundamentals, p.8", url: "#" },
    ],
  },
];

// ─── ISSUE COLOURS ────────────────────────────────────────────────────────────

const ISSUE_COLORS = {
  fca: {
    high:   { bg: "rgba(176,70,60,0.12)",  border: "#B0463C", gutter: "#B0463C", text: "#B0463C", label: "FCA" },
    medium: { bg: "rgba(194,138,61,0.12)", border: "#C28A3D", gutter: "#C28A3D", text: "#C28A3D", label: "FCA" },
    low:    { bg: "rgba(74,108,140,0.10)", border: "#4A6C8C", gutter: "#4A6C8C", text: "#4A6C8C", label: "FCA" },
  },
  style: {
    high:   { bg: "rgba(91,138,107,0.12)", border: "#5B8A6B", gutter: "#5B8A6B", text: "#5B8A6B", label: "Style" },
    medium: { bg: "rgba(107,106,96,0.12)", border: "#6B6A60", gutter: "#6B6A60", text: "#6B6A60", label: "Style" },
    low:    { bg: "rgba(184,180,164,0.15)",border: "#B8B4A4", gutter: "#B8B4A4", text: "#B8B4A4", label: "Style" },
  },
};

function getIssueColor(issue) {
  return ISSUE_COLORS[issue.type]?.[issue.severity] || ISSUE_COLORS.fca.medium;
}

// ─── MARKDOWN PANE WITH GUTTER MARKERS ───────────────────────────────────────

function MarkdownPane({ content, onChange, issues, activeIssueId, onIssueClick, visibleTypes }) {
  const textareaRef = useRef(null);
  const overlayRef = useRef(null);
  const containerRef = useRef(null);

  // Build annotated HTML for the overlay
  function buildOverlayHtml(text) {
    let result = text;
    // Escape HTML
    result = result
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Apply highlights in reverse order to preserve indices
    const activeIssues = issues.filter(iss =>
      visibleTypes.includes(iss.type) && iss.markdownMatch
    );

    // Sort by position in text (last first to preserve offsets)
    const sorted = [...activeIssues].sort((a, b) => {
      const posA = result.indexOf(a.markdownMatch.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"));
      const posB = result.indexOf(b.markdownMatch.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"));
      return posB - posA;
    });

    sorted.forEach(iss => {
      const col = getIssueColor(iss);
      const escaped = iss.markdownMatch.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      const isActive = iss.id === activeIssueId;
      const highlight = `<mark data-issue="${iss.id}" style="background:${isActive ? col.bg.replace("0.12","0.25") : col.bg};border-bottom:2px solid ${col.border};border-radius:2px;cursor:pointer;padding:0;">${escaped}</mark>`;
      result = result.replace(escaped, highlight);
    });

    return result;
  }

  // Sync overlay scroll with textarea
  function syncScroll() {
    if (overlayRef.current && textareaRef.current) {
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
      overlayRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }

  return (
    <div style={{ flex: 1, display: "flex", minWidth: 0, borderRight: "1px solid var(--border)", flexDirection: "column", overflow: "hidden" }}>
      {/* Pane label */}
      <div style={{ padding: "7px 16px", borderBottom: "1px solid var(--border)", background: "var(--bg-raised)", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <i data-lucide="code-2" style={{ width: 12, height: 12, color: "var(--fg-3)" }}></i>
        <span style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>markdown source</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {issues.filter(i => visibleTypes.includes(i.type)).map(iss => {
            const col = getIssueColor(iss);
            return (
              <button key={iss.id} onClick={() => onIssueClick(iss.id)} title={iss.title} style={{
                width: 8, height: 8, borderRadius: 999, background: col.border, border: 0,
                cursor: "pointer", outline: iss.id === activeIssueId ? `2px solid ${col.border}` : "none",
                outlineOffset: 2,
              }} />
            );
          })}
        </div>
      </div>

      {/* Editor area with overlay */}
      <div ref={containerRef} style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {/* Highlight overlay */}
        <div
          ref={overlayRef}
          onClick={e => {
            const mark = e.target.closest("mark[data-issue]");
            if (mark) onIssueClick(mark.dataset.issue);
          }}
          style={{
            position: "absolute", inset: 0, zIndex: 1,
            padding: "20px 20px 20px 48px",
            fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: 1.7,
            whiteSpace: "pre-wrap", wordBreak: "break-word",
            color: "transparent",
            overflow: "hidden", pointerEvents: "none",
            userSelect: "none",
          }}
          dangerouslySetInnerHTML={{ __html: buildOverlayHtml(content) + " " }}
        />

        {/* Gutter */}
        <div style={{
          position: "absolute", left: 0, top: 0, bottom: 0, width: 40,
          background: "var(--bg-quiet)", borderRight: "1px solid var(--border)",
          zIndex: 2, pointerEvents: "none",
          display: "flex", flexDirection: "column",
          padding: "20px 0 0 0",
        }}>
          {issues.filter(i => visibleTypes.includes(i.type)).map(iss => {
            const col = getIssueColor(iss);
            // Approximate line number
            const linesBefore = content.substring(0, content.indexOf(iss.markdownMatch)).split("\n").length;
            const topPx = (linesBefore - 1) * 1.7 * 13 + 20;
            return (
              <div
                key={iss.id}
                title={`${col.label}: ${iss.title}`}
                style={{
                  position: "absolute",
                  top: topPx, left: 0, right: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  height: 22,
                  pointerEvents: "all", cursor: "pointer",
                }}
                onClick={() => onIssueClick(iss.id)}
              >
                <div style={{
                  width: 6, height: 6, borderRadius: 999,
                  background: col.gutter,
                  boxShadow: iss.id === activeIssueId ? `0 0 0 3px ${col.gutter}30` : "none",
                  transition: "box-shadow 150ms",
                }} />
              </div>
            );
          })}
        </div>

        {/* Actual textarea */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={e => onChange(e.target.value)}
          onScroll={syncScroll}
          spellCheck={false}
          style={{
            position: "absolute", inset: 0, zIndex: 0,
            padding: "20px 20px 20px 48px",
            border: 0, outline: "none", resize: "none",
            fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: 1.7,
            background: "var(--bg-raised)", color: "var(--fg-1)",
            width: "100%", height: "100%",
            caretColor: "var(--fg)",
          }}
        />
        {/* Re-enable pointer events on overlay for marks */}
        <style>{`div[data-overlay] mark { pointer-events: all !important; }`}</style>
      </div>
    </div>
  );
}

// ─── RENDERED PREVIEW WITH INLINE HIGHLIGHTS ─────────────────────────────────

function HighlightedText({ text, issues, activeIssueId, onIssueClick, visibleTypes }) {
  // Split text by issue matches and wrap spans
  if (!text) return null;

  const activeIssues = issues.filter(i =>
    visibleTypes.includes(i.type) && i.renderedMatch && text.includes(i.renderedMatch)
  );

  if (activeIssues.length === 0) return <span>{text}</span>;

  // Build segments
  let remaining = text;
  let parts = [];
  let used = new Set();

  activeIssues.forEach(iss => {
    if (used.has(iss.id)) return;
    const idx = remaining.indexOf(iss.renderedMatch);
    if (idx === -1) return;
    if (idx > 0) parts.push({ text: remaining.slice(0, idx), issue: null });
    parts.push({ text: iss.renderedMatch, issue: iss });
    remaining = remaining.slice(idx + iss.renderedMatch.length);
    used.add(iss.id);
  });
  if (remaining) parts.push({ text: remaining, issue: null });

  return (
    <>
      {parts.map((part, i) => {
        if (!part.issue) return <span key={i}>{part.text}</span>;
        const col = getIssueColor(part.issue);
        const isActive = part.issue.id === activeIssueId;
        return (
          <mark
            key={i}
            onClick={() => onIssueClick(part.issue.id)}
            title={`${part.issue.rule}: ${part.issue.title}`}
            style={{
              background: isActive ? col.bg.replace("0.12","0.3") : col.bg,
              borderBottom: `2px solid ${col.border}`,
              borderRadius: "2px 2px 0 0",
              cursor: "pointer", padding: "1px 0",
              transition: "background 150ms",
              position: "relative",
            }}
          >
            {part.text}
            <sup style={{
              fontSize: 9, fontFamily: "var(--font-sans)", fontWeight: 600,
              color: col.text, marginLeft: 2, verticalAlign: "super",
            }}>{part.issue.rule.split(" ")[0]}</sup>
          </mark>
        );
      })}
    </>
  );
}

// Rendered email blocks
const RENDERED_BLOCKS = [
  { type: "subject", text: "Your ISA allowance — act before 5 April" },
  { type: "preview-text", text: "You have £8,200 remaining. Don't let it go to waste." },
  { type: "salutation", text: "Dear [first_name]," },
  { type: "body", text: "The end of the tax year is approaching. You have £8,200 remaining in your ISA allowance for 2024–25. Once 5 April passes, that allowance is gone for good — you cannot carry it forward." },
  { type: "h3", text: "Why it matters" },
  { type: "body", text: "An ISA shields your returns from income tax and capital gains tax. Any growth inside your ISA is yours to keep, every year, for life." },
  { type: "h3", text: "What you can do now" },
  { type: "list", items: ["Log in and top up in minutes", "Choose from our full range of funds, shares, and cash options", "Set up a direct debit so you never miss an allowance again"] },
  { type: "cta", text: "Top up your ISA →" },
  { type: "divider" },
  { type: "legal", text: "Capital at risk. The value of investments can go down as well as up. Tax treatment depends on individual circumstances and may change." },
];

function RenderedPreview({ issues, activeIssueId, onIssueClick, selectionMode, onTextSelect, visibleTypes }) {
  const handleMouseUp = () => {
    if (!selectionMode) return;
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 8) {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      onTextSelect({ text: sel.toString(), x: rect.left, y: rect.bottom + 8 });
    }
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", background: "var(--bg)" }} onMouseUp={handleMouseUp}>
      <div style={{
        maxWidth: 540, margin: "0 auto",
        background: "#fff", borderRadius: 8,
        border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)",
        overflow: "hidden",
      }}>
        {/* Email header bar */}
        <div style={{ background: "var(--hl-teal-700)", padding: "12px 24px", display: "flex", alignItems: "center", gap: 10 }}>
          <img src="assets/logo-mark.svg" width={18} height={18} alt="" style={{ filter: "brightness(0) invert(1)" }} />
          <span style={{ color: "#fff", fontSize: 13, fontFamily: "var(--font-serif)", letterSpacing: "-0.01em" }}>Hargreaves Lansdown</span>
        </div>
        <div style={{ padding: "24px 28px" }}>
          {RENDERED_BLOCKS.map((block, i) => {
            if (block.type === "divider") return <hr key={i} style={{ border: 0, borderTop: "1px solid #eee", margin: "16px 0" }} />;
            if (block.type === "subject") return (
              <div key={i} style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 9, fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "#999", marginBottom: 2 }}>Subject</div>
                <div style={{ fontSize: 17, fontFamily: "var(--font-serif)", fontWeight: 600, color: "#1F1E1B", letterSpacing: "-0.01em", lineHeight: 1.2 }}>{block.text}</div>
              </div>
            );
            if (block.type === "preview-text") return (
              <div key={i} style={{ fontSize: 12, color: "#999", marginBottom: 16, paddingBottom: 14, borderBottom: "1px solid #eee", fontFamily: "var(--font-sans)" }}>
                <span style={{ fontSize: 9, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "#bbb", marginRight: 6 }}>Preview</span>
                {block.text}
              </div>
            );
            if (block.type === "salutation") return <div key={i} style={{ fontSize: 14, fontFamily: "var(--font-sans)", color: "#3D3D38", marginBottom: 12 }}>{block.text}</div>;
            if (block.type === "h3") return <div key={i} style={{ fontSize: 14, fontFamily: "var(--font-sans)", fontWeight: 600, color: "#1F1E1B", marginBottom: 6, marginTop: 14 }}>{block.text}</div>;
            if (block.type === "cta") return (
              <div key={i} style={{ margin: "20px 0" }}>
                <button style={{ padding: "11px 22px", background: "var(--hl-teal-500)", color: "#fff", border: 0, borderRadius: 7, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)" }}>{block.text}</button>
              </div>
            );
            if (block.type === "list") return (
              <ul key={i} style={{ margin: "0 0 12px 0", paddingLeft: 18 }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{ fontSize: 13, fontFamily: "var(--font-sans)", color: "#3D3D38", lineHeight: 1.65, marginBottom: 3 }}>
                    <HighlightedText text={item} issues={issues} activeIssueId={activeIssueId} onIssueClick={onIssueClick} visibleTypes={visibleTypes} />
                  </li>
                ))}
              </ul>
            );
            if (block.type === "legal") return (
              <div key={i} style={{ fontSize: 10, color: "#999", fontFamily: "var(--font-sans)", lineHeight: 1.5, fontStyle: "italic" }}>
                <HighlightedText text={block.text} issues={issues} activeIssueId={activeIssueId} onIssueClick={onIssueClick} visibleTypes={visibleTypes} />
              </div>
            );
            // body
            return (
              <div key={i} style={{ fontSize: 13, fontFamily: "var(--font-sans)", color: "#3D3D38", lineHeight: 1.65, marginBottom: 12 }}>
                <HighlightedText text={block.text} issues={issues} activeIssueId={activeIssueId} onIssueClick={onIssueClick} visibleTypes={visibleTypes} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── ISSUE DETAIL PANEL ───────────────────────────────────────────────────────

function IssuePanel({ issue, onClose, onAccept, resolved }) {
  const [selected, setSelected] = useState(null);
  const col = getIssueColor(issue);
  const SOURCE_ICONS = { rule: "shield", web: "search", brand: "bookmark", email: "mail" };

  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0,
      background: "var(--bg)", borderTop: `3px solid ${col.border}`,
      boxShadow: "0 -4px 24px rgba(31,30,27,0.08)",
      zIndex: 200, maxHeight: 340, display: "flex", flexDirection: "column",
      animation: "slideUp 200ms var(--ease-standard)",
    }}>
      <div style={{ padding: "12px 20px", display: "flex", alignItems: "flex-start", gap: 12, borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 999, background: col.bg, color: col.text, fontFamily: "var(--font-sans)", letterSpacing: "0.04em" }}>
              {issue.type === "fca" ? "FCA" : "STYLE"} · {issue.rule}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{issue.title}</span>
          </div>
          <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.55 }}>{issue.explanation}</div>
        </div>
        <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4, flexShrink: 0 }}>
          <i data-lucide="x" style={{ width: 14, height: 14 }}></i>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", display: "flex", gap: 0 }}>
        {/* Variants */}
        <div style={{ flex: 1, padding: "12px 20px", borderRight: "1px solid var(--border)" }}>
          <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8, fontFamily: "var(--font-sans)" }}>Suggested rewrites</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {issue.variants.map((v, i) => (
              <button key={i} onClick={() => setSelected(i)} style={{
                textAlign: "left", padding: "9px 12px", borderRadius: 8,
                border: `1px solid ${selected === i ? col.border : "var(--border)"}`,
                background: selected === i ? col.bg : "var(--bg-raised)",
                cursor: "pointer", fontSize: 12, lineHeight: 1.55,
                color: "var(--fg-1)", fontFamily: "var(--font-sans)",
                transition: "all 120ms",
              }}>
                <span style={{ fontSize: 9, fontWeight: 600, color: selected === i ? col.text : "var(--fg-3)", marginRight: 6, letterSpacing: "0.05em" }}>OPT {i + 1}</span>
                {v}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={onClose} style={{ padding: "7px 14px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Dismiss</button>
            <button onClick={() => selected !== null && onAccept(issue.id, issue.variants[selected])} style={{
              padding: "7px 16px", borderRadius: 6, border: 0,
              background: selected !== null ? col.border : "var(--bg-quiet)",
              color: selected !== null ? "#fff" : "var(--fg-3)",
              fontSize: 12, cursor: selected !== null ? "pointer" : "not-allowed",
              fontFamily: "var(--font-sans)", fontWeight: 500,
            }}>Accept fix</button>
          </div>
        </div>

        {/* Sources */}
        <div style={{ width: 220, padding: "12px 16px", flexShrink: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 8, fontFamily: "var(--font-sans)" }}>Sources</div>
          {issue.sources.map((src, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8, padding: "8px 10px", borderRadius: 7, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
              <i data-lucide={SOURCE_ICONS[src.type] || "link"} style={{ width: 12, height: 12, color: "var(--fg-3)", marginTop: 1, flexShrink: 0 }}></i>
              <span style={{ fontSize: 11, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.45 }}>{src.label}</span>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
    </div>
  );
}

// ─── VARIANT PICKER (text selection) ─────────────────────────────────────────

function VariantPicker({ text, position, onAccept, onDismiss }) {
  const [selected, setSelected] = useState(null);
  const variants = [
    text.replace(/\b(gone for good)\b/g, "lost permanently"),
    text.length > 80 ? text.slice(0, 80) + "…" : text + " (condensed)",
    "Alternative phrasing — refine as needed.",
  ];

  return (
    <div style={{
      position: "fixed",
      top: Math.min(position.y, window.innerHeight - 260),
      left: Math.min(position.x, window.innerWidth - 420),
      width: 400, background: "var(--bg)",
      border: "1px solid var(--border)", borderRadius: 12,
      boxShadow: "var(--shadow-lg)", zIndex: 500,
    }}>
      <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--fg)", display: "flex", alignItems: "center", gap: 6 }}>
          <i data-lucide="sparkles" style={{ width: 12, height: 12, color: "var(--accent)" }}></i>
          Refine selection
        </span>
        <button onClick={onDismiss} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 2 }}>
          <i data-lucide="x" style={{ width: 13, height: 13 }}></i>
        </button>
      </div>
      <div style={{ padding: "10px 12px 4px" }}>
        {variants.map((v, i) => (
          <button key={i} onClick={() => setSelected(i)} style={{
            display: "block", width: "100%", textAlign: "left",
            padding: "8px 10px", marginBottom: 5, borderRadius: 7,
            border: `1px solid ${selected === i ? "var(--accent)" : "var(--border)"}`,
            background: selected === i ? "var(--hl-teal-50)" : "var(--bg-raised)",
            cursor: "pointer", fontSize: 12, lineHeight: 1.5,
            color: "var(--fg-1)", fontFamily: "var(--font-sans)", transition: "all 120ms",
          }}>
            <span style={{ fontSize: 9, fontWeight: 600, color: selected === i ? "var(--accent)" : "var(--fg-3)", marginRight: 6 }}>OPT {i + 1}</span>
            {v}
          </button>
        ))}
      </div>
      <div style={{ padding: "6px 12px 12px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button onClick={onDismiss} style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Dismiss</button>
        <button onClick={() => selected !== null && onAccept(variants[selected])} style={{
          padding: "6px 14px", borderRadius: 6, border: 0,
          background: selected !== null ? "var(--accent)" : "var(--bg-quiet)",
          color: selected !== null ? "#fff" : "var(--fg-3)",
          fontSize: 12, cursor: selected !== null ? "pointer" : "not-allowed",
          fontFamily: "var(--font-sans)", fontWeight: 500,
        }}>Accept</button>
      </div>
    </div>
  );
}

// ─── MAIN EDITOR ──────────────────────────────────────────────────────────────

function Editor({ docId, fcaVisible, styleVisible, onFcaIssues, readOnly, analyticsMode }) {
  const [mdContent, setMdContent] = useState(SAMPLE_MARKDOWN);
  const [activeTab, setActiveTab] = useState("split");
  const [activeIssueId, setActiveIssueId] = useState(null);
  const [resolvedIssues, setResolvedIssues] = useState(new Set());
  const [variantPicker, setVariantPicker] = useState(null);
  const [selectionMode, setSelectionMode] = useState(true);

  // Which issue types are visible
  const visibleTypes = [
    ...(fcaVisible ? ["fca"] : []),
    ...(styleVisible ? ["style"] : []),
  ];

  const visibleIssues = ISSUES.filter(i => visibleTypes.includes(i.type) && !resolvedIssues.has(i.id));
  const activeIssue = visibleIssues.find(i => i.id === activeIssueId);

  useEffect(() => {
    onFcaIssues && onFcaIssues(visibleIssues.filter(i => i.type === "fca").length);
  }, [resolvedIssues, fcaVisible]);

  useEffect(() => {
    if (window.lucide) window.lucide.createIcons();
  });

  function handleAccept(issueId, variant) {
    // Replace text in markdown
    const issue = ISSUES.find(i => i.id === issueId);
    if (issue) setMdContent(c => c.replace(issue.markdownMatch, variant));
    setResolvedIssues(prev => new Set([...prev, issueId]));
    setActiveIssueId(null);
  }

  const tabs = [
    { id: "markdown", label: "Markdown", icon: "code-2" },
    { id: "split", label: "Split", icon: "columns-2" },
    { id: "preview", label: "Preview", icon: "eye" },
  ];

  const issueCount = { fca: visibleIssues.filter(i => i.type === "fca").length, style: visibleIssues.filter(i => i.type === "style").length };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, position: "relative", overflow: "hidden" }}>
      {/* Toolbar */}
      <div style={{
        height: 44, padding: "0 16px", borderBottom: "1px solid var(--border)",
        display: "flex", alignItems: "center", gap: 8,
        background: "var(--bg)", flexShrink: 0,
      }}>
        {/* View tabs */}
        <div style={{ display: "flex", gap: 2 }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: "4px 10px", borderRadius: 6, border: 0,
              background: activeTab === tab.id ? "var(--bg-quiet)" : "transparent",
              color: activeTab === tab.id ? "var(--fg)" : "var(--fg-2)",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
              display: "flex", alignItems: "center", gap: 5,
              fontWeight: activeTab === tab.id ? 500 : 400,
            }}>
              <i data-lucide={tab.icon} style={{ width: 12, height: 12 }}></i>
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 18, background: "var(--border)" }} />

        {/* Issue legend */}
        {visibleTypes.includes("fca") && issueCount.fca > 0 && (
          <span style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4, color: "#B0463C", fontFamily: "var(--font-sans)" }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: "#B0463C", display: "inline-block" }}></span>
            {issueCount.fca} FCA
          </span>
        )}
        {visibleTypes.includes("style") && issueCount.style > 0 && (
          <span style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4, color: "#6B6A60", fontFamily: "var(--font-sans)" }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: "#6B6A60", display: "inline-block" }}></span>
            {issueCount.style} style
          </span>
        )}

        <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
          <button onClick={() => setSelectionMode(s => !s)} style={{
            padding: "4px 10px", borderRadius: 6,
            border: `1px solid ${selectionMode ? "var(--hl-teal-200)" : "var(--border)"}`,
            background: selectionMode ? "var(--hl-teal-50)" : "transparent",
            color: selectionMode ? "var(--accent)" : "var(--fg-2)",
            fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)",
            display: "flex", alignItems: "center", gap: 5,
          }}>
            <i data-lucide="sparkles" style={{ width: 11, height: 11 }}></i>
            AI refine
          </button>
          <button style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-2)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
            <i data-lucide="send" style={{ width: 11, height: 11 }}></i>
            Braze
          </button>
          <button style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-2)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
            <i data-lucide="figma" style={{ width: 11, height: 11 }}></i>
            Figma
          </button>
        </div>
      </div>

      {/* Analytics insight strip */}
      {typeof EditorInsightStrip !== "undefined" && analyticsMode && analyticsMode !== "passive" && (
        <EditorInsightStrip emailId="e1" mode={analyticsMode} />
      )}

      {/* Pane headers */}
      {activeTab === "split" && (
        <div style={{ display: "flex", borderBottom: "1px solid var(--border)", flexShrink: 0, background: "var(--bg-raised)" }}>
          <div style={{ flex: 1, padding: "5px 16px 5px 48px", fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", borderRight: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 6 }}>
            <i data-lucide="code-2" style={{ width: 11, height: 11 }}></i> source
          </div>
          <div style={{ flex: 1, padding: "5px 16px", fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 6, justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <i data-lucide="eye" style={{ width: 11, height: 11 }}></i> rendered email
            </div>
            {selectionMode && <span style={{ fontSize: 10, color: "var(--accent)" }}>Highlight text to refine</span>}
          </div>
        </div>
      )}

      {/* Editor body */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, position: "relative" }}>
        {(activeTab === "markdown" || activeTab === "split") && (
          <MarkdownPane
            content={mdContent}
            onChange={setMdContent}
            issues={visibleIssues}
            activeIssueId={activeIssueId}
            onIssueClick={setActiveIssueId}
            visibleTypes={visibleTypes}
          />
        )}
        {(activeTab === "preview" || activeTab === "split") && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
            <RenderedPreview
              issues={visibleIssues}
              activeIssueId={activeIssueId}
              onIssueClick={setActiveIssueId}
              selectionMode={selectionMode}
              onTextSelect={pos => setVariantPicker(pos)}
              visibleTypes={visibleTypes}
            />
          </div>
        )}

        {/* Issue detail panel — slides up from bottom */}
        {activeIssue && (
          <IssuePanel
            issue={activeIssue}
            onClose={() => setActiveIssueId(null)}
            onAccept={handleAccept}
          />
        )}
      </div>

      {/* Variant picker */}
      {variantPicker && (
        <VariantPicker
          text={variantPicker.text}
          position={{ x: variantPicker.x, y: variantPicker.y }}
          onAccept={v => { setVariantPicker(null); }}
          onDismiss={() => setVariantPicker(null)}
        />
      )}
    </div>
  );
}

window.Editor = Editor;
window.ISSUES = ISSUES;
