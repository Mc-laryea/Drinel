import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import { Activity, Box, Calculator, CheckCircle2, Code2, Copy, FileText, FlaskConical, GitBranch, LineChart, Plus, Trash2, Wrench, Sparkles, LoaderCircle, X } from "lucide-react";

const starterParts = [
  { name: "Controller board (ESP32 / Arduino)", qty: 1, unit: "pcs", status: "To source", notes: "Choose based on I/O, voltage and connectivity" },
  { name: "Sensor / measurement element", qty: 1, unit: "pcs", status: "Not checked", notes: "Match range, accuracy and environment" },
  { name: "Power supply / battery", qty: 1, unit: "pcs", status: "Not checked", notes: "Confirm voltage, current and protection" },
  { name: "Wiring, connectors and protection", qty: 1, unit: "set", status: "Not checked", notes: "Include fuse and suitable wire gauge" },
  { name: "Enclosure / mounting hardware", qty: 1, unit: "set", status: "Not checked", notes: "Allow access, cooling and strain relief" },
];

const starterSoftwareTools = [
  { name: "Code editor / IDE (e.g. VS Code)", qty: 1, unit: "tool", status: "Already available", notes: "Choose a free editor suitable for the language" },
  { name: "Language runtime / SDK", qty: 1, unit: "tool", status: "Not checked", notes: "Install only the runtime required by the project" },
  { name: "Framework / project dependencies", qty: 1, unit: "set", status: "Not checked", notes: "Keep dependencies minimal and record versions" },
  { name: "Version control (Git)", qty: 1, unit: "tool", status: "Not checked", notes: "Use a repository for change history and backups" },
  { name: "Testing / debugging tools", qty: 1, unit: "tool", status: "Not checked", notes: "Use tests and browser/dev tools appropriate to the app" },
];

function isSoftwareProject(project) {
  const text = [project?.title, project?.description, project?.engineering_domain].filter(Boolean).join(" ").toLowerCase();
  if (/robot|rover|sensor|esp32|arduino|circuit|hardware|motor|actuator|battery|solar|charger|mechanical|gear|shaft|physical prototype|electronics/.test(text)) return false;
  return /software|web app|website|mobile app|android app|ios app|desktop app|chatbot|frontend|backend|cloud|saas|dashboard|api|database|machine learning|ai model|software platform|application|digital platform|\bapp\b/.test(text);
}

const starterCode = `// Drinel starter sketch — adapt pins and sensor logic to your actual hardware.
#include <Arduino.h>

const int SENSOR_PIN = 18;
const unsigned long SAMPLE_INTERVAL_MS = 1000;
unsigned long lastSample = 0;

void setup() {
  Serial.begin(115200);
  pinMode(SENSOR_PIN, INPUT);
  // TODO: initialise your sensor and network/dashboard here.
}

void loop() {
  const unsigned long now = millis();
  if (now - lastSample >= SAMPLE_INTERVAL_MS) {
    lastSample = now;
    // TODO: replace this placeholder with the sensor's documented read function.
    const int rawValue = digitalRead(SENSOR_PIN);
    Serial.printf("Sample: %d\\n", rawValue);
  }
}`;

export default function EngineeringTools({ project, initialTab = "Design" }) {
  const [tab, setTab] = useState(initialTab);
  const [parts, setParts] = useState(() => isSoftwareProject(project) ? starterSoftwareTools : starterParts);
  const [bomSuggestion, setBomSuggestion] = useState(null);
  const [bomBusy, setBomBusy] = useState(false);
  const [bomNotice, setBomNotice] = useState("");
  const [partName, setPartName] = useState("");
  const [partQty, setPartQty] = useState("1");
  const [calcType, setCalcType] = useState("power");
  const [a, setA] = useState("12");
  const [b, setB] = useState("2");
  const [c, setC] = useState("90");
  const [simVoltage, setSimVoltage] = useState("12");
  const [simCurrent, setSimCurrent] = useState("2");
  const [simHours, setSimHours] = useState("4");
  const [simEfficiency, setSimEfficiency] = useState("85");
  const [observations, setObservations] = useState("Record the test setup, instrument range, ambient conditions and any unexpected behaviour.");
  const [measurements, setMeasurements] = useState("0,0\n1,1.2\n2,2.1\n3,2.8\n4,3.1");
  const [fileNotes, setFileNotes] = useState("");
  const [copiedMessage, setCopiedMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingSavedData, setLoadingSavedData] = useState(true);
  const [saveMessage, setSaveMessage] = useState("");
  const [designChecks, setDesignChecks] = useState([]);
  const [simulationChecks, setSimulationChecks] = useState([]);
  const [hardwareChecks, setHardwareChecks] = useState([]);
  const [evidenceChecks, setEvidenceChecks] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadWorkspaceData() {
      if (!project?.id) {
        setLoadingSavedData(false);
        return;
      }
      const { data, error } = await supabase
        .from("project_workspace_data")
        .select("workspace_data")
        .eq("project_id", project.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setParts(isSoftwareProject(project) ? starterSoftwareTools : starterParts);
        setSaveMessage("Saved workspace data could not be loaded. Check that the Supabase migration has been run.");
      } else if (data?.workspace_data) {
        const saved = data.workspace_data;
        const savedParts = Array.isArray(saved.parts) ? saved.parts : null;
        const savedLooksHardware = savedParts?.some((item) => /controller board|sensor|power supply|battery|wiring|enclosure|motor|actuator/i.test(item.name || "")) || false;
        const savedLooksSoftware = savedParts?.some((item) => /code editor|language runtime|framework|version control|testing.*debugging/i.test(item.name || "")) || false;
        if (isSoftwareProject(project) && savedLooksHardware && !savedLooksSoftware) setParts(starterSoftwareTools);
        else if (!isSoftwareProject(project) && savedLooksSoftware && !savedLooksHardware) setParts(starterParts);
        else setParts(savedParts || (isSoftwareProject(project) ? starterSoftwareTools : starterParts));
        if (typeof saved.calcType === "string") setCalcType(saved.calcType);
        if (saved.a != null) setA(String(saved.a));
        if (saved.b != null) setB(String(saved.b));
        if (saved.c != null) setC(String(saved.c));
        if (saved.simVoltage != null) setSimVoltage(String(saved.simVoltage));
        if (saved.simCurrent != null) setSimCurrent(String(saved.simCurrent));
        if (saved.simHours != null) setSimHours(String(saved.simHours));
        if (saved.simEfficiency != null) setSimEfficiency(String(saved.simEfficiency));
        if (typeof saved.observations === "string") setObservations(saved.observations);
        if (typeof saved.measurements === "string") setMeasurements(saved.measurements);
        if (typeof saved.fileNotes === "string") setFileNotes(saved.fileNotes);
        if (Array.isArray(saved.designChecks)) setDesignChecks(saved.designChecks);
        if (Array.isArray(saved.simulationChecks)) setSimulationChecks(saved.simulationChecks);
        if (Array.isArray(saved.hardwareChecks)) setHardwareChecks(saved.hardwareChecks);
        if (Array.isArray(saved.evidenceChecks)) setEvidenceChecks(saved.evidenceChecks);
        setSaveMessage("Saved workspace data loaded.");
      } else {
        setParts(isSoftwareProject(project) ? starterSoftwareTools : starterParts);
      }
      setLoadingSavedData(false);
    }
    loadWorkspaceData();
    return () => { active = false; };
  }, [project?.id]);

  async function saveWorkspaceData() {
    if (!project?.id) {
      setSaveMessage("This project has no database ID, so its workspace data cannot be saved.");
      return;
    }
    setSaving(true);
    setSaveMessage("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData?.user) {
      setSaving(false);
      setSaveMessage("Please sign in again before saving your workspace.");
      return;
    }
    const { data: existing, error: loadError } = await supabase.from("project_workspace_data").select("workspace_data").eq("project_id", project.id).maybeSingle();
    if (loadError) {
      setSaving(false);
      setSaveMessage("Could not load existing workspace before saving: " + loadError.message);
      return;
    }
    const workspaceData = {
      ...(existing?.workspace_data || {}),
      parts, calcType, a, b, c, simVoltage, simCurrent, simHours, simEfficiency,
      observations, measurements, fileNotes, designChecks, simulationChecks, hardwareChecks, evidenceChecks,
      savedAt: new Date().toISOString(),
    };
    const { error } = await supabase.from("project_workspace_data").upsert({
      project_id: project.id,
      user_id: authData.user.id,
      workspace_data: workspaceData,
      updated_at: new Date().toISOString(),
    }, { onConflict: "project_id" });
    setSaving(false);
    setSaveMessage(error ? `Save failed: ${error.message}` : "Workspace saved to Supabase.");
  }

  const calc = useMemo(() => {
    const requiredInputs = calcType === "netpower" ? [a, b, c] : [a, b];
    if (requiredInputs.some((value) => String(value).trim() === "")) {
      return { value: null, unit: "", formula: "Complete all required inputs.", steps: "Enter a value in every field used by this calculation." };
    }

    const x = Number(a), y = Number(b), z = Number(c);
    if (![x, y].every(Number.isFinite) || (calcType === "netpower" && !Number.isFinite(z))) {
      return { value: null, unit: "", formula: "Enter valid numbers.", steps: "Use numeric values for all required inputs." };
    }
    if (calcType === "netpower" && (z < 0 || z > 100)) {
      return { value: null, unit: "W", formula: "Efficiency must be between 0 and 100%.", steps: "Enter a realistic efficiency from 0% to 100%." };
    }
    if (calcType === "power" && (x < 0 || y < 0)) return { value: null, unit: "W", formula: "Voltage and current must be non-negative.", steps: "Check the entered voltage and current values." };
    if (calcType === "ohms" && x < 0) return { value: null, unit: "A", formula: "Voltage must be non-negative.", steps: "Check the entered voltage value." };
    if (calcType === "energy" && (x < 0 || y < 0)) return { value: null, unit: "Wh", formula: "Power and time must be non-negative.", steps: "Check the entered power and time values." };
    if (calcType === "torque" && (x < 0 || y < 0)) return { value: null, unit: "N·m", formula: "Force and radius must be non-negative.", steps: "Enter non-negative force and radius magnitudes." };
    if (calcType === "efficiency" && x < 0) return { value: null, unit: "%", formula: "Output power must be non-negative.", steps: "Check the entered output power." };
    if (calcType === "power") return { value: x * y, unit: "W", formula: "P = V × I", steps: "Known: V = " + x + " V, I = " + y + " A. Substitute: P = " + x + " × " + y + " = " + (x * y) + " W." };
    if (calcType === "ohms") return y <= 0 ? { value: null, unit: "A", formula: "I = V / R (resistance must be greater than zero)", steps: "Resistance R must be greater than zero." } : { value: x / y, unit: "A", formula: "I = V / R", steps: "Known: V = " + x + " V, R = " + y + " Ω. Substitute: I = " + x + " / " + y + " = " + (x / y) + " A." };
    if (calcType === "energy") return { value: x * y, unit: "Wh", formula: "E = P × t (hours)", steps: "Known: P = " + x + " W, t = " + y + " h. Substitute: E = " + x + " × " + y + " = " + (x * y) + " Wh. Assumes constant power." };
    if (calcType === "torque") return { value: x * y, unit: "N·m", formula: "τ = F × r (force perpendicular to radius)", steps: "Known: F = " + x + " N, r = " + y + " m. For perpendicular force: τ = " + x + " × " + y + " = " + (x * y) + " N·m. For angled force, use τ = rF sin(θ)." };
    if (calcType === "efficiency") return y <= 0 ? { value: null, unit: "%", formula: "η = Pout / Pin × 100 (input must be greater than zero)", steps: "Input power Pin must be greater than zero." } : { value: x / y * 100, unit: "%", formula: "η = Pout / Pin × 100", steps: "Known: Pout = " + x + " W, Pin = " + y + " W. Substitute: η = (" + x + " / " + y + ") × 100 = " + (x / y * 100) + "%. Check any result above 100%." };
    return { value: x * y * (z / 100), unit: "W", formula: "Pnet = V × I × efficiency fraction", steps: "Known: V = " + x + " V, I = " + y + " A, efficiency = " + z + "%. Pnet = " + x + " × " + y + " × (" + z + "/100) = " + (x * y * (z / 100)) + " W." };
  }, [a, b, c, calcType]);

  const sim = useMemo(() => {
    const v = Number(simVoltage), i = Number(simCurrent), h = Number(simHours), eff = Number(simEfficiency);
    if (![v, i, h, eff].every(Number.isFinite) || v < 0 || i < 0 || h < 0 || eff < 0 || eff > 100) return null;
    const inputPower = v * i;
    return { inputPower, outputPower: inputPower * eff / 100, energyWh: inputPower * eff / 100 * h, runtime: i > 0 ? null : "n/a" };
  }, [simVoltage, simCurrent, simHours, simEfficiency]);

  const chartPoints = useMemo(() => {
    return measurements.split(/\n/).map((line) => line.trim()).filter(Boolean).map((line) => line.split(",").map(Number)).filter((pair) => pair.length >= 2 && pair.every(Number.isFinite));
  }, [measurements]);
  const chartStats = useMemo(() => {
    if (!chartPoints.length) return null;
    const xs = chartPoints.map((point) => point[0]);
    const ys = chartPoints.map((point) => point[1]);
    const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
    return {
      count: chartPoints.length,
      xMin: Math.min(...xs), xMax: Math.max(...xs), xMean: average(xs),
      yMin: Math.min(...ys), yMax: Math.max(...ys), yMean: average(ys),
    };
  }, [chartPoints]);
  const report = useMemo(() => {
    return `# Engineering Project Report Draft

## Project
**${project?.title || "Untitled project"}**

**Domain:** ${project?.engineering_domain || "Not specified"}  
**Budget (GHS):** ${project?.budget_ghs ?? "Not provided"}

## 1. Problem statement
${project?.description || "Describe the engineering problem, who it affects, and why a solution is needed."}

## 2. Aim and objectives
- State the main measurable aim.
- Define specific, testable objectives.
- Identify performance targets and constraints.

## 3. Proposed design
Describe the system architecture, inputs, processing, outputs, power requirements, interfaces and safety protections. Attach a block diagram and schematic when available.

## 4. Components and methods
${parts.map((p) => `- ${p.name} — quantity ${p.qty} ${p.unit}; status: ${p.status}`).join("\n")}

## 5. Calculations and assumptions
Record equations, substituted values, units, assumptions, source references and uncertainty. Independently verify safety-critical calculations.

## 6. Testing and results
${observations}

## 7. Discussion and limitations
Compare measured results with targets. Discuss error sources, limitations and improvements.

## 8. Conclusion and next steps
Summarise only what the evidence supports, then list remaining tests and actions.

> Draft scaffold only. Add verified measurements, references, diagrams and institution-specific formatting before submission.`;
  }, [project, parts, observations]);

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessage(label + " copied.");
    } catch {
      setCopiedMessage("Clipboard access was blocked. Select and copy the text manually.");
    }
  }
  function downloadText(filename, text, mime = "text/plain") {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click();
    URL.revokeObjectURL(url);
  }
  function addPart(event) {
    event.preventDefault();
    if (!partName.trim()) return;
    setParts((current) => [...current, { name: partName.trim(), qty: Math.max(1, Number(partQty) || 1), unit: "pcs", status: "Not checked", notes: "Confirm exact part and rating" }]);
    setPartName(""); setPartQty("1");
  }

  async function optimizeBom() {
    if (!project?.id) {
      setBomNotice("Open a saved project workspace before asking AI to revise its item list.");
      return;
    }
    setBomBusy(true); setBomNotice(""); setBomSuggestion(null);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const meta = authData?.user?.user_metadata || {};
      const softwareOnly = isSoftwareProject(project);
      const request = `Review and revise this engineering project's item list to fit its budget. Return ONLY valid JSON (no Markdown) shaped as {"summary":"brief explanation","project_type":"SOFTWARE-ONLY, HARDWARE-ONLY, or HYBRID","items":[{"name":"item name","qty":1,"unit":"pcs/tool/set","status":"Not checked","notes":"why needed and compatibility notes","action":"keep/add/replace","estimated_unit_cost_ghs":null}]}. Classify from the actual project title, description and domain; use HYBRID only if both physical hardware and software are genuinely needed. For a SOFTWARE-ONLY project, list software tools/dependencies/services only and no physical materials. For a HARDWARE-ONLY project, list physical parts/materials/tools only and do not add generic software tools. Keep only necessary items, add missing essentials, replace unnecessary or unaffordable items with compatible lower-cost options, and omit items that are not required. Respect the budget ceiling and prioritize a minimum viable version. Set estimated_unit_cost_ghs to a reasonable estimate only when you have a basis; otherwise use null and state that price is unverified in notes. Never claim live availability. Use the location only to suggest what to check locally. Project: ${JSON.stringify({title:project.title,description:project.description,domain:project.engineering_domain,budget_ghs:project.budget_ghs,project_type:project.project_type})}. Profile context: ${JSON.stringify({user_type:meta.user_type,programme:meta.programme,location:meta.location})}. Existing item list: ${JSON.stringify(parts)}. Current default inventory classification: ${softwareOnly ? "software tools" : "physical engineering items"}.`;
      const { data, error } = await supabase.functions.invoke("drinel-assistant", {
        body: { message: request, project: { title: project.title, description: project.description, engineering_domain: project.engineering_domain, budget_ghs: project.budget_ghs }, profile: { user_type: meta.user_type, programme: meta.programme, location: meta.location } }
      });
      if (error) throw error;
      const answer = data?.answer || data?.message || "";
      const fenced = answer.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      const candidate = fenced ? fenced[1] : answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1);
      const parsed = JSON.parse(candidate);
      if (!Array.isArray(parsed.items) || !parsed.items.length) throw new Error("The AI did not return a usable item list. Try again.");
      const items = parsed.items.filter((item) => item && typeof item.name === "string" && item.name.trim()).slice(0, 40).map((item) => ({
        name: item.name.trim().slice(0, 140),
        qty: Math.max(1, Math.round(Number(item.qty) || 1)),
        unit: typeof item.unit === "string" && item.unit.trim() ? item.unit.trim().slice(0, 20) : (softwareOnly ? "tool" : "pcs"),
        status: ["Already available", "To source", "Not checked", "Not required"].includes(item.status) ? item.status : "Not checked",
        notes: [typeof item.notes === "string" ? item.notes.trim() : "", Number.isFinite(Number(item.estimated_unit_cost_ghs)) && item.estimated_unit_cost_ghs !== null ? "Estimated unit cost: GHS " + Number(item.estimated_unit_cost_ghs).toFixed(2) + " (verify before purchase)." : "Price not verified."].filter(Boolean).join(" "),
        action: ["keep", "add", "replace"].includes(String(item.action).toLowerCase()) ? String(item.action).toLowerCase() : "keep"
      }));
      if (!items.length) throw new Error("No valid items were returned.");
      setBomSuggestion({ summary: typeof parsed.summary === "string" ? parsed.summary : "Review this proposed list before applying it.", project_type: parsed.project_type || "Not classified", items });
      setBomNotice("AI proposal ready. Nothing has changed yet; review it and apply only if it makes sense.");
    } catch (error) {
      setBomNotice("Could not create an AI item-list proposal: " + (error?.message || "Unknown error"));
    } finally { setBomBusy(false); }
  }

  const tabs = [
    ["Design", Wrench], ["Components", Box], ["Calculations", Calculator],
    ["Simulations", FlaskConical], ["Graphs", LineChart], ["Code & Hardware", Code2],
    ["Reports", FileText], ["Files & Notes", GitBranch],
  ];

  return <div className="engineering-tools">
    <div className="engineering-heading"><div><p className="eyebrow"><Activity size={14}/> ENGINEERING WORKBENCH</p><h2>Build, calculate, test and document</h2><p>Practical starter tools for this project. Review assumptions and validate results before using them in a real build.</p></div><button className="primary-button" onClick={saveWorkspaceData} disabled={saving || loadingSavedData}>{saving ? "Saving..." : loadingSavedData ? "Loading saved work..." : "Save workspace"}</button></div>
    {saveMessage && <div className="tool-notice" role="status">{saveMessage}<button onClick={() => setSaveMessage("")}>Dismiss</button></div>}
    <div className="engineering-tabs" role="tablist">{tabs.map(([name, Icon]) => <button key={name} className={tab === name ? "selected" : ""} onClick={() => setTab(name)} role="tab" aria-selected={tab === name}><Icon size={15}/>{name}</button>)}</div>
    {copiedMessage && <div className="tool-notice" role="status">{copiedMessage}<button onClick={() => setCopiedMessage("")}>Dismiss</button></div>}

    {tab === "Design" && <div className="tool-grid">
      <section className="panel tool-panel"><ToolTitle icon={GitBranch} title="System architecture" /><p className="tool-muted">Use this sequence as a first-pass architecture; adapt each block to the actual problem.</p><div className="architecture-flow">{["Problem / inputs","Sensor or data source","Controller / processing","Actuator or output","Measurement & validation"].map((s,i)=><React.Fragment key={s}><div className="architecture-node"><small>0{i+1}</small><strong>{s}</strong></div>{i<4&&<span className="architecture-arrow">→</span>}</React.Fragment>)}</div><label className="tool-field">Project-specific design notes<textarea value={fileNotes} onChange={(e)=>setFileNotes(e.target.value)} placeholder="Interfaces, dimensions, operating conditions, constraints..." rows={4}/></label><button className="primary-button" onClick={()=>downloadText("drinel-design-notes.txt",fileNotes || "No design notes entered.")}>Export design notes</button></section>
      <section className="panel tool-panel"><ToolTitle icon={CheckCircle2} title="Design review gates"/>{["Define measurable requirements and acceptance criteria","Draw a block diagram and interface list","Check component ratings and compatibility","Estimate power, thermal and mechanical loads","Identify hazards, failure modes and safeguards","Plan calibration, repeatability and test evidence"].map((item,i)=><label className="review-check" key={item}><input type="checkbox" checked={designChecks.includes(item)} onChange={(e)=>setDesignChecks((current)=>e.target.checked?[...current,item]:current.filter((value)=>value!==item))}/><span>{item}</span></label>)}<p className="tool-footnote">Use Save workspace to keep checklist progress with this project.</p></section>
    </div>}

    {tab === "Components" && <div className="panel tool-panel"><ToolTitle icon={Box} title={isSoftwareProject(project) ? "Software tools & dependencies" : "Bill of materials (BOM)"}/><p className="tool-muted">{isSoftwareProject(project) ? "Software-only project inventory. No physical components are listed. Track required tools, dependencies and deployment services." : "Track physical parts and sourcing status. No live supplier prices are implied."}</p><div className="bom-ai-actions"><button className="secondary-button" onClick={optimizeBom} disabled={bomBusy || loadingSavedData}><Sparkles size={15}/>{bomBusy ? "Reviewing…" : "Ask Drinel to optimize list"}</button>{bomBusy&&<LoaderCircle size={15} className="spin"/>}</div>{bomNotice&&<div className="tool-notice" role="status">{bomNotice}</div>}{bomSuggestion&&<div className="bom-suggestion"><div className="bom-suggestion-head"><div><strong>Proposed {bomSuggestion.project_type} list</strong><p>{bomSuggestion.summary}</p></div><button className="icon-button" onClick={()=>setBomSuggestion(null)} aria-label="Dismiss proposal"><X size={15}/></button></div><div className="bom-suggestion-items">{bomSuggestion.items.map((item,index)=><div key={item.name+"-"+index}><span className={"bom-action-tag "+item.action}>{item.action}</span><strong>{item.name}</strong><small>{item.qty} {item.unit} · {item.notes}</small></div>)}</div><div className="bom-ai-actions"><button className="primary-button" onClick={()=>{setParts(bomSuggestion.items.map(({action,...item})=>item));setBomNotice("Proposed list applied in this browser. Click Save workspace to persist it.");setBomSuggestion(null);}}>Apply proposed list</button><button className="secondary-button" onClick={()=>setBomSuggestion(null)}>Discard</button></div></div>}<form className="add-part-form" onSubmit={addPart}><input value={partName} onChange={(e)=>setPartName(e.target.value)} placeholder="Component / material name" aria-label="Component name" required/><input type="number" min="1" value={partQty} onChange={(e)=>setPartQty(e.target.value)} aria-label="Quantity"/><button className="primary-button"><Plus size={15}/> Add item</button></form><div className="bom-table"><div className="bom-row bom-head"><span>Item</span><span>Qty</span><span>Availability</span><span>Action</span></div>{parts.map((p,i)=><div className="bom-row" key={p.name+"-"+i}><div><strong>{p.name}</strong><small>{p.notes}</small></div><span>{p.qty} {p.unit}</span><select value={p.status} onChange={(e)=>setParts((current)=>current.map((part,j)=>j===i?{...part,status:e.target.value}:part))}><option>Not checked</option><option>Already available</option><option>To source</option><option>Not required</option></select><button className="icon-button" title="Remove component" onClick={()=>setParts((current)=>current.filter((_,j)=>j!==i))}><Trash2 size={15}/></button></div>)}</div><button className="secondary-button" onClick={()=>downloadText("drinel-bom.csv","Item,Quantity,Unit,Availability,Notes\n"+parts.map(p=>[p.name,p.qty,p.unit,p.status,p.notes].map(v=>String(v).includes(",") || String(v).includes(String.fromCharCode(34)) ? String.fromCharCode(34)+String(v).replaceAll(String.fromCharCode(34),String.fromCharCode(34)+String.fromCharCode(34))+String.fromCharCode(34) : String(v)).join(",")).join("\n"),"text/csv")}>Export BOM as CSV</button></div>}

    {tab === "Calculations" && <div className="tool-grid"><section className="panel tool-panel"><ToolTitle icon={Calculator} title="Engineering calculation lab"/><label className="tool-field">Calculation<select value={calcType} onChange={(e)=>setCalcType(e.target.value)}><option value="power">Electrical power (P = V × I)</option><option value="ohms">Ohm's law current (I = V / R)</option><option value="energy">Energy (E = P × time)</option><option value="torque">Torque (τ = F × r)</option><option value="efficiency">Efficiency (%)</option><option value="netpower">Efficiency-adjusted power</option></select></label><div className="tool-input-grid"><label className="tool-field">{calcType==="torque"?"Force (N)":calcType==="energy"?"Power (W)":calcType==="efficiency"?"Output power (W)":"Voltage / input (V or W)"}<input type="number" value={a} onChange={(e)=>setA(e.target.value)} step="any"/></label><label className="tool-field">{calcType==="torque"?"Radius (m)":calcType==="energy"?"Time (h)":calcType==="efficiency"?"Input power (W)":calcType==="ohms"?"Resistance (Ω)":"Current / multiplier"}<input type="number" value={b} onChange={(e)=>setB(e.target.value)} step="any"/></label>{calcType==="netpower"&&<label className="tool-field">Efficiency (%)<input type="number" min="0" max="100" value={c} onChange={(e)=>setC(e.target.value)} step="any"/></label>}</div><div className="calc-result"><span>Formula: {calc.formula}</span><strong>{calc.value===null?"Check inputs":Number(calc.value.toFixed(4)).toLocaleString()} {calc.unit}</strong><p className="calc-working">{calc.steps}</p><small>Check units and assumptions. These simple equations are not a substitute for a complete design review.</small></div><button className="secondary-button" onClick={()=>copyText(`Project: ${project?.title || "Untitled project"}\nFormula: ${calc.formula}\nWorking: ${calc.steps || "Enter valid inputs to show the calculation steps."}\nResult: ${calc.value===null?"Check inputs":calc.value+" "+calc.unit}`,"Calculation record")}><Copy size={14}/> Copy calculation record</button><button className="secondary-button" onClick={()=>downloadText("drinel-calculation-record.txt",`Project: ${project?.title || "Untitled project"}\nFormula: ${calc.formula}\nWorking: ${calc.steps || "Enter valid inputs to show the calculation steps."}\nResult: ${calc.value===null?"Check inputs":calc.value+" "+calc.unit}\n\nReminder: verify units, assumptions, and safety-critical values independently.`)}><FileText size={14}/> Download record</button></section><section className="panel tool-panel"><ToolTitle icon={CheckCircle2} title="Calculation record"/><p className="tool-muted">For a defensible engineering calculation, record:</p><ol className="tool-list"><li>Known values with SI units.</li><li>Equation and source/reference.</li><li>Assumptions and boundary conditions.</li><li>Substitution and intermediate steps.</li><li>Result with units and significant figures.</li><li>Safety factor / tolerance where relevant.</li></ol><p className="tool-footnote">The calculation above runs in your browser. It is not saved as a database record.</p></section></div>}

    {tab === "Simulations" && <div className="tool-grid"><section className="panel tool-panel"><ToolTitle icon={FlaskConical} title="Power and energy scenario"/><p className="tool-muted">A transparent steady-state estimate, not a physics simulation or prediction of real-world performance.</p><div className="tool-input-grid"><label className="tool-field">Voltage (V)<input type="number" min="0" step="any" value={simVoltage} onChange={(e)=>setSimVoltage(e.target.value)}/></label><label className="tool-field">Current (A)<input type="number" min="0" step="any" value={simCurrent} onChange={(e)=>setSimCurrent(e.target.value)}/></label><label className="tool-field">Operating time (h)<input type="number" min="0" step="any" value={simHours} onChange={(e)=>setSimHours(e.target.value)}/></label><label className="tool-field">Overall efficiency (%)<input type="number" min="0" max="100" step="any" value={simEfficiency} onChange={(e)=>setSimEfficiency(e.target.value)}/></label></div>{sim?<div className="simulation-results"><div><span>Input power</span><strong>{sim.inputPower.toFixed(2)} W</strong></div><div><span>Estimated useful output</span><strong>{sim.outputPower.toFixed(2)} W</strong></div><div><span>Estimated useful energy</span><strong>{sim.energyWh.toFixed(2)} Wh</strong></div></div>:<p className="tool-error">Enter non-negative values and efficiency from 0 to 100%.</p>}<p className="tool-footnote">This assumes constant voltage/current and fixed efficiency. Real systems have transients, thermal effects, changing loads and measurement uncertainty.</p></section><section className="panel tool-panel"><ToolTitle icon={ShieldCheckIcon} title="Simulation validation plan"/>{["State the model boundary and assumptions","Use measured or sourced input parameters","Check units and compare against a hand calculation","Run low / nominal / high parameter cases","Compare output with measured data","Record uncertainty and model limitations"].map(item=><label className="review-check" key={item}><input type="checkbox" checked={simulationChecks.includes(item)} onChange={(e)=>setSimulationChecks((current)=>e.target.checked?[...current,item]:current.filter((value)=>value!==item))}/><span>{item}</span></label>)}</section></div>}

    {tab === "Graphs" && <div className="panel tool-panel"><ToolTitle icon={LineChart} title="Measurement plotter"/><p className="tool-muted">Paste X,Y pairs or import a CSV file. A header row is allowed and non-numeric rows are skipped.</p><label className="tool-field">Import CSV / text data<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={async(e)=>{const file=e.target.files?.[0];if(!file)return;if(file.size>1000000){setSaveMessage("Keep graph data files under 1 MB.");return;}try{setMeasurements(await file.text());setSaveMessage("Imported "+file.name+". Review the columns and units before analysis.");}catch{setSaveMessage("Could not read that data file.");}}}/></label><label className="tool-field">Data (x,y)<textarea rows={7} value={measurements} onChange={(e)=>setMeasurements(e.target.value)}/></label>{chartPoints.length>=2?<div className="measurement-chart"><svg viewBox="0 0 720 260" role="img" aria-label="Scatter plot of entered measurements"><line x1="55" y1="20" x2="55" y2="220" stroke="currentColor" opacity=".5"/><line x1="55" y1="220" x2="690" y2="220" stroke="currentColor" opacity=".5"/>{chartPoints.map((p,i)=>{const xs=chartPoints.map(q=>q[0]),ys=chartPoints.map(q=>q[1]);const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);return <circle key={i} cx={55+(p[0]-xmin)/(xmax-xmin||1)*620} cy={210-(p[1]-ymin)/(ymax-ymin||1)*175} r="4" fill="#7383ff"><title>{p[0]}, {p[1]}</title></circle>})}<polyline points={chartPoints.map(p=>{const xs=chartPoints.map(q=>q[0]),ys=chartPoints.map(q=>q[1]);const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);return `${55+(p[0]-xmin)/(xmax-xmin||1)*620},${210-(p[1]-ymin)/(ymax-ymin||1)*175}`}).join(" ")} fill="none" stroke="#23d9cf" strokeWidth="2"/></svg><div className="chart-axis-labels"><span>X: first column</span><span>Y: second column</span><span>{chartPoints.length} points</span></div></div>:<p className="tool-error">Enter at least two valid numeric X,Y pairs.</p>}{chartStats&&<div className="data-summary-grid"><div><span>Valid points</span><strong>{chartStats.count}</strong></div><div><span>Y average</span><strong>{chartStats.yMean.toFixed(4)}</strong></div><div><span>Y minimum</span><strong>{chartStats.yMin.toFixed(4)}</strong></div><div><span>Y maximum</span><strong>{chartStats.yMax.toFixed(4)}</strong></div><div><span>X range</span><strong>{chartStats.xMin.toFixed(3)} – {chartStats.xMax.toFixed(3)}</strong></div></div>}<p className="tool-footnote">Summary values are descriptive statistics only. Confirm column meanings, units, sampling method and outliers before drawing engineering conclusions.</p><button className="secondary-button" onClick={()=>downloadText("drinel-measurements.csv","x,y\n"+chartPoints.map(p=>p.join(",")).join("\n"),"text/csv")}>Export cleaned data as CSV</button></div>}

    {tab === "Code & Hardware" && <div className="tool-grid"><section className="panel tool-panel"><ToolTitle icon={Code2} title="Microcontroller starter code"/><p className="tool-muted">Generic Arduino-compatible sketch scaffold. Confirm your board, pin map, sensor library and voltage levels before flashing.</p><pre className="code-preview"><code>{starterCode}</code></pre><button className="secondary-button" onClick={()=>copyText(starterCode,"Starter code")}><Copy size={14}/> Copy code</button><button className="secondary-button" onClick={()=>downloadText("drinel-starter.ino",starterCode)}>Download .ino</button></section><section className="panel tool-panel"><ToolTitle icon={Wrench} title="Hardware bring-up checklist"/>{["Confirm board variant and USB/serial driver","Check sensor pinout and logic voltage","Use a regulated supply with sufficient current","Verify common ground where required","Test each sensor independently before integration","Add fault handling and safe-state behaviour","Document pin map and firmware version"].map(item=><label className="review-check" key={item}><input type="checkbox" checked={hardwareChecks.includes(item)} onChange={(e)=>setHardwareChecks((current)=>e.target.checked?[...current,item]:current.filter((value)=>value!==item))}/><span>{item}</span></label>)}<p className="tool-footnote">Starter code is illustrative; it has not been compiled against your exact board or sensor.</p></section></div>}

    {tab === "Reports" && <div className="panel tool-panel"><ToolTitle icon={FileText} title="Engineering report draft generator"/><p className="tool-muted">Generates a structured outline using this project's title, description and current BOM. Replace placeholders with verified work and follow your department's format.</p><label className="tool-field">Test observations / methods<textarea rows={4} value={observations} onChange={(e)=>setObservations(e.target.value)}/></label><pre className="report-preview">{report}</pre><div className="tool-actions"><button className="primary-button" onClick={()=>downloadText("drinel-report-draft.md",report,"text/markdown")}>Download report draft</button><button className="secondary-button" onClick={()=>copyText(report,"Report draft")}><Copy size={14}/> Copy report</button></div></div>}

    {tab === "Files & Notes" && <div className="tool-grid"><section className="panel tool-panel"><ToolTitle icon={FileText} title="Project notes"/><label className="tool-field">Working notes<textarea rows={10} value={fileNotes} onChange={(e)=>setFileNotes(e.target.value)} placeholder="Decisions, references, TODOs, test setup, risks..."/></label><div className="tool-actions"><button className="primary-button" onClick={()=>downloadText("drinel-project-notes.txt",fileNotes)}>Export notes</button><button className="secondary-button" onClick={()=>copyText(fileNotes,"Project notes")}><Copy size={14}/> Copy notes</button></div><p className="tool-footnote">Use Save workspace to keep these notes with this project.</p></section><section className="panel tool-panel"><ToolTitle icon={GitBranch} title="Evidence to collect"/>{["Requirements and literature references","Block diagram, schematic and CAD drawings","Component datasheets and supplier quotations","Raw measurements with units and timestamps","Photos, firmware versions and test logs","Analysis scripts, plots and uncertainty estimates","Final report and presentation files"].map(item=><label className="review-check" key={item}><input type="checkbox" checked={evidenceChecks.includes(item)} onChange={(e)=>setEvidenceChecks((current)=>e.target.checked?[...current,item]:current.filter((value)=>value!==item))}/><span>{item}</span></label>)}</section></div>}
  </div>;
}

function ToolTitle({icon:Icon,title}) { return <div className="tool-title"><Icon size={17}/><h3>{title}</h3></div>; }
function ShieldCheckIcon() { return <CheckCircle2 size={17}/>; }
