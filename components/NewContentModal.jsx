
// New content modal — journey selector + brief upload

function NewContentModal({ onClose, onStart }) {
  const [step, setStep] = React.useState("choose"); // choose | configure
  const [journey, setJourney] = React.useState(null);
  const [brief, setBrief] = React.useState("");
  const [dragOver, setDragOver] = React.useState(false);
  const [uploadedFile, setUploadedFile] = React.useState(null);
  const [campaignName, setCampaignName] = React.useState("");
  const [emailCount, setEmailCount] = React.useState(3);

  const journeys = [
    {
      id: "oneoff",
      icon: "file-text",
      title: "One-off communication",
      desc: "A single email, push notification, or in-app message. Upload a brief and we'll generate a first draft.",
      tags: ["Brief upload", "Single audience", "FCA review"],
    },
    {
      id: "campaign",
      icon: "layout-template",
      title: "Full campaign",
      desc: "Multiple emails across different audiences with a shared strategy. Schedule, sequence, and review in one place.",
      tags: ["Multi-email", "Multi-audience", "Campaign analytics"],
    },
    {
      id: "servicing",
      icon: "layers",
      title: "Servicing batch",
      desc: "Bulk update or review a set of service emails. Apply AI improvements and FCA checks across many templates at once.",
      tags: ["Batch management", "172 templates", "AI bulk update"],
    },
  ];

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) setUploadedFile(file);
  }

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(31,30,27,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 2000, padding: 24,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: "100%", maxWidth: step === "choose" ? 720 : 560,
        background: "var(--bg)", borderRadius: 16,
        border: "1px solid var(--border)", boxShadow: "var(--shadow-lg)",
        fontFamily: "var(--font-sans)", overflow: "hidden",
      }}>
        {/* Modal header */}
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--fg)", letterSpacing: "-0.01em" }}>
              {step === "choose" ? "What are you creating?" : `Configure ${journeys.find(j => j.id === journey)?.title.toLowerCase()}`}
            </div>
            {step === "configure" && (
              <div style={{ fontSize: 13, color: "var(--fg-2)", marginTop: 3 }}>Set up your content and connect your tools</div>
            )}
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: 0, cursor: "pointer", color: "var(--fg-3)", padding: 4 }}>
            <i data-lucide="x" style={{ width: 18, height: 18 }}></i>
          </button>
        </div>

        {/* Step: choose journey */}
        {step === "choose" && (
          <div style={{ padding: "20px 24px 24px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              {journeys.map(j => (
                <button key={j.id} onClick={() => { setJourney(j.id); setStep("configure"); }} style={{
                  padding: "20px", borderRadius: 12, textAlign: "left",
                  border: `1px solid var(--border)`,
                  background: "var(--bg-raised)", cursor: "pointer",
                  transition: "all 150ms",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.background = "var(--hl-teal-50)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg-raised)"; }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--bg)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
                    <i data-lucide={j.icon} style={{ width: 16, height: 16, color: "var(--accent)" }}></i>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--fg)", marginBottom: 6 }}>{j.title}</div>
                  <div style={{ fontSize: 12, color: "var(--fg-2)", lineHeight: 1.5, marginBottom: 12 }}>{j.desc}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {j.tags.map(tag => (
                      <span key={tag} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 999, background: "var(--bg-quiet)", color: "var(--fg-3)", border: "1px solid var(--border)" }}>{tag}</span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step: configure one-off */}
        {step === "configure" && journey === "oneoff" && (
          <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Brief upload */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6 }}>Upload brief</label>
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                style={{
                  padding: "28px", borderRadius: 10, textAlign: "center",
                  border: `2px dashed ${dragOver ? "var(--accent)" : "var(--border)"}`,
                  background: dragOver ? "var(--hl-teal-50)" : "var(--bg-raised)",
                  transition: "all 150ms", cursor: "pointer",
                }}>
                {uploadedFile ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <i data-lucide="file-check" style={{ width: 16, height: 16, color: "#5B8A6B" }}></i>
                    <span style={{ fontSize: 13, color: "var(--fg)" }}>{uploadedFile.name}</span>
                  </div>
                ) : (
                  <>
                    <i data-lucide="upload" style={{ width: 20, height: 20, color: "var(--fg-3)", marginBottom: 8 }}></i>
                    <div style={{ fontSize: 13, color: "var(--fg-2)" }}>Drag a brief PDF, DOCX, or paste text below</div>
                    <div style={{ fontSize: 11, color: "var(--fg-3)", marginTop: 4 }}>Supports PDF, DOCX, TXT</div>
                  </>
                )}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              <span style={{ fontSize: 11, color: "var(--fg-3)" }}>or paste brief</span>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            </div>

            <textarea
              value={brief}
              onChange={e => setBrief(e.target.value)}
              placeholder="Paste your campaign brief here — objectives, audience, key messages, tone, regulatory context…"
              rows={5}
              style={{
                padding: "12px 14px", borderRadius: 8, border: "1px solid var(--border)",
                fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)",
                background: "var(--bg-raised)", resize: "vertical", outline: "none",
                lineHeight: 1.6,
              }}
            />

            {/* Channel + tone */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6 }}>Channel</label>
                <select style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)", background: "var(--bg-raised)", outline: "none" }}>
                  <option>Email</option>
                  <option>Push notification</option>
                  <option>In-app message</option>
                  <option>SMS</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6 }}>Knowledge base</label>
                <select style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)", background: "var(--bg-raised)", outline: "none" }}>
                  <option>Brand guidelines + FCA rulebook</option>
                  <option>FCA rulebook only</option>
                  <option>Brand guidelines only</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
              <button onClick={() => setStep("choose")} style={{ padding: "9px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 13, cursor: "pointer" }}>Back</button>
              <button onClick={() => onStart("oneoff")} style={{ padding: "9px 20px", borderRadius: 8, border: 0, background: "var(--accent)", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                <i data-lucide="sparkles" style={{ width: 14, height: 14 }}></i>
                Generate draft
              </button>
            </div>
          </div>
        )}

        {/* Step: configure campaign */}
        {step === "configure" && journey === "campaign" && (
          <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6 }}>Campaign name</label>
              <input value={campaignName} onChange={e => setCampaignName(e.target.value)} placeholder="e.g. ISA Season 2025" style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: "1px solid var(--border)", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--fg)", background: "var(--bg-raised)", outline: "none" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--fg)", display: "block", marginBottom: 6 }}>Number of emails</label>
              <div style={{ display: "flex", gap: 8 }}>
                {[2, 3, 4, 5, 6].map(n => (
                  <button key={n} onClick={() => setEmailCount(n)} style={{
                    width: 40, height: 40, borderRadius: 8,
                    border: `1px solid ${emailCount === n ? "var(--accent)" : "var(--border)"}`,
                    background: emailCount === n ? "var(--hl-teal-50)" : "var(--bg-raised)",
                    color: emailCount === n ? "var(--accent)" : "var(--fg-1)",
                    fontSize: 14, cursor: "pointer", fontFamily: "var(--font-sans)", fontWeight: 500,
                  }}>{n}</button>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <button onClick={() => setStep("choose")} style={{ padding: "9px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 13, cursor: "pointer" }}>Back</button>
              <button onClick={() => onStart("campaign")} style={{ padding: "9px 20px", borderRadius: 8, border: 0, background: "var(--accent)", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                <i data-lucide="layout-template" style={{ width: 14, height: 14 }}></i>
                Create campaign
              </button>
            </div>
          </div>
        )}

        {/* Step: configure servicing */}
        {step === "configure" && journey === "servicing" && (
          <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ padding: 16, borderRadius: 10, background: "var(--bg-raised)", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: "var(--fg)", marginBottom: 4 }}>172 service templates</div>
              <div style={{ fontSize: 12, color: "var(--fg-2)", lineHeight: 1.5 }}>You'll be taken to the batch management view where you can filter, select and bulk-update templates. FCA review can be applied to all selected templates in one step.</div>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => setStep("choose")} style={{ padding: "9px 18px", borderRadius: 8, border: "1px solid var(--border)", background: "transparent", color: "var(--fg-1)", fontSize: 13, cursor: "pointer" }}>Back</button>
              <button onClick={() => onStart("servicing")} style={{ padding: "9px 20px", borderRadius: 8, border: 0, background: "var(--accent)", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                <i data-lucide="layers" style={{ width: 14, height: 14 }}></i>
                Open batch manager
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

window.NewContentModal = NewContentModal;
