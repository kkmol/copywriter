
// Settings modal — tabbed: Team · Style guide · Audiences · Prompts · Integrations
// Admin-only tabs are hidden for non-admin roles

const { useState, useRef, useEffect } = React;

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const COGNITO_GROUPS = [
  {
    id: "grp-admin", name: "hl-copywriter-admins", role: "admin",
    desc: "Full access — manage prompts, style guides, audiences, and all users.",
    members: [
      { id: "u1", name: "Sarah K.", email: "sarah.k@hl.co.uk", avatar: "SK", lastActive: "now" },
      { id: "u2", name: "James O.", email: "james.o@hl.co.uk", avatar: "JO", lastActive: "2h ago" },
    ],
  },
  {
    id: "grp-editor", name: "hl-copywriter-editors", role: "editor",
    desc: "Create and edit content, manage personal style guides and audiences.",
    members: [
      { id: "u3", name: "Priya M.", email: "priya.m@hl.co.uk", avatar: "PM", lastActive: "just now" },
      { id: "u4", name: "Tom R.", email: "tom.r@hl.co.uk", avatar: "TR", lastActive: "yesterday" },
      { id: "u5", name: "Amy C.", email: "amy.c@hl.co.uk", avatar: "AC", lastActive: "3d ago" },
    ],
  },
  {
    id: "grp-viewer", name: "hl-copywriter-viewers", role: "viewer",
    desc: "Read-only access — view generated content and campaign results.",
    members: [
      { id: "u6", name: "Ben W.", email: "ben.w@hl.co.uk", avatar: "BW", lastActive: "1w ago" },
    ],
  },
];

const ROLE_META = {
  admin:  { label: "Admin",  color: "#0F6479", bg: "rgba(15,100,121,0.1)",  icon: "shield" },
  editor: { label: "Editor", color: "#5B8A6B", bg: "rgba(91,138,107,0.1)", icon: "pencil" },
  viewer: { label: "Viewer", color: "#6B6A60", bg: "rgba(107,106,96,0.1)", icon: "eye" },
};

const PROMPTS = [
  {
    id: "p1", name: "FCA compliance scan",
    desc: "Scans generated content against FCA COBS rules. Used on all emails automatically.",
    versions: [
      { v: "v3", date: "2 May 2025", author: "Sarah K.", active: true, notes: "Added COBS 9.4 suitability check." },
      { v: "v2", date: "10 Apr 2025", author: "James O.", active: false, notes: "Expanded risk warning prominence rules." },
      { v: "v1", date: "1 Mar 2025", author: "Sarah K.", active: false, notes: "Initial version." },
    ],
    content: `You are an FCA compliance reviewer specialising in financial promotions under COBS 4 and suitability communications under COBS 9.

Review the provided email copy and identify any issues with:
1. Risk warning prominence (COBS 4.5.2) — risk warnings must appear with equal or greater prominence than benefit claims
2. Fair, clear and not misleading (COBS 4.2.1) — no absolute benefit claims, no implied certainty
3. Suitability statements (COBS 9.4) — personalised recommendations must include a suitability statement

For each issue found, provide:
- The exact offending text
- The rule violated
- Severity: high / medium / low
- 3 compliant rewrite alternatives`,
  },
  {
    id: "p2", name: "Email drafting",
    desc: "Used when generating new email content from a brief. Draws on brand guidelines and prior campaign data.",
    versions: [
      { v: "v2", date: "28 Apr 2025", author: "Priya M.", active: true, notes: "Added ISA product context and audience tone variants." },
      { v: "v1", date: "15 Mar 2025", author: "Sarah K.", active: false, notes: "Initial version." },
    ],
    content: `You are a senior copywriter at Hargreaves Lansdown, writing marketing emails for retail investment customers.

Tone: calm, plain-spoken, quietly confident. No exclamation marks. No corporate filler (leverage, unlock, empower). Sentence case throughout.

When given a brief, generate:
1. Subject line (≤ 9 words)
2. Preview text (≤ 12 words)
3. Email body with sections as appropriate
4. CTA button text (1–3 words)
5. Legal footer (risk warning + tax treatment disclaimer)

Always include a risk warning prominently — not just in the footer.`,
  },
  {
    id: "p3", name: "Style guide check",
    desc: "Reviews content against brand tone of voice and style rules.",
    versions: [
      { v: "v1", date: "5 Apr 2025", author: "Sarah K.", active: true, notes: "Initial version." },
    ],
    content: `Check the provided copy against the HL brand style guide rules. Flag any violations with the specific rule, the offending text, and 2–3 alternative phrasings.

Key rules:
- Sentence case only (no Title Case, no ALL CAPS except eyebrow labels)
- No exclamation points
- Active voice, present tense
- No: seamlessly, leverage, unlock, empower, revolutionary, cutting-edge, robust, world-class, AI-powered
- Oxford comma always
- Numerals for any number ≥ 2
- Em dashes with no space padding`,
  },
];

const INTEGRATION_STATUS = [
  { id: "braze", name: "Braze", icon: "send", status: "connected", detail: "hl-prod · 4 active campaigns", color: "#5B8A6B" },
  { id: "figma", name: "Figma", icon: "figma", status: "connected", detail: "HL Design System v2.4", color: "#5B8A6B" },
  { id: "cognito", name: "AWS Cognito", icon: "users", status: "connected", detail: "eu-west-2 · 3 groups synced", color: "#5B8A6B" },
  { id: "fca", name: "FCA rulebook", icon: "shield", status: "connected", detail: "COBS v2.4 · last synced today", color: "#5B8A6B" },
  { id: "web", name: "Web search", icon: "search", status: "connected", detail: "Enabled for research tasks", color: "#5B8A6B" },
  { id: "slack", name: "Slack notifications", icon: "bell", status: "disconnected", detail: "Not configured", color: "#B8B4A4" },
];

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

function RoleBadge({ role, small }) {
  const m = ROLE_META[role] || ROLE_META.viewer;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: small ? "2px 6px" : "3px 9px",
      borderRadius: 999, fontSize: small ? 10 : 11,
      background: m.bg, color: m.color,
      fontFamily: "var(--font-sans)", fontWeight: 500,
    }}>
      <i data-lucide={m.icon} style={{ width: small ? 9 : 10, height: small ? 9 : 10 }}></i>
      {m.label}
    </span>
  );
}

function Avatar({ user, size = 28 }) {
  return (
    <div title={user.name} style={{
      width: size, height: size, borderRadius: 999,
      background: "var(--hl-teal-700)", color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "var(--font-sans)", fontSize: size * 0.38, fontWeight: 500,
      flexShrink: 0,
    }}>{user.avatar}</div>
  );
}

// ─── TEAM TAB ─────────────────────────────────────────────────────────────────

function TeamTab({ currentRole }) {
  const [expandedGroup, setExpandedGroup] = useState("grp-editor");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteGroup, setInviteGroup] = useState("grp-editor");
  const [showInvite, setShowInvite] = useState(false);

  const canManage = currentRole === "admin";

  return (
    <div style={{ padding: "24px 28px", overflowY: "auto", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Team & roles</div>
          <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Roles are managed via AWS Cognito groups. Users inherit permissions from their group.</div>
        </div>
        {canManage && (
          <button onClick={() => setShowInvite(s => !s)} style={{
            padding: "7px 14px", borderRadius: 7, border: 0,
            background: "var(--accent)", color: "#fff",
            fontSize: 12, fontWeight: 500, cursor: "pointer",
            fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 6,
          }}>
            <i data-lucide="user-plus" style={{ width: 13, height: 13 }}></i>
            Invite user
          </button>
        )}
      </div>

      {/* Invite form */}
      {showInvite && canManage && (
        <div style={{ padding: "16px", borderRadius: 10, background: "var(--hl-teal-50)", border: "1px solid var(--hl-teal-100)", marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", marginBottom: 10, fontFamily: "var(--font-sans)" }}>Invite new user</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="email@hl.co.uk" style={{ flex: 1, padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", outline: "none" }} />
            <select value={inviteGroup} onChange={e => setInviteGroup(e.target.value)} style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg)", color: "var(--fg)", outline: "none" }}>
              {COGNITO_GROUPS.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <button style={{ padding: "7px 14px", borderRadius: 6, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>Send invite</button>
          </div>
        </div>
      )}

      {/* Cognito groups */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {COGNITO_GROUPS.map(group => {
          const meta = ROLE_META[group.role];
          const isExpanded = expandedGroup === group.id;
          return (
            <div key={group.id} style={{ borderRadius: 10, border: "1px solid var(--border)", overflow: "hidden" }}>
              {/* Group header */}
              <div
                onClick={() => setExpandedGroup(isExpanded ? null : group.id)}
                style={{
                  padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
                  background: isExpanded ? "var(--bg-raised)" : "var(--bg)", cursor: "pointer",
                  transition: "background 120ms",
                }}
              >
                <div style={{ width: 32, height: 32, borderRadius: 8, background: meta.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i data-lucide={meta.icon} style={{ width: 15, height: 15, color: meta.color }}></i>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{group.name}</span>
                    <RoleBadge role={group.role} small />
                  </div>
                  <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{group.desc}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {/* Member avatars */}
                  <div style={{ display: "flex" }}>
                    {group.members.slice(0, 3).map((m, i) => (
                      <div key={m.id} style={{ marginLeft: i > 0 ? -8 : 0, border: "2px solid var(--bg)", borderRadius: 999 }}>
                        <Avatar user={m} size={24} />
                      </div>
                    ))}
                    {group.members.length > 3 && (
                      <div style={{ marginLeft: -8, width: 24, height: 24, borderRadius: 999, background: "var(--bg-quiet)", border: "2px solid var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>+{group.members.length - 3}</div>
                    )}
                  </div>
                  <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{group.members.length}</span>
                  <i data-lucide={isExpanded ? "chevron-up" : "chevron-down"} style={{ width: 14, height: 14, color: "var(--fg-3)" }}></i>
                </div>
              </div>

              {/* Members list */}
              {isExpanded && (
                <div style={{ borderTop: "1px solid var(--border)" }}>
                  {group.members.map((member, i) => (
                    <div key={member.id} style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 16px",
                      borderBottom: i < group.members.length - 1 ? "1px solid var(--border)" : "none",
                      background: "var(--bg)",
                    }}>
                      <Avatar user={member} size={28} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-sans)", fontWeight: 500 }}>{member.name}</div>
                        <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{member.email}</div>
                      </div>
                      <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Active {member.lastActive}</div>
                      {canManage && (
                        <button style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
                          <i data-lucide="more-horizontal" style={{ width: 14, height: 14 }}></i>
                        </button>
                      )}
                    </div>
                  ))}
                  {canManage && (
                    <div style={{ padding: "10px 16px", background: "var(--bg-raised)", borderTop: "1px solid var(--border)" }}>
                      <button style={{
                        fontSize: 12, color: "var(--accent)", background: "transparent", border: 0,
                        cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5,
                      }}>
                        <i data-lucide="plus" style={{ width: 12, height: 12 }}></i>
                        Move user to this group
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cognito sync note */}
      <div style={{ marginTop: 20, padding: "12px 16px", borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
        <i data-lucide="refresh-cw" style={{ width: 13, height: 13, color: "var(--fg-3)" }}></i>
        <span style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Groups sync automatically from AWS Cognito (eu-west-2) every 5 minutes. Changes made here propagate to Cognito within 30 seconds.</span>
      </div>
    </div>
  );
}

// ─── PROMPTS TAB ──────────────────────────────────────────────────────────────

function PromptsTab({ currentRole }) {
  const [activePrompt, setActivePrompt] = useState("p1");
  const [editMode, setEditMode] = useState(false);
  const [draftContent, setDraftContent] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [showDiff, setShowDiff] = useState(false);

  const prompt = PROMPTS.find(p => p.id === activePrompt);
  const canEdit = currentRole === "admin";

  function startEdit() {
    setDraftContent(prompt.content);
    setEditMode(true);
  }

  // Simple diff — highlight changed lines
  function renderDiff(original, draft) {
    const origLines = original.split("\n");
    const draftLines = draft.split("\n");
    const maxLen = Math.max(origLines.length, draftLines.length);
    return Array.from({ length: maxLen }, (_, i) => {
      const o = origLines[i] || "";
      const d = draftLines[i] || "";
      const changed = o !== d;
      return { orig: o, draft: d, changed };
    });
  }

  return (
    <div style={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>
      {/* Prompt list */}
      <div style={{ width: 220, borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "16px 16px 8px", fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>System prompts</div>
        {PROMPTS.map(p => (
          <button key={p.id} onClick={() => { setActivePrompt(p.id); setEditMode(false); }} style={{
            display: "flex", flexDirection: "column", alignItems: "flex-start",
            padding: "10px 16px", border: 0, background: activePrompt === p.id ? "var(--hl-teal-50)" : "transparent",
            borderLeft: `3px solid ${activePrompt === p.id ? "var(--accent)" : "transparent"}`,
            cursor: "pointer", textAlign: "left", transition: "all 120ms",
          }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)", marginBottom: 2 }}>{p.name}</span>
            <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{p.versions[0].v} · {p.versions[0].date}</span>
          </button>
        ))}
      </div>

      {/* Prompt editor */}
      {prompt && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--fg)", letterSpacing: "-0.01em" }}>{prompt.name}</div>
              <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 2 }}>{prompt.desc}</div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {/* Version history */}
              <div style={{ display: "flex", gap: 4 }}>
                {prompt.versions.map(v => (
                  <span key={v.v} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: v.active ? "rgba(15,100,121,0.1)" : "var(--bg-quiet)", color: v.active ? "var(--accent)" : "var(--fg-3)", fontFamily: "var(--font-sans)", fontWeight: v.active ? 600 : 400, border: `1px solid ${v.active ? "var(--hl-teal-200)" : "var(--border)"}` }}>
                    {v.v}{v.active ? " · active" : ""}
                  </span>
                ))}
              </div>
              {canEdit && !editMode && (
                <button onClick={startEdit} style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 5 }}>
                  <i data-lucide="pencil" style={{ width: 12, height: 12 }}></i>
                  Edit
                </button>
              )}
              {editMode && (
                <>
                  <button onClick={() => setShowDiff(s => !s)} style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: showDiff ? "var(--bg-quiet)" : "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>
                    {showDiff ? "Hide diff" : "Preview diff"}
                  </button>
                  <button onClick={() => setEditMode(false)} style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Cancel</button>
                  <button style={{ padding: "6px 12px", borderRadius: 6, border: 0, background: "var(--accent)", color: "#fff", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500 }}>Publish</button>
                </>
              )}
            </div>
          </div>

          {/* Diff view */}
          {editMode && showDiff ? (
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.7 }}>
              <div style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 10, fontFamily: "var(--font-sans)" }}>Diff — current vs draft</div>
              {renderDiff(prompt.content, draftContent).map((line, i) => (
                <div key={i} style={{
                  padding: "1px 8px", borderRadius: 3,
                  background: line.changed ? (line.draft ? "rgba(91,138,107,0.12)" : "rgba(176,70,60,0.08)") : "transparent",
                  borderLeft: line.changed ? `3px solid ${line.draft ? "#5B8A6B" : "#B0463C"}` : "3px solid transparent",
                }}>
                  <span style={{ color: "var(--fg-3)", marginRight: 12, userSelect: "none", fontSize: 10 }}>{String(i + 1).padStart(3, " ")}</span>
                  <span style={{ color: line.changed ? (line.draft ? "#5B8A6B" : "#B0463C") : "var(--fg-1)" }}>{line.draft || line.orig || " "}</span>
                </div>
              ))}
            </div>
          ) : editMode ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <textarea
                value={draftContent}
                onChange={e => setDraftContent(e.target.value)}
                style={{ flex: 1, padding: "16px 20px", border: 0, outline: "none", resize: "none", fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.7, color: "var(--fg-1)", background: "var(--bg-raised)" }}
              />
              <div style={{ padding: "10px 20px", borderTop: "1px solid var(--border)", background: "var(--bg)", flexShrink: 0 }}>
                <input value={releaseNotes} onChange={e => setReleaseNotes(e.target.value)} placeholder="Release notes — what changed and why…" style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 12, fontFamily: "var(--font-sans)", background: "var(--bg-raised)", color: "var(--fg)", outline: "none" }} />
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              <pre style={{ fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.75, color: "var(--fg-1)", whiteSpace: "pre-wrap", margin: 0 }}>{prompt.content}</pre>
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", marginBottom: 10, fontFamily: "var(--font-sans)" }}>Version history</div>
                {prompt.versions.map(v => (
                  <div key={v.v} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ fontSize: 11, color: v.active ? "var(--accent)" : "var(--fg-3)", fontFamily: "var(--font-mono)", fontWeight: v.active ? 600 : 400, flexShrink: 0, minWidth: 24 }}>{v.v}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)" }}>{v.notes}</div>
                      <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 2 }}>{v.author} · {v.date}</div>
                    </div>
                    {v.active && <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(15,100,121,0.1)", color: "var(--accent)", fontFamily: "var(--font-sans)", fontWeight: 600 }}>Active</span>}
                    {!v.active && canEdit && <button style={{ fontSize: 11, color: "var(--fg-2)", background: "transparent", border: "1px solid var(--border)", borderRadius: 5, padding: "2px 8px", cursor: "pointer", fontFamily: "var(--font-sans)" }}>Restore</button>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── INTEGRATIONS TAB ─────────────────────────────────────────────────────────

function IntegrationsTab() {
  return (
    <div style={{ padding: "24px 28px", overflowY: "auto", flex: 1 }}>
      <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 4 }}>Integrations</div>
      <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 20 }}>Connect external tools and data sources used during content generation.</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {INTEGRATION_STATUS.map(intg => (
          <div key={intg.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg)" }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <i data-lucide={intg.icon} style={{ width: 16, height: 16, color: "var(--fg-2)" }}></i>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{intg.name}</div>
              <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginTop: 1 }}>{intg.detail}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4, color: intg.color }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: intg.color, display: "inline-block" }}></span>
                {intg.status === "connected" ? "Connected" : "Not connected"}
              </span>
              <button style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 11, cursor: "pointer", fontFamily: "var(--font-sans)" }}>
                {intg.status === "connected" ? "Configure" : "Connect"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MAIN SETTINGS MODAL ──────────────────────────────────────────────────────

function SettingsModal({ onClose, currentRole }) {
  const [activeTab, setActiveTab] = useState(currentRole === "editor" ? "library" : "team");

  const TABS = [
    { id: "team",         label: "Team",         icon: "users",         roles: ["admin"] },
    { id: "library",      label: "Library",      icon: "library",       roles: ["admin", "editor"] },
    { id: "prompts",      label: "Prompts",      icon: "terminal",      roles: ["admin"] },
    { id: "integrations", label: "Integrations", icon: "plug",          roles: ["admin"] },
  ];

  const visibleTabs = TABS.filter(t => t.roles.includes(currentRole));
  // Ensure activeTab is valid
  useEffect(() => {
    if (!visibleTabs.find(t => t.id === activeTab)) {
      setActiveTab(visibleTabs[0]?.id || "team");
    }
  }, [currentRole]);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(31,30,27,0.45)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 2000, padding: 24,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: "min(900px, 100%)", height: "min(680px, 90vh)",
        background: "var(--bg)", borderRadius: 16,
        border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
        display: "flex", flexDirection: "column", overflow: "hidden",
        animation: "fadeScaleIn 180ms var(--ease-standard)",
      }}>
        {/* Modal header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src="assets/logo-mark.svg" width={20} height={20} alt="" />
            <span style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--fg)", letterSpacing: "-0.01em" }}>Settings</span>
            <RoleBadge role={currentRole} small />
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="x" style={{ width: 16, height: 16 }}></i>
          </button>
        </div>

        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          {/* Sidebar nav */}
          <div style={{ width: 180, borderRight: "1px solid var(--border)", padding: "12px 8px", flexShrink: 0 }}>
            {visibleTabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                display: "flex", alignItems: "center", gap: 8,
                width: "100%", padding: "8px 10px", borderRadius: 6, border: 0,
                background: activeTab === tab.id ? "rgba(15,100,121,0.10)" : "transparent",
                color: activeTab === tab.id ? "var(--fg)" : "var(--fg-1)",
                fontSize: 13, fontFamily: "var(--font-sans)", cursor: "pointer",
                fontWeight: activeTab === tab.id ? 500 : 400,
                textAlign: "left", transition: "all 120ms",
              }}>
                <i data-lucide={tab.icon} style={{ width: 14, height: 14, color: activeTab === tab.id ? "var(--accent)" : "var(--fg-3)" }}></i>
                {tab.label}
              </button>
            ))}

            {/* Role info */}
            <div style={{ position: "absolute", bottom: 0, left: 0, width: 180, padding: "12px", borderTop: "1px solid var(--border)" }}>
              <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>
                You are signed in as <strong>Sarah K.</strong> with <strong>{currentRole}</strong> access.
              </div>
            </div>
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden", position: "relative" }}>
            {activeTab === "team" && <TeamTab currentRole={currentRole} />}
            {activeTab === "library" && <LibraryTab currentRole={currentRole} />}
            {activeTab === "prompts" && <PromptsTab currentRole={currentRole} />}
            {activeTab === "integrations" && <IntegrationsTab />}
          </div>
        </div>
      </div>
      <style>{`@keyframes fadeScaleIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }`}</style>
    </div>
  );
}

window.SettingsModal = SettingsModal;
window.ROLE_META = ROLE_META;
window.RoleBadge = RoleBadge;
window.Avatar = Avatar;
