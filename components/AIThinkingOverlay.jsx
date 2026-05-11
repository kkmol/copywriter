
// AI Generation overlay — shown while the AI is working
// Two visual styles: "calm" (conservative) and "cinematic" (bold)

const TOOL_SEQUENCE_REVIEW = [
  { icon: "file-search", label: "Reading document", detail: "Parsing email structure and content…", duration: 900 },
  { icon: "database", label: "Loading FCA rulebook", detail: "COBS 4.5.2, COBS 4.2.1, COBS 9.4…", duration: 1100 },
  { icon: "shield", label: "Running compliance scan", detail: "Checking 14 regulatory rules…", duration: 1400 },
  { icon: "search", label: "Cross-referencing web", detail: "FCA guidance update — March 2025…", duration: 800 },
  { icon: "sparkles", label: "Generating fix variants", detail: "3 alternatives per flagged passage…", duration: 1200 },
  { icon: "check-circle", label: "Review complete", detail: "2 issues found, 6 suggestions ready", duration: 0 },
];

const TOOL_SEQUENCE_WRITE = [
  { icon: "file-text", label: "Reading brief", detail: "Identifying objectives, audience, tone…", duration: 700 },
  { icon: "database", label: "Loading knowledge base", detail: "Brand guidelines · Product terms…", duration: 900 },
  { icon: "bar-chart-2", label: "Analysing prior campaigns", detail: "ISA 2024 — 38% open rate, COBS cleared…", duration: 1000 },
  { icon: "search", label: "Researching context", detail: "Current ISA rates · competitor messaging…", duration: 800 },
  { icon: "pencil", label: "Drafting content", detail: "Subject line · body · CTA · legal footer…", duration: 1600 },
  { icon: "shield-check", label: "Pre-flight FCA check", detail: "Scanning draft against COBS 4…", duration: 900 },
  { icon: "check-circle", label: "Draft ready", detail: "Split view editor ready to open", duration: 0 },
];

const TOOL_SEQUENCE_CAMPAIGN = [
  { icon: "users", label: "Loading audience segments", detail: "Importing 3 segments from Braze…", duration: 800 },
  { icon: "database", label: "Reading campaign brief", detail: "Objectives · timeline · key messages…", duration: 900 },
  { icon: "bar-chart-2", label: "Prior campaign analysis", detail: "ISA 2024 performance — what worked…", duration: 1100 },
  { icon: "layout-template", label: "Planning email sequence", detail: "5 emails · audience variants per send…", duration: 1200 },
  { icon: "sparkles", label: "Generating copy variants", detail: "Active investors · Dormant · Cash ISA…", duration: 1800 },
  { icon: "shield-check", label: "FCA pre-check", detail: "Scanning all variants for COBS compliance…", duration: 1000 },
  { icon: "check-circle", label: "Campaign ready", detail: "5 emails · 3 audience variants each", duration: 0 },
];

function getSequence(mode) {
  if (mode && mode.includes("review")) return TOOL_SEQUENCE_REVIEW;
  if (mode && mode.includes("campaign")) return TOOL_SEQUENCE_CAMPAIGN;
  return TOOL_SEQUENCE_WRITE;
}

// ─── CALM STYLE (Conservative) ───────────────────────────────────────────────
function CalmOverlay({ mode, onComplete }) {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [done, setDone] = React.useState(false);
  const sequence = getSequence(mode);

  React.useEffect(() => {
    let stepIdx = 0;
    function advance() {
      if (stepIdx >= sequence.length - 1) {
        setCurrentStep(sequence.length - 1);
        setDone(true);
        setTimeout(onComplete, 900);
        return;
      }
      const dur = sequence[stepIdx].duration;
      stepIdx++;
      setCurrentStep(stepIdx);
      setTimeout(advance, dur);
    }
    setTimeout(advance, sequence[0].duration);
  }, []);

  const progress = Math.round((currentStep / (sequence.length - 1)) * 100);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "var(--bg)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 3000, flexDirection: "column",
    }}>
      <div style={{ width: 480, display: "flex", flexDirection: "column", gap: 0 }}>
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <img src="assets/logo-mark.svg" width={32} height={32} alt="" style={{ marginBottom: 16, opacity: 0.6 }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, color: "var(--fg)", letterSpacing: "-0.01em", marginBottom: 6 }}>
            Working on it
          </div>
          <div style={{ fontSize: 13, color: "var(--fg-2)", fontFamily: "var(--font-sans)" }}>
            {sequence[currentStep]?.label}…
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 2, background: "var(--border)", borderRadius: 999, marginBottom: 28, overflow: "hidden" }}>
          <div style={{
            height: "100%", background: "var(--accent)", borderRadius: 999,
            width: `${progress}%`, transition: "width 400ms var(--ease-standard)",
          }} />
        </div>

        {/* Step list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {sequence.map((step, i) => {
            const isActive = i === currentStep;
            const isDone = i < currentStep;
            return (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 14px", borderRadius: 8,
                background: isActive ? "var(--hl-teal-50)" : "transparent",
                border: `1px solid ${isActive ? "var(--hl-teal-100)" : "transparent"}`,
                transition: "all 200ms",
                opacity: i > currentStep ? 0.35 : 1,
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 999, flexShrink: 0,
                  background: isDone ? "var(--hl-teal-500)" : isActive ? "var(--hl-teal-50)" : "var(--bg-quiet)",
                  border: `1px solid ${isDone ? "var(--hl-teal-500)" : isActive ? "var(--hl-teal-200)" : "var(--border)"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 200ms",
                }}>
                  {isDone
                    ? <i data-lucide="check" style={{ width: 12, height: 12, color: "#fff" }}></i>
                    : <i data-lucide={step.icon} style={{ width: 13, height: 13, color: isActive ? "var(--accent)" : "var(--fg-3)" }}></i>
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: isDone ? "var(--fg-2)" : "var(--fg)", fontFamily: "var(--font-sans)", fontWeight: isActive ? 500 : 400 }}>{step.label}</div>
                  {isActive && (
                    <div style={{ fontSize: 11, color: "var(--accent)", fontFamily: "var(--font-sans)", marginTop: 1 }}>{step.detail}</div>
                  )}
                  {isDone && (
                    <div style={{ fontSize: 11, color: "var(--fg-3)", fontFamily: "var(--font-sans)", marginTop: 1 }}>{step.detail}</div>
                  )}
                </div>
                {isActive && !isDone && (
                  <div style={{ width: 14, height: 14, borderRadius: 999, border: "2px solid var(--accent)", borderTopColor: "transparent", animation: "spin 700ms linear infinite", flexShrink: 0 }} />
                )}
              </div>
            );
          })}
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

// ─── CINEMATIC STYLE (Bold) ───────────────────────────────────────────────────
function CinematicOverlay({ mode, onComplete }) {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [completedSteps, setCompletedSteps] = React.useState([]);
  const [done, setDone] = React.useState(false);
  const [streamText, setStreamText] = React.useState("");
  const sequence = getSequence(mode);

  const STREAM_SNIPPETS = [
    "Scanning for financial promotions under COBS 4.5.2…\nChecking prominence of risk warnings relative to benefit claims…\nCross-referencing FCA guidance on 'fair, clear and not misleading'…\n",
    "Found: paragraph 1 makes a benefit claim ('£8,200 remaining') without co-located risk disclosure…\nSeverity: HIGH — risk warning must appear with equal prominence to the claim.\n",
    "Generating 3 compliant rewrites for paragraph 1…\nOption 1: Prepend risk statement before the benefit claim.\nOption 2: Inline qualifier '(capital at risk)' inline.\nOption 3: Lead with regulatory framing, follow with CTA.\n",
    "Checking 'Why it matters' section…\nFlag: absolute benefit claim ('yours to keep, every year, for life')\nRule: COBS 4.2.1 — cannot imply certainty of outcome.\n",
    "Draft annotations ready. 2 issues, 6 suggested rewrites. Opening editor…\n",
  ];

  React.useEffect(() => {
    let stepIdx = 0;
    let textAcc = "";

    function streamIn(snippet, cb) {
      let i = 0;
      const tick = () => {
        i = Math.min(snippet.length, i + 3);
        textAcc = textAcc + snippet.slice(i - 3, i);
        setStreamText(textAcc);
        if (window.lucide) window.lucide.createIcons();
        if (i < snippet.length) setTimeout(tick, 18);
        else cb();
      };
      setTimeout(tick, 50);
    }

    function advance() {
      if (stepIdx >= sequence.length - 1) {
        setCurrentStep(sequence.length - 1);
        setCompletedSteps(prev => [...prev, stepIdx]);
        setDone(true);
        setTimeout(onComplete, 1200);
        return;
      }
      const dur = sequence[stepIdx].duration;
      const snippet = STREAM_SNIPPETS[Math.min(stepIdx, STREAM_SNIPPETS.length - 1)];
      streamIn(snippet, () => {
        setCompletedSteps(prev => [...prev, stepIdx]);
        stepIdx++;
        setCurrentStep(stepIdx);
        setTimeout(advance, 200);
      });
    }
    setTimeout(advance, 400);
  }, []);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "var(--hl-ink)",
      display: "flex",
      zIndex: 3000,
      fontFamily: "var(--font-mono)",
    }}>
      {/* Left — tool feed */}
      <div style={{
        width: 300, borderRight: "1px solid rgba(255,255,255,0.08)",
        display: "flex", flexDirection: "column", padding: "28px 0",
        flexShrink: 0,
      }}>
        <div style={{ padding: "0 24px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <img src="assets/logo-mark.svg" width={24} height={24} alt="" style={{ filter: "brightness(0) invert(0.6)", marginBottom: 12 }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "rgba(255,255,255,0.85)", letterSpacing: "-0.01em" }}>Working…</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>{sequence[currentStep]?.label}</div>
        </div>
        <div style={{ flex: 1, padding: "16px 0", overflowY: "auto" }}>
          {sequence.map((step, i) => {
            const isActive = i === currentStep;
            const isDone = completedSteps.includes(i);
            return (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "8px 24px",
                background: isActive ? "rgba(15,100,121,0.25)" : "transparent",
                opacity: i > currentStep ? 0.25 : 1,
                transition: "all 200ms",
              }}>
                <div style={{ width: 6, height: 6, borderRadius: 999, flexShrink: 0, background: isDone ? "#5B8A6B" : isActive ? "var(--hl-teal-300)" : "rgba(255,255,255,0.15)" }} />
                <span style={{ fontSize: 11, color: isDone ? "rgba(255,255,255,0.5)" : isActive ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)" }}>{step.label}</span>
                {isActive && <div style={{ marginLeft: "auto", width: 12, height: 12, borderRadius: 999, border: "1.5px solid var(--hl-teal-300)", borderTopColor: "transparent", animation: "spin 600ms linear infinite" }} />}
                {isDone && <i data-lucide="check" style={{ marginLeft: "auto", width: 10, height: 10, color: "#5B8A6B" }}></i>}
              </div>
            );
          })}
        </div>
        <div style={{ padding: "16px 24px 0", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ height: 2, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" }}>
            <div style={{
              height: "100%", background: "var(--hl-teal-400)", borderRadius: 999,
              width: `${Math.round((currentStep / (sequence.length - 1)) * 100)}%`,
              transition: "width 400ms var(--ease-standard)",
            }} />
          </div>
        </div>
      </div>

      {/* Right — streaming log */}
      <div style={{ flex: 1, padding: "28px 32px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", marginBottom: 16 }}>AGENT LOG</div>
        <div style={{
          flex: 1, overflowY: "auto",
          fontSize: 12, lineHeight: 1.8,
          color: "rgba(255,255,255,0.55)",
          whiteSpace: "pre-wrap", wordBreak: "break-word",
        }}>
          <span style={{ color: "var(--hl-teal-300)" }}>{streamText}</span>
          <span style={{ display: "inline-block", width: 7, height: 14, background: "var(--hl-teal-400)", verticalAlign: "-2px", animation: "hl-blink 800ms steps(2) infinite" }} />
        </div>
        {done && (
          <div style={{
            marginTop: 16, padding: "12px 16px", borderRadius: 8,
            background: "rgba(91,138,107,0.15)", border: "1px solid rgba(91,138,107,0.3)",
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <i data-lucide="check-circle" style={{ width: 14, height: 14, color: "#5B8A6B" }}></i>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontFamily: "var(--font-sans)" }}>Complete — opening editor…</span>
          </div>
        )}
      </div>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes hl-blink { 0%,100%{opacity:1}50%{opacity:0.1} }
      `}</style>
    </div>
  );
}

// Wrapper — chooses style based on variant prop
function AIThinkingOverlay({ mode, variant, onComplete }) {
  if (variant === "cinematic") return <CinematicOverlay mode={mode} onComplete={onComplete} />;
  return <CalmOverlay mode={mode} onComplete={onComplete} />;
}

window.AIThinkingOverlay = AIThinkingOverlay;
