"use client";

import { useState, useCallback, useRef, useEffect } from "react";

// ── Types ──────────────────────────────────────────────

interface SearchResult {
  title: string;
  url: string;
  platform: string;
  duration?: string;
  score: number;
  snippet: string;
}

interface Takeaway {
  point: string;
  quote: string;
}

interface KeyEntity {
  name: string;
  note: string;
}

interface SummaryResult {
  tldr: string;
  takeaways: Takeaway[];
  keyEntities: KeyEntity[];
  investorInsights: string;
  actionItems: string[];
}

interface DeepReadSection {
  heading: string;
  content: string;
}

interface GlossaryItem {
  term: string;
  explanation: string;
}

interface DeepReadResult {
  title: string;
  sections: DeepReadSection[];
  glossary: GlossaryItem[];
  rawTranscript?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

type Tab = "summarize" | "deepread" | "chat" | "search";
type Status = "idle" | "loading" | "success" | "error";

// ── Platform badge ──────────────────────────────────────

const platformColors: Record<string, string> = {
  YouTube: "bg-red-500/10 text-red-400 border-red-500/20",
  Bilibili: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  Spotify: "bg-green-500/10 text-green-400 border-green-500/20",
  "Apple Podcasts": "bg-purple-500/10 text-purple-400 border-purple-500/20",
  小宇宙: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  喜马拉雅: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Web: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

function PlatformBadge({ platform }: { platform: string }) {
  const colors = platformColors[platform] || platformColors.Web;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${colors}`}
    >
      {platform}
    </span>
  );
}

// ── Copy button ─────────────────────────────────────────

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted transition-all hover:border-border-strong hover:text-foreground active:scale-95"
    >
      {copied ? (
        <>
          <CheckIcon />
          已复制
        </>
      ) : (
        <>
          <CopyIcon />
          {label || "复制"}
        </>
      )}
    </button>
  );
}

// ── Icons ───────────────────────────────────────────────

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v4m0 10v4M5.64 5.64l2.83 2.83m7.06 7.06 2.83 2.83M3 12h4m10 0h4M5.64 18.36l2.83-2.83m7.06-7.06 2.83-2.83" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <line x1="8" y1="7" x2="16" y2="7" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function LoaderSpinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("summarize");

  // Shared transcript context (used by chat tab)
  const [sharedContext, setSharedContext] = useState("");

  // Search state
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchStatus, setSearchStatus] = useState<Status>("idle");
  const [searchError, setSearchError] = useState("");

  // Summarize state
  const [summarizeUrl, setSummarizeUrl] = useState("");
  const [summarizeText, setSummarizeText] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [summarizeStatus, setSummarizeStatus] = useState<Status>("idle");
  const [summarizeError, setSummarizeError] = useState("");

  // Deep read state
  const [deepreadUrl, setDeepreadUrl] = useState("");
  const [deepreadText, setDeepreadText] = useState("");
  const [showDeepreadTextInput, setShowDeepreadTextInput] = useState(false);
  const [deepreadResult, setDeepreadResult] = useState<DeepReadResult | null>(null);
  const [deepreadStatus, setDeepreadStatus] = useState<Status>("idle");
  const [deepreadError, setDeepreadError] = useState("");

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatStatus, setChatStatus] = useState<Status>("idle");
  const [chatError, setChatError] = useState("");
  const [searchWeb, setSearchWeb] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // ── Search handler ───────────────────────────────────

  const handleSearch = useCallback(async () => {
    if (!searchKeyword.trim()) return;
    setSearchStatus("loading");
    setSearchError("");
    setSearchResults([]);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: searchKeyword.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "搜索失败");
      setSearchResults(data.results || []);
      setSearchStatus("success");
    } catch (err: any) {
      setSearchError(err.message || "搜索出错");
      setSearchStatus("error");
    }
  }, [searchKeyword]);

  // ── Summarize handler ────────────────────────────────

  const handleSummarize = useCallback(async () => {
    if (!summarizeUrl.trim() && !summarizeText.trim()) return;
    setSummarizeStatus("loading");
    setSummarizeError("");
    setSummary(null);

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: summarizeUrl.trim() || undefined,
          text: summarizeText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsManualInput) {
          setShowTextInput(true);
          setSummarizeError(data.error);
          setSummarizeStatus("error");
          return;
        }
        throw new Error(data.error || "总结失败");
      }
      setSummary(data);
      if (data.rawTranscript) setSharedContext(data.rawTranscript);
      setSummarizeStatus("success");
    } catch (err: any) {
      setSummarizeError(err.message || "总结出错");
      setSummarizeStatus("error");
    }
  }, [summarizeUrl, summarizeText]);

  // ── Deep read handler ────────────────────────────────

  const handleDeepread = useCallback(async () => {
    if (!deepreadUrl.trim() && !deepreadText.trim()) return;
    setDeepreadStatus("loading");
    setDeepreadError("");
    setDeepreadResult(null);

    try {
      const res = await fetch("/api/deepread", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: deepreadUrl.trim() || undefined,
          text: deepreadText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsManualInput) {
          setShowDeepreadTextInput(true);
          setDeepreadError(data.error);
          setDeepreadStatus("error");
          return;
        }
        throw new Error(data.error || "精读分析失败");
      }
      setDeepreadResult(data);
      if (data.rawTranscript) setSharedContext(data.rawTranscript);
      setDeepreadStatus("success");
    } catch (err: any) {
      setDeepreadError(err.message || "精读分析出错");
      setDeepreadStatus("error");
    }
  }, [deepreadUrl, deepreadText]);

  // ── Chat handler ─────────────────────────────────────

  const handleSendMessage = useCallback(async () => {
    const trimmed = chatInput.trim();
    if (!trimmed || chatStatus === "loading") return;

    const newMessages: ChatMessage[] = [
      ...chatMessages,
      { role: "user" as const, content: trimmed },
    ];
    setChatMessages(newMessages);
    setChatInput("");
    setChatStatus("loading");
    setChatError("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          context: sharedContext || undefined,
          searchWeb,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "对话失败");

      setChatMessages([
        ...newMessages,
        { role: "assistant", content: data.reply },
      ]);
      setChatStatus("success");
    } catch (err: any) {
      setChatError(err.message || "对话出错");
      setChatStatus("error");
    }
  }, [chatInput, chatMessages, chatStatus, sharedContext, searchWeb]);

  const clearChat = useCallback(() => {
    setChatMessages([]);
    setChatError("");
  }, []);

  // ── Build full markdown for copy-all ─────────────────

  const buildFullMarkdown = useCallback(() => {
    if (!summary) return "";
    const lines = [
      `# 内容总结`,
      ``,
      `## TL;DR`,
      summary.tldr,
      ``,
      `## 核心要点`,
      ...summary.takeaways.map(
        (t, i) => `${i + 1}. **${t.point}**\n   > ${t.quote}`
      ),
      ``,
      `## 关键人物/公司/术语`,
      ...summary.keyEntities.map((e) => `- **${e.name}**：${e.note}`),
      ``,
      `## 投资人视角洞察`,
      summary.investorInsights,
      ``,
      `## 行动建议`,
      ...summary.actionItems.map((a, i) => `${i + 1}. ${a}`),
    ];
    return lines.join("\n");
  }, [summary]);

  const buildDeepreadMarkdown = useCallback(() => {
    if (!deepreadResult) return "";
    const lines = [
      `# ${deepreadResult.title}`,
      ``,
      ...deepreadResult.sections.flatMap((s) => [
        `## ${s.heading}`,
        ``,
        s.content,
        ``,
      ]),
      `## 关键术语/人物/公司`,
      ``,
      ...deepreadResult.glossary.map(
        (g) => `- **${g.term}**：${g.explanation}`
      ),
    ];
    return lines.join("\n");
  }, [deepreadResult]);

  // ── Render ───────────────────────────────────────────

  return (
    <div className="flex flex-col flex-1 items-center bg-background font-sans">
      {/* Header */}
      <header className="w-full max-w-2xl px-6 pt-16 pb-8">
        <p className="mb-1 text-xs font-medium tracking-widest text-muted uppercase">
          VC Tech Intelligence
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          播客/视频 智能助手
        </h1>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          发现高质量内容，AI 深度总结关键信息，为科技投资决策提效
        </p>
      </header>

      {/* Tab Switcher — 4 tabs in 2x2 grid on mobile, row on desktop */}
      <div className="w-full max-w-2xl px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-surface p-1">
          {([
            ["summarize", "内容总结", SparkleIcon],
            ["deepread", "精读分析", BookIcon],
            ["chat", "追问交流", ChatIcon],
            ["search", "搜索发现", SearchIcon],
          ] as const).map(([tab, label, Icon]) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-medium transition-all ${
                activeTab === tab
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Shared context indicator */}
      {sharedContext && (activeTab === "chat" || activeTab === "deepread") && (
        <div className="w-full max-w-2xl px-6 mt-4">
          <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            已加载内容上下文（{sharedContext.length} 字符），追问交流可基于此内容回答
          </div>
        </div>
      )}

      {/* ── Tab Content ────────────────────────────────── */}
      <main className="w-full max-w-2xl flex-1 px-6 py-8">
        {/* ═══════════════════════════════════════════════
            TAB 1: SUMMARIZE
            ═══════════════════════════════════════════════ */}
        {activeTab === "summarize" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                粘贴视频或播客链接
              </label>
              <div className="flex gap-3">
                <input
                  type="url"
                  value={summarizeUrl}
                  onChange={(e) => {
                    setSummarizeUrl(e.target.value);
                    setSummarizeError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleSummarize()}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleSummarize}
                  disabled={summarizeStatus === "loading"}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  {summarizeStatus === "loading" ? "总结中..." : "开始总结"}
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowTextInput(!showTextInput)}
              className="text-xs text-muted hover:text-foreground transition-colors"
            >
              {showTextInput ? "收起手动输入" : "或手动粘贴文本内容 →"}
            </button>

            {showTextInput && (
              <div>
                <textarea
                  value={summarizeText}
                  onChange={(e) => {
                    setSummarizeText(e.target.value);
                    setSummarizeError("");
                  }}
                  placeholder="在此粘贴播客 transcript、字幕文本或任何想总结的内容..."
                  rows={6}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y"
                />
                {!summarizeUrl.trim() && (
                  <button
                    onClick={handleSummarize}
                    disabled={summarizeStatus === "loading" || !summarizeText.trim()}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                  >
                    {summarizeStatus === "loading" ? "总结中..." : "开始总结"}
                  </button>
                )}
              </div>
            )}

            {summarizeStatus === "loading" && <LoaderSpinner />}

            {summarizeStatus === "error" && summarizeError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                {summarizeError}
              </div>
            )}

            {summarizeStatus === "success" && summary && (
              <div className="space-y-4">
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold tracking-widest text-primary uppercase">TL;DR</h3>
                    <CopyButton text={summary.tldr} label="复制" />
                  </div>
                  <p className="text-base font-medium text-foreground leading-relaxed">{summary.tldr}</p>
                </div>

                <div className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">核心要点</h3>
                    <CopyButton
                      text={summary.takeaways.map((t, i) => `${i + 1}. ${t.point}\n   "${t.quote}"`).join("\n\n")}
                      label="复制"
                    />
                  </div>
                  <ol className="space-y-4">
                    {summary.takeaways.map((t, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-semibold text-primary mt-0.5">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">{t.point}</p>
                          {t.quote && (
                            <p className="mt-1 text-xs text-muted italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {summary.keyEntities.length > 0 && (
                  <div className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">关键人物/公司/术语</h3>
                      <CopyButton text={summary.keyEntities.map((e) => `- ${e.name}：${e.note}`).join("\n")} label="复制" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {summary.keyEntities.map((e, i) => (
                        <div key={i} className="group relative rounded-lg border border-border bg-background px-3 py-2 hover:border-border-strong transition-colors">
                          <p className="text-sm font-medium text-foreground">{e.name}</p>
                          <p className="text-xs text-muted mt-0.5">{e.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold tracking-widest text-amber-400 uppercase">投资人视角洞察</h3>
                    <CopyButton text={summary.investorInsights} label="复制" />
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{summary.investorInsights}</p>
                </div>

                {summary.actionItems.length > 0 && (
                  <div className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">行动建议</h3>
                      <CopyButton text={summary.actionItems.map((a, i) => `${i + 1}. ${a}`).join("\n")} label="复制" />
                    </div>
                    <ul className="space-y-2">
                      {summary.actionItems.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                          <span className="text-primary mt-1">→</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(buildFullMarkdown())}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition-all hover:border-border-strong hover:bg-surface-hover active:scale-95"
                  >
                    <CopyIcon />
                    一键复制全部（Markdown）
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            TAB 2: DEEP READ
            ═══════════════════════════════════════════════ */}
        {activeTab === "deepread" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                粘贴视频或播客链接，获取全文精读分析
              </label>
              <div className="flex gap-3">
                <input
                  type="url"
                  value={deepreadUrl}
                  onChange={(e) => {
                    setDeepreadUrl(e.target.value);
                    setDeepreadError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleDeepread()}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleDeepread}
                  disabled={deepreadStatus === "loading"}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  {deepreadStatus === "loading" ? "分析中..." : "开始精读"}
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowDeepreadTextInput(!showDeepreadTextInput)}
              className="text-xs text-muted hover:text-foreground transition-colors"
            >
              {showDeepreadTextInput ? "收起手动输入" : "或手动粘贴文本内容 →"}
            </button>

            {showDeepreadTextInput && (
              <div>
                <textarea
                  value={deepreadText}
                  onChange={(e) => {
                    setDeepreadText(e.target.value);
                    setDeepreadError("");
                  }}
                  placeholder="在此粘贴播客 transcript、字幕文本或任何内容..."
                  rows={6}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 resize-y"
                />
                {!deepreadUrl.trim() && (
                  <button
                    onClick={handleDeepread}
                    disabled={deepreadStatus === "loading" || !deepreadText.trim()}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                  >
                    {deepreadStatus === "loading" ? "分析中..." : "开始精读"}
                  </button>
                )}
              </div>
            )}

            {deepreadStatus === "loading" && <LoaderSpinner />}

            {deepreadStatus === "error" && deepreadError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                {deepreadError}
              </div>
            )}

            {deepreadStatus === "success" && deepreadResult && (
              <div className="space-y-4">
                {/* Title */}
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
                  <h3 className="text-xs font-semibold tracking-widest text-primary uppercase mb-2">内容主题</h3>
                  <p className="text-lg font-semibold text-foreground">{deepreadResult.title}</p>
                </div>

                {/* Sections */}
                {deepreadResult.sections.map((section, i) => (
                  <div key={i} className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {i + 1}
                        </span>
                        <h3 className="text-sm font-semibold text-foreground">{section.heading}</h3>
                      </div>
                      <CopyButton text={`## ${section.heading}\n\n${section.content}`} label="复制" />
                    </div>
                    <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-line">{section.content}</p>
                  </div>
                ))}

                {/* Glossary */}
                {deepreadResult.glossary.length > 0 && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold tracking-widest text-emerald-400 uppercase">
                        关键术语/人物/公司
                      </h3>
                      <CopyButton
                        text={deepreadResult.glossary.map((g) => `- **${g.term}**：${g.explanation}`).join("\n")}
                        label="复制全部"
                      />
                    </div>
                    <div className="space-y-2">
                      {deepreadResult.glossary.map((g, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <span className="flex-shrink-0 mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <div>
                            <span className="font-medium text-foreground">{g.term}</span>
                            <span className="text-muted"> — {g.explanation}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Copy all */}
                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(buildDeepreadMarkdown())}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition-all hover:border-border-strong hover:bg-surface-hover active:scale-95"
                  >
                    <CopyIcon />
                    一键复制全部（Markdown）
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            TAB 3: CHAT (Q&A)
            ═══════════════════════════════════════════════ */}
        {activeTab === "chat" && (
          <div className="space-y-4">
            {/* Context status + web search toggle */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                {sharedContext ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs text-primary">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    内容已加载 ({sharedContext.length} 字)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
                    未加载内容 — 可手动输入上下文
                  </span>
                )}
                {chatMessages.length > 0 && (
                  <button
                    onClick={clearChat}
                    className="text-xs text-muted hover:text-foreground transition-colors"
                  >
                    清空对话
                  </button>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-muted">联网搜索</span>
                <button
                  onClick={() => setSearchWeb(!searchWeb)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    searchWeb ? "bg-primary" : "bg-border"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      searchWeb ? "translate-x-4.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </label>
            </div>

            {/* Chat messages */}
            <div className="rounded-xl border border-border bg-surface overflow-hidden">
              {chatMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                  <ChatIcon />
                  <p className="mt-3 text-sm text-muted">
                    {sharedContext
                      ? "基于已加载的内容，开始追问吧"
                      : "先在「内容总结」或「精读分析」中加载内容，再来追问。也可以直接输入问题。"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {["这篇文章的核心观点是什么？", "有哪些值得关注的公司或人物？", "从投资角度看有什么机会？"].map(
                      (hint) => (
                        <button
                          key={hint}
                          onClick={() => setChatInput(hint)}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-foreground hover:border-border-strong transition-colors"
                        >
                          {hint}
                        </button>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-border max-h-96 overflow-y-auto">
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`px-4 py-3 ${
                        msg.role === "user" ? "bg-background" : "bg-surface"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="flex-shrink-0 mt-0.5 text-xs font-semibold text-muted uppercase w-12">
                          {msg.role === "user" ? "You" : "AI"}
                        </span>
                        <p className="text-sm text-foreground leading-relaxed whitespace-pre-line flex-1">
                          {msg.content}
                        </p>
                        {msg.role === "assistant" && (
                          <CopyButton text={msg.content} />
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {/* Chat error */}
            {chatError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                {chatError}
              </div>
            )}

            {/* Chat input */}
            <div className="flex gap-3">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => {
                  setChatInput(e.target.value);
                  setChatError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="输入追问内容，按 Enter 发送..."
                className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                disabled={chatStatus === "loading"}
              />
              <button
                onClick={handleSendMessage}
                disabled={chatStatus === "loading" || !chatInput.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
              >
                {chatStatus === "loading" ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  <SendIcon />
                )}
              </button>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            TAB 4: SEARCH
            ═══════════════════════════════════════════════ */}
        {activeTab === "search" && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                搜索高质量的播客或视频
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  placeholder="输入关键词，如 AI agents、Sora、VC出海..."
                  className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleSearch}
                  disabled={searchStatus === "loading"}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  <SearchIcon />
                  {searchStatus === "loading" ? "搜索中..." : "搜索"}
                </button>
              </div>
            </div>

            {searchStatus === "loading" && <LoaderSpinner />}

            {searchStatus === "error" && searchError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
                {searchError}
              </div>
            )}

            {searchStatus === "success" && searchResults.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-sm text-muted">未找到相关结果</p>
                <p className="mt-1 text-xs text-muted">试试其他关键词</p>
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs text-muted">找到 {searchResults.length} 个结果</p>
                {searchResults.map((result, i) => (
                  <a
                    key={i}
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-border bg-surface p-4 transition-all hover:border-border-strong hover:bg-surface-hover group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <PlatformBadge platform={result.platform} />
                          {result.score > 0 && (
                            <span className="text-xs text-muted">相关度 {result.score}/10</span>
                          )}
                        </div>
                        <h3 className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                          {result.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-muted line-clamp-2 leading-relaxed">
                          {result.snippet}
                        </p>
                      </div>
                      <ExternalLinkIcon />
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-2xl px-6 pb-8 pt-4 text-center">
        <p className="text-xs text-muted">
          Powered by DeepSeek &middot; 内容仅供参考，不构成投资建议
        </p>
      </footer>
    </div>
  );
}
