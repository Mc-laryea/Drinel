# Drinel Technical Architecture

## 1. Architecture goal

Create a modular platform where project context is shared across AI, engineering calculations, data analysis, documents, and project management.

## 2. High-level layers

### Client

Web application providing:

- Authentication
- Dashboard
- Project workspaces
- AI interaction
- Data/graph workspace
- Document editor
- Project roadmap
- Settings

### Application/API layer

Responsible for:

- Authentication and authorization
- Project CRUD
- Project context
- AI orchestration
- File handling
- Calculation services
- Data analysis
- Report generation
- Usage limits
- Audit/history

### AI orchestration layer

AI should receive structured project context rather than only the latest chat message.

Core context objects:

- Project profile
- Requirements
- Constraints
- BOM
- Architecture
- Decisions
- Calculations
- Results
- Documents

Specialized capabilities can be routed through separate tools/services.

### Data layer

Initial logical entities:

- users
- projects
- project_requirements
- project_components
- project_budgets
- project_tasks
- calculations
- datasets
- charts
- documents
- references
- conversations
- generated_artifacts

### Storage

Use object storage for uploaded/generated files and structured database storage for project metadata.

## 3. Important engineering principle

AI-generated engineering results must be distinguishable from verified measurements and external information.

Every important generated value should ideally carry:

- Source
- Assumption
- Unit
- Timestamp where relevant
- Confidence/verification state

## 4. Future integrations

Potential integrations include:

- GitHub
- MATLAB/Simulink
- CAD platforms
- Circuit simulators
- Component/vendor data
- Academic search
- Cloud deployment
- IoT platforms

Integrations should be added only where they materially improve the workflow.
