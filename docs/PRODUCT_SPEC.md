# Drinel Product Specification

## 1. Product definition

Drinel is an engineering project copilot that helps users transform engineering problems and ideas into feasible, buildable, testable, and documentable projects.

## 2. Primary user journey

### Entry point

The user can start with either:

- A project idea
- A problem they want to solve
- A request for project ideas
- An existing project
- Existing experimental data
- An existing report or document

### Project generation flow

**User idea/problem**
→ understand intent
→ identify engineering domain
→ generate candidate concepts
→ evaluate feasibility
→ estimate resources
→ select project
→ create project workspace

### Project workspace

Every project should maintain structured context:

- Title
- Problem statement
- Aim
- Objectives
- Scope
- Requirements
- Constraints
- Engineering discipline
- Technologies
- Components
- Budget
- Availability
- Architecture
- Calculations
- Code
- Experiments
- Results
- Graphs
- References
- Report
- Presentation
- Defense preparation
- Tasks and milestones

## 3. Core modules

### A. Project Discovery

Generate and refine project ideas based on:

- Engineering discipline
- Academic level
- Interests
- Available technologies
- Budget
- Time available
- Available equipment
- Desired difficulty
- Problem area

### B. Feasibility Engine

Evaluate:

- Technical feasibility
- Cost feasibility
- Component availability
- Manufacturing/fabrication requirements
- Software requirements
- Skill requirements
- Schedule feasibility
- Major risks
- Alternative approaches

Outputs should include assumptions and confidence indicators.

### C. Bill of Materials and Budget

Generate:

- Component/material
- Quantity
- Purpose
- Estimated unit cost
- Estimated total
- Availability status
- Suggested alternatives

Prices must be presented as estimates unless supported by current sources.

### D. Engineering Workspace

Support engineering calculations, equations, design decisions, troubleshooting, and technical explanations.

### E. Code Assistant

Generate and explain project-specific code for supported technologies such as:

- Arduino
- ESP32
- Raspberry Pi
- Python
- MATLAB/Simulink
- C/C++
- JavaScript/TypeScript
- PLC/automation logic

Generated code must be tied to the project's architecture and requirements.

### F. Data and Graph Lab

Allow users to:

- Enter experimental data
- Upload datasets
- Clean/inspect data
- Generate engineering graphs
- Fit trends/regression where appropriate
- Calculate derived quantities
- Interpret results
- Export figures/tables

### G. Report Builder

Support:

- Proposal
- Chapters 1–5
- Methodology
- Results
- Discussion
- Conclusion
- Recommendations
- References

The report should inherit structured project context instead of requiring users to repeat information.

### H. Defense Coach

Generate:

- Presentation outline
- Slide content
- Speaker notes
- Examiner questions
- Technical questions
- Suggested answers
- Limitations
- Future-work questions

## 4. MVP acceptance principle

A user should be able to enter a rough project idea and receive a coherent project blueprint without manually constructing the entire plan.

## 5. Research basis

The initial product direction is informed by the engineering-student research dataset supplied for this project. The research highlighted difficulty with project selection, feasibility, implementation, calculations, programming, research, reports, and presentation/defense.

## 6. Non-goals for initial MVP

Avoid overloading the first release with:

- Full CAD authoring
- Full circuit simulation
- Full CFD/FEA simulation
- Large institutional ERP features
- Complex social networking
- Marketplace functionality

These can become integrations or later product modules.
