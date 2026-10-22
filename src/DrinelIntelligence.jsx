import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import {
  Bot, BookOpen, CalendarClock, CheckCircle2, ChevronRight, ExternalLink,
  FileText, Lightbulb, LoaderCircle, Plus, Search, Send, ShieldAlert,
  Sparkles, Target, Trash2, Save, RefreshCw, Paperclip, Download, MessageSquare, X, Mic, MicOff, AudioLines, Volume2
} from "lucide-react";

const RESOURCES = [
  { title: "NASA Systems Engineering Handbook", category: "Systems engineering", level: "Intermediate", summary: "Requirements, architecture, verification, validation, risk and lifecycle thinking for complex engineering systems.", url: "https://www.nasa.gov/reference/systems-engineering-handbook/", tags: ["requirements", "design", "testing", "risk"] },
  { title: "Arduino Language Reference", category: "Embedded systems", level: "Beginner", summary: "Reference for sketch structure, digital and analog I/O, timing, and common Arduino functions.", url: "https://docs.arduino.cc/language-reference/", tags: ["arduino", "firmware", "sensors", "code"] },
  { title: "ESP32 Documentation", category: "Embedded systems", level: "Intermediate", summary: "Official ESP-IDF documentation for ESP32 peripherals, networking, power management and development.", url: "https://docs.espressif.com/projects/esp-idf/en/stable/esp32/", tags: ["esp32", "iot", "wifi", "hardware"] },
  { title: "NIST Guide to the SI", category: "Measurements", level: "Reference", summary: "Authoritative guidance on SI units, symbols, prefixes and measurement conventions.", url: "https://www.nist.gov/pml/special-publication-811", tags: ["units", "measurement", "calculations"] },
  { title: "MIT OpenCourseWare", category: "Engineering fundamentals", level: "All levels", summary: "Open course materials covering circuits, mechanics, control, energy, mathematics and more.", url: "https://ocw.mit.edu/", tags: ["circuits", "mechanics", "control", "energy"] },
  { title: "OpenStax University Physics", category: "Engineering fundamentals", level: "Beginner", summary: "Free textbook material useful for checking foundational physics concepts and worked examples.", url: "https://openstax.org/subjects/science", tags: ["physics", "mechanics", "energy", "electricity"] },
  { title: "All About Circuits Textbook", category: "Electrical engineering", level: "Beginner", summary: "Free educational reference for circuit theory, electronics, digital systems and instrumentation.", url: "https://www.allaboutcircuits.com/textbook/", tags: ["circuits", "electronics", "ohms law", "power"] },
  { title: "Supabase Documentation", category: "Software and data", level: "Intermediate", summary: "Official guidance for authentication, Postgres, Row Level Security, Edge Functions and data access.", url: "https://supabase.com/docs", tags: ["database", "security", "api", "backend"] },
  { title: "MDN Web Docs", category: "Software and data", level: "Beginner", summary: "Reference for JavaScript, HTML, CSS and browser platform features used in web dashboards.", url: "https://developer.mozilla.org/", tags: ["javascript", "react", "web", "frontend"] },
  { title: "Engineering Ethics and Risk", category: "Safety and validation", level: "All levels", summary: "Start with documented hazards, safe operating limits, test plans and evidence before real-world deployment.", url: "https://www.nspe.org/resources/ethics/code-ethics", tags: ["safety", "ethics", "risk", "testing"] },
];

const DEFAULT_STEPS = [
  { title: "Define the problem and measurable objectives", stage: "Idea", days: 2, done: false },
  { title: "Research existing solutions and cite sources", stage: "Research", days: 4, done: false },
  { title: "Write requirements, constraints and success criteria", stage: "Feasibility", days: 2, done: false },
  { title: "Check component availability and cost estimates", stage: "Budget & BOM", days: 3, done: false },
  { title: "Create architecture and detailed design", stage: "Design", days: 5, done: false },
  { title: "Complete calculations and risk review", stage: "Analysis", days: 3, done: false },
  { title: "Build a minimum viable prototype", stage: "Build", days: 7, done: false },
  { title: "Test against requirements and record raw data", stage: "Test", days: 4, done: false },
  { title: "Analyze results, graphs and limitations", stage: "Analyze", days: 3, done: false },
  { title: "Prepare report, presentation and defense notes", stage: "Report", days: 4, done: false },
];


function FormattedAnswer({ content }) {
  const inline = (text, prefix) => {
    const tokens = String(text).split(/(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<]+|\*\*.*?\*\*|\x60[^\x60]+\x60|\*[^*]+\*)/g);
    return tokens.map((part, i) => {
      const key = prefix + i;
      const markdownLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (markdownLink) return <a key={key} href={markdownLink[2]} target="_blank" rel="noopener noreferrer">{markdownLink[1]}</a>;
      if (/^https?:\/\//i.test(part)) {
        const url = part.replace(/[.,;!?]+$/, "");
        const trailing = part.slice(url.length);
        return <span key={key}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{trailing}</span>;
      }
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={key}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("\x60") && part.endsWith("\x60")) return <code key={key}>{part.slice(1, -1)}</code>;
      if (part.startsWith("*") && part.endsWith("*")) return <em key={key}>{part.slice(1, -1)}</em>;
      return part;
    });
  };
  const lines = String(content || "").split("\n");
  const blocks = [];
  let list = [];
  let listType = "ul";
  let tableRows = [];
  const flushList = (key) => {
    if (!list.length) return;
    const ListTag = listType;
    blocks.push(<ListTag key={"list" + key}>{list.map((item, i) => <li key={i}>{inline(item, "li" + i)}</li>)}</ListTag>);
    list = [];
    listType = "ul";
  };
  const flushTable = (key) => {
    if (!tableRows.length) return;
    const rows = tableRows.filter((row) => !row.every((cell) => /^:?-{3,}:?$/.test(cell.trim())));
    if (rows.length) {
      const headers = rows[0];
      const body = rows.slice(1);
      blocks.push(<div className="answer-table-wrap" key={"table" + key} role="region" aria-label="AI response table" tabIndex={0}>
        <table className="answer-table"><thead><tr>{headers.map((cell, i) => <th key={i}>{inline(cell.trim(), "th" + i)}</th>)}</tr></thead>
          <tbody>{body.map((row, ri) => <tr key={ri}>{headers.map((_, ci) => <td key={ci}>{inline((row[ci] || "").trim(), "td" + ri + "-" + ci)}</td>)}</tr>)}</tbody>
        </table>
      </div>);
    }
    tableRows = [];
  };
  const isTableRow = (line) => line.trim().startsWith("|") && line.trim().endsWith("|") && line.trim().split("|").length >= 3;
  const parseTableRow = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (isTableRow(line)) {
      flushList(index);
      tableRows.push(parseTableRow(line));
      return;
    }
    flushTable(index);
    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) { flushList(index); return; }
    if (/^\x60\x60\x60/.test(trimmed)) { flushList(index); return; }
    const heading = trimmed.match(/^#{1,6}\s+(.+)$/);
    const bullet = trimmed.match(/^(?:[-*+]\s+|\d+[.)]\s+)(.+)$/);
    if (bullet) {
      const nextType = /^\d+[.)]\s+/.test(trimmed) ? "ol" : "ul";
      if (list.length && listType !== nextType) flushList(index);
      listType = nextType;
      list.push(bullet[1]);
      return;
    }
    flushList(index);
    if (heading) blocks.push(<h3 key={index}>{inline(heading[1], "h" + index)}</h3>);
    else blocks.push(<p key={index}>{inline(trimmed.replace(/^>\s?/, ""), "p" + index)}</p>);
  });
  flushList("end");
  flushTable("end");
  return <div className="formatted-answer">{blocks}</div>;
}


function DrinelEyes({ mood = "idle" }) {
  return <svg
    className={"drinel-eyes-svg eyes-" + mood}
    viewBox="18 25 155 110"
    role="img"
    aria-label={"Drinel minimal animated eyes: " + mood}
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <filter id="drinel-eye-glow" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.2" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <linearGradient id="drinel-eye-white" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#EDEBFA" />
      </linearGradient>
    </defs>
    <g className="drinel-eye-small-wrap">
      <circle className="drinel-eye-shape drinel-eye-small" cx="68" cy="80" r="20" fill="url(#drinel-eye-white)" stroke="#FFFFFF" strokeWidth="1.25" filter="url(#drinel-eye-glow)" />
    </g>
    <g className="drinel-eye-large-wrap">
      <circle className="drinel-eye-shape drinel-eye-large" cx="124" cy="80" r="20" fill="url(#drinel-eye-white)" stroke="#FFFFFF" strokeWidth="1.25" filter="url(#drinel-eye-glow)" />
    </g>
  </svg>;
}

export default function DrinelIntelligence({ mode = "assistant", projects = [], userId, speechVoice = "", speechRate = 1 }) {
  const [section, setSection] = useState(mode);
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [messages, setMessages] = useState([{ role: "assistant", content: "Welcome to Drinel AI. Tell me what you want to build, your budget, your area, and what you already have. I can adapt the software tools or hardware BOM, remove unnecessary items, suggest lower-cost alternatives and plan a realistic minimum version. Supplier stock and current prices must still be verified before purchase." }]);
  const [prompt, setPrompt] = useState("");
  const [promptMenuOpen, setPromptMenuOpen] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [learningMode, setLearningMode] = useState(false);
  const [chatLoaded, setChatLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [plan, setPlan] = useState(DEFAULT_STEPS);
  const [planTitle, setPlanTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [budget, setBudget] = useState("");
  const [domain, setDomain] = useState("");
  const [loadedPlan, setLoadedPlan] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [avatarMood, setAvatarMood] = useState("idle");
  const [responseMood, setResponseMood] = useState("idle");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const voiceSessionRef = useRef(false);
  const welcomePlayedRef = useRef(false);
  const voiceModeRef = useRef(voiceMode);
  const busyRef = useRef(busy);
  useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);
  useEffect(() => { busyRef.current = busy; }, [busy]);
  const project = projects.find((p) => p.id === projectId) || null;

  useEffect(() => { setSection(mode); }, [mode]);
  useEffect(() => {
    setAvatarMood(busy ? "thinking" : listening ? "listening" : speakingIndex !== null ? "speaking" : responseMood);
  }, [busy, listening, speakingIndex, responseMood]);

  function inferResponseMood(answer = "") {
    const value = String(answer).toLowerCase();
    if (/\b(sorry|apolog|i couldn't|i cannot help|failed|error|unavailable)\b/.test(value)) return "concerned";
    if (/\b(congratulations|well done|excellent|great job|you did it|that's correct|correct!)\b/.test(value)) return "happy";
    if (/\b(careful|warning|danger|hazard|risk|unsafe|important safety)\b/.test(value)) return "alert";
    if (/\b(i understand|that sounds|i hear you|i'm sorry you're|frustrat|difficult)\b/.test(value)) return "empathetic";
    if (/\b(why|unclear|ambiguous|not sure|could mean|confusing)\b/.test(value)) return "curious";
    if (/\b(step 1|first,|procedure|calculate|equation|derive|let's work|analysis)\b/.test(value)) return "focused";
    return "engaged";
  }
  function stopRecognition() {
    if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
    voiceSessionRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    recognitionRef.current = null;
    setListening(false);
  }

  function startRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("Automatic voice listening is not supported in this browser. Try Chrome, allow microphone access, or type your message.");
      return;
    }
    if (!voiceModeRef.current || busyRef.current || recognitionRef.current) return;
    try {
      const recognition = new Recognition();
      recognition.lang = navigator.language || "en-US";
      recognition.interimResults = true;
      recognition.continuous = true;
      let finalText = "";
      let lastInterim = "";
      recognitionRef.current = recognition;
      voiceSessionRef.current = true;
      recognition.onstart = () => { setListening(true); setVoiceError(""); };
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = (event.results[i][0]?.transcript || "").trim();
          if (event.results[i].isFinal && phrase) finalText = (finalText + " " + phrase).trim();
          else if (phrase) interim = phrase;
        }
        lastInterim = interim;
        const transcript = (finalText + " " + interim).trim();
        setVoiceTranscript(transcript);
        setPrompt(transcript);
        if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
        if (transcript) {
          const waitMs = 1000;
          silenceTimerRef.current = window.setTimeout(() => {
            const spokenText = (finalText || transcript || lastInterim).trim();
            if (!spokenText || !voiceModeRef.current || busyRef.current) return;
            try { recognition.stop(); } catch {}
            recognitionRef.current = null;
            voiceSessionRef.current = false;
            setListening(false);
            setPrompt(spokenText);
            setVoiceTranscript(spokenText);
            window.setTimeout(() => {
              if (voiceModeRef.current && !busyRef.current) {
                const submit = document.querySelector(".voice-composer");
                if (submit) submit.requestSubmit();
              }
            }, 80);
          }, waitMs);
        }
      };
      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError("Microphone access was blocked. Allow microphone access in your browser settings.");
          setVoiceMode(false);
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setVoiceError("Voice listening paused. Drinel will try to listen again.");
        }
        setListening(false);
        recognitionRef.current = null;
      };
      recognition.onend = () => {
        if (recognitionRef.current === recognition) recognitionRef.current = null;
        setListening(false);
        if (silenceTimerRef.current && voiceModeRef.current && !busyRef.current) return;
        if (voiceModeRef.current && !busyRef.current) {
          window.setTimeout(() => startRecognition(), 350);
        }
      };
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setVoiceError("Could not start the microphone. Check browser permission and try again.");
    }
  }

  function toggleListening() {
    if (listening || recognitionRef.current) {
      stopRecognition();
      return;
    }
    setVoiceMode(true);
    window.setTimeout(() => startRecognition(), 100);
  }

  useEffect(() => {
    if (!voiceMode) {
      stopRecognition();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }
    if (!welcomePlayedRef.current) {
      welcomePlayedRef.current = true;
      setAvatarMood("waking");
      window.setTimeout(() => {
        if (!voiceModeRef.current) return;
        setAvatarMood("happy");
        const greeting = new SpeechSynthesisUtterance("Hello, welcome to Drinel. I'm here and listening. What would you like to work on?");
        const voices = window.speechSynthesis?.getVoices?.() || [];
        const chosen = voices.find((voice) => voice.voiceURI === speechVoice) || voices.find((voice) => voice.name === speechVoice);
        if (chosen) { greeting.voice = chosen; greeting.lang = chosen.lang; }
        greeting.rate = Number(speechRate) || 1;
        greeting.onend = () => {
          if (voiceModeRef.current) {
            setAvatarMood("listening");
            startRecognition();
          }
        };
        greeting.onerror = () => { if (voiceModeRef.current) startRecognition(); };
        if ("speechSynthesis" in window) window.speechSynthesis.speak(greeting);
        else startRecognition();
      }, 1250);
    } else {
      startRecognition();
    }
    return () => {
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      try { recognitionRef.current?.stop(); } catch {}
      recognitionRef.current = null;
    };
  }, [voiceMode]);

  useEffect(() => {
    let alive = true;
    async function loadConversation() {
      setChatLoaded(false);
      const fallback = [{ role: "assistant", content: "Welcome to Drinel AI. Tell me what you want to build, your budget, your area, and what you already have. I can adapt the software tools or hardware BOM, remove unnecessary items, suggest lower-cost alternatives and plan a realistic minimum version. Supplier stock and current prices must still be verified before purchase." }];
      try {
        if (!userId) { if (alive) setMessages(fallback); return; }
        if (!projectId) {
          const saved = localStorage.getItem("drinel-chat-" + userId + "-general");
          if (alive) setMessages(saved ? JSON.parse(saved) : fallback);
          return;
        }
        const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", projectId).maybeSingle();
        if (error) throw error;
        const saved = data?.workspace_data?.drinelChats?.[projectId];
        if (alive) setMessages(Array.isArray(saved) && saved.length ? saved : fallback);
      } catch (error) {
        if (alive) {
          const saved = localStorage.getItem("drinel-chat-" + userId + "-" + (projectId || "general"));
          if (saved) setMessages(JSON.parse(saved));
          else setNotice("Chat history could not be loaded from the project workspace. This session can still continue.");
        }
      } finally { if (alive) setChatLoaded(true); }
    }
    loadConversation();
    return () => { alive = false; };
  }, [projectId, userId]);

  async function loadProjectMemory(targetProjectId = projectId) {
    if (!targetProjectId) return "No project workspace selected.";
    const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", targetProjectId).maybeSingle();
    if (error) return "Project workspace memory could not be loaded: " + error.message;
    const saved = data?.workspace_data || {};
    const memory = {
      parts: saved.parts || [],
      calculations: saved.calcType ? { type: saved.calcType, a: saved.a, b: saved.b, c: saved.c } : null,
      design_notes: saved.fileNotes || "",
      test_observations: saved.observations || "",
      recent_measurements: typeof saved.measurements === "string" ? saved.measurements.slice(0, 1800) : "",
      planner: saved.drinelPlanner || null,
      completed_review_checks: {
        design: saved.designChecks || [],
        simulation: saved.simulationChecks || [],
        hardware: saved.hardwareChecks || [],
        evidence: saved.evidenceChecks || []
      }
    };
    return JSON.stringify(memory).slice(0, 7000);
  }

  async function persistConversation(nextMessages, targetProjectId = projectId) {
    const safeMessages = nextMessages.slice(-40);
    const storageKey = "drinel-chat-" + userId + "-" + (targetProjectId || "general");
    try { localStorage.setItem(storageKey, JSON.stringify(safeMessages)); } catch {}
    if (!userId || !targetProjectId) return;
    try {
      const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", targetProjectId).maybeSingle();
      if (error) throw error;
      const current = data?.workspace_data || {};
      const chats = current.drinelChats || {};
      const { error: saveError } = await supabase.from("project_workspace_data").upsert({
        project_id: targetProjectId, user_id: userId,
        workspace_data: { ...current, drinelChats: { ...chats, [targetProjectId]: safeMessages } },
        updated_at: new Date().toISOString()
      }, { onConflict: "project_id" });
      if (saveError) throw saveError;
    } catch {
      setNotice("Conversation kept in this browser, but cloud chat history could not be saved. Check the project workspace migration and permissions.");
    }
  }

  function speakAnswer(text, index) {
    if (!("speechSynthesis" in window)) { setNotice("Speech playback is not supported in this browser."); return; }
    if (speakingIndex === index) { window.speechSynthesis.cancel(); setSpeakingIndex(null); return; }
    window.speechSynthesis.cancel();
    const clean = String(text || "").replace(/```[\s\S]*?```/g, " Code block omitted from speech. ").replace(/`([^`]+)`/g, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1").replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/^\s*[-*+]\s+/gm, "").replace(/^\s*\d+[.)]\s+/gm, "").replace(/[>#*_~|]/g, "").replace(/\$\$([\s\S]*?)\$\$/g, "$1").replace(/\$([^$]+)\$/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices();
    const chosen = voices.find((voice) => voice.voiceURI === speechVoice) || voices.find((voice) => voice.name === speechVoice);
    if (chosen) { utterance.voice = chosen; utterance.lang = chosen.lang; }
    utterance.rate = Number(speechRate) || 1;
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  }

  function clearConversation() {
    const welcome = [{ role: "assistant", content: "New conversation. I have the selected project's saved details, but please tell me any new constraints or decisions that should guide this session." }];
    setMessages(welcome);
    persistConversation(welcome);
    setNotice("Conversation cleared. The new conversation is ready.");
  }

  function downloadConversation() {
    const content = messages.map((item) => (item.role === "user" ? "YOU" : "DRINEL AI") + "\n" + item.content).join("\n\n--------------------\n\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = (project?.title || "drinel-general-chat").toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-conversation.txt";
    link.click(); URL.revokeObjectURL(url);
  }

  async function readAttachment(file) {
    if (!file) { setAttachment(null); return; }
    const allowed = /\.(txt|md|csv|json)$/i.test(file.name);
    if (!allowed) { setNotice("For text/data files, attach .txt, .md, .csv or .json. For PDFs and engineering images, open Engineering Lab → PDF & images."); return; }
    if (file.size > 8000) { setNotice("Keep each text or data attachment under 8 KB for this first version so it fits the AI request limit."); return; }
    try {
      const content = await file.text();
      setAttachment({ name: file.name, type: file.type || "text/plain", content });
      setNotice("Attached " + file.name + ". Its text will be included with your next AI message.");
    } catch { setNotice("That file could not be read in the browser."); }
  }
  useEffect(() => {
    if (projectId && !projects.some((item) => item.id === projectId) && projects[0]?.id) setProjectId(projects[0].id);
  }, [projects, projectId]);
  useEffect(() => {
    let alive = true;
    async function loadPlan() {
      setLoadedPlan(false);
      if (!projectId || !userId) { setPlan(DEFAULT_STEPS); setLoadedPlan(true); return; }
      const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", projectId).maybeSingle();
      if (!alive) return;
      if (error) setNotice("Planner could not load saved data: " + error.message);
      const saved = data?.workspace_data?.drinelPlanner;
      if (saved) {
        setPlan(saved.steps || DEFAULT_STEPS);
        setPlanTitle(saved.title || "");
        setTargetDate(saved.targetDate || "");
        setBudget(saved.budget || "");
        setDomain(saved.domain || "");
      } else {
        setPlan(DEFAULT_STEPS.map((step) => ({ ...step })));
        setPlanTitle(project?.title || "");
        setBudget(project?.budget_ghs == null ? "" : String(project.budget_ghs));
        setDomain(project?.engineering_domain || "");
        setTargetDate("");
      }
      setLoadedPlan(true);
    }
    loadPlan();
    return () => { alive = false; };
  }, [projectId, userId]);

  const categories = useMemo(() => ["All", ...new Set(RESOURCES.map((item) => item.category))], []);
  const filteredResources = useMemo(() => RESOURCES.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    const haystack = [item.title, item.category, item.summary, ...item.tags].join(" ").toLowerCase();
    return matchesCategory && haystack.includes(query.toLowerCase());
  }), [category, query]);
  const completeCount = plan.filter((step) => step.done).length;

  async function sendPrompt(event) {
    event?.preventDefault();
    const typedText = prompt.trim();
    const text = [typedText, attachment ? "\n\n[Attached file: " + attachment.name + "]\n" + attachment.content : ""].filter(Boolean).join("");
    if (!text || busy || !chatLoaded) return;
    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setPrompt("");
    setAttachment(null);
    setBusy(true);
    busyRef.current = true;
    stopRecognition();
    setNotice("");
    await persistConversation(nextMessages);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const meta = authData?.user?.user_metadata || {};
      const profile = { user_type: meta.user_type, institution: meta.institution, programme: meta.programme, location: meta.location };
      const workspace_memory = await loadProjectMemory();
      const reportRequest = /\b(report|literature review|methodology|abstract|references|research paper|final year project report|thesis|dissertation)\b/i.test(text);
      const requestBody = {
        profile,
        workspace_memory,
        mode: reportRequest ? "research" : "standard",
        message: (learningMode ? "LEARNING MODE: Teach step by step at the user's level, explain concepts and units, ask short comprehension questions, and do not skip the reasoning.\n\n" : "") + (reportRequest ? "REPORT-WRITING MODE: Research using the enabled web search tool. Use credible primary/official sources, peer-reviewed literature, standards bodies, textbooks or university sources. Include numbered in-text citations such as [1], and a matching numbered References section with title, author/organization, year where available, and a direct clickable URL. Never invent references, DOIs, data, standards clauses or page numbers. Clearly mark assumptions and missing project-specific evidence.\n\n" : "") + text,
        history: nextMessages.slice(0, -1).slice(-10),
        project: project ? { title: project.title, description: project.description, engineering_domain: project.engineering_domain, project_type: project.project_type, budget: project.budget_ghs, budget_currency: project.budget_currency || "GHS", status: project.status } : null,
      };
      let data;
      let error;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const result = await supabase.functions.invoke("drinel-assistant", { body: requestBody });
        data = result.data;
        error = result.error;
        if (!error) break;

        const status = Number(error?.context?.status || error?.status || 0);
        const detail = String(error?.message || "");
        const transient = status === 429 || status >= 500 || /high demand|overload|temporar|rate.?limit|\bfetch\b|network|timeout|too many requests/i.test(detail);
        if (!transient || attempt === 2) break;

        // Retry only likely temporary provider/network failures, with a short backoff.
        await new Promise((resolve) => window.setTimeout(resolve, 700 * (attempt + 1)));
      }
      if (error) throw error;
      const answer = data?.answer || data?.message;
      if (!answer) throw new Error("The assistant returned an empty response.");
      const finalMessages = [...nextMessages, { role: "assistant", content: answer }];
      setMessages(finalMessages);
      setResponseMood(inferResponseMood(answer));
      await persistConversation(finalMessages);
      if (voiceModeRef.current && "speechSynthesis" in window) { window.setTimeout(() => speakAnswer(answer, finalMessages.length - 1), 120); }
    } catch (error) {
      // Supabase FunctionsHttpError stores the non-2xx Response in error.context.
      // Read its JSON body so the user sees the real server/provider error instead
      // of the generic "non-2xx status code" message.
      let detail = error?.message || "AI service unavailable";
      try {
        const response = error?.context;
        if (response && typeof response.clone === "function") {
          const payload = await response.clone().json().catch(() => null);
          if (typeof payload?.error === "string" && payload.error.trim()) detail = payload.error;
          else if (typeof payload?.message === "string" && payload.message.trim()) detail = payload.message;
        }
      } catch {
        // Keep the safe generic detail if the response body is unavailable.
      }
      setResponseMood("concerned");
      const failedMessages = [...nextMessages, { role: "assistant", content: "I couldn't get an AI answer for that request. Your question is still in the chat.\n\nYou can use the engineering checklist below while we troubleshoot: (1) measurable requirements, (2) constraints and budget, (3) possible architectures, (4) calculations and assumptions, (5) parts and ratings, (6) test plan and safety checks.\n\nTechnical detail: " + detail }];
      setMessages(failedMessages);
      await persistConversation(failedMessages);
      setNotice("AI request failed. The technical detail above should help identify the cause. No secret key is needed in the browser.");
    } finally { setBusy(false); busyRef.current = false; if (voiceModeRef.current) window.setTimeout(() => startRecognition(), 900); }
  }

  async function generatePlan() {
    const title = planTitle.trim() || project?.title || "";
    const description = project?.description || "";
    if (!title && !description) {
      setNotice("Enter a plan title or select a project with a description before generating an AI roadmap.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      const request = `Create a realistic engineering project roadmap for a student. Return ONLY a valid JSON array with 6 to 12 task objects, no Markdown and no commentary. Each object must have exactly these fields: "title" (short actionable task), "stage" (short phase name), and "days" (integer from 1 to 30). First classify the project as SOFTWARE-ONLY, HARDWARE-ONLY or HYBRID. For software-only projects, do not add physical parts or hardware procurement; focus on requirements, architecture, coding, software tests and deployment, preferring free tools. For hardware-only projects, focus on physical design, calculations, parts, local sourcing, safe assembly and testing, without a generic software stack. Use hybrid only when both are genuinely required. Keep the plan inside the stated budget by prioritizing a minimum viable version, free/open-source tools, reuse where safe and staged upgrades. Order tasks logically from problem definition through feasibility, design, implementation, testing, analysis and report/defense. Never claim live stock or prices are verified. Avoid generic duplicate tasks. Project title: ${title}. Description: ${description || "Not supplied"}. Engineering domain: ${domain || project?.engineering_domain || "Not specified"}. Budget ceiling in ${project?.budget_currency || "GHS"}: ${budget || project?.budget_ghs || "Not specified"}. Target date: ${targetDate || "Not specified"}. Keep it feasible for a student project and include risk/safety review where relevant.`;
      const { data: authData } = await supabase.auth.getUser();
      const meta = authData?.user?.user_metadata || {};
      const profile = { user_type: meta.user_type, institution: meta.institution, programme: meta.programme, location: meta.location };
      const workspace_memory = await loadProjectMemory();
      const { data, error } = await supabase.functions.invoke("drinel-assistant", {
        body: {
          profile,
          workspace_memory,
          message: request,
          history: [],
          project: project ? {
            title: project.title,
            description: project.description,
            engineering_domain: project.engineering_domain,
            project_type: project.project_type,
            budget_ghs: project.budget_ghs,
            status: project.status
          } : null,
        },
      });
      if (error) throw error;
      const answer = data?.answer || data?.message || "";
      const fenced = answer.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      const candidate = fenced ? fenced[1] : answer.slice(answer.indexOf("["), answer.lastIndexOf("]") + 1);
      const parsed = JSON.parse(candidate);
      if (!Array.isArray(parsed)) throw new Error("The AI response was not a task list. Try again.");
      const tasks = parsed
        .filter((item) => item && typeof item.title === "string" && item.title.trim())
        .slice(0, 20)
        .map((item) => ({
          title: item.title.trim().slice(0, 180),
          stage: typeof item.stage === "string" && item.stage.trim() ? item.stage.trim().slice(0, 60) : "Project",
          days: Math.min(30, Math.max(1, Math.round(Number(item.days) || 1))),
          done: false,
        }));
      if (tasks.length < 4) throw new Error("The AI returned too few usable tasks. Try again.");
      setPlan(tasks);
      if (!planTitle.trim() && title) setPlanTitle(title);
      setNotice("AI roadmap generated. Review task durations and technical steps, then save it to this project's workspace.");
    } catch (error) {
      setNotice("Could not generate the AI roadmap: " + (error?.message || "Unknown error") + " Your current task list has been kept.");
    } finally {
      setBusy(false);
    }
  }

  async function savePlan() {
    if (!projectId || !userId) { setNotice("Choose a project to save its planner to Supabase."); return; }
    setBusy(true); setNotice("");
    try {
      const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", projectId).maybeSingle();
      if (error) throw error;
      const workspaceData = { ...(data?.workspace_data || {}), drinelPlanner: { title: planTitle, targetDate, budget, domain, steps: plan, updatedAt: new Date().toISOString() } };
      const { error: saveError } = await supabase.from("project_workspace_data").upsert({ project_id: projectId, user_id: userId, workspace_data: workspaceData, updated_at: new Date().toISOString() }, { onConflict: "project_id" });
      if (saveError) throw saveError;
      setNotice("Planner saved to this project's Supabase workspace.");
    } catch (error) {
      setNotice("Could not save planner: " + (error?.message || "Unknown error"));
    } finally { setBusy(false); }
  }

  function addStep() { setPlan((current) => [...current, { title: "New project task", stage: "Custom", days: 1, done: false }]); }
  function updateStep(index, patch) { setPlan((current) => current.map((step, i) => i === index ? { ...step, ...patch } : step)); }
  function removeStep(index) { setPlan((current) => current.filter((_, i) => i !== index)); }

  return <div className="intel-page">
    <div className="intel-heading" style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:"12px",width:"100%",flexWrap:"nowrap"}}>
      <div className="intel-assistant-nav-select" style={{flex:"0 1 48%",minWidth:0}}>
        <label style={{display:"block",fontSize:"12px",marginBottom:"5px"}}>Workspace</label>
        <select aria-label="Choose Drinel workspace" value={section} onChange={(e) => setSection(e.target.value)} style={{width:"100%",minWidth:0,maxWidth:"100%",fontSize:"14px",padding:"10px 12px",borderRadius:"12px"}}>
          <option value="assistant">AI Assistant</option>
          <option value="knowledge">Knowledge Base</option>
          <option value="planner">Smart Planner</option>
        </select>
      </div>
      <div className="intel-project-select" style={{flex:"1 1 52%",minWidth:0,maxWidth:"52%"}}>
        <label style={{display:"block",fontSize:"12px",marginBottom:"5px"}}>Project context
          <select aria-label="Choose project context" value={projectId} onChange={(e) => setProjectId(e.target.value)} style={{width:"100%",minWidth:0,maxWidth:"100%",fontSize:"14px",padding:"10px 12px",borderRadius:"12px"}}><option value="">General engineering question</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        </label>
      </div>
    </div>
    {section === "assistant" && <div className="intel-assistant-grid">
      <section className="panel intel-chat">
        <div className="intel-panel-head"><div className="intel-icon"><Bot size={19}/></div><div><strong>Drinel AI</strong><span>{project ? "Project memory: " + project.title : "General engineering support"}</span></div><div className="chat-header-actions"><button className={learningMode ? "chat-tool-button active" : "chat-tool-button"} onClick={() => setLearningMode((value) => !value)} title="Toggle step-by-step learning mode"><Lightbulb size={14}/>{learningMode ? "Learning on" : "Learn"}</button><button className={voiceMode ? "chat-tool-button active" : "chat-tool-button"} onClick={() => { setVoiceMode((value) => !value); setVoiceError(""); }} title="Switch between text and voice chat"><AudioLines size={14}/>{voiceMode ? "Voice mode" : "Voice chat"}</button><button className="chat-tool-button" onClick={downloadConversation} title="Export conversation"><Download size={14}/></button><button className="chat-tool-button" onClick={clearConversation} title="Clear conversation"><Trash2 size={14}/></button></div></div>
        {voiceMode && <div className="voice-chat-stage voice-active">{voiceMode && <button className="voice-exit-button" type="button" onClick={() => { setVoiceMode(false); welcomePlayedRef.current = false; stopRecognition(); }} aria-label="Exit voice chat"><X size={21}/></button>}<div className={"drinel-voice-avatar mood-" + avatarMood} aria-label={"Drinel AI is " + avatarMood}><DrinelEyes mood={avatarMood} /><div className="avatar-glow"/></div>{voiceMode && <div className="voice-stage-copy"><strong>{listening ? "I’m listening" : busy ? "Thinking it through" : speakingIndex !== null ? "Speaking with you" : "Drinel"}</strong><span>{listening ? "Go ahead, I’m listening" : busy ? "Working through your question…" : speakingIndex !== null ? "Listen to Drinel’s response" : "Ready when you are"}</span></div>}{voiceError && <p className="voice-error">{voiceError}</p>}{voiceMode && <div className="voice-full-controls"><button type="button" className={listening ? "voice-mic-button listening" : "voice-mic-button"} onClick={toggleListening} aria-label={listening ? "Stop listening" : "Start speaking"}><span className="voice-orb-glyph" aria-hidden="true"><i/><i/><i/><i/><i/></span></button><span>{listening ? "Listening · tap to pause" : busy ? "Thinking…" : speakingIndex !== null ? "Speaking…" : "Tap to speak"}</span></div>}</div>}<div className={voiceMode ? "chat-messages voice-hidden" : "chat-messages"}>{!chatLoaded && <div className="intel-note">Loading saved project conversation…</div>}{messages.map((item, index) => <div className={"chat-message " + item.role} key={index}><div className="chat-avatar">{item.role === "assistant" ? <Bot size={15}/> : "You"}</div><div className="chat-message-body"><div className="chat-bubble">{item.role === "assistant" ? <FormattedAnswer content={item.content}/> : item.content}</div>{item.role === "assistant" && <div className="answer-actions"><button type="button" className="answer-speak-button" onClick={() => speakAnswer(item.content, index)} aria-label={speakingIndex === index ? "Stop reading answer" : "Read answer aloud"}>{speakingIndex === index ? "■ Stop reading" : "▶ Read aloud"}</button></div>}</div></div>)}{busy && <div className="chat-message assistant"><div className="chat-avatar"><Bot size={15}/></div><div className="chat-bubble"><LoaderCircle className="spin" size={16}/> Thinking…</div></div>}</div>
        <form className={voiceMode ? "chat-composer voice-composer voice-hidden" : "chat-composer"} onSubmit={sendPrompt}><textarea rows={1} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={learningMode ? "Ask Drinel to explain a concept, step by step…" : "Describe what you want to build, calculate, debug, or analyse…"} rows={3} style={{fontSize:"15px"}}/><div className="chat-composer-actions"><button type="button" className={listening ? "voice-mic-button listening" : "voice-mic-button"} onClick={toggleListening} title={listening ? "Stop listening" : "Speak to Drinel"} aria-label={listening ? "Stop listening" : "Speak to Drinel"}>{listening ? <MicOff size={17}/> : <Mic size={17}/>}<span>{listening ? "Listening…" : "Speak"}</span></button><label className="chat-tool-button attach-button"><Paperclip size={15}/> Attach text/data<input type="file" accept=".txt,.md,.csv,.json,text/plain,text/csv,application/json" onChange={(e) => readAttachment(e.target.files?.[0])}/></label><div className="prompt-menu-wrap"><button type="button" className="chat-tool-button prompt-menu-trigger" aria-haspopup="menu" aria-expanded={promptMenuOpen} onClick={() => setPromptMenuOpen((open) => !open)}><Lightbulb size={15}/> Good prompts <ChevronRight className={promptMenuOpen ? "prompt-menu-chevron open" : "prompt-menu-chevron"} size={13}/></button>{promptMenuOpen && <div className="prompt-menu-popover" role="menu" aria-label="Good prompts to start with">{["Help me turn this problem into a feasible student project.", "Compare two possible designs and list their trade-offs.", "Derive the equations I need and define every variable.", "Create a test plan with measurable pass/fail criteria.", "Adapt my bill of materials to my budget and remove anything unnecessary.", "Make a software-only plan with free tools and no physical components.", "Make a hardware-only BOM with quantities, budget estimates and sourcing options for my area.", "Review this bill of materials for missing ratings and risks."].map((item) => <button type="button" role="menuitem" className="prompt-menu-item" key={item} onClick={() => { setPrompt(item); setPromptMenuOpen(false); }}>{item}</button>)}</div>}</div>{attachment && <span className="attachment-chip">{attachment.name}<button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment"><X size={12}/></button></span>}<button className="primary-button" disabled={busy || !chatLoaded || (!prompt.trim() && !attachment)}><Send size={16}/> Send</button></div></form>
        
      </section>
      <aside className="intel-chat-sidebar" aria-label="Chat history and plan">
        <section className="intel-history-card">
          <div className="intel-history-heading"><div><span>YOUR SPACE</span><h2>Chat history</h2></div><MessageSquare size={18}/></div>
          <div className="intel-history-list">
            {messages.slice(-6).reverse().map((item,index)=><button type="button" className="intel-history-item" key={index} onClick={()=>document.querySelectorAll(".chat-message")[Math.max(0,messages.length-1-index)]?.scrollIntoView({behavior:"smooth",block:"center"})}><span className="intel-history-icon"><MessageSquare size={15}/></span><span>{String(item.content||"").replace(/\s+/g," ").slice(0,82)}{String(item.content||"").length>82?"…":""}</span></button>)}
            {!messages.length && <p className="intel-history-empty">Your recent messages will appear here.</p>}
          </div>
          <button type="button" className="intel-history-clear" onClick={clearConversation}><Trash2 size={14}/> Clear conversation</button>
        </section>
        <section className="intel-chat-promo"><div className="intel-promo-orb"><Sparkles size={22}/></div><span>DRINEL AI</span><h2>Your engineering copilot.</h2><p>Explore ideas, check calculations, debug code and plan your next build.</p><button type="button" onClick={()=>setVoiceMode(v=>!v)}><AudioLines size={16}/>{voiceMode?"Switch to text chat":"Talk to Drinel"}</button></section>
      </aside>
    </div>}
    {section === "knowledge" && <section className="panel knowledge-panel">
      <div className="knowledge-toolbar"><div className="knowledge-search"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search topics, tools, units, electronics…"/></div><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
      <p className="knowledge-count">{filteredResources.length} curated resources · External links open the original publisher's site.</p>
      <div className="knowledge-grid">{filteredResources.map((item) => <article className="knowledge-card" key={item.title}><div className="knowledge-card-top"><span>{item.category}</span><span>{item.level}</span></div><h2>{item.title}</h2><p>{item.summary}</p><div className="knowledge-tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><a href={item.url} target="_blank" rel="noreferrer">Open source <ExternalLink size={14}/></a></article>)}</div>
      {filteredResources.length === 0 && <div className="intel-empty">No matching resources. Try a broader term.</div>}
      <div className="intel-note"><strong>Source integrity</strong><p>This starter library links to public technical references. It does not claim to have retrieved or verified a live passage for every answer. Check the linked source and record the exact edition or page you use in your report.</p></div>
    </section>}
    {section === "planner" && <div className="planner-layout">
      <section className="panel planner-main">
        <div className="planner-title-row"><div><p className="eyebrow"><Target size={14}/> PROJECT ROADMAP</p><h2>Build a realistic plan</h2></div><div className="planner-title-actions"><button className="secondary-button" onClick={addStep} disabled={busy}><Plus size={15}/> Add task</button><button className="primary-button" onClick={generatePlan} disabled={busy || !loadedPlan}><Sparkles size={15}/>{busy ? "Working…" : "Generate with AI"}</button></div></div>
        <div className="planner-fields"><label>Plan title<input value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} placeholder={project?.title || "Project roadmap"}/></label><label>Engineering domain<input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="e.g. Robotics, IoT, energy"/></label><label>Budget ceiling (GHS)<input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional"/></label><label>Target completion date<input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)}/></label></div>
        <div className="planner-progress"><div><strong>{completeCount} of {plan.length} tasks complete</strong><span>{plan.length ? Math.round(completeCount / plan.length * 100) : 0}%</span></div><div className="progress-track"><i style={{ width: (plan.length ? completeCount / plan.length * 100 : 0) + "%" }}/></div></div>
        <div className="planner-steps">{plan.map((step, index) => <div className={"planner-step " + (step.done ? "done" : "")} key={index}><button className="planner-check" onClick={() => updateStep(index, { done: !step.done })} aria-label={step.done ? "Mark incomplete" : "Mark complete"}>{step.done && <CheckCircle2 size={18}/>}</button><div className="planner-step-fields"><input value={step.title} onChange={(e) => updateStep(index, { title: e.target.value })} aria-label="Task title"/><div><span>{step.stage}</span><label>Days <input type="number" min="1" max="365" value={step.days} onChange={(e) => updateStep(index, { days: Math.max(1, Number(e.target.value) || 1) })}/></label></div></div><button className="icon-button danger-button" onClick={() => removeStep(index)} aria-label="Remove task"><Trash2 size={15}/></button></div>)}</div>
        <div className="planner-actions"><button className="primary-button" onClick={savePlan} disabled={busy || !loadedPlan}><Save size={16}/>{busy ? "Saving…" : "Save planner"}</button><button className="secondary-button" onClick={() => { setPlan(DEFAULT_STEPS.map((step) => ({ ...step }))); setNotice("Default roadmap restored. Save to keep this version."); }}><RefreshCw size={15}/> Reset tasks</button></div>
        {notice && <div className="intel-notice">{notice}</div>}
      </section>
      <aside className="panel planner-summary"><div className="intel-icon"><CalendarClock size={19}/></div><h2>Plan summary</h2><div className="summary-metric"><span>Total tasks</span><strong>{plan.length}</strong></div><div className="summary-metric"><span>Estimated task-days</span><strong>{plan.reduce((sum, step) => sum + (Number(step.days) || 0), 0)}</strong></div><div className="summary-metric"><span>Remaining tasks</span><strong>{plan.length - completeCount}</strong></div><div className="summary-metric"><span>Target date</span><strong>{targetDate || "Not set"}</strong></div><div className="intel-note"><strong>Planning reminder</strong><p>Task-days are rough planning estimates, not a guaranteed calendar duration. Add procurement lead time, access to lab equipment, reviews and contingency.</p></div></aside>
    </div>}
  </div>;
}
