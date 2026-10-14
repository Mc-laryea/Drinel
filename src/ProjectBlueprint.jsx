import { useMemo, useState } from "react";
import {
  ArrowLeft, Bot, CheckCircle2, ChevronRight, CircleDollarSign, Clock3,
  Cpu, FileText, FlaskConical, Gauge, Lightbulb, Package, ShieldCheck,
  Sparkles, Wrench
} from "lucide-react";

const domains = {
  software: {
    label: "Software Engineering",
    components: ["Code editor / IDE (e.g. VS Code)", "Required language runtime or SDK", "Version control repository (Git)", "Framework and project dependencies", "Database / API service only if the design requires it", "Automated test and debugging tools", "Deployment / hosting target if needed"],
    calculations: ["Functional requirements and acceptance criteria", "Performance and response-time targets", "Storage, bandwidth or compute estimates where relevant"],
    risks: ["Security and privacy", "Dependency and version compatibility", "Reliability, usability and maintainability"]
  },
  iot: {
    label: "IoT / Embedded Systems",
    components: ["ESP32 or Arduino-compatible controller", "Sensor matched to the measured variable", "OLED/LCD or web dashboard", "5V/3.3V regulated power supply", "Enclosure and mounting hardware"],
    calculations: ["Sensor range and resolution", "Power consumption and battery runtime", "Sampling interval and data rate"],
    risks: ["Sensor noise or environmental interference", "Wi-Fi/network availability", "Power instability"]
  },
  mechanical: {
    label: "Mechanical Engineering",
    components: ["Structural/frame material", "Bearings and shafts where required", "Fasteners and joints", "Actuator or drive mechanism", "Measurement instruments"],
    calculations: ["Force/torque", "Stress and factor of safety", "Power and efficiency"],
    risks: ["Material strength assumptions", "Alignment and vibration", "Manufacturing tolerances"]
  },
  electrical: {
    label: "Electrical / Power Systems",
    components: ["Controller/protection device", "Power supply or battery", "Switching/protection components", "Sensors/meters", "Connectors and wiring"],
    calculations: ["Voltage/current ratings", "Power and energy", "Protection and thermal limits"],
    risks: ["Overcurrent/short circuit", "Heat dissipation", "Component rating margins"]
  },
  robotics: {
    label: "Robotics / Automation",
    components: ["Microcontroller", "Motor drivers", "Motors/actuators", "Position or environment sensors", "Battery and chassis/frame"],
    calculations: ["Motor torque and speed", "Battery runtime", "Control-loop timing"],
    risks: ["Actuator loading", "Control instability", "Mechanical interference"]
  },
  power: {
    label: "Power / Energy",
    components: ["Energy source", "Power converter/controller", "Storage element", "Voltage/current sensors", "Protection circuitry"],
    calculations: ["Energy balance", "Conversion efficiency", "Battery/storage sizing"],
    risks: ["Thermal losses", "Transient conditions", "Insufficient energy margin"]
  }
};

function detectDomain(project) {
  const text = `${project?.engineering_domain || ""} ${project?.title || ""} ${project?.description || ""}`.toLowerCase();
  if (/robot|rover|automation|motor|actuator|sensor|esp32|arduino|circuit|voltage|current|transformer|relay|battery|solar|charger|converter|mechanical|gear|shaft|frame|structure|machine|hardware|ev/.test(text)) {
    if (/robot|rover|automation|motor|actuator/.test(text)) return domains.robotics;
    if (/mechanical|gear|shaft|frame|structure|machine|drag/.test(text)) return domains.mechanical;
    if (/power|energy|battery|solar|charger|converter|ev/.test(text)) return domains.power;
    return domains.electrical;
  }
  if (/software|web app|website|mobile app|android app|ios app|desktop app|chatbot|frontend|backend|cloud|saas|dashboard|api|database|machine learning|ai model|software platform|application|digital platform|\\bapp\\b/.test(text)) return domains.software;
  return domains.iot;
}

function formatBudget(value) {
  if (value === null || value === undefined || value === "") return "Not provided";
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return "Not provided";
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 2
  }).format(amount);
}

function makeBlueprint(project) {
  const domain = detectDomain(project);
  const isSoftware = domain === domains.software;
  const title = project?.title || "Untitled Engineering Project";
  const desc = project?.description || "Define the engineering problem and desired outcome.";
  const words = `${title} ${desc}`.toLowerCase();
  const difficulty = /prototype|robot|motor|power|simulation|control/.test(words) ? "Medium–High" : "Medium";
  const duration = difficulty === "Medium–High" ? "6–10 weeks" : "4–8 weeks";

  return {
    title,
    desc,
    domain: domain.label,
    isSoftware,
    difficulty,
    budget: project?.budget_ghs,
    duration,
    problem: isSoftware ? "Develop a usable software solution with clear user needs, inputs, outputs, constraints and acceptance criteria." : "Develop a measurable hardware engineering solution for the stated problem, with defined inputs, outputs, constraints and validation criteria.",
    aim: isSoftware ? "Design, implement, test and validate a maintainable software product against measurable requirements." : "Design, implement and experimentally validate a functional hardware prototype that meets the project's core engineering requirements.",
    objectives: [
      "Translate the problem into measurable technical requirements.",
      isSoftware ? "Select only the software tools, frameworks and services required by the design." : "Select only the physical components/materials required by the design, using ratings and cost.",
      isSoftware ? "Design the software architecture, data model and interface." : "Develop the hardware architecture and engineering calculations.",
      isSoftware ? "Implement automated tests and validate the software against acceptance criteria." : "Build and test the hardware prototype against defined performance criteria.",
      "Analyze results and document evidence for the final report and defense."
    ],
    components: domain.components,
    calculations: domain.calculations,
    risks: domain.risks,
    roadmap: [
      "Requirements & literature review",
      "Feasibility + budget check",
      "System/design architecture",
      isSoftware ? "Development environment, dependencies & implementation" : "Component procurement & hardware implementation",
      "Testing + data collection",
      "Analysis, report & defense preparation"
    ]
  };
}

export default function ProjectBlueprint({ project, onBack }) {
  const blueprint = useMemo(() => makeBlueprint(project), [project]);
  const [scanOpen, setScanOpen] = useState(false);
  const [availability, setAvailability] = useState({});
  const [scanResult, setScanResult] = useState(null);

  const checkedCount = blueprint.components.filter((item) => availability[item] === "available").length;
  const sourceCount = blueprint.components.filter((item) => availability[item] === "source").length;
  const unknownCount = blueprint.components.length - checkedCount - sourceCount;
  const hasBudget = Number.isFinite(Number(blueprint.budget)) && blueprint.budget !== null && blueprint.budget !== "" && Number(blueprint.budget) >= 0;

  function runFeasibilityScan(event) {
    event.preventDefault();
    const budgetSet = hasBudget && Number(blueprint.budget) > 0;
    const allReviewed = unknownCount === 0;
    let status = "Needs more information";
    let detail = "Add a realistic budget and review component availability before committing money.";

    if (budgetSet && allReviewed && sourceCount === 0) {
      status = "Checklist complete";
      detail = "A budget has been supplied and every starter component has been marked as available. Verify specifications, compatibility and actual prices before purchase.";
    } else if (budgetSet && allReviewed) {
      status = "Potential sourcing work";
      detail = `${sourceCount} starter component group(s) still need sourcing. Get current quotations and check delivery times before deciding.`;
    } else if (!budgetSet) {
      status = "Budget required";
      detail = "This project has no positive budget recorded. Add a budget when creating a project, then review the component list.";
    }

    setScanResult({
      status,
      detail,
      budgetSet,
      reviewed: blueprint.components.length - unknownCount,
      total: blueprint.components.length,
      available: checkedCount,
      toSource: sourceCount,
      unknown: unknownCount
    });
  }

  function updateAvailability(component, value) {
    setAvailability((current) => ({ ...current, [component]: value }));
    setScanResult(null);
  }

  return (
    <div className="blueprint-page">
      <div className="project-top">
        <button className="back-button" onClick={onBack}><ArrowLeft size={16}/> Project workspace</button>
        <div className="project-actions"><span className="blueprint-badge"><Sparkles size={14}/> RULE-BASED BLUEPRINT</span></div>
      </div>

      <div className="blueprint-hero">
        <div>
          <p className="eyebrow"><Sparkles size={14}/> DRINEL PROJECT BLUEPRINT</p>
          <h1>{blueprint.title}</h1>
          <p>{blueprint.desc}</p>
        </div>
        <div className="blueprint-score">
          <Gauge size={19}/>
          <strong>Preliminary feasibility</strong>
          <span>{scanResult ? scanResult.status : "Not assessed yet"}</span>
        </div>
      </div>

      <div className="blueprint-metrics">
        <Metric icon={ShieldCheck} label="Difficulty estimate" value={blueprint.difficulty}/>
        <Metric icon={CircleDollarSign} label="Your budget" value={formatBudget(blueprint.budget)}/>
        <Metric icon={Clock3} label="Build window" value={blueprint.duration}/>
        <Metric icon={Cpu} label="Engineering domain" value={blueprint.domain}/>
      </div>

      <div className="blueprint-grid">
        <section className="panel blueprint-section">
          <SectionTitle icon={Lightbulb} title="Problem & Aim"/>
          <h3>Problem statement</h3>
          <p>{blueprint.problem}</p>
          <h3>Aim</h3>
          <p>{blueprint.aim}</p>
        </section>

        <section className="panel blueprint-section">
          <SectionTitle icon={CheckCircle2} title="Objectives"/>
          <div className="blueprint-list">
            {blueprint.objectives.map((item) => <div key={item}><CheckCircle2 size={15}/><span>{item}</span></div>)}
          </div>
        </section>

        <section className="panel blueprint-section">
          <SectionTitle icon={Package} title={blueprint.isSoftware ? "Software Stack & Tools" : "Initial Hardware Bill of Materials"}/>
          <p className="section-note">{blueprint.isSoftware ? "Software tools and services only. Choose free/local options first where they meet requirements; no physical components are listed." : "Physical components/materials only. Confirm exact part numbers, ratings, compatibility and prices for your design."}</p>
          <div className="blueprint-list">
            {blueprint.components.map((item) => (
              <div className="component-row" key={item}>
                <Package size={15}/>
                <span>{item}</span>
                <em>{availability[item] === "available" ? "Available" : availability[item] === "source" ? "To source" : "Not checked"}</em>
              </div>
            ))}
          </div>
        </section>

        <section className="panel blueprint-section">
          <SectionTitle icon={FileText} title="Engineering Calculations"/>
          <div className="blueprint-list">
            {blueprint.calculations.map((item) => <div key={item}><CalculatorIcon/><span>{item}</span><ChevronRight size={13}/></div>)}
          </div>
        </section>

        <section className="panel blueprint-section full-width">
          <SectionTitle icon={Wrench} title="Build Roadmap"/>
          <div className="roadmap">
            {blueprint.roadmap.map((item, index) => (
              <div className="roadmap-step" key={item}>
                <div>{index + 1}</div><strong>{item}</strong>
                {index < blueprint.roadmap.length - 1 && <ChevronRight size={14}/>}
              </div>
            ))}
          </div>
        </section>

        <section className="panel blueprint-section">
          <SectionTitle icon={ShieldCheck} title="Key Risks"/>
          <div className="blueprint-list risk-list">
            {blueprint.risks.map((item) => <div key={item}><ShieldCheck size={15}/><span>{item}</span></div>)}
          </div>
        </section>

        <section className="panel blueprint-section ai-blueprint">
          <div className="ai-orb"><Bot size={22}/></div>
          <p className="eyebrow">NEXT DRINEL ACTION</p>
          <h2>{blueprint.isSoftware ? "Validate before you deploy." : "Validate before you spend."}</h2>
          <p>{blueprint.isSoftware ? "Review required software tools, licences, service limits and deployment availability. Prefer free/open-source options when suitable." : "Review physical component availability, record your budget and identify sourcing work. This checklist does not verify live prices or certify the design."}</p>
          <button className="primary-button" type="button" onClick={() => { setScanOpen((open) => !open); setScanResult(null); }}>
            <FlaskConical size={15}/> {scanOpen ? "Close Feasibility Scan" : "Run Feasibility Scan"} <ChevronRight size={14}/>
          </button>
        </section>

        {scanOpen && (
          <section className="panel blueprint-section feasibility-panel full-width">
            <SectionTitle icon={Gauge} title="Preliminary Feasibility Checklist"/>
            <p className="section-note">Choose the closest status for each listed requirement. This is a local checklist; it does not verify live stock, current prices, software licence availability, or technical compatibility.</p>
            <div className="feasibility-summary">
              <div><span>Budget recorded</span><strong>{hasBudget ? formatBudget(blueprint.budget) : "No"}</strong></div>
              <div><span>Marked available</span><strong>{checkedCount} / {blueprint.components.length}</strong></div>
              <div><span>Needs sourcing</span><strong>{sourceCount}</strong></div>
              <div><span>Not reviewed</span><strong>{unknownCount}</strong></div>
            </div>
            <form onSubmit={runFeasibilityScan} className="feasibility-form">
              {blueprint.components.map((item) => (
                <label className="availability-field" key={item}>
                  <span>{item}</span>
                  <select value={availability[item] || "unknown"} onChange={(event) => updateAvailability(item, event.target.value)}>
                    <option value="unknown">Not checked</option>
                    <option value="available">Already available</option>
                    <option value="source">Need to source</option>
                  </select>
                </label>
              ))}
              <button className="primary-button" type="submit"><FlaskConical size={15}/> Evaluate checklist</button>
            </form>
            {scanResult && (
              <div className="scan-result" role="status">
                <strong>{scanResult.status}</strong>
                <p>{scanResult.detail}</p>
                <small>Reviewed {scanResult.reviewed} of {scanResult.total} component groups. This is a preliminary checklist result, not a verified cost estimate or engineering certification.</small>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }) {
  return <div className="blueprint-section-title"><Icon size={17}/><h2>{title}</h2></div>;
}

function Metric({ icon: Icon, label, value }) {
  return <div className="blueprint-metric"><div><Icon size={17}/></div><span>{label}</span><strong>{value}</strong></div>;
}

function CalculatorIcon() {
  return <span className="calc-icon"><FileText size={15}/></span>;
}
