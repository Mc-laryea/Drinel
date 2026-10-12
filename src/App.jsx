import { useEffect, useState } from "react";
import ProjectWorkspace from "./ProjectWorkspace";
import DrinelIntelligence from "./DrinelIntelligence";
import { supabase } from "./lib/supabase";
import {
  Activity, ArrowUpRight, Bot, Box, Calculator, CalendarClock, CheckCircle2, ChevronRight,
  CircleHelp, ClipboardList, Code2, FolderKanban, LayoutDashboard, Library,
  LineChart, MoreHorizontal, Package, Plus, Search, Settings2, ShieldCheck,
  Sparkles, TestTube2, Wrench, X, LogOut
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const chartData = [
  { month: "May", active: 28, completed: 12 }, { month: "Jun", active: 35, completed: 18 },
  { month: "Jul", active: 31, completed: 25 }, { month: "Aug", active: 48, completed: 32 },
  { month: "Sep", active: 44, completed: 39 }, { month: "Oct", active: 62, completed: 51 },
];

const nav = [
  ["Dashboard", LayoutDashboard], ["My Projects", FolderKanban], ["AI Assistant", Bot],
  ["Components", Package], ["Calculations", Calculator], ["Simulations", Activity],
  ["Reports", ClipboardList], ["Graphs", LineChart], ["Knowledge Base", Library], ["Project Planner", CalendarClock],
];

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [active, setActive] = useState("Dashboard");
  const [showNewProject, setShowNewProject] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadProjects();
    else setProjects([]);
  }, [session?.user?.id]);

  async function loadProjects() {
    setError("");
    const { data, error: fetchError } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    if (fetchError) setError(fetchError.message);
    else setProjects(data || []);
  }

  async function createProject(form) {
    const { data, error: insertError } = await supabase.from("projects").insert({
      user_id: session.user.id,
      title: form.title,
      description: form.description,
      engineering_domain: form.domain || null,
      project_type: form.type || "student",
      budget_ghs: form.budget === "" || form.budget == null ? null : Number(form.budget),
      status: "idea",
      progress: 0,
    }).select().single();

    if (insertError) throw insertError;
    setProjects((current) => [data, ...current]);
    setShowNewProject(false);
    setSelectedProject(data);
    setActive("My Projects");
  }

  if (loading) return <div className="loading-screen"><div className="brand-mark">D</div><strong>Loading Drinel...</strong></div>;
  if (!session) return <AuthScreen />;

  const inProgress = projects.filter((p) => !["completed", "paused"].includes(p.status)).length;
  const completed = projects.filter((p) => p.status === "completed").length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">D</div><div><strong>DRINEL</strong><span>From Idea to Build.</span></div></div>
        <div className="sidebar-search"><Search size={16}/><span>Search...</span><kbd>⌘ K</kbd></div>
        <nav className="nav">{nav.map(([label, Icon]) => (
          <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => {
            setActive(label); if (label === "My Projects") setSelectedProject(null);
          }}><Icon size={18}/><span>{label}</span></button>
        ))}</nav>
        <div className="sidebar-spacer"/>
        <div className="upgrade-card"><Sparkles size={18}/><strong>Build smarter with Drinel AI</strong><span>Turn engineering ideas into complete, buildable projects.</span><button onClick={() => setShowNewProject(true)}>Start a project <ArrowUpRight size={14}/></button></div>
        <div className="user-row"><div className="avatar">G</div><div><strong>{session.user.email?.split("@")[0] || "Engineer"}</strong><span>Student workspace</span></div><button className="icon-button" onClick={() => supabase.auth.signOut()} title="Sign out"><LogOut size={16}/></button></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{active}</strong></div>
          <div className="top-actions"><div className="top-search"><Search size={16}/><span>Ask Drinel anything...</span></div><button className="icon-button"><CircleHelp size={18}/></button><button className="icon-button"><Settings2 size={18}/></button><div className="avatar small">G</div></div>
        </header>
        <div className="content">
          {selectedProject ? <ProjectWorkspace project={selectedProject} onBack={() => setSelectedProject(null)} /> : ["AI Assistant", "Knowledge Base", "Project Planner"].includes(active) ? <DrinelIntelligence mode={active === "AI Assistant" ? "assistant" : active === "Knowledge Base" ? "knowledge" : "planner"} projects={projects} userId={session.user.id} /> : active === "My Projects" ? <section className="my-projects-page"><div className="hero"><div><p className="eyebrow"><FolderKanban size={14}/> YOUR WORKSPACE</p><h1>My Projects</h1><p>Open a project to continue building, testing and documenting it.</p></div><button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={16}/> New project</button></div><div className="my-projects-grid">{projects.map((p) => <button className="panel my-project-card" key={p.id} onClick={() => setSelectedProject(p)}><div className="project-icon">⚙️</div><h2>{p.title}</h2><p>{p.description || "No description yet."}</p><div className="my-project-meta"><span>{p.engineering_domain || "Engineering"}</span><span>{formatStatus(p.status)}</span></div><div className="progress-track"><i style={{width:(p.progress || 0) + "%"}}/></div><strong>{p.progress || 0}% complete <ChevronRight size={14}/></strong></button>)}{!projects.length && <div className="panel my-project-empty"><FolderKanban size={25}/><h2>No projects yet</h2><p>Create your first engineering project to get started.</p><button className="primary-button" onClick={() => setShowNewProject(true)}>Create project</button></div>}</div></section> : <>
            {error && <div className="error-banner">{error}</div>}
            <section className="hero"><div><p className="eyebrow"><Sparkles size={14}/> ENGINEERING WORKSPACE</p><h1>Good morning, Engineer <span>👋</span></h1><p>Everything you need to move an engineering idea from concept to build.</p></div><button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={18}/> New Project</button></section>
            <section className="stat-grid">
              <Stat icon={FolderKanban} label="Total Projects" value={projects.length} note="Your workspace"/>
              <Stat icon={Activity} label="In Progress" value={inProgress} note="Active projects"/>
              <Stat icon={CheckCircle2} label="Completed" value={completed} note="Finished projects"/>
              <Stat icon={ClipboardList} label="Technical Reports" value="—" note="Coming next"/>
            </section>
            <section className="dashboard-grid">
              <div className="panel chart-panel"><PanelHeading title="Project Progress" action="Last 6 months"/><div className="legend"><span><i className="dot primary"/> Active</span><span><i className="dot cyan"/> Completed</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="activeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6475ff" stopOpacity=".35"/><stop offset="100%" stopColor="#6475ff" stopOpacity="0"/></linearGradient><linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#23d9cf" stopOpacity=".2"/><stop offset="100%" stopColor="#23d9cf" stopOpacity="0"/></linearGradient></defs><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#72809c",fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#72809c",fontSize:11}}/><Tooltip contentStyle={{background:"#0c1628",border:"1px solid #203252",borderRadius:12}}/><Area type="monotone" dataKey="active" stroke="#6475ff" fill="url(#activeFill)" strokeWidth={2}/><Area type="monotone" dataKey="completed" stroke="#23d9cf" fill="url(#completedFill)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></div>
              <div className="panel projects-panel"><PanelHeading title="Recent Projects" action="View all"/><div className="project-list">{projects.length ? projects.slice(0,5).map((p) => <ProjectRow key={p.id} name={p.title} type={p.engineering_domain || "Engineering project"} progress={p.progress || 0} status={formatStatus(p.status)} icon="⚙️" onOpen={() => setSelectedProject(p)}/>) : <EmptyProjects onCreate={() => setShowNewProject(true)}/>}</div></div>
            </section>
            <section className="workspace-banner"><div className="banner-icon"><Box size={28}/></div><div className="banner-copy"><strong>Have an engineering idea?</strong><span>Tell Drinel what you want to build and get a complete project blueprint.</span></div><button className="secondary-button" onClick={() => setShowNewProject(true)}>Start a new project <ChevronRight size={15}/></button></section>
            <section className="bottom-grid"><div className="panel workflow-panel"><PanelHeading title="Your engineering workflow" action="How it works"/><div className="workflow">{[[Sparkles,"Idea","Describe the problem"],[ShieldCheck,"Feasibility","Check before spending"],[Wrench,"Design","Plan the solution"],[TestTube2,"Build & Test","Validate the prototype"],[LineChart,"Analyze","Turn data into evidence"],[ClipboardList,"Document","Report & defend"]].map(([Icon,title,text],i)=><div className="workflow-step" key={title}><div className="step-icon"><Icon size={17}/></div><div><strong>{title}</strong><span>{text}</span></div>{i<5&&<ChevronRight className="step-arrow" size={15}/>}</div>)}</div></div><div className="ai-card"><div className="ai-orb"><Bot size={25}/></div><p className="eyebrow">DRINEL AI</p><h2>Your project has a question.</h2><p>Ask about calculations, components, code, design decisions, testing or your next step.</p><button className="primary-button full" onClick={() => setActive("AI Assistant")}><Bot size={17}/> Open AI Assistant</button></div></section>
          </>}
        </div>
      </main>
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onCreate={createProject}/>}
    </div>
  );
}

function AuthScreen() {
  const [mode,setMode]=useState("signin"); const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  async function submit(e){e.preventDefault();setBusy(true);setMessage("");const result=mode==="signin"?await supabase.auth.signInWithPassword({email,password}):await supabase.auth.signUp({email,password});setBusy(false);if(result.error)setMessage(result.error.message);else setMessage(mode==="signin"?"Welcome back to Drinel.":"Account created. If email confirmation is enabled, check your inbox before signing in.");}
  return <div className="auth-screen"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark">D</div><div><strong>DRINEL</strong><span>From Idea to Build.</span></div></div><p className="eyebrow">ENGINEERING WORKSPACE</p><h1>{mode==="signin"?"Welcome back":"Create your Drinel account"}</h1><p>{mode==="signin"?"Continue building your engineering projects.":"Start turning engineering ideas into buildable projects."}</p><form onSubmit={submit}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters"/></label>{message&&<div className="auth-message">{message}</div>}<button className="primary-button full" disabled={busy}>{busy?"Please wait...":mode==="signin"?"Sign in":"Create account"}</button></form><button className="auth-switch" onClick={()=>{setMode(mode==="signin"?"signup":"signin");setMessage("");}}>{mode==="signin"?"Need an account? Create one":"Already have an account? Sign in"}</button></div></div>;
}

function Stat({icon:Icon,label,value,note}){return <div className="stat-card"><div className="stat-icon"><Icon size={18}/></div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>}
function PanelHeading({title,action}){return <div className="panel-heading"><h2>{title}</h2><button>{action}<ChevronRight size={14}/></button></div>}
function ProjectRow({name,type,progress,status,icon,onOpen}){return <button className="project-row project-row-button" onClick={onOpen}><div className="project-icon">{icon}</div><div className="project-meta"><strong>{name}</strong><span>{type}</span><div className="progress-track"><i style={{width:progress+"%"}}/></div></div><div className="project-status"><span>{status}</span><strong>{progress}%</strong></div></button>}
function EmptyProjects({onCreate}){return <div className="empty-projects"><strong>No projects yet</strong><span>Create your first engineering project.</span><button className="secondary-button" onClick={onCreate}><Plus size={15}/> New Project</button></div>}
function formatStatus(s){return s?s.replace("_"," ").replace(/\b\w/g,c=>c.toUpperCase()):"Idea"}
function NewProjectModal({ onClose, onCreate }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState("");
  const [budget, setBudget] = useState("");
  const [type, setType] = useState("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    if (budget !== "" && (!Number.isFinite(Number(budget)) || Number(budget) < 0)) {
      setError("Enter a valid non-negative budget in Ghana cedis.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        domain,
        type,
        budget: budget === "" ? null : Number(budget),
      });
    } catch (err) {
      setError(err.message || "The project could not be created.");
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <p className="eyebrow"><Sparkles size={14}/> NEW PROJECT</p>
            <h2>What do you want to build?</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close project form"><X size={18}/></button>
        </div>
        <p className="modal-copy">Start with the problem or outcome. Your project will become a persistent engineering workspace.</p>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project title" required />
        <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Engineering domain (e.g. IoT, Mechanical, Power)" />
        <label className="budget-field">
          <span>Maximum project budget (GHS, optional)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="e.g. 1500.00"
          />
          <small>Use your available budget. Drinel will not assume component prices have been verified.</small>
        </label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="student">Student project</option>
          <option value="prototype">Prototype</option>
          <option value="research">Research</option>
          <option value="professional">Professional</option>
        </select>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} autoFocus placeholder="Describe the problem, outcome or rough idea..." required />
        {error && <div className="auth-message">{error}</div>}
        <div className="modal-footer">
          <span><Code2 size={15}/> Drinel will build the workspace around this project.</span>
          <button className="primary-button" disabled={busy}>{busy ? "Creating..." : "Create Project"} <ArrowUpRight size={15}/></button>
        </div>
      </form>
    </div>
  );
}

export default App;