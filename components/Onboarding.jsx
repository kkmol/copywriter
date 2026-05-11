
// Onboarding wizard — 5 steps + first win
// Shown on first login, replaces the landing page

const { useState, useRef, useEffect } = React;

// ─── STEP DEFINITIONS ─────────────────────────────────────────────────────────

const STEPS = [
  { id: "welcome",    label: "Welcome",        icon: "sparkles",    required: true },
  { id: "connect",    label: "Connect Braze",  icon: "send",        required: false },
  { id: "knowledge",  label: "Knowledge base", icon: "database",    required: false },
  { id: "style",      label: "Style guide",    icon: "book-open",   required: true },
  { id: "first-win",  label: "First action",   icon: "zap",         required: true },
];

// ─── PRESET STYLE RULES ───────────────────────────────────────────────────────

const PRESET_RULES = [
  { id: "r1", label: "No exclamation points",    category: "Tone",      default: true },
  { id: "r2", label: "Sentence case only",        category: "Tone",      default: true },
  { id: "r3", label: "No corporate filler",       category: "Tone",      default: true },
  { id: "r4", label: "Active voice, present tense", category: "Tone",   default: true },
  { id: "r5", label: "Oxford comma always",        category: "Structure", default: true },
  { id: "r6", label: "Numerals ≥ 2",              category: "Structure", default: false },
  { id: "r7", label: "Headlines ≤ 12 words",      category: "Structure", default: false },
  { id: "r8", label: "Plain language over jargon", category: "Vocabulary", default: true },
  { id: "r9", label: "No 'gone for good'",         category: "Vocabulary", default: false },
];

const KB_PRESETS = [
  { id: "fca",    label: "FCA Handbook",          icon: "shield",    desc: "COBS 4, COBS 9, financial promotions guidance", selected: true, source: "built-in" },
  { id: "brand",  label: "HL Brand guidelines",   icon: "bookmark",  desc: "Voice, tone, visual identity, copywriting rules", selected: true, source: "built-in" },
  { id: "terms",  label: "Product terms",          icon: "file-text", desc: "ISA, SIPP, Fund & Share account T&Cs", selected: false, source: "upload" },
  { id: "custom", label: "Upload your own",        icon: "upload",    desc: "PDFs, Word docs, plain text", selected: false, source: "upload" },
];

const BRAZE_AUDIENCES_PREVIEW = [
  { name: "Active investors", count: "98.2k", color: "#0F6479" },
  { name: "Dormant accounts", count: "43.8k", color: "#C28A3D" },
  { name: "Cash ISA holders", count: "31.5k", color: "#5B8A6B" },
  { name: "High-value prospects", count: "12.4k", color: "#4A6C8C" },
];

// ─── STEP COMPONENTS ─────────────────────────────────────────────────────────

function StepWelcome({ data, onChange }) {
  return (
    <div style={{ display: "flex", gap: 48, flex: 1, alignItems: "flex-start", minHeight: 0 }}>
      {/* Left: form */}
      <div style={{ flex: 1, maxWidth: 420 }}>
        <div style={{ fontFamily: "var(--font-serif)", fontSize: 28, color: "var(--fg)", letterSpacing: "-0.02em", marginBottom: 8, lineHeight: 1.15 }}>
          Good to have you here.
        </div>
        <div style={{ fontSize: 14, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 32, lineHeight: 1.6 }}>
          This is your AI copywriting workspace — built for regulated financial marketing. Let's get a few things set up.
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6, fontFamily: "var(--font-sans)" }}>Your name</label>
            <input
              value={data.name || ""}
              onChange={e => onChange({ ...data, name: e.target.value })}
              placeholder="Sarah K."
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--fg)", background: "var(--bg)", outline: "none", transition: "border 150ms" }}
              onFocus={e => e.target.style.borderColor = "var(--accent)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6, fontFamily: "var(--font-sans)" }}>Workspace name</label>
            <input
              value={data.workspace || ""}
              onChange={e => onChange({ ...data, workspace: e.target.value })}
              placeholder="HL Marketing Studio"
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--fg)", background: "var(--bg)", outline: "none", transition: "border 150ms" }}
              onFocus={e => e.target.style.borderColor = "var(--accent)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 8, fontFamily: "var(--font-sans)" }}>What best describes your role?</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { id: "copywriter", label: "Copywriter", desc: "I write and edit marketing content" },
                { id: "ops", label: "Marketing ops", desc: "I manage campaigns and tooling" },
                { id: "compliance", label: "Compliance reviewer", desc: "I review content for regulatory requirements" },
              ].map(role => (
                <button key={role.id} onClick={() => onChange({ ...data, role: role.id })} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                  border: `1px solid ${data.role === role.id ? "var(--accent)" : "var(--border)"}`,
                  background: data.role === role.id ? "var(--hl-teal-50)" : "var(--bg)",
                  transition: "all 150ms",
                }}>
                  <div style={{
                    width: 18, height: 18, borderRadius: 999, flexShrink: 0,
                    border: `2px solid ${data.role === role.id ? "var(--accent)" : "var(--border)"}`,
                    background: data.role === role.id ? "var(--accent)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {data.role === role.id && <div style={{ width: 7, height: 7, borderRadius: 999, background: "#fff" }} />}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{role.label}</div>
                    <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{role.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right: preview card */}
      <div style={{ flex: "0 0 280px", alignSelf: "flex-start" }}>
        <div style={{ borderRadius: 14, border: "1px solid var(--border)", background: "var(--bg-raised)", overflow: "hidden", boxShadow: "var(--shadow-md)" }}>
          <div style={{ background: "var(--hl-teal-700)", padding: "14px 18px", display: "flex", alignItems: "center", gap: 10 }}>
            <img src="assets/logo-mark.svg" width={20} height={20} alt="" style={{ filter: "brightness(0) invert(1)" }} />
            <span style={{ color: "#fff", fontFamily: "var(--font-serif)", fontSize: 14 }}>copywriter</span>
          </div>
          <div style={{ padding: "16px 18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: 999, background: "var(--hl-teal-700)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600, fontFamily: "var(--font-sans)" }}>
                {(data.name || "?").charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{data.name || "Your name"}</div>
                <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{data.workspace || "Your workspace"}</div>
              </div>
            </div>
            <div style={{ height: 1, background: "var(--border)", marginBottom: 12 }} />
            <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>
              Your workspace is set up with the Hidden Llama copywriting tool, FCA compliance review, and Braze integration.
            </div>
          </div>
        </div>
        <div style={{ marginTop: 16, padding: "12px 14px", borderRadius: 10, background: "var(--hl-teal-50)", border: "1px solid var(--hl-teal-100)" }}>
          <div style={{ fontSize: 11, color: "var(--accent)", fontFamily: "var(--font-sans)", lineHeight: 1.55 }}>
            All content generated in this workspace is subject to your FCA and style guide configuration. Rules are applied automatically on every draft.
          </div>
        </div>
      </div>
    </div>
  );
}

function StepConnect({ data, onChange }) {
  const [connected, setConnected] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [connecting, setConnecting] = useState(false);

  function simulateConnect() {
    if (!apiKey.trim()) return;
    setConnecting(true);
    setTimeout(() => { setConnecting(false); setConnected(true); onChange({ ...data, brazeConnected: true, audiences: BRAZE_AUDIENCES_PREVIEW }); }, 1600);
  }

  return (
    <div style={{ display: "flex", gap: 48, flex: 1, alignItems: "flex-start" }}>
      <div style={{ flex: 1, maxWidth: 440 }}>
        <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "var(--fg)", letterSpacing: "-0.018em", marginBottom: 8 }}>Connect Braze</div>
        <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 28, lineHeight: 1.6 }}>
          Link your Braze workspace to import audience segments and publish emails directly. You can skip this and connect later.
        </div>

        {!connected ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6, fontFamily: "var(--font-sans)" }}>Braze REST API key</label>
              <input
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                type="password"
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--fg)", background: "var(--bg)", outline: "none" }}
              />
              <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 5 }}>
                Found in Braze → Settings → API Keys. Requires campaigns.trigger.send and users.export permissions.
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6, fontFamily: "var(--font-sans)" }}>Braze instance</label>
              <select style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)", background: "var(--bg)", outline: "none" }}>
                <option>EU-01 (rest.fra-01.braze.eu)</option>
                <option>US-01 (rest.iad-01.braze.com)</option>
                <option>US-02 (rest.iad-02.braze.com)</option>
              </select>
            </div>
            <button
              onClick={simulateConnect}
              disabled={!apiKey.trim() || connecting}
              style={{
                padding: "10px 20px", borderRadius: 8, border: 0,
                background: apiKey.trim() ? "var(--accent)" : "var(--bg-quiet)",
                color: apiKey.trim() ? "#fff" : "var(--fg-3)",
                fontSize: 13, fontWeight: 500, cursor: apiKey.trim() ? "pointer" : "not-allowed",
                fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 8,
                alignSelf: "flex-start",
              }}>
              {connecting ? (
                <>
                  <div style={{ width: 14, height: 14, borderRadius: 999, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", animation: "spin 700ms linear infinite" }} />
                  Connecting…
                </>
              ) : (
                <>
                  <i data-lucide="send" style={{ width: 14, height: 14 }}></i>
                  Connect Braze
                </>
              )}
            </button>

            {/* Demo shortcut */}
            <button onClick={() => { setApiKey("demo-key-12345"); setTimeout(simulateConnect, 50); }} style={{ fontSize: 12, color: "var(--accent)", background: "transparent", border: 0, cursor: "pointer", fontFamily: "var(--font-sans)", textAlign: "left", padding: 0 }}>
              Use demo key to preview →
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ padding: "14px 16px", borderRadius: 10, background: "rgba(91,138,107,0.08)", border: "1px solid rgba(91,138,107,0.2)", display: "flex", alignItems: "center", gap: 10 }}>
              <i data-lucide="check-circle-2" style={{ width: 16, height: 16, color: "#5B8A6B" }}></i>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>Braze connected — EU-01</div>
                <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>4 audience segments imported</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Segments imported:</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {BRAZE_AUDIENCES_PREVIEW.map(aud => (
                <div key={aud.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 7, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: aud.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: "var(--fg)", fontFamily: "var(--font-sans)", flex: 1 }}>{aud.name}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{aud.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: preview */}
      <div style={{ flex: "0 0 260px" }}>
        <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 10 }}>Why connect Braze?</div>
        {[
          { icon: "users", text: "Import real audience segments — no manual setup" },
          { icon: "bar-chart-2", text: "Pull open + click data to power AI insights" },
          { icon: "send", text: "Publish approved emails directly from the editor" },
        ].map((item, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 12, padding: "10px 12px", borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
            <i data-lucide={item.icon} style={{ width: 14, height: 14, color: "var(--accent)", flexShrink: 0, marginTop: 1 }}></i>
            <span style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepKnowledge({ data, onChange }) {
  const [kbItems, setKbItems] = useState(KB_PRESETS.map(k => ({ ...k })));
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  function toggleKb(id) {
    const updated = kbItems.map(k => k.id === id ? { ...k, selected: !k.selected } : k);
    setKbItems(updated);
    onChange({ ...data, knowledgeBases: updated.filter(k => k.selected).map(k => k.id) });
  }

  return (
    <div style={{ display: "flex", gap: 48, flex: 1, alignItems: "flex-start" }}>
      <div style={{ flex: 1, maxWidth: 440 }}>
        <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "var(--fg)", letterSpacing: "-0.018em", marginBottom: 8 }}>Knowledge base</div>
        <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 24, lineHeight: 1.6 }}>
          The AI draws on these documents when generating and reviewing content. Select the built-in resources and upload any additional files.
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
          {kbItems.map(kb => (
            <button key={kb.id} onClick={() => kb.source === "built-in" && toggleKb(kb.id)} style={{
              display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", borderRadius: 10, cursor: kb.source === "built-in" ? "pointer" : "default", textAlign: "left",
              border: `1px solid ${kb.selected ? "var(--accent)" : "var(--border)"}`,
              background: kb.selected ? "var(--hl-teal-50)" : "var(--bg-raised)",
              transition: "all 150ms",
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1,
                background: kb.selected ? "var(--accent)" : "var(--bg-quiet)",
                border: `1.5px solid ${kb.selected ? "var(--accent)" : "var(--border)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {kb.selected && <i data-lucide="check" style={{ width: 11, height: 11, color: "#fff" }}></i>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <i data-lucide={kb.icon} style={{ width: 13, height: 13, color: kb.selected ? "var(--accent)" : "var(--fg-3)" }}></i>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{kb.label}</span>
                  <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 999, background: kb.source === "built-in" ? "rgba(15,100,121,0.1)" : "var(--bg-quiet)", color: kb.source === "built-in" ? "var(--accent)" : "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
                    {kb.source === "built-in" ? "Built-in" : "Upload"}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>{kb.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Upload zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => {
            e.preventDefault(); setDragOver(false);
            const files = Array.from(e.dataTransfer?.files || []);
            setUploadedFiles(prev => [...prev, ...files]);
            onChange({ ...data, uploadedFiles: [...(data.uploadedFiles || []), ...files.map(f => f.name)] });
          }}
          style={{
            padding: "20px", borderRadius: 10, textAlign: "center",
            border: `2px dashed ${dragOver ? "var(--accent)" : "var(--border)"}`,
            background: dragOver ? "var(--hl-teal-50)" : "var(--bg)",
            transition: "all 150ms", cursor: "pointer",
          }}>
          <i data-lucide="upload" style={{ width: 18, height: 18, color: "var(--fg-3)", marginBottom: 6 }}></i>
          <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>Drop brand guidelines, product terms or other documents here</div>
          <div style={{ fontSize: 11, color: "var(--fg-3)", marginTop: 4, fontFamily: "var(--font-sans)" }}>PDF, DOCX, TXT — max 20MB each</div>
        </div>
        {uploadedFiles.length > 0 && (
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
            {uploadedFiles.map((f, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)" }}>
                <i data-lucide="file-check" style={{ width: 13, height: 13, color: "#5B8A6B" }}></i>
                {f.name}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: what it enables */}
      <div style={{ flex: "0 0 260px" }}>
        <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 10 }}>What this enables</div>
        {[
          { icon: "shield-check", text: "FCA scan references the exact rulebook version you've uploaded" },
          { icon: "book-open", text: "AI drafts follow your brand voice, not a generic style" },
          { icon: "link", text: "Citations in issue panels link back to the source document" },
        ].map((item, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, padding: "10px 12px", borderRadius: 8, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
            <i data-lucide={item.icon} style={{ width: 13, height: 13, color: "var(--accent)", flexShrink: 0, marginTop: 1 }}></i>
            <span style={{ fontSize: 12, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepStyleGuide({ data, onChange }) {
  const [rules, setRules] = useState(PRESET_RULES.map(r => ({ ...r, enabled: r.default })));

  function toggleRule(id) {
    const updated = rules.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r);
    setRules(updated);
    onChange({ ...data, styleRules: updated });
  }

  const categories = [...new Set(rules.map(r => r.category))];
  const enabledCount = rules.filter(r => r.enabled).length;

  return (
    <div style={{ display: "flex", gap: 48, flex: 1, alignItems: "flex-start" }}>
      <div style={{ flex: 1, maxWidth: 440 }}>
        <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "var(--fg)", letterSpacing: "-0.018em", marginBottom: 8 }}>Style guide</div>
        <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 8, lineHeight: 1.6 }}>
          These rules flag style issues alongside FCA compliance. You've enabled {enabledCount} of {rules.length} — you can add, remove, and fine-tune from Settings at any time.
        </div>
        <div style={{ fontSize: 11, color: "var(--accent)", fontFamily: "var(--font-sans)", marginBottom: 20, display: "flex", alignItems: "center", gap: 5 }}>
          <i data-lucide="info" style={{ width: 11, height: 11 }}></i>
          These are sensible defaults for HL. Adjust to match your team's preferences.
        </div>

        {categories.map(cat => (
          <div key={cat} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 8 }}>{cat}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {rules.filter(r => r.category === cat).map(rule => (
                <div key={rule.id} style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 7,
                  background: rule.enabled ? "var(--bg-raised)" : "transparent",
                  border: `1px solid ${rule.enabled ? "var(--border)" : "transparent"}`,
                  transition: "all 120ms",
                }}>
                  <button onClick={() => toggleRule(rule.id)} style={{
                    width: 28, height: 16, borderRadius: 999, border: 0, flexShrink: 0,
                    background: rule.enabled ? "var(--accent)" : "var(--bg-quiet)",
                    cursor: "pointer", position: "relative", transition: "background 150ms", outline: "none",
                  }}>
                    <div style={{
                      width: 11, height: 11, borderRadius: 999, background: "#fff",
                      position: "absolute", top: "50%", transform: "translateY(-50%)",
                      left: rule.enabled ? 14 : 3, transition: "left 150ms",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                    }} />
                  </button>
                  <span style={{ fontSize: 13, color: rule.enabled ? "var(--fg)" : "var(--fg-3)", fontFamily: "var(--font-sans)", flex: 1, transition: "color 150ms" }}>{rule.label}</span>
                  {rule.default && <span style={{ fontSize: 9, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Default</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Right: live preview */}
      <div style={{ flex: "0 0 260px", position: "sticky", top: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 10 }}>Preview — how issues appear</div>
        <div style={{ borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg)", padding: "14px", overflow: "hidden" }}>
          <div style={{ fontSize: 12, fontFamily: "var(--font-sans)", color: "var(--fg-1)", lineHeight: 1.7 }}>
            <span>The end of the tax year is approaching. You have </span>
            <mark style={{ background: "rgba(15,100,121,0.1)", borderBottom: "2px solid #0F6479", borderRadius: "2px 2px 0 0", padding: "0 1px" }}>£8,200 remaining</mark>
            <span> in your ISA allowance. Once 5 April passes, that allowance is </span>
            <mark style={{ background: "rgba(107,106,96,0.1)", borderBottom: "2px solid #6B6A60", borderRadius: "2px 2px 0 0", padding: "0 1px" }}>gone for good</mark>
            <sup style={{ fontSize: 8, color: "#6B6A60", fontWeight: 600, marginLeft: 1 }}>Style</sup>
            <span> — you cannot carry it forward.</span>
          </div>
          <div style={{ marginTop: 10, display: "flex", gap: 6 }}>
            <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(15,100,121,0.1)", color: "var(--accent)", fontFamily: "var(--font-sans)" }}>FCA</span>
            <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "rgba(107,106,96,0.1)", color: "#6B6A60", fontFamily: "var(--font-sans)" }}>Style</span>
            <span style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginLeft: "auto" }}>Click to see fix options</span>
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>
          Annotations appear inline in both the markdown source and rendered email preview.
        </div>
      </div>
    </div>
  );
}

function StepFirstWin({ data, onChange, onComplete }) {
  const [chosen, setChosen] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);

  const options = [
    {
      id: "draft",
      icon: "file-text",
      title: "Generate a draft email",
      desc: "Paste or describe a brief and watch the AI produce a compliant first draft.",
      cta: "Generate draft",
      color: "#0F6479",
    },
    {
      id: "scan",
      icon: "shield-check",
      title: "Run an FCA scan",
      desc: "Paste any existing email copy and see the compliance annotation system in action.",
      cta: "Scan copy",
      color: "#5B8A6B",
    },
    {
      id: "skip",
      icon: "arrow-right",
      title: "Go straight to the dashboard",
      desc: "Start exploring campaigns, templates, and the editor on your own.",
      cta: "Skip to dashboard",
      color: "#B8B4A4",
    },
  ];

  function pick(id) {
    setChosen(id);
    if (id === "skip") { onComplete(); return; }
    setGenerating(true);
    setTimeout(() => { setGenerating(false); setGenerated(true); }, 1800);
    setTimeout(() => onComplete(), 3200);
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 40px" }}>
      {!generating && !generated ? (
        <>
          <div style={{ marginBottom: 8 }}>
            <img src="assets/logo-mark.svg" width={36} height={36} alt="" style={{ opacity: 0.5 }} />
          </div>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 26, color: "var(--fg)", letterSpacing: "-0.018em", marginBottom: 8 }}>
            You're all set.
          </div>
          <div style={{ fontSize: 14, color: "var(--fg-2)", fontFamily: "var(--font-sans)", marginBottom: 36, maxWidth: 460 }}>
            Your workspace is configured. What would you like to do first?
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, width: "100%", maxWidth: 680 }}>
            {options.map(opt => (
              <button key={opt.id} onClick={() => pick(opt.id)} style={{
                padding: "22px 18px", borderRadius: 12, border: `1px solid var(--border)`,
                background: "var(--bg-raised)", cursor: "pointer", textAlign: "left",
                display: "flex", flexDirection: "column", gap: 10, transition: "all 150ms",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = opt.color; e.currentTarget.style.background = opt.color + "08"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg-raised)"; }}
              >
                <div style={{ width: 36, height: 36, borderRadius: 9, background: opt.color + "15", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i data-lucide={opt.icon} style={{ width: 16, height: 16, color: opt.color }}></i>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)", marginBottom: 5 }}>{opt.title}</div>
                  <div style={{ fontSize: 12, color: "var(--fg-2)", fontFamily: "var(--font-sans)", lineHeight: 1.5 }}>{opt.desc}</div>
                </div>
                <div style={{ marginTop: "auto", fontSize: 12, color: opt.color, fontFamily: "var(--font-sans)", fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}>
                  {opt.cta}
                  <i data-lucide="arrow-right" style={{ width: 12, height: 12 }}></i>
                </div>
              </button>
            ))}
          </div>
        </>
      ) : generating ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: 999, border: "3px solid var(--hl-teal-100)", borderTopColor: "var(--accent)", animation: "spin 800ms linear infinite" }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--fg)" }}>
            {chosen === "draft" ? "Generating your first draft…" : "Running FCA scan…"}
          </div>
          <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
            {chosen === "draft" ? "Reading brief · Checking knowledge base · Drafting copy…" : "Parsing content · Loading FCA rulebook · Annotating…"}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ width: 48, height: 48, borderRadius: 999, background: "rgba(91,138,107,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <i data-lucide="check-circle-2" style={{ width: 24, height: 24, color: "#5B8A6B" }}></i>
          </div>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--fg)" }}>Done — opening the editor…</div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── MAIN ONBOARDING WIZARD ───────────────────────────────────────────────────

function OnboardingWizard({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState({ name: "", workspace: "", role: "copywriter" });
  const [skipped, setSkipped] = useState(new Set());

  const step = STEPS[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === STEPS.length - 1;
  const canSkip = !step.required;

  function next() {
    if (currentStep < STEPS.length - 1) setCurrentStep(c => c + 1);
    else onComplete(data);
  }

  function back() {
    if (currentStep > 0) setCurrentStep(c => c - 1);
  }

  function skip() {
    setSkipped(prev => new Set([...prev, step.id]));
    next();
  }

  const canProceed = currentStep !== 0 || (data.name && data.workspace && data.role);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "var(--bg)",
      display: "flex", flexDirection: "column",
      zIndex: 5000,
    }}>
      {/* Top bar */}
      <div style={{ height: 52, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 32px", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img src="assets/logo-mark.svg" width={22} height={22} alt="" />
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 15, color: "var(--fg)", letterSpacing: "-0.01em" }}>copywriter</span>
        </div>
        <div style={{ fontSize: 12, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>
          Step {currentStep + 1} of {STEPS.length}
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {/* Left nav */}
        <div style={{ width: 220, borderRight: "1px solid var(--border)", padding: "32px 16px", flexShrink: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {STEPS.map((s, i) => {
              const isDone = i < currentStep;
              const isCurrent = i === currentStep;
              const isSkipped = skipped.has(s.id);
              return (
                <div key={s.id} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 10px", borderRadius: 7,
                  background: isCurrent ? "rgba(15,100,121,0.08)" : "transparent",
                }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 999, flexShrink: 0,
                    background: isDone ? "var(--accent)" : isCurrent ? "var(--hl-teal-50)" : "var(--bg-quiet)",
                    border: `1.5px solid ${isDone ? "var(--accent)" : isCurrent ? "var(--accent)" : "var(--border)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 200ms",
                  }}>
                    {isDone
                      ? <i data-lucide="check" style={{ width: 11, height: 11, color: "#fff" }}></i>
                      : <i data-lucide={s.icon} style={{ width: 11, height: 11, color: isCurrent ? "var(--accent)" : "var(--fg-3)" }}></i>
                    }
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: isCurrent ? 500 : 400, color: isCurrent ? "var(--fg)" : isDone ? "var(--fg-2)" : "var(--fg-3)", fontFamily: "var(--font-sans)" }}>{s.label}</div>
                    {isSkipped && <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Skipped</div>}
                    {!s.required && !isSkipped && !isDone && !isCurrent && <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)" }}>Optional</div>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Progress */}
          <div style={{ marginTop: 32 }}>
            <div style={{ fontSize: 10, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginBottom: 6 }}>
              {Math.round((currentStep / (STEPS.length - 1)) * 100)}% complete
            </div>
            <div style={{ height: 3, background: "var(--border)", borderRadius: 999, overflow: "hidden" }}>
              <div style={{
                height: "100%", background: "var(--accent)", borderRadius: 999,
                width: `${(currentStep / (STEPS.length - 1)) * 100}%`,
                transition: "width 400ms var(--ease-standard)",
              }} />
            </div>
          </div>
        </div>

        {/* Main content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: "40px 48px" }}>
            {currentStep === 0 && <StepWelcome data={data} onChange={setData} />}
            {currentStep === 1 && <StepConnect data={data} onChange={setData} />}
            {currentStep === 2 && <StepKnowledge data={data} onChange={setData} />}
            {currentStep === 3 && <StepStyleGuide data={data} onChange={setData} />}
            {currentStep === 4 && <StepFirstWin data={data} onChange={setData} onComplete={() => onComplete(data)} />}
          </div>

          {/* Footer nav */}
          {currentStep < STEPS.length - 1 && (
            <div style={{ padding: "16px 48px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, background: "var(--bg)" }}>
              {!isFirst && (
                <button onClick={back} style={{ padding: "9px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)" }}>
                  Back
                </button>
              )}
              {canSkip && (
                <button onClick={skip} style={{ padding: "9px 18px", borderRadius: 8, border: 0, background: "transparent", color: "var(--fg-2)", fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)" }}>
                  Set up later
                </button>
              )}
              <button
                onClick={next}
                disabled={!canProceed}
                style={{
                  marginLeft: "auto", padding: "9px 24px", borderRadius: 8, border: 0,
                  background: canProceed ? "var(--accent)" : "var(--bg-quiet)",
                  color: canProceed ? "#fff" : "var(--fg-3)",
                  fontSize: 13, fontWeight: 500, cursor: canProceed ? "pointer" : "not-allowed",
                  fontFamily: "var(--font-sans)", display: "flex", alignItems: "center", gap: 8,
                  transition: "all 150ms",
                }}>
                {isLast ? "Finish" : "Continue"}
                <i data-lucide="arrow-right" style={{ width: 14, height: 14 }}></i>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.OnboardingWizard = OnboardingWizard;
