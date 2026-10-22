import { useEffect, useState } from "react";
import ProjectWorkspace from "./ProjectWorkspace";
import EngineeringLab from "./EngineeringLab";
import DrinelIntelligence from "./DrinelIntelligence";
import { supabase } from "./lib/supabase";
import {
  Activity, ArrowUpRight, Bot, Box, Calculator, CalendarClock, CheckCircle2, ChevronRight,
  CircleHelp, ClipboardList, Code2, FolderKanban, LayoutDashboard, Library,
  LineChart, MoreHorizontal, Package, Plus, ShieldCheck,
  Sparkles, TestTube2, Wrench, X, LogOut, ArrowLeft, Menu,
  House, MessageCircle, Bell, UserRound, Settings, CreditCard, SlidersHorizontal, Languages, MessageSquareText
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function buildProjectChartData(projects) {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const month = monthDate.toLocaleDateString("en", { month: "short" });
    const monthProjects = projects.filter((project) => {
      if (!project.created_at) return false;
      const created = new Date(project.created_at);
      return created.getFullYear() === monthDate.getFullYear() && created.getMonth() === monthDate.getMonth();
    });
    return {
      month,
      active: monthProjects.filter((project) => !["completed", "paused"].includes(project.status)).length,
      completed: monthProjects.filter((project) => project.status === "completed").length,
    };
  });
}

const nav = [
  ["Dashboard", LayoutDashboard], ["My Projects", FolderKanban], ["AI Assistant", Bot],
  ["Engineering Lab", Sparkles], ["Knowledge Base", Library], ["Project Planner", CalendarClock],
];
const COUNTRIES = ["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica","Côte d’Ivoire","Croatia","Cuba","Cyprus","Czechia","Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Türkiye","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe","Other"];
const UI_LABELS = {
  en: { "Dashboard":"Dashboard", "My Projects":"My Projects", "AI Assistant":"AI Assistant", "Engineering Lab":"Engineering Lab", "Knowledge Base":"Knowledge Base", "Project Planner":"Project Planner", "Settings":"Settings", "Preferred language":"Preferred language", "Country":"Country", "Ghana local options":"Ghana local options" },
  fr: { "Dashboard":"Tableau de bord", "My Projects":"Mes projets", "AI Assistant":"Assistant IA", "Engineering Lab":"Laboratoire d’ingénierie", "Knowledge Base":"Base de connaissances", "Project Planner":"Planificateur de projet", "Settings":"Paramètres", "Preferred language":"Langue préférée", "Country":"Pays", "Ghana local options":"Options locales au Ghana" },
  es: { "Dashboard":"Panel", "My Projects":"Mis proyectos", "AI Assistant":"Asistente de IA", "Engineering Lab":"Laboratorio de ingeniería", "Knowledge Base":"Base de conocimientos", "Project Planner":"Planificador de proyectos", "Settings":"Configuración", "Preferred language":"Idioma preferido", "Country":"País", "Ghana local options":"Opciones locales de Ghana" },
  tw: { "Dashboard":"Ɛho nhyehyɛe", "My Projects":"Me Nnwuma", "AI Assistant":"AI Boafo", "Engineering Lab":"Mfiridwuma Lab", "Knowledge Base":"Nimdeɛ Kora", "Project Planner":"Dwumadi Nhyehyɛe", "Settings":"Nhyehyɛe", "Preferred language":"Kasa a wopɛ", "Country":"Ɔman", "Ghana local options":"Ghana mu nneɛma" },
};

function App() {
  const [session, setSession] = useState(null);
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [active, setActive] = useState("Dashboard");
  const [showNewProject, setShowNewProject] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [error, setError] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem("drinel-language") || "en");
  const [languageNotice, setLanguageNotice] = useState("");
  const [speechVoices, setSpeechVoices] = useState([]);
  const [speechVoice, setSpeechVoice] = useState(() => localStorage.getItem("drinel-speech-voice") || "");
  const [speechRate, setSpeechRate] = useState(() => Number(localStorage.getItem("drinel-speech-rate") || 1));
  useEffect(() => {
    const markOnline = () => setIsOffline(false);
    const markOffline = () => setIsOffline(true);
    window.addEventListener("online", markOnline);
    window.addEventListener("offline", markOffline);
    return () => {
      window.removeEventListener("online", markOnline);
      window.removeEventListener("offline", markOffline);
    };
  }, []);

  const userMeta = session?.user?.user_metadata || {};
  const t = (label) => UI_LABELS[language]?.[label] || label;

  useEffect(() => {
    if (session?.user?.user_metadata?.language) {
      const savedLanguage = session.user.user_metadata.language;
      setLanguage(savedLanguage);
      localStorage.setItem("drinel-language", savedLanguage);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    const metadata = session?.user?.user_metadata || {};
    if (metadata.speech_voice) { setSpeechVoice(metadata.speech_voice); localStorage.setItem("drinel-speech-voice", metadata.speech_voice); }
    if (metadata.speech_rate) { setSpeechRate(Number(metadata.speech_rate)); localStorage.setItem("drinel-speech-rate", String(metadata.speech_rate)); }
  }, [session?.user?.id]);

  async function changeSpeechVoice(nextVoice) {
    setSpeechVoice(nextVoice);
    localStorage.setItem("drinel-speech-voice", nextVoice);
    if (session?.user) await supabase.auth.updateUser({ data: { speech_voice: nextVoice } });
  }

  async function changeSpeechRate(nextRate) {
    const rate = Number(nextRate);
    setSpeechRate(rate);
    localStorage.setItem("drinel-speech-rate", String(rate));
    if (session?.user) await supabase.auth.updateUser({ data: { speech_rate: rate } });
  }

  async function changeLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    localStorage.setItem("drinel-language", nextLanguage);
    setLanguageNotice("Saving preference…");
    if (session?.user) {
      const { error: updateError } = await supabase.auth.updateUser({ data: { language: nextLanguage } });
      setLanguageNotice(updateError ? "Saved on this device; cloud profile update failed." : "Language preference saved.");
    } else {
      setLanguageNotice("Language preference saved on this device.");
    }
  }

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
    setProjectsLoading(true);
    setError("");
    try {
      const { data, error: fetchError } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });
      if (fetchError) setError(fetchError.message);
      else setProjects(data || []);
    } finally { setProjectsLoading(false); }
  }

  function navigateTo(label) {
    setActive(label);
    if (label === "My Projects") setSelectedProject(null);
    setMobileNavOpen(false);
    setPageLoading(true);
    window.setTimeout(() => setPageLoading(false), 320);
  }

  async function createProject(form) {
    const { data, error: insertError } = await supabase.from("projects").insert({
      user_id: session.user.id,
      title: form.title,
      description: form.description,
      engineering_domain: form.domain || null,
      project_type: form.type || "student",
      budget_ghs: form.budget === "" || form.budget == null ? null : Number(form.budget),
      budget_currency: form.currency || "GHS",
      status: "idea",
      progress: 0,
    }).select().single();

    if (insertError) throw insertError;
    setProjects((current) => [data, ...current]);
    setShowNewProject(false);
    setSelectedProject(data);
    setActive("My Projects");
  }

  if (loading) return <div className="loading-screen" role="status" aria-label="Loading"><DrinelLogo animated={true}/></div>;
  if (!session) return <AuthScreen />;

  const inProgress = projects.filter((p) => !["completed", "paused"].includes(p.status)).length;
  const completed = projects.filter((p) => p.status === "completed").length;
  const chartData = buildProjectChartData(projects);
  const averageProgress = projects.length ? Math.round(projects.reduce((sum, project) => sum + (Number(project.progress) || 0), 0) / projects.length) : 0;

  return (
    <div className="app-shell">
      {isOffline && <div className="drinel-offline-overlay" role="alert" aria-live="assertive">
        <div className="drinel-offline-card">
          <div className="drinel-offline-art" aria-hidden="true">
            <span className="offline-eye">×</span><span className="offline-eye">×</span>
            <span className="offline-word">OFFLINE</span>
          </div>
          <h2>You’re offline</h2>
          <p>Drinel can’t reach online services right now. Your current page may remain available, but AI replies and cloud saves need an internet connection.</p>
          <button type="button" className="primary-button" onClick={() => { if (navigator.onLine) setIsOffline(false); else window.location.reload(); }}>Try again</button>
        </div>
      </div>}
      <main className="main">
        <header className="topbar">
          <div className="topbar-leading">
            {(selectedProject || active !== "Dashboard") && <button className="icon-button back-arrow-top" title="Go back" aria-label="Go back" onClick={() => selectedProject ? navigateTo("My Projects") : navigateTo("Dashboard")}><ArrowLeft size={18}/></button>}
            <div className="page-title-capsule"><span className="page-title-glint"/><h1 className="current-page-title">{selectedProject?.title || t(active)}</h1></div>
          </div>
          <div className="top-actions">
            <button className="profile-top-trigger top-profile-button drinel-top-button" onClick={() => { setSelectedProject(null); navigateTo("Profile"); }} aria-label="Open profile and settings"><Avatar user={session.user} size="small"/></button>
          </div>
        </header>
        <div className="content">
          {pageLoading || (projectsLoading && !selectedProject && ["Dashboard", "My Projects"].includes(active)) ? <WorkspaceLoading title={active} /> : selectedProject ? <ProjectWorkspace project={selectedProject} onBack={() => setSelectedProject(null)} /> : active === "Profile" ? <ProfilePage user={session.user} userMeta={userMeta} projects={projects} inProgress={inProgress} completed={completed} language={language} changeLanguage={changeLanguage} languageNotice={languageNotice} speechVoice={speechVoice} speechVoices={speechVoices} changeSpeechVoice={changeSpeechVoice} speechRate={speechRate} changeSpeechRate={changeSpeechRate} navigateTo={navigateTo} onLogout={() => supabase.auth.signOut()} /> : active === "Engineering Lab" ? <EngineeringLab projects={projects} userId={session.user.id} userCountry={userMeta.country || ""} userLocation={userMeta.location || ""} language={language} /> : ["AI Assistant", "Knowledge Base", "Project Planner"].includes(active) ? <DrinelIntelligence mode={active === "AI Assistant" ? "assistant" : active === "Knowledge Base" ? "knowledge" : "planner"} projects={projects} userId={session.user.id} speechVoice={speechVoice} speechRate={speechRate} /> : active === "My Projects" ? <section className="my-projects-page"><div className="hero"><div><p className="eyebrow"><FolderKanban size={14}/> YOUR WORKSPACE</p><h1>My Projects</h1><p>Open a project to continue building, testing and documenting it.</p></div><button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={16}/> New project</button></div><div className="my-projects-grid">{projects.map((p) => <button className="panel my-project-card" key={p.id} onClick={() => setSelectedProject(p)}><div className="project-icon">⚙️</div><h2>{p.title}</h2><p>{p.description || "No description yet."}</p><div className="my-project-meta"><span>{p.engineering_domain || "Engineering"}</span><span>{formatStatus(p.status)}</span></div><div className="progress-track"><i style={{width:(p.progress || 0) + "%"}}/></div><strong>{p.progress || 0}% complete <ChevronRight size={14}/></strong></button>)}{!projects.length && <div className="panel my-project-empty"><FolderKanban size={25}/><h2>No projects yet</h2><p>Create your first engineering project to get started.</p><button className="primary-button" onClick={() => setShowNewProject(true)}>Create project</button></div>}</div></section> : <>
            {error && <div className="error-banner">{error}</div>}
            <section className="hero"><div><p className="eyebrow"><Sparkles size={14}/> ENGINEERING WORKSPACE</p><h1>Good morning, {userMeta.full_name || userMeta.username || "Engineer"} <span>👋</span></h1><p>Everything you need to move an engineering idea from concept to build.</p></div><button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={18}/> New Project</button></section>
            <section className="stat-grid">
              <Stat icon={FolderKanban} label="Total Projects" value={projects.length} note="Your workspace"/>
              <Stat icon={Activity} label="In Progress" value={inProgress} note="Active projects"/>
              <Stat icon={CheckCircle2} label="Completed" value={completed} note="Finished projects"/>
              <Stat icon={LineChart} label="Average Progress" value={averageProgress + "%"} note="Across your projects"/>
            </section>
            <section className="dashboard-grid">
              <div className="panel chart-panel"><PanelHeading title="Project Progress" action="Last 6 months"/><div className="legend"><span><i className="dot primary"/> Active</span><span><i className="dot cyan"/> Completed</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#72809c",fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#72809c",fontSize:11}}/><Tooltip contentStyle={{background:"#ffffff",color:"#172238",border:"1px solid #dce2eb",borderRadius:12}}/><Area type="monotone" dataKey="active" stroke="#0c1c36" fill="#e6eefb" strokeWidth={2}/><Area type="monotone" dataKey="completed" stroke="#8b5cf6" fill="#f0eaff" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></div>
              <div className="panel projects-panel"><PanelHeading title="Recent Projects" action="View all"/><div className="project-list">{projects.length ? projects.slice(0,5).map((p) => <ProjectRow key={p.id} name={p.title} type={p.engineering_domain || "Engineering project"} progress={p.progress || 0} status={formatStatus(p.status)} icon="⚙️" onOpen={() => setSelectedProject(p)}/>) : <EmptyProjects onCreate={() => setShowNewProject(true)}/>}</div></div>
            </section>
            <section className="workspace-banner"><div className="banner-icon"><Box size={28}/></div><div className="banner-copy"><strong>Have an engineering idea?</strong><span>Tell Drinel what you want to build and get a complete project blueprint.</span></div><button className="secondary-button" onClick={() => setShowNewProject(true)}>Start a new project <ChevronRight size={15}/></button></section>
            <section className="bottom-grid"><div className="panel workflow-panel"><PanelHeading title="Your engineering workflow" action="How it works"/><div className="workflow">{[[Sparkles,"Idea","Describe the problem"],[ShieldCheck,"Feasibility","Check before spending"],[Wrench,"Design","Plan the solution"],[TestTube2,"Build & Test","Validate the prototype"],[LineChart,"Analyze","Turn data into evidence"],[ClipboardList,"Document","Report & defend"]].map(([Icon,title,text],i)=><div className="workflow-step" key={title}><div className="step-icon"><Icon size={17}/></div><div><strong>{title}</strong><span>{text}</span></div>{i<5&&<ChevronRight className="step-arrow" size={15}/>}</div>)}</div></div><div className="ai-card"><div className="ai-orb"><Bot size={25}/></div><p className="eyebrow">DRINEL AI</p><h2>Your project has a question.</h2><p>Ask about calculations, components, code, design decisions, testing or your next step.</p><button className="primary-button full" onClick={() => setActive("AI Assistant")}><Bot size={17}/> Open AI Assistant</button></div></section>
          </>}
        </div>
      </main>
      {active !== "AI Assistant" && <nav className="bottom-tab-bar" aria-label="Main navigation">
        <button className={active === "Dashboard" && !selectedProject ? "bottom-tab active" : "bottom-tab"} onClick={() => { setSelectedProject(null); navigateTo("Dashboard"); }} aria-label="Home" title="Home"><House size={21}/><span>Home</span></button>
        <button className={active === "AI Assistant" ? "bottom-tab active" : "bottom-tab"} onClick={() => { setSelectedProject(null); navigateTo("AI Assistant"); }} aria-label="AI Assistant" title="AI Assistant"><MessageCircle size={21}/><span>Assistant</span></button>
        <button className="bottom-tab bottom-tab-create" onClick={() => setShowNewProject(true)} aria-label="Create new project" title="Create new project"><Plus size={27}/></button>
        <button className={active === "My Projects" ? "bottom-tab active" : "bottom-tab"} onClick={() => { setSelectedProject(null); navigateTo("My Projects"); }} aria-label="My Projects" title="My Projects"><FolderKanban size={21}/><span>Projects</span></button>
        <button className={active === "Profile" ? "bottom-tab bottom-tab-profile active" : "bottom-tab bottom-tab-profile"} onClick={() => { setSelectedProject(null); navigateTo("Profile"); }} aria-label="Profile and settings" title="Profile and settings"><Avatar user={session.user} size="small"/><span>Profile</span></button>
      </nav>}
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onCreate={createProject} country={userMeta.country || "Ghana"}/>}
    </div>
  );
}


function ProfilePage({ user, userMeta, projects, inProgress, completed, language, changeLanguage, languageNotice, speechVoice, speechVoices, changeSpeechVoice, speechRate, changeSpeechRate, navigateTo, onLogout }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const displayName = userMeta.full_name || userMeta.username || "Engineer";
  return <section className="profile-page">
    <div className="profile-page-header"><div><p className="eyebrow"><UserRound size={14}/> YOUR ACCOUNT</p><h1>Profile</h1><p>Manage your account and Drinel preferences.</p></div><button className="profile-search-button" onClick={() => document.querySelector(".profile-settings-card select")?.focus()} aria-label="Jump to preferences"><SlidersHorizontal size={18}/></button></div>
    <div className="profile-identity-card">
      <Avatar user={user} size="large"/>
      <div className="profile-identity-copy"><strong>{displayName}</strong><span>{user.email}</span><small>{userMeta.username ? "@"+userMeta.username : "Drinel member"}</small></div>
      <ChevronRight size={19}/>
    </div>
    <div className="profile-workspace-banner">
      <div className="profile-banner-icon"><Sparkles size={25}/></div><div className="profile-banner-copy"><strong>Your engineering workspace</strong><span>Keep your projects, calculations and AI tools in one place.</span></div><button onClick={() => navigateTo("My Projects")}>Open <ChevronRight size={15}/></button>
    </div>
    <div className="profile-stats-card">
      <div><span>Total projects</span><strong>{projects.length}</strong></div><div><span>In progress</span><strong>{inProgress}</strong></div><div><span>Completed</span><strong>{completed}</strong></div>
    </div>
    <section className="profile-section-card profile-settings-card"><h2><Settings size={18}/> Settings</h2>
      <label className="profile-setting-row"><span><Languages size={18}/><span><strong>Preferred language</strong><small>Language used in supported parts of Drinel</small></span></span><select value={language} onChange={(e) => changeLanguage(e.target.value)}><option value="en">English</option><option value="fr">Français</option><option value="es">Español</option><option value="tw">Twi (Akan)</option><option value="ha">Hausa</option><option value="pt">Português</option><option value="ar">العربية</option></select></label>
      {languageNotice && <small className="profile-setting-notice" role="status">{languageNotice}</small>}
      <label className="profile-setting-row"><span><span className="profile-setting-icon"><MessageSquareText size={18}/></span><span><strong>AI speech voice</strong><small>Voice depends on your device and browser</small></span></span><select value={speechVoice} onChange={(e) => changeSpeechVoice(e.target.value)}><option value="">System default</option>{speechVoices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}</select></label>
      <label className="profile-setting-row"><span><span className="profile-setting-icon"><SlidersHorizontal size={18}/></span><span><strong>AI speech speed</strong><small>Adjust spoken responses</small></span></span><select value={speechRate} onChange={(e) => changeSpeechRate(e.target.value)}><option value="0.8">Slow</option><option value="1">Normal</option><option value="1.15">Fast</option><option value="1.3">Very fast</option></select></label>
    </section>
    <section className="profile-section-card"><h2><FolderKanban size={18}/> Workspace</h2>
      <button className="profile-action-row" onClick={() => navigateTo("My Projects")}><span><FolderKanban size={18}/><strong>My Projects</strong></span><ChevronRight size={18}/></button>
      <button className="profile-action-row" onClick={() => navigateTo("Engineering Lab")}><span><Sparkles size={18}/><strong>Engineering Lab</strong></span><ChevronRight size={18}/></button>
      <button className="profile-action-row" onClick={() => navigateTo("Knowledge Base")}><span><Library size={18}/><strong>Knowledge Base</strong></span><ChevronRight size={18}/></button>
      <button className="profile-action-row" onClick={() => navigateTo("Project Planner")}><span><CalendarClock size={18}/><strong>Project Planner</strong></span><ChevronRight size={18}/></button>
    </section>
    <section className="profile-section-card"><h2><CircleHelp size={18}/> Help & support</h2>
      <button className="profile-action-row" onClick={() => setHelpOpen(v => !v)} aria-expanded={helpOpen}><span><CircleHelp size={18}/><strong>Help & support</strong></span><ChevronRight size={18}/></button>
      {helpOpen && <div className="profile-help-content"><p>Start in My Projects to create and manage your engineering work. Use AI Assistant for project questions or Engineering Lab for calculations and analysis.</p><p>If something is not working, refresh Drinel and check your internet connection before trying again.</p></div>}
      <button className="profile-action-row" onClick={() => navigateTo("AI Assistant")}><span><MessageCircle size={18}/><strong>Ask Drinel AI</strong></span><ChevronRight size={18}/></button>
    </section>
    <button className="profile-logout-button" onClick={onLogout}><LogOut size={18}/> Log out</button>
    <p className="profile-page-footnote">Drinel · Build, learn and solve.</p>
  </section>;
}

function WorkspaceLoading() {
  return <div className="workspace-loading" role="status" aria-label="Loading"><div className="loading-visual"><div className="loading-ring"/><div className="loading-mark"><DrinelLogo animated={true}/></div></div></div>;
}

function Avatar({ user, size = "regular" }) {
  const meta = user?.user_metadata || {};
  const label = meta.full_name || meta.username || user?.email || "Engineer";
  return <div className={`avatar ${size === "small" ? "small" : ""} ${size === "large" ? "large" : ""}`}>{meta.avatar_url ? <img src={meta.avatar_url} alt="" /> : label.trim().charAt(0).toUpperCase()}</div>;
}

function resizeAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    if (!file.type.startsWith("image/")) return reject(new Error("Choose an image file."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("That image could not be opened."));
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 256 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function DrinelLogo({ animated = false }) {
  return <svg className={animated ? "drinel-symbol drinel-symbol-animated" : "drinel-symbol"} viewBox="0 0 120 120" role="img" aria-label="Drinel logo">
    <g className="drinel-logo-mark" fill="currentColor">
      <path d="M57 104C33 104 15 86 15 62S33 20 57 20c11 0 20 3 28 10V2h17v61H85V62c0-16-12-28-28-28S29 46 29 62s12 28 28 28v14Z"/>
      <path d="M58 43c2.6 11.2 6.8 15.4 18 18-11.2 2.6-15.4 6.8-18 18-2.6-11.2-6.8-15.4-18-18 11.2-2.6 15.4-6.8 18-18Z"/>
      <path d="M88 66c2 8.6 5.2 11.8 13.8 13.8C93.2 81.8 90 85 88 93.6 86 85 82.8 81.8 74.2 79.8 82.8 77.8 86 74.6 88 66Z"/>
      <path d="M72 83c3.2 13.8 8.2 18.8 22 22-13.8 3.2-18.8 8.2-22 22-3.2-13.8-8.2-18.8-22-22 13.8-3.2 18.8-8.2 22-22Z" transform="translate(0 -9)"/>
    </g>
  </svg>;
}
function AuthScreen() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState({full_name:"",username:"",date_of_birth:"",user_type:"student",institution:"",programme:"",phone:"",country:"Ghana",location:"",language:"en",email:"",password:""});
  const [avatarFile, setAvatarFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setMessage("Choose a new password for your Drinel account.");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const update = (key, value) => setForm((current) => ({...current, [key]: value}));
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "signup") {
        const avatar_url = avatarFile ? await resizeAvatar(avatarFile) : "";
        const { email, password, ...profile } = form;
        const result = await supabase.auth.signUp({ email, password, options: { data: { ...profile, avatar_url } } });
        if (result.error) throw result.error;
        setMessage("Account created. If email confirmation is enabled, check your inbox before signing in.");
      } else if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(form.email, { redirectTo: window.location.origin });
        if (result.error) throw result.error;
        setMessage("If an account exists for that email, a password reset link is on its way. Check your inbox.");
      } else if (mode === "reset") {
        const result = await supabase.auth.updateUser({ password: form.password });
        if (result.error) throw result.error;
        setMessage("Your password has been updated. You can now sign in.");
        setMode("signin");
        update("password", "");
      } else {
        const result = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (result.error) throw result.error;
      }
    } catch (error) { setMessage(error?.message || "We could not complete that request."); }
    finally { setBusy(false); }
  }
  if (showWelcome) return (
    <main className="drinel-welcome-screen">
      <div className="welcome-atmosphere" aria-hidden="true"><span/><span/><span/></div>
      <div className="welcome-status"><span>9:41</span><span className="welcome-status-icons">● ︱◖ ▰</span></div>
      <div className="welcome-brand"><div className="welcome-logo"><DrinelLogo animated={true}/></div><p className="welcome-eyebrow">ENGINEERING, REIMAGINED</p><h1>Welcome to <span>Drinel</span></h1><p className="welcome-description">Your ideas. Your designs. Your next breakthrough.</p></div>
      <div className="welcome-bottom"><p>From idea to build — plan projects, explore designs, calculate, and create with confidence.</p><button className="welcome-get-started" onClick={() => setShowWelcome(false)}>Get started <ArrowUpRight size={18}/></button><span className="welcome-footnote">YOUR ENGINEERING JOURNEY STARTS HERE</span></div>
    </main>
  );

  return (
    <main className={`auth-screen auth-redesign auth-morph-screen auth-mode-${mode}`}>
      <div className="auth-morph-backdrop" aria-hidden="true"><span/><span/><span/></div>
      <section className="auth-showcase" aria-label="About Drinel">
        <div className="auth-showcase-top">
          <div className="brand-mark"><DrinelLogo/></div>
          <div><strong>DRINEL</strong><span>From Idea to Build.</span></div>
        </div>
        <div className="auth-showcase-content">
          <div className="auth-orbit"><div className="auth-orbit-core"><Sparkles size={34}/></div><span className="orbit-dot orbit-dot-one"/><span className="orbit-dot orbit-dot-two"/><span className="orbit-dot orbit-dot-three"/></div>
          <p className="eyebrow">YOUR ENGINEERING JOURNEY STARTS HERE</p>
          <h1>Big ideas deserve to be <span>built.</span></h1>
          <p className="auth-showcase-copy">Turn your engineering ideas into practical plans, calculations, prototypes and projects — all in one workspace.</p>
          <div className="auth-benefits">
            <div><span className="auth-benefit-icon"><Wrench size={17}/></span><span><strong>Plan with purpose</strong><small>Break ideas into clear, buildable steps.</small></span></div>
            <div><span className="auth-benefit-icon"><Calculator size={17}/></span><span><strong>Design with confidence</strong><small>Organise calculations, components and budgets.</small></span></div>
            <div><span className="auth-benefit-icon"><LineChart size={17}/></span><span><strong>Track your progress</strong><small>Keep your work, data and reports together.</small></span></div>
          </div>
        </div>
        <div className="auth-showcase-footer"><span className="auth-status-dot"/> Built for curious minds and practical engineers <span>© Drinel</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-mobile-brand"><div className="auth-logo-small"><DrinelLogo/></div><div><strong>DRINEL</strong><span>From Idea to Build.</span></div></div>
        <div className={"auth-form-wrap auth-flow-" + mode} key={mode}>
          <div className="auth-form-heading">
            <p className="eyebrow">{mode === "signin" ? "WELCOME BACK" : mode === "signup" ? "GET STARTED" : mode === "forgot" ? "ACCOUNT RECOVERY" : "SECURE YOUR ACCOUNT"}</p>
            <h2>{mode === "signin" ? "Sign in to Drinel" : mode === "signup" ? "Create your account" : mode === "forgot" ? "Forgot password?" : "Create a new password"}</h2>
            <p>{mode === "signin" ? "Pick up where your engineering ideas left off." : mode === "signup" ? "A few details will help us tailor your workspace." : mode === "forgot" ? "Enter the email linked to your account and we’ll send you a secure reset link." : "Choose a strong password to get back to your workspace."}</p>
          </div>
          {(mode === "signin" || mode === "signup") && <div className="auth-mode-switch" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "selected" : ""} onClick={() => {setMode("signin");setMessage("");}}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "selected" : ""} onClick={() => {setMode("signup");setMessage("");}}>Create account</button>
          </div>}
          <form onSubmit={submit} className="auth-form">
            {mode === "signup" && <>
              <label className="avatar-upload"><span className="avatar-preview">{avatarFile ? avatarFile.name : "Add a profile picture (optional)"}</span><input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}/></label>
              <div className="auth-fields">
                <label>Full name<input value={form.full_name} onChange={e=>update("full_name",e.target.value)} required placeholder="Your full name" autoComplete="name"/></label>
                <label>Username<input value={form.username} onChange={e=>update("username",e.target.value.trim().replace(/\s+/g,"").toLowerCase())} required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_.-]+" placeholder="e.g. godwin_laryea" autoComplete="username"/></label>
                <label>Date of birth<input type="date" value={form.date_of_birth} onChange={e=>update("date_of_birth",e.target.value)} required max={new Date().toISOString().slice(0,10)}/></label>
                <label>Account type<select value={form.user_type} onChange={e=>update("user_type",e.target.value)}><option value="student">Student</option><option value="graduate">Graduate</option><option value="professional">Professional engineer</option><option value="hobbyist">Hobbyist / self-learner</option><option value="educator">Educator</option></select></label>
                <label>School / institution<input value={form.institution} onChange={e=>update("institution",e.target.value)} placeholder="University or institution" autoComplete="organization"/></label>
                <label>Programme / field<input value={form.programme} onChange={e=>update("programme",e.target.value)} placeholder="e.g. Robotics and Automation"/></label>
                <label>Phone number<input type="tel" value={form.phone} onChange={e=>update("phone",e.target.value)} required placeholder="+233…" autoComplete="tel"/></label>
                <label>Country<select value={form.country} onChange={e=>update("country",e.target.value)} required>{COUNTRIES.map(country=><option key={country} value={country}>{country}</option>)}</select></label>
                <label>Preferred language<select value={form.language} onChange={e=>update("language",e.target.value)} required><option value="en">English</option><option value="fr">Français</option><option value="es">Español</option><option value="tw">Twi (Akan)</option><option value="ha">Hausa</option><option value="pt">Português</option><option value="ar">العربية</option></select></label>
                <label className="auth-field-full">Area / city / region<input value={form.location} onChange={e=>update("location",e.target.value)} required placeholder="e.g. Accra, Greater Accra" autoComplete="address-level2"/></label>
              </div>
            </>}
            {mode !== "reset" && <label>Email address<input type="email" value={form.email} onChange={e=>update("email",e.target.value)} required={mode !== "reset"} placeholder="you@example.com" autoComplete="email" disabled={mode === "reset"}/></label>}
            {mode !== "forgot" && <label>{mode === "reset" ? "New password" : "Password"}<input type="password" value={form.password} onChange={e=>update("password",e.target.value)} required minLength={8} placeholder="At least 8 characters" autoComplete={mode === "signin" ? "current-password" : "new-password"}/></label>}
            {mode === "signin" && <div className="auth-forgot-row"><span>Having trouble signing in?</span><button type="button" onClick={() => {setMode("forgot");setMessage("");}}>Forgot password?</button></div>}
            {message && <div className="auth-message" role="status" aria-live="polite">{message}</div>}
            <button className="primary-button full auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in to workspace" : mode === "signup" ? "Create my account" : mode === "forgot" ? "Send reset link" : "Update password"} <ArrowUpRight size={16}/></button>
          </form>
          <p className="auth-legal">{mode === "signup" ? "By creating an account, your profile details will be saved to your Drinel account." : mode === "forgot" ? "For your security, we won’t reveal whether an email address has an account." : mode === "reset" ? "Use at least 8 characters and avoid reusing an old password." : "Your projects and workspace are available after you sign in."}</p>
          <div className="auth-bottom-switch">{mode === "signin" ? "New to Drinel?" : mode === "signup" ? "Already have an account?" : "Back to"}<button type="button" onClick={() => {setMode(mode === "signin" ? "signup" : "signin");setMessage("");}}>{mode === "signin" ? "Create an account" : "Sign in instead"}</button></div>
        </div>
      </section>
    </main>
  );
}

function Stat({icon:Icon,label,value,note}){return <div className="stat-card"><div className="stat-icon"><Icon size={18}/></div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>}
function PanelHeading({title,action}){return <div className="panel-heading"><h2>{title}</h2><button>{action}<ChevronRight size={14}/></button></div>}
function ProjectRow({name,type,progress,status,icon,onOpen}){return <button className="project-row project-row-button" onClick={onOpen}><div className="project-icon">{icon}</div><div className="project-meta"><strong>{name}</strong><span>{type}</span><div className="progress-track"><i style={{width:progress+"%"}}/></div></div><div className="project-status"><span>{status}</span><strong>{progress}%</strong></div></button>}
function EmptyProjects({onCreate}){return <div className="empty-projects"><strong>No projects yet</strong><span>Create your first engineering project.</span><button className="secondary-button" onClick={onCreate}><Plus size={15}/> New Project</button></div>}
function formatStatus(s){return s?s.replace("_"," ").replace(/\b\w/g,c=>c.toUpperCase()):"Idea"}
function NewProjectModal({ onClose, onCreate, country = "Ghana" }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState(() => {
    const countryCurrency = { Ghana:"GHS", "United States":"USD", "United Kingdom":"GBP", Nigeria:"NGN", Kenya:"KES", India:"INR", Canada:"CAD", Australia:"AUD", "South Africa":"ZAR", "United Arab Emirates":"AED", Japan:"JPY", China:"CNY", Brazil:"BRL", Egypt:"EGP", Senegal:"XOF", Cameroon:"XAF" };
    return countryCurrency[country] || "GHS";
  });
  const currencyCodes = (() => {
    const fallback = ["GHS","USD","EUR","GBP","NGN","KES","ZAR","CAD","AUD","INR","JPY","CNY","CHF","AED","BRL","EGP","XOF","XAF"];
    try { return [...new Set([...(Intl.supportedValuesOf ? Intl.supportedValuesOf("currency") : fallback), ...fallback])].sort(); } catch { return fallback; }
  })();
  const currencyNames = (() => { try { return new Intl.DisplayNames(["en"], { type: "currency" }); } catch { return null; } })();
  const [type, setType] = useState("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    if (budget !== "" && (!Number.isFinite(Number(budget)) || Number(budget) < 0)) {
      setError("Enter a valid non-negative budget in the selected currency.");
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
        currency,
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
        <div className="budget-currency-grid">
          <label className="budget-field">
            <span>Budget currency</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencyCodes.map((code) => <option key={code} value={code}>{code} — {currencyNames?.of(code) || code}</option>)}
            </select>
          </label>
          <label className="budget-field">
            <span>Maximum project budget (optional)</span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Enter amount" />
          </label>
        </div>
        <p className="budget-currency-note">Budget amounts and estimates will use the currency you select. Drinel will not assume prices or exchange rates have been verified.</p>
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