"use client";

import { useMemo, useRef, useState } from "react";

type ApiResponse = {
  rights: {
    bullets: { text: string; citation: string }[];
    notes: string[];
  };
  letter: {
    subject: string;
    body: string;
  };
  disclaimer: string;
  used_sources: { title: string; citation: string }[];
};

type Lang = "en" | "tw" | "gaa";

const LANG_LABEL: Record<Lang, string> = {
  en: "English",
  tw: "Twi",
  gaa: "Ga",
};

const DEMOS = [
  {
    label: "Demo: Tenancy",
    text: "My landlord is refusing to refund my deposit after I moved out. What can I do?",
  },
  {
    label: "Demo: Salary",
    text: "My employer hasn't paid my salary for two months. What can I do?",
  },
  {
    label: "Demo: Police",
    text: "Police arrested my brother and they did not tell him why. What are his rights?",
  },
];

export default function HomePage() {
  const [language, setLanguage] = useState<Lang>("en");

  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"rights" | "letter">("rights");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Audio
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcribing, setTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const canSubmit = useMemo(
    () => message.trim().length >= 10 && !loading,
    [message, loading],
  );

  async function submit() {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch("/api/rights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? `Request failed (${res.status})`);
      }

      const j = (await res.json()) as ApiResponse;
      setData(j);
      setTab("rights");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
  }

  async function startRecording() {
    setError(null);
    setAudioBlob(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Audio recording is not supported in this browser.");
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      // stop mic stream tracks
      stream.getTracks().forEach((t) => t.stop());

      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      setAudioBlob(blob);
    };

    recorder.start();
    setIsRecording(true);
  }

  function stopRecording() {
    const r = mediaRecorderRef.current;
    if (!r) return;
    r.stop();
    setIsRecording(false);
  }

  async function transcribeAudio() {
    setError(null);

    if (!audioBlob) {
      setError("No audio recorded yet. Record audio first.");
      return;
    }

    setTranscribing(true);
    try {
      const fd = new FormData();
      // Khaya route expects field name: audio
      fd.append(
        "audio",
        new File([audioBlob], "recording.webm", { type: "audio/webm" }),
      );
      fd.append("language", language);

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? `Transcription failed (${res.status})`);
      }

      const j = (await res.json()) as { text: string };
      setMessage(j.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setTranscribing(false);
    }
  }

  return (
    <main style={styles.main}>
      <div style={styles.card}>
        <header style={styles.header}>
          <div>
            <div style={styles.brand}>KnowYourRights GH (LawBridge Lite)</div>
            <div style={styles.sub}>
              Plain-language legal information for Ghana (demo)
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Lang)}
              style={styles.select}
              aria-label="Language"
            >
              <option value="en">English</option>
              <option value="tw">Twi</option>
              <option value="gaa">Ga</option>
            </select>
            <div style={styles.badge}>SDG 16 • Justice</div>
          </div>
        </header>

        <div style={styles.disclaimerBanner}>
          <strong>Notice:</strong> This tool provides legal information, not
          legal advice.
        </div>

        <section style={styles.section}>
          <label style={styles.label}>
            Describe your situation ({LANG_LABEL[language]})
          </label>

          {/* Audio controls */}
          <div style={styles.audioRow}>
            <button
              style={{
                ...styles.audioBtn,
                ...(isRecording ? styles.audioBtnDisabled : {}),
              }}
              onClick={startRecording}
              disabled={isRecording || transcribing || loading}
              type="button"
            >
              Record
            </button>
            <button
              style={{
                ...styles.audioBtn,
                ...(!isRecording ? styles.audioBtnDisabled : {}),
              }}
              onClick={stopRecording}
              disabled={!isRecording}
              type="button"
            >
              Stop
            </button>
            <button
              style={{
                ...styles.audioBtn,
                ...(audioBlob ? {} : styles.audioBtnDisabled),
              }}
              onClick={transcribeAudio}
              disabled={!audioBlob || transcribing || loading}
              type="button"
            >
              {transcribing ? "Transcribing..." : "Transcribe (Khaya AI)"}
            </button>
            {audioBlob && (
              <audio
                controls
                src={URL.createObjectURL(audioBlob)}
                style={{ width: "100%", marginTop: 8 }}
              />
            )}
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type here or record audio and transcribe..."
            rows={5}
            style={styles.textarea}
          />

          <div style={styles.demoRow}>
            {DEMOS.map((d) => (
              <button
                key={d.label}
                style={styles.demoBtn}
                onClick={() => setMessage(d.text)}
                type="button"
              >
                {d.label}
              </button>
            ))}
          </div>

          <div style={styles.actions}>
            <button
              style={{ ...styles.primaryBtn, opacity: canSubmit ? 1 : 0.6 }}
              disabled={!canSubmit}
              onClick={submit}
              type="button"
            >
              {loading ? "Generating..." : "Get Your Rights + Letter"}
            </button>
          </div>

          {error && <div style={styles.error}>Error: {error}</div>}
        </section>

        {data && (
          <section style={styles.section}>
            <div style={styles.tabRow}>
              <button
                style={{
                  ...styles.tabBtn,
                  ...(tab === "rights" ? styles.tabBtnActive : {}),
                }}
                onClick={() => setTab("rights")}
                type="button"
              >
                Your Rights
              </button>
              <button
                style={{
                  ...styles.tabBtn,
                  ...(tab === "letter" ? styles.tabBtnActive : {}),
                }}
                onClick={() => setTab("letter")}
                type="button"
              >
                Your Letter
              </button>
            </div>

            {tab === "rights" ? (
              <div>
                <h2 style={styles.h2}>Your Rights (Plain Language)</h2>
                <ul style={styles.ul}>
                  {data.rights.bullets.map((b, idx) => (
                    <li key={idx} style={styles.li}>
                      <div style={styles.bulletText}>{b.text}</div>
                      <div style={styles.citation}>{b.citation}</div>
                    </li>
                  ))}
                </ul>

                <div style={styles.noteBox}>
                  <div style={styles.noteTitle}>
                    To make this more specific:
                  </div>
                  <ul style={styles.ul}>
                    {data.rights.notes.map((n, idx) => (
                      <li key={idx} style={styles.liPlain}>
                        {n}
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={styles.sources}>
                  <div style={styles.sourcesTitle}>
                    Sources used (demo excerpts):
                  </div>
                  <ul style={styles.ul}>
                    {data.used_sources.map((s, idx) => (
                      <li key={idx} style={styles.liPlain}>
                        <strong>{s.title}</strong> — {s.citation}
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={styles.footerDisclaimer}>{data.disclaimer}</div>
              </div>
            ) : (
              <div>
                <h2 style={styles.h2}>A Letter You Can Send</h2>
                <div style={styles.letterMeta}>
                  <div>
                    <strong>Subject:</strong> {data.letter.subject}
                  </div>
                  <button
                    style={styles.copyBtn}
                    onClick={() => copy(data.letter.body)}
                    type="button"
                  >
                    Copy Letter
                  </button>
                </div>
                <pre style={styles.pre}>{data.letter.body}</pre>
                <div style={styles.footerDisclaimer}>{data.disclaimer}</div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  main: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    padding: 16,
    background: "#0b1020",
    color: "#e8ecff",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji","Segoe UI Emoji"',
  },
  card: {
    width: "100%",
    maxWidth: 860,
    background: "#121a33",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 16,
    boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
  },
  header: {
    display: "flex",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  brand: { fontSize: 18, fontWeight: 800 },
  sub: { fontSize: 13, opacity: 0.85 },
  badge: {
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(99, 102, 241, 0.18)",
    border: "1px solid rgba(99, 102, 241, 0.35)",
    whiteSpace: "nowrap",
  },
  select: {
    background: "#0e1630",
    color: "#e8ecff",
    border: "1px solid rgba(255,255,255,0.14)",
    borderRadius: 12,
    padding: "8px 10px",
    fontSize: 13,
    outline: "none",
  },
  disclaimerBanner: {
    background: "rgba(245, 158, 11, 0.12)",
    border: "1px solid rgba(245, 158, 11, 0.35)",
    padding: 10,
    borderRadius: 12,
    marginBottom: 14,
    fontSize: 13,
    lineHeight: 1.35,
  },
  section: { marginTop: 10 },
  label: { display: "block", fontSize: 13, marginBottom: 8, opacity: 0.9 },
  audioRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 8,
    marginBottom: 10,
  },
  audioBtn: {
    fontSize: 12,
    padding: "10px 10px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "#e8ecff",
    cursor: "pointer",
    fontWeight: 700,
  },
  audioBtnDisabled: { opacity: 0.6, cursor: "not-allowed" },
  textarea: {
    width: "100%",
    padding: 12,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#0e1630",
    color: "#e8ecff",
    fontSize: 15,
    outline: "none",
    resize: "vertical",
  },
  demoRow: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 },
  demoBtn: {
    fontSize: 12,
    padding: "8px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.05)",
    color: "#e8ecff",
    cursor: "pointer",
  },
  actions: { marginTop: 12, display: "flex", justifyContent: "flex-end" },
  primaryBtn: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(99,102,241,0.5)",
    background: "rgba(99,102,241,0.22)",
    color: "#e8ecff",
    fontWeight: 700,
    cursor: "pointer",
  },
  error: { marginTop: 10, color: "#fecaca", fontSize: 13 },
  tabRow: { display: "flex", gap: 8, marginTop: 10, marginBottom: 10 },
  tabBtn: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.05)",
    color: "#e8ecff",
    cursor: "pointer",
    fontWeight: 700,
  },
  tabBtnActive: {
    border: "1px solid rgba(34,197,94,0.45)",
    background: "rgba(34,197,94,0.12)",
  },
  h2: { margin: "10px 0", fontSize: 16 },
  ul: { margin: 0, paddingLeft: 18 },
  li: { marginBottom: 10 },
  liPlain: { marginBottom: 6, opacity: 0.95 },
  bulletText: { lineHeight: 1.45 },
  citation: { marginTop: 4, fontSize: 12, opacity: 0.8 },
  noteBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.1)",
  },
  noteTitle: { fontWeight: 800, marginBottom: 6 },
  sources: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
  },
  sourcesTitle: { fontWeight: 800, marginBottom: 6 },
  footerDisclaimer: {
    marginTop: 14,
    fontSize: 12,
    opacity: 0.85,
    lineHeight: 1.35,
  },
  letterMeta: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
    fontSize: 13,
  },
  copyBtn: {
    padding: "8px 10px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "#e8ecff",
    cursor: "pointer",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  pre: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    padding: 12,
    borderRadius: 12,
    background: "#0e1630",
    border: "1px solid rgba(255,255,255,0.12)",
    fontSize: 13,
    lineHeight: 1.45,
  },
};
