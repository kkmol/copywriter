
// Landing page — conversational LLM intent classifier
// User types freely, Claude classifies and asks 1-2 follow-up questions,
// then transitions to the right mode with a brief.

const SUGGESTIONS = [
  "Review this ISA email for FCA compliance",
  "Write a 3-email campaign for pension transfer awareness",
  "Update all our welcome emails to reflect the new fee structure",
  "Make this subject line more compelling",
  "Check if this fund factsheet copy meets COBS 4 requirements",
  "Create a last-chance ISA allowance email for dormant customers",
];

const INTENT_RESPONSES = {
  review: {
    mode: "oneoff-review",
    label: "Compliance review",
    icon: "shield-check",
    summary: "I'll scan your content against FCA regulations and brand guidelines, then annotate every issue with suggested fixes.",
    followUp: "Which rulebook should I prioritise — COBS 4 (promotions), COBS 9 (suitability), or both? And is this for a specific product type?",
    clarifyOptions: ["COBS 4 — financial promotions", "COBS 9 — suitability", "Both", "Not sure — scan everything"],
  },
  edit: {
    mode: "oneoff-edit",
    label: "Directed edit",
    icon: "pencil",
    summary: "I'll apply your instructions to the content directly — rewriting, shortening, reframing, or adjusting tone as needed.",
    followUp: "Should I preserve the structure and just change the copy, or are you open to restructuring the email if it helps?",
    clarifyOptions: ["Preserve structure", "Open to restructuring", "Just the subject line", "Decide for me"],
  },
  campaign: {
    mode: "campaign",
    label: "Campaign",
    icon: "layout-template",
    summary: "I'll help you plan a multi-email campaign with variants per audience. We'll define segments, then generate tailored copy for each.",
    followUp: "How many audience segments are you targeting, and do you want to import them from Braze or define them here?",
    clarifyOptions: ["Import from Braze", "Define manually", "Just 1 segment for now", "Not sure yet"],
  },
  servicing: {
    mode: "servicing",
    label: "Batch update",
    icon: "layers",
    summary: "I'll open the batch template manager so you can filter, select, and bulk-update service emails with AI and FCA checks.",
    followUp: null,
    clarifyOptions: [],
  },
  write: {
    mode: "oneoff-write",
    label: "Create from brief",
    icon: "file-text",
    summary: "I'll generate a first draft based on your brief, drawing on your knowledge base and previous campaign performance.",
    followUp: "What channel is this for, and do you have a brief I can read — or shall I ask you a few questions?",
    clarifyOptions: ["Upload a brief", "Email", "Push notification", "SMS", "Ask me questions"],
  },
};

function classifyIntent(text) {
  const t = text.toLowerCase();
  if (t.match(/review|check|comply|compliance|fca|cobs|regulation|legal|flag/)) return "review";
  if (t.match(/campaign|sequence|series|multiple email|multi|journey/)) return "campaign";
  if (t.match(/batch|all our|172|service|template|update all/)) return "servicing";
  if (t.match(/edit|make|shorter|longer|rewrite|improve|tone|subject line|compelling/)) return "edit";
  return "write";
}

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "4px 0" }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: 6, height: 6, borderRadius: 999,
          background: "var(--fg-3)",
          animation: `ldot 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
      <style>{`@keyframes ldot { 0%,60%,100%{opacity:0.2;transform:scale(0.8)} 30%{opacity:1;transform:scale(1)} }`}</style>
    </div>
  );
}

function IntentCard({ intent, onConfirm }) {
  const cfg = INTENT_RESPONSES[intent];
  if (!cfg) return null;
  return (
    <div style={{
      padding: "14px 16px", borderRadius: 12,
      background: "var(--bg-raised)", border: "1px solid var(--border)",
      marginBottom: 12,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--hl-teal-50)", border: "1px solid var(--hl-teal-100)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <i data-lucide={cfg.icon} style={{ width: 14, height: 14, color: "var(--accent)" }}></i>
        </div>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-sans)" }}>{cfg.label}</span>
      </div>
      <p style={{ fontSize: 13, color: "var(--fg-1)", fontFamily: "var(--font-sans)", lineHeight: 1.55, margin: "0 0 12px 0" }}>{cfg.summary}</p>
      {cfg.followUp && (
        <p style={{ fontSize: 13, color: "var(--fg)", fontFamily: "var(--font-serif)", lineHeight: 1.6, margin: "0 0 12px 0", fontStyle: "italic" }}>
          {cfg.followUp}
        </p>
      )}
      {cfg.clarifyOptions.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {cfg.clarifyOptions.map(opt => (
            <button key={opt} onClick={() => onConfirm(cfg.mode, opt)} style={{
              padding: "6px 12px", borderRadius: 999,
              border: "1px solid var(--border)",
              background: "var(--bg)", color: "var(--fg-1)",
              fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
              transition: "all 120ms",
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--fg-1)"; }}
            >{opt}</button>
          ))}
        </div>
      )}
      {cfg.clarifyOptions.length === 0 && (
        <button onClick={() => onConfirm(cfg.mode, null)} style={{
          padding: "8px 18px", borderRadius: 8, border: 0,
          background: "var(--accent)", color: "#fff",
          fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)",
        }}>Open batch manager</button>
      )}
    </div>
  );
}

function Landing({ onStart }) {
  const [input, setInput] = React.useState("");
  const [messages, setMessages] = React.useState([]);
  const [thinking, setThinking] = React.useState(false);
  const [detectedIntent, setDetectedIntent] = React.useState(null);
  const [uploadedFile, setUploadedFile] = React.useState(null);
  const [dragOver, setDragOver] = React.useState(false);
  const bottomRef = React.useRef(null);
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollTop = bottomRef.current.scrollHeight;
  }, [messages, thinking]);

  function handleSubmit() {
    const text = input.trim();
    if (!text && !uploadedFile) return;

    const userMsg = uploadedFile ? `${text || "Please review this file."} [${uploadedFile.name}]` : text;
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setInput("");
    setThinking(true);

    // Classify intent and respond
    const intent = classifyIntent(userMsg);
    setDetectedIntent(intent);

    setTimeout(() => {
      setThinking(false);
      const cfg = INTENT_RESPONSES[intent];
      setMessages(prev => [...prev, {
        role: "assistant",
        text: cfg.summary,
        intent,
        showCard: true,
      }]);
    }, 1200 + Math.random() * 600);
  }

  function handleConfirm(mode, clarification) {
    setMessages(prev => [...prev, {
      role: "user",
      text: clarification || "Let's go",
    }]);
    setThinking(true);
    setTimeout(() => {
      setThinking(false);
      setMessages(prev => [...prev, {
        role: "assistant",
        text: "Got it. Starting now…",
        launching: true,
      }]);
      setTimeout(() => onStart(mode, { clarification, file: uploadedFile, brief: input }), 600);
    }, 800);
  }

  return (
    <div style={{
      flex: 1, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      background: "var(--bg)", minHeight: 0, overflow: "hidden",
    }}>
      {/* Logo + heading */}
      {messages.length === 0 && (
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <img src="assets/logo-mark.svg" width={36} height={36} alt="" style={{ marginBottom: 16, opacity: 0.7 }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 28, color: "var(--fg)", letterSpacing: "-0.02em", marginBottom: 8 }}>
            What are you working on?
          </div>
          <div style={{ fontSize: 14, color: "var(--fg-2)", fontFamily: "var(--font-sans)", maxWidth: 380 }}>
            Describe your task and I'll figure out the best way to help — writing, editing, reviewing, or managing a campaign.
          </div>
        </div>
      )}

      {/* Message thread */}
      {messages.length > 0 && (
        <div ref={bottomRef} style={{
          width: "100%", maxWidth: 680,
          flex: 1, overflowY: "auto",
          padding: "32px 24px 16px",
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: "flex",
              flexDirection: msg.role === "user" ? "row-reverse" : "row",
              gap: 10, marginBottom: 16, alignItems: "flex-start",
            }}>
              {/* Avatar */}
              <div style={{
                width: 28, height: 28, borderRadius: 999, flexShrink: 0,
                background: msg.role === "user" ? "var(--bg-quiet)" : "var(--hl-teal-700)",
                color: msg.role === "user" ? "var(--fg)" : "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-serif)", fontSize: 12,
              }}>
                {msg.role === "user" ? "S" : "◐"}
              </div>

              <div style={{ maxWidth: "80%", display: "flex", flexDirection: "column", gap: 6 }}>
                {/* Bubble */}
                <div style={{
                  padding: "10px 14px", borderRadius: msg.role === "user" ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
                  background: msg.role === "user" ? "var(--accent)" : "var(--bg-raised)",
                  border: msg.role === "user" ? "none" : "1px solid var(--border)",
                  fontSize: 13, lineHeight: 1.55,
                  color: msg.role === "user" ? "#fff" : "var(--fg-1)",
                  fontFamily: "var(--font-sans)",
                }}>
                  {msg.text}
                </div>
                {/* Intent card */}
                {msg.showCard && msg.intent && (
                  <IntentCard intent={msg.intent} onConfirm={handleConfirm} />
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 16 }}>
              <div style={{ width: 28, height: 28, borderRadius: 999, background: "var(--hl-teal-700)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-serif)", fontSize: 12 }}>◐</div>
              <div style={{ padding: "10px 14px", borderRadius: "12px 12px 12px 4px", background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
                <TypingDots />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Suggestions (only on empty state) */}
      {messages.length === 0 && (
        <div style={{ width: "100%", maxWidth: 680, padding: "0 24px", marginBottom: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => { setInput(s); setTimeout(() => inputRef.current?.focus(), 50); }} style={{
                padding: "7px 14px", borderRadius: 999,
                border: "1px solid var(--border)",
                background: "var(--bg-raised)", color: "var(--fg-2)",
                fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)",
                transition: "all 120ms",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--fg-2)"; }}
              >{s}</button>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      <div style={{ width: "100%", maxWidth: 680, padding: "0 24px 32px" }}>
        {/* File drop zone — shown when file is dropped */}
        {uploadedFile && (
          <div style={{ marginBottom: 8, padding: "8px 12px", borderRadius: 8, background: "var(--hl-teal-50)", border: "1px solid var(--hl-teal-100)", display: "flex", alignItems: "center", gap: 8 }}>
            <i data-lucide="file-check" style={{ width: 14, height: 14, color: "var(--accent)" }}></i>
            <span style={{ fontSize: 12, color: "var(--fg)", fontFamily: "var(--font-sans)", flex: 1 }}>{uploadedFile.name}</span>
            <button onClick={() => setUploadedFile(null)} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 2 }}>
              <i data-lucide="x" style={{ width: 12, height: 12 }}></i>
            </button>
          </div>
        )}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer?.files?.[0]; if (f) setUploadedFile(f); }}
          style={{
            border: `1px solid ${dragOver ? "var(--accent)" : "var(--border)"}`,
            borderRadius: 14, background: dragOver ? "var(--hl-teal-50)" : "var(--bg)",
            boxShadow: "var(--shadow-sm)", transition: "all 120ms",
            padding: "12px 14px",
          }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }}}
            placeholder="Describe what you need — or drop a file here…"
            rows={3}
            style={{
              width: "100%", border: 0, outline: "none", resize: "none",
              background: "transparent", color: "var(--fg)",
              fontFamily: "var(--font-sans)", fontSize: 14, lineHeight: 1.6,
              padding: 0,
            }}
          />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <label title="Attach file" style={{
                padding: 6, borderRadius: 6, cursor: "pointer",
                color: "var(--fg-3)", display: "flex", alignItems: "center",
              }}>
                <i data-lucide="paperclip" style={{ width: 15, height: 15 }}></i>
                <input type="file" accept=".pdf,.docx,.txt" style={{ display: "none" }} onChange={e => { if (e.target.files[0]) setUploadedFile(e.target.files[0]); }} />
              </label>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!input.trim() && !uploadedFile}
              style={{
                padding: "7px 16px", borderRadius: 8, border: 0,
                background: (input.trim() || uploadedFile) ? "var(--accent)" : "var(--bg-quiet)",
                color: (input.trim() || uploadedFile) ? "#fff" : "var(--fg-3)",
                fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 500,
                cursor: (input.trim() || uploadedFile) ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", gap: 6, transition: "all 120ms",
              }}>
              Send
              <i data-lucide="arrow-up" style={{ width: 13, height: 13 }}></i>
            </button>
          </div>
        </div>
        <div style={{ textAlign: "center", fontSize: 11, color: "var(--fg-3)", marginTop: 10, fontFamily: "var(--font-sans)" }}>
          Connected to FCA Rulebook v2.4 · Braze · Figma
        </div>
      </div>
    </div>
  );
}

window.Landing = Landing;
