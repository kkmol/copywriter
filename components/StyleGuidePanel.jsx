
// Style guide review panel — user-configurable tone, vocabulary, brand rules
// Separate from FCA; rules can be toggled, weighted, or overridden

const { useState } = React;

const DEFAULT_RULES = [
  // Tone of voice
  { id: "tov-1", category: "tone", label: "No exclamation points", desc: "Brand voice never uses exclamation marks — excitement is conveyed by what is said.", enabled: true, severity: "medium", locked: true },
  { id: "tov-2", category: "tone", label: "Sentence case only", desc: "Page titles, buttons, nav items — always sentence case. Never title case or ALL CAPS except eyebrow labels.", enabled: true, severity: "medium", locked: true },
  { id: "tov-3", category: "tone", label: "Active voice, present tense", desc: "'Hidden Llama ships prototypes' not 'Prototypes are shipped by Hidden Llama'.", enabled: true, severity: "low", locked: false },
  { id: "tov-4", category: "tone", label: "No corporate filler", desc: "Flag: seamlessly, leverage, unlock, empower, revolutionary, cutting-edge, robust, world-class, AI-powered.", enabled: true, severity: "medium", locked: true },
  { id: "tov-5", category: "tone", label: "Plain language over jargon", desc: "'Talk to a model' beats 'Leverage advanced LLM inference'. Technical terms are fine, decoration is not.", enabled: true, severity: "low", locked: false },

  // Structure
  { id: "str-1", category: "structure", label: "Hero headline ≤ 12 words", desc: "Concise headlines only. Supporting line ≤ 30 words. Buttons: 1–3 words.", enabled: true, severity: "low", locked: false },
  { id: "str-2", category: "structure", label: "Oxford comma always", desc: "Use the Oxford comma in all lists: 'funds, shares, and cash options'.", enabled: true, severity: "low", locked: false },
  { id: "str-3", category: "structure", label: "Numerals ≥ 2", desc: "Use numerals for any number 2 or above: '2 minutes', '5 prototypes'.", enabled: true, severity: "low", locked: false },

  // Vocabulary
  { id: "voc-1", category: "vocabulary", label: "No 'gone for good'", desc: "Informal and alarmist. Use 'lost permanently' or 'cannot be recovered'.", enabled: true, severity: "medium", locked: false },
  { id: "voc-2", category: "vocabulary", label: "Prefer 'you' over 'our customers'", desc: "Second person for the reader, first person plural for the company.", enabled: true, severity: "low", locked: false },
  { id: "voc-3", category: "vocabulary", label: "Em dashes with no space padding", desc: "Em dashes used as rhythmic pause — like this — never spaced as ' -- '.", enabled: false, severity: "low", locked: false },
];

const CATEGORY_META = {
  tone:       { label: "Tone of voice",  icon: "mic",       color: "#0F6479" },
  structure:  { label: "Structure",      icon: "align-left", color: "#4A6C8C" },
  vocabulary: { label: "Vocabulary",     icon: "type",       color: "#5B8A6B" },
};

const SEVERITY_META = {
  high:   { label: "Blocker",  color: "#B0463C" },
  medium: { label: "Warning",  color: "#C28A3D" },
  low:    { label: "Advisory", color: "#6B6A60" },
};

function RuleRow({ rule, onToggle, onSeverityChange, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const cat = CATEGORY_META[rule.category] || CATEGORY_META.tone;
  const sev = SEVERITY_META[rule.severity] || SEVERITY_META.low;

  return (
    <div style={{
      borderBottom: "1px solid var(--border)",
      background: rule.enabled ? "var(--bg)" : "var(--bg-raised)",
      opacity: rule.enabled ? 1 : 0.55,
      transition: "all 150ms",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", cursor: "pointer" }}
        onClick={() => setExpanded(e => !e)}>
        {/* Toggle */}
        <button
          onClick={e => { e.stopPropagation(); onToggle(rule.id); }}
          title={rule.locked ? "Locked — cannot be disabled" : rule.enabled ? "Disable rule" : "Enable rule"}
          style={{
            width: 32, height: 18, borderRadius: 999, border: 0,
            background: rule.enabled ? "var(--accent)" : "var(--bg-quiet)",
            cursor: rule.locked ? "not-allowed" : "pointer",
            position: "relative", flexShrink: 0, transition: "background 150ms",
            outline: "none",
          }}>
          <div style={{
            width: 13, height: 13, borderRadius: 999, background: "#fff",
            position: "absolute", top: "50%", transform: "translateY(-50%)",
            left: rule.enabled ? 16 : 3, transition: "left 150ms",
            boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
          }} />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{rule.label}</span>
            {rule.locked && <i data-lucide="lock" style={{ width: 10, height: 10, color: "var(--fg-3)" }}></i>}
          </div>
        </div>

        {/* Severity chip */}
        <span style={{
          fontSize: 10, padding: "2px 7px", borderRadius: 999, flexShrink: 0,
          background: sev.color + "18", color: sev.color,
          fontFamily: "var(--font-sans)", fontWeight: 500,
        }}>{sev.label}</span>

        <i data-lucide={expanded ? "chevron-up" : "chevron-down"} style={{ width: 13, height: 13, color: "var(--fg-3)", flexShrink: 0 }}></i>
      </div>

      {expanded && (
        <div style={{ padding: "0 16px 12px 58px" }}>
          <p style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.55, margin: "0 0 10px 0" }}>{rule.desc}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Flag as:</span>
            {["low", "medium", "high"].map(s => (
              <button key={s} onClick={() => onSeverityChange(rule.id, s)} style={{
                padding: "3px 8px", borderRadius: 999, fontSize: 10,
                border: `1px solid ${rule.severity === s ? SEVERITY_META[s].color : "var(--border)"}`,
                background: rule.severity === s ? SEVERITY_META[s].color + "18" : "transparent",
                color: rule.severity === s ? SEVERITY_META[s].color : "var(--fg-2)",
                cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
              }}>{SEVERITY_META[s].label}</button>
            ))}
            {!rule.locked && (
              <button onClick={() => onDelete(rule.id)} style={{
                marginLeft: "auto", padding: "3px 8px", borderRadius: 6,
                border: "1px solid var(--border)", background: "transparent",
                color: "var(--fg-3)", fontSize: 11, cursor: "pointer",
                fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 4,
              }}>
                <i data-lucide="trash-2" style={{ width: 11, height: 11 }}></i>
                Remove
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AddRuleForm({ onAdd, onCancel }) {
  const [label, setLabel] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("tone");
  const [severity, setSeverity] = useState("low");

  return (
    <div style={{ padding: "14px 16px", background: "var(--hl-teal-50)", borderBottom: "1px solid var(--hl-teal-100)" }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--accent)", fontFamily: "var(--font-sans)", marginBottom: 10 }}>Add custom rule</div>
      <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Rule name…" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", marginBottom: 8, outline: "none" }} />
      <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Explain when this rule triggers…" rows={2} style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", marginBottom: 8, resize: "none", outline: "none" }} />
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <select value={category} onChange={e => setCategory(e.target.value)} style={{ flex: 1, padding: "6px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", color: "var(--fg)", outline: "none" }}>
          {Object.entries(CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={severity} onChange={e => setSeverity(e.target.value)} style={{ flex: 1, padding: "6px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", color: "var(--fg)", outline: "none" }}>
          {Object.entries(SEVERITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: "7px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", color: "var(--fg-1)" }}>Cancel</button>
        <button onClick={() => label.trim() && onAdd({ label, desc, category, severity })} style={{ flex: 1, padding: "7px", borderRadius: 6, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>Add rule</button>
      </div>
    </div>
  );
}

function StyleGuidePanel({ visible }) {
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [activeCategory, setActiveCategory] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  function toggleRule(id) {
    setRules(prev => prev.map(r => r.id === id && !r.locked ? { ...r, enabled: !r.enabled } : r));
  }

  function changeSeverity(id, severity) {
    setRules(prev => prev.map(r => r.id === id ? { ...r, severity } : r));
  }

  function deleteRule(id) {
    setRules(prev => prev.filter(r => r.id !== id));
  }

  function addRule({ label, desc, category, severity }) {
    const id = "custom-" + Date.now();
    setRules(prev => [...prev, { id, category, label, desc, enabled: true, severity, locked: false }]);
    setShowAddForm(false);
  }

  const categories = ["all", ...Object.keys(CATEGORY_META)];
  const filtered = rules.filter(r => {
    const matchCat = activeCategory === "all" || r.category === activeCategory;
    const matchSearch = !searchQuery || r.label.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const enabledCount = rules.filter(r => r.enabled).length;
  const issueCount = rules.filter(r => r.enabled).length; // simplified — in production would scan doc

  return (
    <aside style={{
      width: visible ? 300 : 0, flexShrink: 0,
      borderLeft: "1px solid var(--border)",
      background: "var(--bg-raised)",
      display: "flex", flexDirection: "column",
      overflow: "hidden",
      transition: "width 200ms var(--ease-standard)",
    }}>
      <div style={{ minWidth: 300, display: "flex", flexDirection: "column", height: "100%" }}>
        {/* Header */}
        <div style={{ padding: "13px 16px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <i data-lucide="book-open" style={{ width: 14, height: 14, color: "var(--accent)" }}></i>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>Style guide</span>
            </div>
            <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{enabledCount} active rules</span>
          </div>

          {/* Search */}
          <div style={{ position: "relative" }}>
            <i data-lucide="search" style={{ width: 12, height: 12, position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--fg-3)" }}></i>
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search rules…"
              style={{
                width: "100%", padding: "6px 8px 6px 26px",
                borderRadius: 6, border: "1px solid var(--border)",
                fontFamily: "var(--font-sans)", fontSize: 12,
                background: "var(--bg)", color: "var(--fg)", outline: "none",
              }}
            />
          </div>
        </div>

        {/* Category tabs */}
        <div style={{ display: "flex", padding: "0 8px", borderBottom: "1px solid var(--border)", overflowX: "auto", flexShrink: 0 }}>
          {categories.map(cat => {
            const meta = CATEGORY_META[cat];
            return (
              <button key={cat} onClick={() => setActiveCategory(cat)} style={{
                padding: "7px 10px", border: 0, background: "transparent",
                borderBottom: activeCategory === cat ? "2px solid var(--accent)" : "2px solid transparent",
                color: activeCategory === cat ? "var(--fg)" : "var(--fg-2)",
                fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)",
                fontWeight: activeCategory === cat ? 500 : 400,
                whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4,
              }}>
                {meta && <i data-lucide={meta.icon} style={{ width: 10, height: 10 }}></i>}
                {meta ? meta.label : "All"}
              </button>
            );
          })}
        </div>

        {/* Rules list */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {showAddForm && <AddRuleForm onAdd={addRule} onCancel={() => setShowAddForm(false)} />}

          {filtered.length === 0 && (
            <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--fg-3)", fontSize: 12, fontFamily: "var(--font-sans)" }}>No rules match</div>
          )}
          {filtered.map(rule => (
            <RuleRow
              key={rule.id}
              rule={rule}
              onToggle={toggleRule}
              onSeverityChange={changeSeverity}
              onDelete={deleteRule}
            />
          ))}
        </div>

        {/* Add rule button */}
        <div style={{ padding: "10px 16px", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
          <button onClick={() => setShowAddForm(s => !s)} style={{
            width: "100%", padding: "8px", borderRadius: 7,
            border: "1px dashed var(--border)", background: "transparent",
            color: "var(--fg-2)", fontSize: 12, cursor: "pointer",
            fontFamily: "var(--font-sans)", display: "flex", alignItems: "center",
            gap: 6, justifyContent: "center",
          }}>
            <i data-lucide="plus" style={{ width: 13, height: 13 }}></i>
            Add custom rule
          </button>
        </div>
      </div>
    </aside>
  );
}

window.StyleGuidePanel = StyleGuidePanel;
