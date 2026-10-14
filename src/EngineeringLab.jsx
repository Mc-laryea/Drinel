import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import {
  Activity, BookOpen, Bot, Check, ChevronRight, Clipboard, Code2, FileSearch,
  FileText, GitCompare, History, LoaderCircle, Mic, MicOff, PackageSearch,
  Play, Save, Search, Send, ShieldCheck, Sparkles, Volume2, Wrench, X
} from "lucide-react";

const MODES = [
  { id: "feasibility", label: "Feasibility", icon: ShieldCheck },
  { id: "research", label: "Web research", icon: Search },
  { id: "suppliers", label: "Suppliers", icon: PackageSearch },
  { id: "documents", label: "PDF & images", icon: FileSearch },
  { id: "editor", label: "Editor", icon: Code2 },
  { id: "calculations", label: "Calculations", icon: Activity },
  { id: "simulation", label: "Simulation", icon: GitCompare },
  { id: "voice", label: "Voice", icon: Volume2 },
  { id: "autopilot", label: "Autopilot", icon: Sparkles },
];

const STARTER_DOC = "# Engineering working document\n\n## Objective\nDescribe the problem and measurable success criteria.\n\n## Design decisions\n- Decision:\n- Reason / evidence:\n- Risks and trade-offs:\n\n## Verification plan\n- Test:\n- Expected result:\n- Measured result:\n";

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parsePairs(value) {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const cells = line.split(/[;,\t]/).map(part => Number(part.trim()));
    return cells.length >= 2 && cells.slice(0, 2).every(Number.isFinite) ? [cells[0], cells[1]] : null;
  }).filter(Boolean);
}

export default function EngineeringLab({ projects = [], userId, userCountry = "", userLocation = "", language = "en" }) {
  const [mode, setMode] = useState("research");
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [question, setQuestion] = useState("");
  const [location, setLocation] = useState(userLocation);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [labLoading, setLabLoading] = useState(true);
  const [result, setResult] = useState("");
  const [citations, setCitations] = useState([]);
  const [notice, setNotice] = useState("");
  const [docText, setDocText] = useState(STARTER_DOC);
  const [versions, setVersions] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState("");
  const [decision, setDecision] = useState("");
  const [savedDecision, setSavedDecision] = useState("");
  const [calcRecords, setCalcRecords] = useState([]);
  const [calcName, setCalcName] = useState("Power from voltage and current");
  const [voltage, setVoltage] = useState("12");
  const [current, setCurrent] = useState("2");
  const [efficiency, setEfficiency] = useState("90");
  const [measured, setMeasured] = useState("0,0\n1,1\n2,2");
  const [predicted, setPredicted] = useState("0,0\n1,0.9\n2,1.8");
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakAnswer, setSpeakAnswer] = useState(false);
  const [feasibilityGoal, setFeasibilityGoal] = useState("");
  const [feasibilityBudget, setFeasibilityBudget] = useState("");
  const [feasibilityWeeks, setFeasibilityWeeks] = useState("6");
  const [feasibilityExperience, setFeasibilityExperience] = useState("beginner");
  const [feasibilityParts, setFeasibilityParts] = useState("mixed");
  const [feasibilityTools, setFeasibilityTools] = useState("partial");
  const [feasibilityType, setFeasibilityType] = useState("prototype");
  const project = projects.find(p => p.id === projectId) || null;
  const storageKey = `drinel-lab-${userId || "guest"}-${projectId || "general"}`;
  const measuredPairs = useMemo(() => parsePairs(measured), [measured]);
  const predictedPairs = useMemo(() => parsePairs(predicted), [predicted]);
  const selectedVersionData = versions.find(v => String(v.id) === selectedVersion) || null;
  const versionDiff = useMemo(() => {
    if (!selectedVersionData) return [];
    const before = String(selectedVersionData.text || "").split("\n");
    const after = docText.split("\n");
    const count = Math.max(before.length, after.length);
    const differences = [];
    for (let i = 0; i < count; i++) if ((before[i] || "") !== (after[i] || "")) differences.push({ line: i + 1, before: before[i] || "∅", after: after[i] || "∅" });
    return differences.slice(0, 30);
  }, [selectedVersionData, docText]);
  const compare = useMemo(() => {
    const map = new Map(predictedPairs.map(([x, y]) => [x, y]));
    const pairs = measuredPairs.filter(([x]) => map.has(x)).map(([x, actual]) => ({ x, actual, predicted: map.get(x), error: map.get(x) - actual }));
    if (!pairs.length) return null;
    const mae = pairs.reduce((sum, p) => sum + Math.abs(p.error), 0) / pairs.length;
    const bias = pairs.reduce((sum, p) => sum + p.error, 0) / pairs.length;
    const nonZero = pairs.filter(p => p.actual !== 0);
    const mape = nonZero.length ? nonZero.reduce((sum, p) => sum + Math.abs(p.error / p.actual) * 100, 0) / nonZero.length : null;
    return { pairs, mae, bias, mape };
  }, [measuredPairs, predictedPairs]);
  const validCalc = Number.isFinite(Number(voltage)) && Number.isFinite(Number(current)) && Number.isFinite(Number(efficiency)) && Number(voltage) >= 0 && Number(current) >= 0 && Number(efficiency) >= 0 && Number(efficiency) <= 100;
  const inputPower = validCalc ? Number(voltage) * Number(current) : null;
  const outputPower = inputPower == null ? null : inputPower * Number(efficiency) / 100;

  useEffect(() => {
    let alive = true;
    setLabLoading(true);
    async function loadSavedLab() {
      let saved = null;
      if (projectId && userId) {
        try {
          const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", projectId).maybeSingle();
          if (!error) saved = data?.workspace_data?.drinelEngineeringLab || null;
        } catch {}
      }
      if (!saved) {
        try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { saved = {}; }
      }
      if (!alive) return;
      setDocText(saved.docText || STARTER_DOC);
      setVersions(Array.isArray(saved.versions) ? saved.versions : []);
      setDecision(saved.decision || "");
      setSavedDecision(saved.decision || "");
      setCalcRecords(Array.isArray(saved.calcRecords) ? saved.calcRecords : []);
      setLabLoading(false);
    }
    loadSavedLab();
    return () => { alive = false; };
  }, [storageKey, projectId, userId]);

  useEffect(() => {
    if (!location && userLocation) setLocation(userLocation);
  }, [userLocation, location]);

  useEffect(() => {
    const w = window;
    setVoiceSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  async function saveLab(next = {}) {
    const state = {
      docText: next.docText ?? docText,
      versions: next.versions ?? versions,
      decision: next.decision ?? decision,
      calcRecords: next.calcRecords ?? calcRecords,
      updatedAt: new Date().toISOString()
    };
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { setNotice("Browser storage is full. Export your work to keep a copy."); return; }
    if (projectId && userId) {
      try {
        const { data, error } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", projectId).maybeSingle();
        if (error) throw error;
        const current = data?.workspace_data || {};
        const { error: saveError } = await supabase.from("project_workspace_data").upsert({
          project_id: projectId, user_id: userId,
          workspace_data: { ...current, drinelEngineeringLab: state },
          updated_at: new Date().toISOString()
        }, { onConflict: "project_id" });
        if (saveError) throw saveError;
        setNotice("Saved to this project and synced to your other signed-in devices.");
        return;
      } catch {
        setNotice("Saved in this browser. Cloud sync failed; check project workspace permissions.");
        return;
      }
    }
    setNotice("Saved on this device. Select a project to sync work across devices.");
  }

  function saveVersion() {
    const version = { id: Date.now(), date: new Date().toISOString(), text: docText, label: docText.split("\n").find(line => line.trim())?.replace(/^#+\s*/, "").slice(0, 70) || "Untitled version" };
    const next = [version, ...versions].slice(0, 20);
    setVersions(next);
    saveLab({ versions: next });
    setSelectedVersion(String(version.id));
  }

  function restoreVersion(id) {
    const found = versions.find(v => String(v.id) === id);
    if (!found) return;
    setDocText(found.text);
    setNotice("Version loaded into the editor. Save a new version after making changes.");
  }

  async function runAssistant() {
    if ((!question.trim() && !(mode === "feasibility" && (feasibilityGoal.trim() || project?.title))) || busy) return;
    setBusy(true); setNotice(""); setResult(""); setCitations([]);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const meta = auth?.user?.user_metadata || {};
      const attachments = [];
      for (const file of files) {
        attachments.push({
          type: file.type === "application/pdf" ? "document" : "image",
          data: await toBase64(file),
          mime_type: file.type || "application/octet-stream"
        });
      }
      const prompts = {
        research: "WEB RESEARCH MODE. Research the engineering question using live web search. Provide concise findings, explain relevance and limitations, and cite sources with direct links. Prefer official standards bodies, manufacturer datasheets, university sources, and peer-reviewed work. Never invent citations.",
        suppliers: `LIVE HARDWARE SHOP SEARCH MODE. Use Google Search/live web search to find real hardware and electronics shops and direct product pages. User country: ${userCountry || meta.country || "not provided"}. User city/area: ${location || meta.location || "not provided"}. User language preference: ${language}. Project budget: ${project?.budget_ghs == null ? "not specified" : "GHS " + project.budget_ghs}. LOCAL-FIRST RULE: Search shops physically based in the user's country first. If the user country is Ghana, prioritize Ghanaian sellers and shops with a Ghana address or Ghana-based operation; search exact component names with Ghana, Accra, Kumasi, and electronics/robotics supplier terms. Do not label a foreign seller as a Ghanaian shop merely because it ships to Ghana. Put Ghana-based sellers in a clearly labelled 'Ghana local options' section. Only after local options, add a separate 'International fallback options' section for foreign sellers, clearly stating shipping to the user's country must be confirmed. If no credible local listing is found, say so plainly rather than filling the list with unrelated international stores. Prefer direct product-detail pages. Match exact part numbers/specifications and check ratings, pinout, interface, dimensions, voltage/current limits and compatibility. For each result report requested component, exact product name, shop, direct URL, displayed price and currency, whether the seller is based in the user's country, published delivery/shipping information, and availability evidence: 'In stock stated by seller', 'Out of stock stated', 'Preorder/backorder stated', or 'Listing found — stock not confirmed'. Only say in stock if the seller explicitly confirms it; a search result or accessible page alone is not stock confirmation. Never invent shop names, addresses, prices, stock status or URLs. Compare at least 3 independent local shops if results allow; otherwise report the real number found. Separate product price from shipping, import duty and tax. Convert to the user's currency only with a sourced current exchange rate and retain original prices. End with a local-first comparison table, recommendation, unverified details, and a copyable BOM sourcing checklist. Respond in the user's selected language when possible.`,
        documents: "TECHNICAL DOCUMENT / IMAGE ANALYSIS MODE. Analyze the attached PDF or engineering image. Extract visible specifications, diagrams, equations and warnings; explain symbols and units; distinguish what is visible from inference; cite page/figure/section when possible. If no file is attached, ask the user to attach one.",
        autopilot: "ENGINEERING AUTOPILOT MODE. Create a practical end-to-end project workflow from problem definition through literature research, feasibility, budget, BOM, design, calculations, implementation, code, testing, data analysis, report, presentation and defense. Tailor to the selected project, budget, location and available resources. Return a sequenced checklist with dependencies, acceptance criteria, risks, and a sensible next action. Do not claim any task was executed or saved unless it actually was.",
        feasibility: "ENGINEERING FEASIBILITY REVIEW MODE. Critically assess this engineering idea before the student spends money. Assess technical plausibility, budget realism, component availability, tool requirements, skills, schedule, uncertainties and safety risks. Separate facts from assumptions; do not invent local prices or claim stock is confirmed without evidence. Return a preliminary verdict (feasible / feasible with changes / not enough information), key assumptions, highest-risk unknowns, likely cost drivers, alternatives for unavailable components, a staged proof-of-concept plan, measurable test acceptance criteria, and the next three actions. Treat the local readiness score as a planning aid, not proof the design works."
      };
      const modePrompt = prompts[mode] || prompts.research;
      const workspace_memory = JSON.stringify({ editor_document: docText.slice(0, 5000), linked_design_decision: decision, simulation_comparison: compare ? { MAE: compare.mae, bias: compare.bias, MAPE_percent: compare.mape, matched_points: compare.pairs.length } : null });
      const { data, error } = await supabase.functions.invoke("drinel-assistant", {
        body: {
          mode: ["research", "suppliers", "autopilot", "documents", "feasibility"].includes(mode) ? "research" : "standard",
          attachments,
          profile: { user_type: meta.user_type, institution: meta.institution, programme: meta.programme, country: userCountry || meta.country, location: location || meta.location, language },
          project: project ? { title: project.title, description: project.description, engineering_domain: project.engineering_domain, project_type: project.project_type, budget_ghs: project.budget_ghs } : null,
          workspace_memory,
          message: "Preferred response language: " + ({en:"English",fr:"French",es:"Spanish",tw:"Twi",ha:"Hausa",pt:"Portuguese",ar:"Arabic"}[language] || "English") + ". Respond in that language where supported.\n\n" + modePrompt + "\n\nUser request: " + (mode === "feasibility" ? [question.trim() || "Assess the idea from the intake below.", "PROJECT IDEA / TARGET: " + (feasibilityGoal.trim() || project?.description || project?.title || "Not specified"), "PROJECT TYPE: " + feasibilityType, "BUDGET: " + (feasibilityBudget.trim() ? "GHS " + feasibilityBudget : project?.budget_ghs != null ? "GHS " + project.budget_ghs + " (selected project budget)" : "Not specified"), "TIME AVAILABLE: " + feasibilityWeeks + " week(s)", "EXPERIENCE LEVEL: " + feasibilityExperience, "COMPONENT ACCESS: " + feasibilityParts, "TOOLS ACCESS: " + feasibilityTools, "SELECTED PROJECT: " + (project ? JSON.stringify({title:project.title,description:project.description,domain:project.engineering_domain,budget_ghs:project.budget_ghs}) : "None linked")].join("\n") : question),
          history: []
        }
      });
      if (error) throw error;
      setResult(data?.answer || "No answer was returned.");
      setCitations(Array.isArray(data?.citations) ? data.citations : []);
      if (speakAnswer && data?.answer && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.answer.slice(0, 5000)));
      }
      setFiles([]);
    } catch (error) {
      let detail = error?.message || "The request failed.";
      try { const response = error?.context; const body = response?.clone ? await response.clone().json() : null; detail = body?.error || body?.message || detail; } catch {}
      setNotice("Drinel could not complete the request: " + detail);
    } finally { setBusy(false); }
  }

  function startVoice() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setNotice("Voice input is not supported by this browser. Try a recent Chrome or Edge version."); return; }
    const recognition = new Recognition();
    recognition.lang = "en-GB";
    recognition.interimResults = false;
    recognition.onresult = event => { setQuestion(current => (current ? current + " " : "") + event.results[0][0].transcript); setListening(false); };
    recognition.onerror = () => { setListening(false); setNotice("Voice input stopped. Check microphone permission and try again."); };
    recognition.onend = () => setListening(false);
    setListening(true);
    try { recognition.start(); } catch { setListening(false); setNotice("The microphone could not start. Check browser permissions."); }
  }

  const aiMode = ["research", "suppliers", "documents", "autopilot", "voice", "feasibility"].includes(mode);
  const activeMeta = MODES.find(item => item.id === mode) || MODES[0];
  const readinessScore = Math.round((feasibilityBudget.trim() && Number(feasibilityBudget) > 0 ? 25 : project?.budget_ghs > 0 ? 25 : 0) + ({ easy: 25, mixed: 15, hard: 5 }[feasibilityParts] || 0) + ({ yes: 20, partial: 12, no: 4 }[feasibilityTools] || 0) + (Number(feasibilityWeeks) >= 6 ? 15 : Number(feasibilityWeeks) >= 3 ? 10 : 5) + ({ beginner: 7, intermediate: 12, advanced: 15 }[feasibilityExperience] || 7));
  const readinessLabel = readinessScore >= 75 ? "Good starting readiness" : readinessScore >= 50 ? "Needs planning" : "Major gaps to resolve";

  if (labLoading) return <section className="engineering-lab"><div className="lab-loading-screen" role="status" aria-live="polite"><div className="lab-loading-orbit"><div>D</div></div><strong>Preparing your Engineering Lab</strong><span>Loading saved drafts and project context…</span><div className="lab-progress-track"><i/></div></div></section>;

  return <section className="engineering-lab">
    <div className="lab-hero">
      <div className="lab-orb"><Bot size={27}/><span/></div>
      <div className="lab-hero-copy"><p className="eyebrow"><Sparkles size={13}/> DRINEL ENGINEERING LAB</p><h1>One workspace. Every engineering stage.</h1><p>Research, design, verify and document — with your project context close at hand.</p></div>
      <div className="lab-project-select"><label htmlFor="lab-project">Project context</label><select id="lab-project" value={projectId} onChange={e => setProjectId(e.target.value)}><option value="">General workspace</option>{projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
    </div>
    <div className="lab-layout">
      <nav className="lab-nav" aria-label="Engineering Lab tools">{MODES.map(item => { const Icon = item.icon; return <button key={item.id} className={mode === item.id ? "lab-nav-item active" : "lab-nav-item"} onClick={() => { setMode(item.id); setResult(""); setNotice(""); }}><Icon size={17}/><span>{item.label}</span><ChevronRight size={14}/></button>; })}</nav>
      <div className="lab-workspace">
        <div className="lab-section-heading"><div className="lab-section-icon"><activeMeta.icon size={19}/></div><div><h2>{activeMeta.label}</h2><p>{mode === "editor" ? "Drafts and version history are stored in this browser." : mode === "calculations" ? "Record a calculation and the design decision it supports." : mode === "simulation" ? "Compare predicted values against measured results." : "Grounded engineering help, with uncertainty made explicit."}</p></div></div>
        {notice && <div className="lab-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={14}/></button></div>}

        {aiMode && <div className="lab-ai-panel">
          {mode === "feasibility" && <div className="lab-feasibility-panel"><div className="lab-feasibility-intro"><div><p className="eyebrow"><ShieldCheck size={13}/> BLUEPRINT V2</p><h3>Can this idea be built?</h3><p>Complete this intake for a first-pass review. The score measures project readiness, not guaranteed technical success.</p></div><div className="lab-readiness-score"><strong>{readinessScore}</strong><span>/ 100</span><small>{readinessLabel}</small></div></div><label className="lab-field">What do you want to build?<textarea rows={3} value={feasibilityGoal} onChange={e => setFeasibilityGoal(e.target.value)} placeholder="Describe the problem, what the system should do, and target performance…"/></label><div className="lab-form-grid"><label className="lab-field">Total budget (GHS)<input type="number" min="0" value={feasibilityBudget} onChange={e => setFeasibilityBudget(e.target.value)} placeholder={project?.budget_ghs != null ? String(project.budget_ghs) : "e.g. 1500"}/></label><label className="lab-field">Time available (weeks)<input type="number" min="1" max="104" value={feasibilityWeeks} onChange={e => setFeasibilityWeeks(e.target.value)}/></label><label className="lab-field">Project format<select value={feasibilityType} onChange={e => setFeasibilityType(e.target.value)}><option value="prototype">Physical prototype</option><option value="simulation">Simulation / software</option><option value="research">Research / analysis</option><option value="hybrid">Hybrid system</option></select></label><label className="lab-field">Your experience<select value={feasibilityExperience} onChange={e => setFeasibilityExperience(e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label className="lab-field">Access to components<select value={feasibilityParts} onChange={e => setFeasibilityParts(e.target.value)}><option value="easy">Most parts are easy to obtain</option><option value="mixed">Some parts may be difficult</option><option value="hard">Key parts are hard to find</option></select></label><label className="lab-field">Access to tools / lab<select value={feasibilityTools} onChange={e => setFeasibilityTools(e.target.value)}><option value="yes">Required tools available</option><option value="partial">Some tools available</option><option value="no">Tools / lab not available</option></select></label></div><div className="lab-readiness-meter"><div><i style={{width: readinessScore + "%"}}/></div><span>Planning estimate from your inputs; component and tool availability are self-reported.</span></div><div className={readinessScore >= 75 ? "lab-readiness-note positive" : "lab-readiness-note"}><strong>{readinessLabel}</strong><span>{readinessScore >= 75 ? "Proceed to detailed technical review and verify costs, ratings and test criteria." : readinessScore >= 50 ? "Resolve sourcing, tooling or budget gaps before committing to expensive components." : "Start with a smaller proof of concept and confirm key parts, tools and costs first."}</span></div></div>}
          {(mode === "suppliers") && <label className="lab-field">Search area / city<input value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Accra, Ghana"/></label>}
          {mode === "documents" && <label className="lab-file-drop"><FileSearch size={22}/><strong>Attach a technical PDF or image</strong><span>PDF, PNG, JPG, WEBP · up to 5 MB per file</span><input type="file" accept=".pdf,application/pdf,image/png,image/jpeg,image/webp" multiple onChange={e => { const selected = Array.from(e.target.files || []); const supported = selected.filter(f => (f.type === "application/pdf" || f.type.startsWith("image/")) && f.size <= 5 * 1024 * 1024); const totalBytes = supported.reduce((sum, file) => sum + file.size, 0); const valid = totalBytes <= 5 * 1024 * 1024 ? supported.slice(0, 3) : []; setFiles(valid); setNotice(valid.length === selected.length ? valid.length + " file(s) ready for analysis." : "Choose up to 3 PDF/image files with a combined size no greater than 5 MB."); }}/></label>}
          {files.length > 0 && <div className="lab-file-list">{files.map(f => <span key={f.name}>{f.name}<button onClick={() => setFiles(current => current.filter(item => item !== f))} aria-label={"Remove " + f.name}><X size={13}/></button></span>)}</div>}
          {mode === "voice" && <div className="voice-controls"><button className={listening ? "secondary-button listening" : "secondary-button"} onClick={startVoice}>{listening ? <MicOff size={16}/> : <Mic size={16}/>} {listening ? "Listening…" : "Speak your question"}</button><label><input type="checkbox" checked={speakAnswer} onChange={e => setSpeakAnswer(e.target.checked)}/> Read Drinel's answer aloud</label><span>{voiceSupported ? "Voice input available in this browser" : "Voice input support varies by browser"}</span></div>}
          <label className="lab-field">{mode === "autopilot" ? "Project goal and constraints" : mode === "documents" ? "What should Drinel look for?" : mode === "suppliers" ? "Parts or products to source" : mode === "voice" ? "Question (you can type or speak)" : mode === "feasibility" ? "Additional constraints or questions" : "Research question"}<textarea rows={4} value={question} onChange={e => setQuestion(e.target.value)} placeholder={mode === "autopilot" ? "Describe your goal, deadline, budget, what you already have, and what is complete…" : mode === "suppliers" ? "List parts, specs, quantities, budget and preferred brands…" : mode === "documents" ? "Summarise this datasheet, explain the schematic, check my calculations…" : "Ask a specific engineering question…"}/></label>
          <div className="lab-ai-actions"><button className="primary-button" onClick={runAssistant} disabled={busy || (mode !== "feasibility" && !question.trim()) || (mode === "feasibility" && !feasibilityGoal.trim() && !question.trim() && !project?.description && !project?.title)}>{busy ? <><LoaderCircle className="spin" size={16}/> Working…</> : <><Sparkles size={16}/> {mode === "autopilot" ? "Build my project roadmap" : mode === "suppliers" ? "Find supplier listings" : mode === "documents" ? "Analyze files" : mode === "feasibility" ? "Evaluate feasibility" : "Research with Drinel"}</>}</button><span>Web search and AI response time depend on your connection and the provider.</span></div>
          {busy && <div className="lab-progress" aria-live="polite"><div className="lab-progress-orb"><Bot size={20}/></div><div><strong>Drinel is working through your request</strong><span>Checking context, preparing analysis and gathering sources…</span><div className="lab-progress-track"><i/></div></div></div>}
          {result && <article className="lab-result"><div className="lab-result-head"><h3><Sparkles size={16}/> Drinel's findings</h3><div className="lab-result-actions"><button className="secondary-button" onClick={() => navigator.clipboard?.writeText(result)}><Clipboard size={14}/> Copy</button><button className="secondary-button" onClick={() => { setDocText(current => current + "\n\n## " + activeMeta.label + "\n\n" + result); setMode("editor"); setNotice("Findings added to the editor draft. Save the draft to sync it with this project."); }}><FileText size={14}/> Add to editor</button></div></div><div className="lab-result-text">{result}</div>{citations.length > 0 && <div className="lab-citations"><strong>Sources returned by search</strong>{citations.map((cite, i) => <a key={cite.url || i} href={cite.url} target="_blank" rel="noreferrer"><ExternalLinkFallback/> {cite.title || cite.url}</a>)}</div>}</article>}
        </div>}

        {mode === "editor" && <div className="lab-editor-panel"><div className="lab-editor-toolbar"><span><FileText size={15}/> Markdown / code / report draft</span><div><button className="secondary-button" onClick={saveVersion}><History size={14}/> Save version</button><button className="secondary-button" onClick={() => { const blob = new Blob([docText], {type:"text/markdown;charset=utf-8"}); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "drinel-working-document.md"; a.click(); URL.revokeObjectURL(url); }}><Clipboard size={14}/> Export</button></div></div><textarea className="lab-editor" spellCheck="false" value={docText} onChange={e => { setDocText(e.target.value); setVersions(current => current.map(v => ({...v, stale: true}))); }} /><div className="lab-editor-footer"><span>Autosave is manual · local to this browser</span><button className="primary-button" onClick={() => saveLab({docText})}><Save size={15}/> Save draft</button></div><div className="lab-version-row"><label>Version history<select value={selectedVersion} onChange={e => setSelectedVersion(e.target.value)}><option value="">Choose a saved version</option>{versions.map(v => <option key={v.id} value={v.id}>{v.label} — {new Date(v.date).toLocaleString()}</option>)}</select></label><button className="secondary-button" disabled={!selectedVersion} onClick={() => restoreVersion(selectedVersion)}>Restore selected</button><span>{versions.length} saved version(s)</span></div>{selectedVersionData && <div className="lab-diff"><strong><GitCompare size={14}/> Change comparison against selected version</strong>{versionDiff.length ? <div className="lab-diff-list">{versionDiff.map(item => <div key={item.line}><span>Line {item.line}</span><del>{item.before}</del><ins>{item.after}</ins></div>)}</div> : <p className="lab-muted">No text differences from this saved version.</p>}</div>}</div>}

        {mode === "calculations" && <div className="lab-calc-panel"><p className="lab-muted">Example: electrical power with a stated efficiency. Verify assumptions and component ratings before using a result in a real design.</p><div className="lab-form-grid"><label className="lab-field">Calculation name<input value={calcName} onChange={e => setCalcName(e.target.value)}/></label><label className="lab-field">Voltage (V)<input type="number" min="0" value={voltage} onChange={e => setVoltage(e.target.value)}/></label><label className="lab-field">Current (A)<input type="number" min="0" value={current} onChange={e => setCurrent(e.target.value)}/></label><label className="lab-field">Efficiency (%)<input type="number" min="0" max="100" value={efficiency} onChange={e => setEfficiency(e.target.value)}/></label></div>{validCalc ? <div className="lab-result-metrics"><div><span>Input power</span><strong>{inputPower.toFixed(3)} W</strong><small>P = V × I = {voltage} × {current}</small></div><div><span>Estimated useful output</span><strong>{outputPower.toFixed(3)} W</strong><small>Pout = Pin × η = {inputPower.toFixed(3)} × {Number(efficiency)/100}</small></div></div> : <p className="lab-warning">Enter valid non-negative values and efficiency from 0 to 100%.</p>}<label className="lab-field">Design decision supported<textarea rows={3} value={decision} onChange={e => setDecision(e.target.value)} placeholder="Which design choice uses this result? E.g. select a converter rated above…"/></label>{decision !== savedDecision && <div className="lab-warning">Design decision changed — review dependent calculations and component selections before relying on previous results.</div>}<div className="lab-ai-actions"><button className="primary-button" disabled={!validCalc} onClick={() => { const revised = decision !== savedDecision ? calcRecords.map(record => ({ ...record, needsReview: true })) : calcRecords; const record = { id: Date.now(), name: calcName, voltage: Number(voltage), current: Number(current), efficiency: Number(efficiency), inputPower, outputPower, decision, needsReview: false, createdAt: new Date().toISOString() }; const nextRecords = [...revised, record].slice(-30); setCalcRecords(nextRecords); saveLab({decision, calcRecords: nextRecords}); setSavedDecision(decision); setNotice("Calculation and design decision saved. Previous linked results were flagged for review if the decision changed."); }}><Save size={15}/> Save calculation link</button><button className="secondary-button" onClick={() => { setMode("autopilot"); setQuestion(`Use this calculation in the design review: ${calcName}; V=${voltage} V; I=${current} A; efficiency=${efficiency}%; input power=${inputPower} W; estimated useful output=${outputPower} W. Linked design decision: ${decision || "not specified"}. Identify downstream design decisions that need review.`); }}><ChevronRight size={15}/> Review dependencies with AI</button></div><div className="lab-saved-calcs"><strong>Saved calculation links</strong>{calcRecords.length ? calcRecords.slice().reverse().map(record => <div key={record.id}><div><span>{record.name}</span><small>{new Date(record.createdAt).toLocaleString()}</small></div><strong>{Number(record.outputPower).toFixed(3)} W output</strong>{(record.needsReview || decision !== savedDecision) && <em>Review required</em>}</div>) : <p className="lab-muted">Save a calculation above to create the first linked record.</p>}</div><p className="lab-muted">Drinel flags saved calculation records when the linked design decision changes. It does not yet automatically trace every dependency elsewhere in the project.</p></div>}

        {mode === "simulation" && <div className="lab-simulation-panel"><p className="lab-muted">Enter X,Y pairs with matching X values. The comparison reports error metrics; it does not prove that the model is physically valid.</p><div className="lab-form-grid two"><label className="lab-field">Measured data (x,y)<textarea rows={7} value={measured} onChange={e => setMeasured(e.target.value)}/></label><label className="lab-field">Predicted / simulated data (x,y)<textarea rows={7} value={predicted} onChange={e => setPredicted(e.target.value)}/></label></div>{compare ? <><div className="lab-result-metrics three"><div><span>Matched points</span><strong>{compare.pairs.length}</strong></div><div><span>Mean absolute error</span><strong>{compare.mae.toFixed(5)}</strong></div><div><span>Mean bias (predicted − measured)</span><strong>{compare.bias.toFixed(5)}</strong></div>{compare.mape != null && <div><span>MAPE (non-zero measured only)</span><strong>{compare.mape.toFixed(2)}%</strong></div>}</div><div className="lab-table-wrap"><table className="lab-table"><thead><tr><th>X</th><th>Measured Y</th><th>Predicted Y</th><th>Error</th></tr></thead><tbody>{compare.pairs.map(p => <tr key={p.x}><td>{p.x}</td><td>{p.actual}</td><td>{p.predicted}</td><td>{p.error.toFixed(5)}</td></tr>)}</tbody></table></div></> : <p className="lab-warning">No matching numeric X values found. Use one X,Y pair per line; commas, semicolons or tabs are accepted.</p>}<p className="lab-muted">Always confirm that the two data sets use identical units, coordinate definitions and operating conditions.</p></div>}
      </div>
    </div>
  </section>;
}

function ExternalLinkFallback() { return <BookOpen size={13}/>; }
