import { useState } from "react";
import ProjectWorkspace from "./ProjectWorkspace";
import {
  Activity, ArrowUpRight, Bot, Box, Calculator, CheckCircle2, ChevronRight,
  CircleHelp, ClipboardList, Code2, FolderKanban, Gauge, GitBranch,
  LayoutDashboard, Library, LineChart, MoreHorizontal, Package, Plus,
  Search, Settings2, ShieldCheck, Sparkles, TestTube2, Wrench, X
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const chartData = [
  { month: "May", active: 28, completed: 12 },
  { month: "Jun", active: 35, completed: 18 },
  { month: "Jul", active: 31, completed: 25 },
  { month: "Aug", active: 48, completed: 32 },
  { month: "Sep", active: 44, completed: 39 },
  { month: "Oct", active: 62, completed: 51 },
];

const projects = [
  { name: "Smart Flood Detection System", type: "IoT / Embedded", progress: 42, status: "In Progress", icon: "💧" },
  { name: "Solar Powered Water Pump", type: "Energy Systems", progress: 68, status: "In Progress", icon: "☀️" },
  { name: "Autonomous Inspection Rover", type: "Robotics", progress: 25, status: "Planning", icon: "🤖" },
  { name: "EV Charging Station Design", type: "Power Systems", progress: 100, status: "Completed", icon: "⚡" },
];

const nav = [
  ["Dashboard", LayoutDashboard],
  ["My Projects", FolderKanban],
  ["AI Assistant", Bot],
  ["Components", Package],
  ["Calculations", Calculator],
  ["Simulations", Activity],
  ["Reports", ClipboardList],
  ["Graphs", LineChart],
  ["Knowledge Base", Library],
];

function App() {
  const [active, setActive] = useState("Dashboard");
  const [showNewProject, setShowNewProject] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">D</div>
          <div>
            <strong>DRINEL</strong>
            <span>From Idea to Build.</span>
          </div>
        </div>

        <div className="sidebar-search"><Search size={16} /><span>Search...</span><kbd>⌘ K</kbd></div>

        <nav className="nav">
          {nav.map(([label, Icon]) => (
            <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); if (label === "My Projects") setSelectedProject("Smart Flood Detection System"); }}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="upgrade-card">
          <Sparkles size={18} />
          <strong>Build smarter with Drinel AI</strong>
          <span>Turn engineering ideas into complete, buildable projects.</span>
          <button>Explore Drinel AI <ArrowUpRight size={14} /></button>
        </div>

        <div className="user-row">
          <div className="avatar">G</div>
          <div><strong>Engineer</strong><span>Student workspace</span></div>
          <MoreHorizontal size={17} />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{active}</strong></div>
          <div className="top-actions">
            <div className="top-search"><Search size={16} /><span>Ask Drinel anything...</span></div>
            <button className="icon-button"><CircleHelp size={18} /></button>
            <button className="icon-button"><Settings2 size={18} /></button>
            <div className="avatar small">G</div>
          </div>
        </header>

        <div className="content">
          {selectedProject ? <ProjectWorkspace onBack={() => setSelectedProject(null)} /> : <>
          <section className="hero">
            <div>
              <p className="eyebrow"><Sparkles size={14} /> ENGINEERING WORKSPACE</p>
              <h1>Good morning, Engineer <span>👋</span></h1>
              <p>Everything you need to move an engineering idea from concept to build.</p>
            </div>
            <button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={18} /> New Project</button>
          </section>

          <section className="stat-grid">
            <Stat icon={FolderKanban} label="Total Projects" value="4" note="+1 this week" />
            <Stat icon={Activity} label="In Progress" value="2" note="+50% activity" />
            <Stat icon={CheckCircle2} label="Completed" value="1" note="+25% this month" />
            <Stat icon={ClipboardList} label="Technical Reports" value="3" note="+2 this week" />
          </section>

          <section className="dashboard-grid">
            <div className="panel chart-panel">
              <PanelHeading title="Project Progress" action="Last 6 months" />
              <div className="legend"><span><i className="dot primary" /> Active</span><span><i className="dot cyan" /> Completed</span></div>
              <div className="chart"><ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="activeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6475ff" stopOpacity=".35"/><stop offset="100%" stopColor="#6475ff" stopOpacity="0"/></linearGradient>
                    <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#23d9cf" stopOpacity=".2"/><stop offset="100%" stopColor="#23d9cf" stopOpacity="0"/></linearGradient>
                  </defs>
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:"#72809c", fontSize:11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill:"#72809c", fontSize:11 }} />
                  <Tooltip contentStyle={{ background:"#0c1628", border:"1px solid #203252", borderRadius:12 }} />
                  <Area type="monotone" dataKey="active" stroke="#6475ff" fill="url(#activeFill)" strokeWidth={2} />
                  <Area type="monotone" dataKey="completed" stroke="#23d9cf" fill="url(#completedFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer></div>
            </div>

            <div className="panel projects-panel">
              <PanelHeading title="Recent Projects" action="View all" />
              <div className="project-list">
                {projects.map((p) => <ProjectRow key={p.name} {...p} onOpen={() => setSelectedProject(p.name)} />)}
              </div>
            </div>
          </section>

          <section className="workspace-banner">
            <div className="banner-icon"><Box size={28} /></div>
            <div className="banner-copy">
              <strong>Have an engineering idea?</strong>
              <span>Tell Drinel what you want to build and get a complete project blueprint.</span>
            </div>
            <button className="secondary-button" onClick={() => setShowNewProject(true)}>Start a new project <ChevronRight size={15} /></button>
          </section>

          <section className="bottom-grid">
            <div className="panel workflow-panel">
              <PanelHeading title="Your engineering workflow" action="How it works" />
              <div className="workflow">
                {[
                  [Sparkles, "Idea", "Describe the problem"],
                  [ShieldCheck, "Feasibility", "Check before spending"],
                  [Wrench, "Design", "Plan the solution"],
                  [TestTube2, "Build & Test", "Validate the prototype"],
                  [LineChart, "Analyze", "Turn data into evidence"],
                  [ClipboardList, "Document", "Report & defend"],
                ].map(([Icon, title, text], i) => (
                  <div className="workflow-step" key={title}>
                    <div className="step-icon"><Icon size={17} /></div>
                    <div><strong>{title}</strong><span>{text}</span></div>
                    {i < 5 && <ChevronRight className="step-arrow" size={15} />}
                  </div>
                ))}
              </div>
            </div>

            <div className="ai-card">
              <div className="ai-orb"><Bot size={25} /></div>
              <p className="eyebrow">DRINEL AI</p>
              <h2>Your project has a question.</h2>
              <p>Ask about calculations, components, code, design decisions, testing or your next step.</p>
              <button className="primary-button full"><Bot size={17} /> Open AI Assistant</button>
            </div>
          </section>
          </>}
        </div>
      </main>

      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} />}
    </div>
  );
}

function Stat({ icon: Icon, label, value, note }) {
  return <div className="stat-card"><div className="stat-icon"><Icon size={18} /></div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>;
}
function PanelHeading({ title, action }) {
  return <div className="panel-heading"><h2>{title}</h2><button>{action}<ChevronRight size={14} /></button></div>;
}
function ProjectRow({ name, type, progress, status, icon, onOpen }) {
  return <button className="project-row project-row-button" onClick={onOpen}><div className="project-icon">{icon}</div><div className="project-meta"><strong>{name}</strong><span>{type}</span><div className="progress-track"><i style={{width: progress+"%"}} /></div></div><div className="project-status"><span>{status}</span><strong>{progress}%</strong></div></button>;
}
function NewProjectModal({ onClose }) {
  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
    <div className="modal-head"><div><p className="eyebrow"><Sparkles size={14}/> NEW PROJECT</p><h2>What do you want to build?</h2></div><button className="icon-button" onClick={onClose}><X size={18}/></button></div>
    <p className="modal-copy">Describe a problem, outcome or rough idea. Drinel will turn it into a structured engineering project.</p>
    <textarea autoFocus placeholder="e.g. I want to build a system that detects flooding in gutters and sends an alert to my phone..." />
    <div className="modal-footer"><span><Code2 size={15}/> Your project workspace will be created automatically.</span><button className="primary-button" onClick={onClose}>Generate Blueprint <ArrowUpRight size={15}/></button></div>
  </div></div>;
}

export default App;