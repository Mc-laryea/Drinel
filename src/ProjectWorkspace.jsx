import { ArrowLeft, Bot, Box, Calculator, CheckCircle2, ChevronRight, ClipboardList, Code2, Component, FileText, FlaskConical, GitBranch, LineChart, Play, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React from "react";
import ProjectBlueprint from "./ProjectBlueprint";
import EngineeringTools from "./EngineeringTools";

const stages = [
  ["Idea", "Define the problem", CheckCircle2],
  ["Research", "Review evidence", ClipboardList],
  ["Design", "Plan the solution", Wrench],
  ["Build", "Implement", Box],
  ["Test", "Validate", FlaskConical],
  ["Analyze", "Interpret data", LineChart],
  ["Report", "Document & defend", ShieldCheck],
];

const workspaceTabs = ["Overview", "Design", "Components", "Calculations", "Simulations", "Graphs", "Code & Hardware", "Reports", "Files & Notes"];

export default function ProjectWorkspace({ project, onBack }) {
  const [view, setView] = React.useState("Overview");
  if (view === "Blueprint") return <ProjectBlueprint project={project} onBack={() => setView("Overview")} />;
  if (view !== "Overview") return <div className="project-workspace">
    <div className="project-top"><button className="back-button" onClick={() => setView("Overview")}><ArrowLeft size={16}/> Project overview</button><div className="project-actions"><button className="secondary-button" onClick={() => setView("Blueprint")}><Sparkles size={15}/> Project Blueprint</button></div></div>
    <div className="project-title"><div className="project-title-icon">⚙️</div><div><p className="eyebrow">{(project?.engineering_domain || "ENGINEERING").toUpperCase()} / WORKBENCH</p><h1>{project?.title || "Untitled Project"}</h1><p>{project?.description || "Engineering project workspace."}</p></div></div>
    <div className="project-tabs">{workspaceTabs.map((tab) => <button className={view === tab ? "selected" : ""} key={tab} onClick={() => setView(tab)}>{tab}</button>)}</div>
    <EngineeringTools project={project} initialTab={view} />
  </div>;

  return <div className="project-workspace">
    <div className="project-top">
      <button className="back-button" onClick={onBack}><ArrowLeft size={16}/> All projects</button>
      <div className="project-actions"><button className="secondary-button" onClick={() => setView("Files & Notes")}><GitBranch size={15}/> Project notes</button><button className="primary-button" onClick={() => setView("Blueprint")}><Sparkles size={15}/> Build Blueprint</button></div>
    </div>
    <div className="project-title">
      <div className="project-title-icon">⚙️</div>
      <div><p className="eyebrow">{(project?.engineering_domain || "ENGINEERING").toUpperCase()}</p><h1>{project?.title || "Untitled Project"}</h1><p>{project?.description || "Engineering project workspace."}</p></div>
      <div className="project-live"><i/> {project?.status ? project.status.replace("_"," ") : "Idea"} <strong>{project?.progress || 0}%</strong></div>
    </div>
    <div className="project-tabs">{workspaceTabs.map((tab) => <button className={view === tab ? "selected" : ""} key={tab} onClick={() => setView(tab)}>{tab}</button>)}</div>
    <div className="workspace-stats">
      <Metric label="Technical feasibility" value="Not assessed" />
      <Metric label="Project budget" value={formatBudget(project?.budget_ghs)} />
      <Metric label="Starter BOM" value="Editable" />
      <Metric label="Test readiness" value="Not assessed" tone="warn"/>
    </div>
    <div className="workspace-grid">
      <div className="panel project-summary">
        <PanelTitle title="Project Summary" action="Blueprint"/>
        <p>{project?.description || "No project description has been added yet. Use the engineering workbench to turn this project into a detailed plan."}</p>
        <div className="info-grid"><Info label="Domain" value={project?.engineering_domain || "Not specified"}/><Info label="Project type" value={project?.project_type || "Not specified"}/><Info label="Budget" value={formatBudget(project?.budget_ghs)}/><Info label="Next milestone" value="Requirements and feasibility review"/></div>
      </div>
      <div className="panel quick-actions">
        <PanelTitle title="Engineering Tools"/>
        <button onClick={() => setView("Design")}><Wrench/> Design architecture</button>
        <button onClick={() => setView("Components")}><Component/> Bill of materials</button>
        <button onClick={() => setView("Calculations")}><Calculator/> Engineering calculations</button>
        <button onClick={() => setView("Simulations")}><Play/> Run a scenario estimate</button>
        <button onClick={() => setView("Graphs")}><LineChart/> Plot measurement data</button>
        <button onClick={() => setView("Reports")}><ClipboardList/> Generate report draft</button>
      </div>
      <div className="panel timeline-panel">
        <PanelTitle title="Engineering Workflow" action="Seven stages"/>
        <div className="timeline">{stages.map(([name,description,Icon],i)=><div className="timeline-step" key={name}><div className={i===0?"timeline-icon current":"timeline-icon"}><Icon size={15}/></div><strong>{name}</strong><span>{description}</span>{i<stages.length-1&&<div className="timeline-line"/>}</div>)}</div>
      </div>
      <div className="panel ai-project-card">
        <div className="ai-orb"><Bot size={22}/></div><p className="eyebrow">DRINEL WORKBENCH</p><h2>Move from idea to evidence.</h2>
        <p>Build a preliminary design, list parts, calculate basic quantities, estimate scenarios, plot data and prepare a report draft.</p>
        <button className="primary-button" onClick={() => setView("Design")}><Wrench size={15}/> Open Design Studio</button>
      </div>
      <div className="panel activity-panel">
        <PanelTitle title="Suggested First Actions"/>
        <ActivityRow icon={CheckCircle2} title="Write measurable requirements" time="Start here"/>
        <ActivityRow icon={Box} title="Review component ratings and sourcing" time="Plan"/>
        <ActivityRow icon={LineChart} title="Define tests and collect evidence" time="Validate"/>
      </div>
      <div className="panel readiness-panel">
        <PanelTitle title="Evidence Checklist"/>
        <p><CheckCircle2/> Problem statement and objectives</p><p className="pending"><ShieldCheck/> Verified calculations and safety review</p><p className="pending"><FlaskConical/> Test results and uncertainty</p><p className="pending"><FileText/> Final report and references</p>
      </div>
    </div>
  </div>;
}

function Metric({label,value,tone}){return <div className="metric"><span>{label}</span><strong className={tone||""}>{value}</strong></div>}
function PanelTitle({title,action}){return <div className="panel-heading"><h2>{title}</h2>{action&&<span className="panel-action-label">{action}</span>}</div>}
function Info({label,value}){return <div className="info"><span>{label}</span><strong>{value}</strong></div>}
function ActivityRow({icon:Icon,title,time}){return <div className="activity-row"><div><Icon size={15}/></div><span>{title}</span><small>{time}</small></div>}
function formatBudget(value) {
  if (value === null || value === undefined || value === "") return "Not set";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Not set";
  return new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 2 }).format(amount);
}
