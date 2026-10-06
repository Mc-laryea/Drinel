import { useMemo } from "react";
import { ArrowLeft, Bot, CheckCircle2, ChevronRight, CircleDollarSign, Clock3, Cpu, FileText, FlaskConical, Gauge, Lightbulb, Package, ShieldCheck, Sparkles, Wrench } from "lucide-react";

const domains = {
  iot: { label:"IoT / Embedded Systems", components:["ESP32 or Arduino-compatible controller","Sensor matched to the measured variable","OLED/LCD or web dashboard","5V/3.3V regulated power supply","Enclosure and mounting hardware"], calculations:["Sensor range and resolution","Power consumption and battery runtime","Sampling interval and data rate"], risks:["Sensor noise or environmental interference","Wi-Fi/network availability","Power instability"] },
  mechanical: { label:"Mechanical Engineering", components:["Structural/frame material","Bearings and shafts where required","Fasteners and joints","Actuator or drive mechanism","Measurement instruments"], calculations:["Force/torque","Stress and factor of safety","Power and efficiency"], risks:["Material strength assumptions","Alignment and vibration","Manufacturing tolerances"] },
  electrical: { label:"Electrical / Power Systems", components:["Controller/protection device","Power supply or battery","Switching/protection components","Sensors/meters","Connectors and wiring"], calculations:["Voltage/current ratings","Power and energy","Protection and thermal limits"], risks:["Overcurrent/short circuit","Heat dissipation","Component rating margins"] },
  robotics: { label:"Robotics / Automation", components:["Microcontroller","Motor drivers","Motors/actuators","Position or environment sensors","Battery and chassis/frame"], calculations:["Motor torque and speed","Battery runtime","Control-loop timing"], risks:["Actuator loading","Control instability","Mechanical interference"] },
  power: { label:"Power / Energy", components:["Energy source","Power converter/controller","Storage element","Voltage/current sensors","Protection circuitry"], calculations:["Energy balance","Conversion efficiency","Battery/storage sizing"], risks:["Thermal losses","Transient conditions","Insufficient energy margin"] }
};

function detectDomain(project) {
  const text=(project?.engineering_domain+" "+project?.title+" "+project?.description).toLowerCase();
  if (/robot|rover|automation|motor|actuator/.test(text)) return domains.robotics;
  if (/mechanical|gear|shaft|frame|structure|machine|drag/.test(text)) return domains.mechanical;
  if (/power|energy|battery|solar|charger|converter|ev/.test(text)) return domains.power;
  if (/electrical|circuit|voltage|current|transformer|relay/.test(text)) return domains.electrical;
  return domains.iot;
}

function makeBlueprint(project) {
  const d=detectDomain(project);
  const title=project?.title || "Untitled Engineering Project";
  const desc=project?.description || "Define the engineering problem and desired outcome.";
  const words=desc.toLowerCase();
  const difficulty=/prototype|robot|motor|power|simulation|control/.test(words) ? "Medium–High" : "Medium";
  const budget=/robot|rover/.test(words) ? "₵1,500–₵4,000" : /power|ev|battery/.test(words) ? "₵1,000–₵3,500" : "₵500–₵2,000";
  const duration=difficulty==="Medium–High" ? "6–10 weeks" : "4–8 weeks";
  return {
    title, desc, domain:d.label, difficulty,budget,duration,
    problem:"Develop a measurable engineering solution for the stated problem, with defined inputs, outputs, constraints and validation criteria.",
    aim:"Design, implement and experimentally validate a functional prototype that meets the project's core engineering requirements.",
    objectives:["Translate the problem into measurable technical requirements.","Select components/materials using availability, ratings and cost.","Develop the system architecture and engineering calculations.","Build and test the prototype against defined performance criteria.","Analyze results and document evidence for the final report and defense."],
    components:d.components, calculations:d.calculations, risks:d.risks,
    roadmap:["Requirements & literature review","Feasibility + budget check","System/design architecture","Component procurement & implementation","Testing + data collection","Analysis, report & defense preparation"]
  };
}

export default function ProjectBlueprint({project,onBack}) {
  const b=useMemo(()=>makeBlueprint(project),[project]);
  return <div className="blueprint-page">
    <div className="project-top"><button className="back-button" onClick={onBack}><ArrowLeft size={16}/> Project workspace</button><div className="project-actions"><span className="blueprint-badge"><Sparkles size={14}/> BLUEPRINT GENERATED</span></div></div>
    <div className="blueprint-hero"><div><p className="eyebrow"><Sparkles size={14}/> DRINEL PROJECT BLUEPRINT</p><h1>{b.title}</h1><p>{b.desc}</p></div><div className="blueprint-score"><Gauge size={19}/><strong>Feasibility scan</strong><span>Ready for validation</span></div></div>
    <div className="blueprint-metrics"><Metric icon={ShieldCheck} label="Difficulty" value={b.difficulty}/><Metric icon={CircleDollarSign} label="Budget range" value={b.budget}/><Metric icon={Clock3} label="Build window" value={b.duration}/><Metric icon={Cpu} label="Engineering domain" value={b.domain}/></div>
    <div className="blueprint-grid">
      <section className="panel blueprint-section"><SectionTitle icon={Lightbulb} title="Problem & Aim"/><h3>Problem statement</h3><p>{b.problem}</p><h3>Aim</h3><p>{b.aim}</p></section>
      <section className="panel blueprint-section"><SectionTitle icon={CheckCircle2} title="Objectives"/><div className="blueprint-list">{b.objectives.map((x,i)=><div key={i}><CheckCircle2 size={15}/><span>{x}</span></div>)}</div></section>
      <section className="panel blueprint-section"><SectionTitle icon={Package} title="Initial Bill of Materials"/><div className="blueprint-list">{b.components.map((x,i)=><div key={i}><Package size={15}/><span>{x}</span><em>To price</em></div>)}</div></section>
      <section className="panel blueprint-section"><SectionTitle icon={CalculatorIcon} title="Engineering Calculations"/><div className="blueprint-list">{b.calculations.map((x,i)=><div key={i}><CalculatorIcon size={15}/><span>{x}</span><ChevronRight size={13}/></div>)}</div></section>
      <section className="panel blueprint-section full-width"><SectionTitle icon={Wrench} title="Build Roadmap"/><div className="roadmap">{b.roadmap.map((x,i)=><div className="roadmap-step" key={x}><div>{i+1}</div><strong>{x}</strong>{i<b.roadmap.length-1&&<ChevronRight size={14}/>}</div>)}</div></section>
      <section className="panel blueprint-section"><SectionTitle icon={ShieldCheck} title="Key Risks"/><div className="blueprint-list risk-list">{b.risks.map(x=><div key={x}><ShieldCheck size={15}/><span>{x}</span></div>)}</div></section>
      <section className="panel blueprint-section ai-blueprint"><div className="ai-orb"><Bot size={22}/></div><p className="eyebrow">NEXT DRINEL ACTION</p><h2>Validate before you spend.</h2><p>Turn this first-pass blueprint into a detailed feasibility scan, priced component list, calculations and implementation plan.</p><button className="primary-button"><FlaskConical size={15}/> Run Feasibility Scan <ChevronRight size={14}/></button></section>
    </div>
  </div>;
}

function SectionTitle({icon:Icon,title}){return <div className="blueprint-section-title"><Icon size={17}/><h2>{title}</h2></div>}
function Metric({icon:Icon,label,value}){return <div className="blueprint-metric"><div><Icon size={17}/></div><span>{label}</span><strong>{value}</strong></div>}
function CalculatorIcon(props){return <span className="calc-icon"><FileText size={15} {...props}/></span>}
