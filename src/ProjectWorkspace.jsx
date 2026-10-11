import { ArrowLeft, Bot, Box, Calculator, CheckCircle2, ChevronRight, ClipboardList, Code2, Component, FileText, FlaskConical, GitBranch, LineChart, Play, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React from "react";
import ProjectBlueprint from "./ProjectBlueprint";

const stages = [
  ["Idea", "Complete", CheckCircle2],
  ["Research", "Complete", CheckCircle2],
  ["Design", "In progress", Wrench],
  ["Build", "Pending", Box],
  ["Test", "Pending", FlaskConical],
  ["Report", "Pending", FileText],
  ["Defense", "Pending", ShieldCheck],
];

export default function ProjectWorkspace({ project, onBack }) {
  const [view, setView] = React.useState("overview");
  if (view === "blueprint") return <ProjectBlueprint project={project} onBack={() => setView("overview")} />;
  return <div className="project-workspace">
    <div className="project-top">
      <button className="back-button" onClick={onBack}><ArrowLeft size={16}/> All projects</button>
      <div className="project-actions"><button className="secondary-button"><GitBranch size={15}/> Share</button><button className="primary-button" onClick={() => setView("blueprint")}><Sparkles size={15}/> Build Blueprint</button></div>
    </div>

    <div className="project-title">
      <div className="project-title-icon">💧</div>
      <div><p className="eyebrow">{(project?.engineering_domain || "ENGINEERING").toUpperCase()}</p><h1>{project?.title || "Untitled Project"}</h1><p>{project?.description || "Engineering project workspace."}</p></div>
      <div className="project-live"><i/> {project?.status ? project.status.replace("_"," ") : "Idea"} <strong>{project?.progress || 0}%</strong></div>
    </div>

    <div className="project-tabs">{["Overview","Design","Components","Calculations","Simulations","Reports","Files"].map((tab,i)=><button className={i===0?"selected":""} key={tab}>{tab}</button>)}</div>

    <div className="workspace-stats">
      <Metric label="Technical feasibility" value="Not assessed" />
      <Metric label="Project budget" value={formatBudget(project?.budget_ghs)} />
      <Metric label="Components" value="12" />
      <Metric label="Test readiness" value="34%" tone="warn"/>
    </div>

    <div className="workspace-grid">
      <div className="panel project-summary">
        <PanelTitle title="Project Summary" action="Edit"/>
        <p>{project?.description || "No project description has been added yet. Use Drinel AI to turn this project into a detailed engineering blueprint."}</p>
        <div className="info-grid"><Info label="Domain" value={project?.engineering_domain || "Not specified"}/><Info label="Project type" value={project?.project_type || "Not specified"}/><Info label="Scope" value="To be defined"/><Info label="Next milestone" value={project?.status === "idea" ? "Feasibility scan" : "Define next stage"}/></div>
      </div>

      <div className="panel quick-actions">
        <PanelTitle title="Quick Actions"/>
        <button onClick={() => setView("blueprint")}><Bot/> Build project blueprint</button>
        <button><Component/> Review components</button>
        <button><Calculator/> Run an engineering calculation</button>
        <button><Play/> Start a simulation</button>
        <button><ClipboardList/> Generate report section</button>
      </div>

      <div className="panel timeline-panel">
        <PanelTitle title="Project Timeline" action="View roadmap"/>
        <div className="timeline">{stages.map(([name,status,Icon],i)=><div className="timeline-step" key={name}><div className={status==="Complete"?"timeline-icon complete":status==="In progress"?"timeline-icon current":"timeline-icon"}><Icon size={15}/></div><strong>{name}</strong><span>{status}</span>{i<stages.length-1&&<div className="timeline-line"/>}</div>)}</div>
      </div>

      <div className="panel ai-project-card">
        <div className="ai-orb"><Bot size={22}/></div><p className="eyebrow">DRINEL AI</p><h2>What should you work on next?</h2>
        <p>Based on your current project state, the next priority is validating the sensor readings and defining the test procedure.</p>
        <button className="primary-button"><Wrench size={15}/> Build next step</button>
      </div>

      <div className="panel activity-panel">
        <PanelTitle title="Engineering Activity"/>
        <ActivityRow icon={LineChart} title="Water-level test data added" time="Today"/>
        <ActivityRow icon={Code2} title="ESP32 firmware updated" time="Yesterday"/>
        <ActivityRow icon={Box} title="HC-SR04 added to components" time="2 days ago"/>
      </div>

      <div className="panel readiness-panel">
        <PanelTitle title="Build Readiness"/>
        <div className="readiness-score"><strong>72</strong><span>/100</span></div>
        <div className="readiness-bar"><i style={{width:"72%"}}/></div>
        <p><CheckCircle2/> Core architecture defined</p><p><CheckCircle2/> Main components identified</p><p className="pending"><ShieldCheck/> Prototype validation pending</p>
      </div>
    </div>
  </div>;
}

function Metric({label,value,tone}){return <div className="metric"><span>{label}</span><strong className={tone||""}>{value}</strong></div>}
function PanelTitle({title,action}){return <div className="panel-heading"><h2>{title}</h2>{action&&<button>{action}<ChevronRight size={14}/></button>}</div>}
function Info({label,value}){return <div className="info"><span>{label}</span><strong>{value}</strong></div>}
function ActivityRow({icon:Icon,title,time}){return <div className="activity-row"><div><Icon size={15}/></div><span>{title}</span><small>{time}</small></div>}

function formatBudget(value) {
  if (value === null || value === undefined || value === "") return "Not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Not set";
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 2,
  }).format(amount);
}
