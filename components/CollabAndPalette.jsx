
// Collab presence — live avatars, editing indicators
// Command palette — ⌘K natural language bulk updates

const { useState, useEffect, useRef } = React;

// ─── MOCK PRESENCE DATA ───────────────────────────────────────────────────────

const PRESENCE_USERS = [
  { id: "u3", name: "Priya M.", avatar: "PM", color: "#0F6479", status: "editing", location: "Paragraph 1" },
  { id: "u4", name: "Tom R.",   avatar: "TR", color: "#5B8A6B", status: "viewing", location: "Campaign overview" },
];

// ─── PRESENCE AVATARS (shown in top bar) ─────────────────────────────────────

function PresenceAvatars({ users, currentDoc }) {
  const [showCard, setShowCard] = useState(null);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, position: "relative" }}>
      {/* Live indicator */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginRight: 4 }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: "#5B8A6B", display: "inline-block", animation: "pulse 2s ease-in-out infinite" }} />
        <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Live</span>
      </div>

      {/* Avatar stack */}
      {users.map((user, i) => (
        <div key={user.id} style={{ position: "relative", marginLeft: i > 0 ? -6 : 0 }}>
          <button
            onMouseEnter={() => setShowCard(user.id)}
            onMouseLeave={() => setShowCard(null)}
            style={{
              width: 26, height: 26, borderRadius: 999,
              background: user.color, color: "#fff",
              border: `2px solid var(--bg)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-sans)", fontSize: 9, fontWeight: 600,
              cursor: "default", outline: "none", padding: 0,
            }}>
            {user.avatar}
            {/* Status dot */}
            <span style={{
              position: "absolute", bottom: -1, right: -1,
              width: 7, height: 7, borderRadius: 999,
              background: user.status === "editing" ? "#C28A3D" : "#5B8A6B",
              border: "1.5px solid var(--bg)",
            }} />
          </button>

          {/* Hover card */}
          {showCard === user.id && (
            <div style={{
              position: "absolute", top: 34, right: 0,
              background: "var(--bg)", border: "1px solid var(--border)",
              borderRadius: 8, padding: "10px 12px",
              boxShadow: "var(--shadow-md)",
              zIndex: 500, minWidth: 160, pointerEvents: "none",
            }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", marginBottom: 2 }}>{user.name}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: user.status === "editing" ? "#C28A3D" : "#5B8A6B", display: "inline-block" }} />
                {user.status === "editing" ? "Editing" : "Viewing"} · {user.location}
              </div>
            </div>
          )}
        </div>
      ))}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  );
}

// ─── COMMAND PALETTE ──────────────────────────────────────────────────────────

const COMMAND_EXAMPLES = [
  "Add a rule: avoid using 'investment returns' without a risk qualifier",
  "Remove all vocabulary rules and replace with HL brand guide v3",
  "Add the 'Active investors' Braze segment to campaign ISA 2025",
  "Bulk-update all audience descriptions to use plain English",
  "Enable all FCA rules and set severity to high",
  "Add a new audience: customers with pension balance > £100k",
  "Disable the sentence length advisory rule",
  "Update the email drafting prompt to include Junior ISA context",
];

const MOCK_DIFF_RESULTS = {
  "add a rule": {
    summary: "Add 1 new style rule",
    changes: [
      { type: "add", label: "New rule: 'investment returns' requires risk qualifier", category: "Vocabulary", severity: "medium" },
    ],
  },
  "audience": {
    summary: "Add 1 audience segment",
    changes: [
      { type: "add", label: "New segment: Pension > £100k — 12,400 customers", category: "Audiences" },
    ],
  },
  "enable all fca": {
    summary: "Update 2 FCA rules",
    changes: [
      { type: "update", label: "COBS 4.5.2 severity: medium → high", category: "FCA" },
      { type: "update", label: "COBS 4.2.1 severity: low → high", category: "FCA" },
    ],
  },
  "disable": {
    summary: "Disable 1 style rule",
    changes: [
      { type: "remove", label: "Sentence length advisory — disabled", category: "Style" },
    ],
  },
  default: {
    summary: "Proposed changes (3 items)",
    changes: [
      { type: "add",    label: "New rule added to style guide", category: "Style" },
      { type: "update", label: "Existing audience definition updated", category: "Audiences" },
      { type: "remove", label: "Deprecated rule removed", category: "Style" },
    ],
  },
};

function getDiff(query) {
  const q = query.toLowerCase();
  if (q.includes("add a rule") || q.includes("avoid")) return MOCK_DIFF_RESULTS["add a rule"];
  if (q.includes("audience") || q.includes("segment") || q.includes("pension")) return MOCK_DIFF_RESULTS["audience"];
  if (q.includes("fca") && q.includes("enable")) return MOCK_DIFF_RESULTS["enable all fca"];
  if (q.includes("disable")) return MOCK_DIFF_RESULTS["disable"];
  return MOCK_DIFF_RESULTS.default;
}

const CHANGE_COLORS = {
  add:    { color: "#5B8A6B", bg: "rgba(91,138,107,0.08)", icon: "plus-circle" },
  update: { color: "#0F6479", bg: "rgba(15,100,121,0.08)", icon: "refresh-cw" },
  remove: { color: "#B0463C", bg: "rgba(176,70,60,0.08)", icon: "minus-circle" },
};

function CommandPalette({ onClose, currentRole }) {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | thinking | diff | applied
  const [diff, setDiff] = useState(null);
  const [activeExample, setActiveExample] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  // ⌘K global listener
  useEffect(() => {
    function handler(e) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  function submit() {
    if (!query.trim() || phase !== "idle") return;
    setPhase("thinking");
    setTimeout(() => {
      setDiff(getDiff(query));
      setPhase("diff");
    }, 1200);
  }

  function applyChanges() {
    setPhase("applied");
    setTimeout(onClose, 1600);
  }

  const canEdit = currentRole !== "viewer";

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(31,30,27,0.55)",
      display: "flex", alignItems: "flex-start", justifyContent: "center",
      paddingTop: "15vh", zIndex: 3000,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: "min(640px, 90vw)",
        background: "var(--bg)", borderRadius: 14,
        border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
        overflow: "hidden",
        animation: "fadeScaleIn 150ms var(--ease-standard)",
      }}>
        {/* Input */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
          <i data-lucide={phase === "thinking" ? "loader" : "terminal"} style={{
            width: 16, height: 16, color: "var(--accent)", flexShrink: 0,
            animation: phase === "thinking" ? "spin 800ms linear infinite" : "none",
          }}></i>
          <input
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); if (phase !== "idle") { setPhase("idle"); setDiff(null); } }}
            onKeyDown={e => { if (e.key === "Enter") submit(); if (e.key === "Escape") onClose(); }}
            placeholder="Describe what to update — style guide, audiences, prompts…"
            style={{
              flex: 1, border: 0, outline: "none", background: "transparent",
              fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--fg)",
            }}
          />
          {query && phase === "idle" && (
            <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", flexShrink: 0 }}>↵ to run</span>
          )}
          <kbd style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, border: "1px solid var(--border)", color: "var(--fg-3)", fontFamily: "var(--font-mono)", flexShrink: 0 }}>Esc</kbd>
        </div>

        {/* Thinking state */}
        {phase === "thinking" && (
          <div style={{ padding: "20px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", gap: 4 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: 999, background: "var(--fg-3)", animation: `ldot 1.2s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
            <span style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Analysing your request…</span>
            <style>{`@keyframes ldot { 0%,60%,100%{opacity:0.2;transform:scale(0.8)} 30%{opacity:1;transform:scale(1)} } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* Diff result */}
        {phase === "diff" && diff && (
          <div>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
              <i data-lucide="git-branch" style={{ width: 13, height: 13, color: "var(--accent)" }}></i>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{diff.summary}</span>
            </div>
            <div style={{ padding: "8px 16px" }}>
              {diff.changes.map((change, i) => {
                const col = CHANGE_COLORS[change.type];
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "flex-start", gap: 10,
                    padding: "10px 12px", marginBottom: 6, borderRadius: 8,
                    background: col.bg, border: `1px solid ${col.color}20`,
                  }}>
                    <i data-lucide={col.icon} style={{ width: 14, height: 14, color: col.color, flexShrink: 0, marginTop: 1 }}></i>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{change.label}</div>
                      <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 2 }}>{change.category}</div>
                    </div>
                    <span style={{ fontSize: 10, color: col.color, fontFamily: "var(--font-sans)", fontWeight: 500, textTransform: "capitalize", flexShrink: 0 }}>{change.type}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: "10px 16px 14px", display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => { setPhase("idle"); setDiff(null); }} style={{ padding: "7px 14px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Cancel</button>
              <button onClick={applyChanges} style={{ padding: "7px 16px", borderRadius: 7, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 6 }}>
                <i data-lucide="check" style={{ width: 13, height: 13 }}></i>
                Apply {diff.changes.length} change{diff.changes.length > 1 ? "s" : ""}
              </button>
            </div>
          </div>
        )}

        {/* Applied */}
        {phase === "applied" && (
          <div style={{ padding: "20px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <i data-lucide="check-circle-2" style={{ width: 16, height: 16, color: "#5B8A6B" }}></i>
            <span style={{ fontSize: 13, color: "#5B8A6B", fontFamily: "var(--font-sans)" }}>Changes applied successfully</span>
          </div>
        )}

        {/* Examples — idle state */}
        {phase === "idle" && !query && (
          <div style={{ padding: "8px 0 4px" }}>
            <div style={{ padding: "4px 16px 6px", fontSize: 10, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Examples</div>
            {COMMAND_EXAMPLES.slice(0, 5).map((ex, i) => (
              <button key={i} onClick={() => setQuery(ex)} style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", padding: "8px 16px", border: 0,
                background: activeExample === i ? "var(--bg-raised)" : "transparent",
                color: "var(--fg-1)", fontSize: 13, fontFamily: "var(--font-sans)",
                cursor: "pointer", textAlign: "left", transition: "background 100ms",
              }}
              onMouseEnter={() => setActiveExample(i)}
              onMouseLeave={() => setActiveExample(null)}
              >
                <i data-lucide="arrow-right" style={{ width: 12, height: 12, color: "var(--fg-3)", flexShrink: 0 }}></i>
                {ex}
              </button>
            ))}
          </div>
        )}

        {!canEdit && (
          <div style={{ padding: "12px 16px", background: "var(--bg-raised)", borderTop: "1px solid var(--border)", display: "flex", gap: 8, alignItems: "center" }}>
            <i data-lucide="lock" style={{ width: 13, height: 13, color: "var(--fg-3)" }}></i>
            <span style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>You have viewer access. Contact an admin to make changes.</span>
          </div>
        )}
      </div>
    </div>
  );
}

window.PresenceAvatars = PresenceAvatars;
window.CommandPalette = CommandPalette;
window.PRESENCE_USERS = PRESENCE_USERS;
