# Drinel

> **From Idea to Build.**

Drinel is an evolving engineering project workspace for engineering students, engineers, researchers, and technical builders.

It is designed to support a project through this lifecycle:

**Idea → Feasibility → Budget → Components → Design → Calculations → Code → Build → Test → Graphs → Report → Defense**

## Current working prototype

The React + Vite frontend is connected to Supabase for authentication and project records. The current project workspace includes:

- **Project setup:** title, problem description, engineering domain, project type, and optional budget in Ghana cedis.
- **Rule-based Project Blueprint:** domain-oriented starter components, calculations, risks, objectives, and roadmap.
- **Preliminary feasibility checklist:** record whether component groups are available or need sourcing. This is not live supplier verification or engineering certification.
- **Design Studio:** a starter system-architecture flow and a design review checklist.
- **Bill of Materials:** add/remove component rows, edit availability, and export the BOM as CSV.
- **Calculation Lab:** basic power, Ohm's law, energy, torque, efficiency, and efficiency-adjusted power calculations.
- **Scenario estimator:** estimate input power, useful output power, and energy from user-entered voltage, current, runtime, and efficiency.
- **Measurement plotter:** paste numeric X,Y data, inspect a simple plot, and export cleaned data as CSV.
- **Code & Hardware Lab:** generic Arduino-compatible starter sketch, hardware bring-up checklist, copy and download actions.
- **Report draft generator:** create a Markdown report scaffold from project context, BOM entries, and user-entered observations.
- **Project notes and evidence checklist:** edit and export project notes and retain an evidence-collection checklist.
- **AI Engineering Assistant:** project-aware chat backed by a secure Supabase Edge Function. It is configured to use an OpenAI-compatible chat-completions API; provider credentials remain server-side.
- **Engineering Knowledge Base:** searchable starter library of official and educational references, organized by subject and level. Links open the original publishers; the library does not pretend to have live-indexed or verified individual passages.
- **Smart Project Planner:** editable engineering lifecycle tasks, durations, target date, budget ceiling, progress tracking, and per-project Supabase persistence.
- **Project navigation:** the My Projects page opens saved projects and the Intelligence navigation exposes the assistant, knowledge library, and planner.
- **Workspace persistence:** use **Save workspace** to store the BOM, calculation inputs, simulation inputs, graph data, report observations, and design/working notes in Supabase; saved data is restored when reopening that project.

## Important prototype limitations

- The Project Blueprint remains rule-based. The AI Assistant requires the Edge Function deployment and a configured provider API key; it is not available until those setup steps are complete.
- Calculations and the scenario estimator are simple, transparent formulas; they are not a full physics simulator or a substitute for engineering review.
- Component availability is user-entered. The app does not yet verify current Ghanaian supplier stock or market prices.
- The Save workspace feature persists engineering-workbench data and checklist states after the database migration below has been applied. The Smart Project Planner stores its roadmap under the same project workspace row.
- The starter firmware is illustrative and has not been compiled for a specific board/sensor combination.
- Report output is a draft scaffold. Add verified data, references, diagrams, and your institution's required format before submission.

## Local development

Requirements: Node.js and npm.

1. Clone or pull the repository.
2. Install dependencies with `npm install`.
3. Create `.env.local` using the required Supabase project URL and anon key:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. In the Supabase SQL Editor, run `supabase/migrations/002_project_workspace_data.sql` once to create the secure workspace-data table and its Row Level Security policies.
5. Start the development server with `npm run dev`.
6. Check a production bundle with `npm run build`.

Never commit `.env.local` or expose Supabase secrets. Use only the public anon key in the frontend, with suitable Supabase Row Level Security policies enabled.


## Enable the AI Engineering Assistant

The UI and secure Edge Function are included in this repository. To activate live AI responses:

1. Install and sign in to the [Supabase CLI](https://supabase.com/docs/guides/cli) and link this local repository to your Supabase project.
2. Set the AI provider key as a **Supabase server-side secret**, not in `.env.local` and not in frontend code. In the Supabase dashboard, open **Edge Functions → Secrets** and add:
   - `DRINEL_AI_API_KEY`: your chosen provider's API key.
   - `DRINEL_AI_MODEL`: optional; defaults to `gpt-4o-mini`.
   - `DRINEL_AI_API_URL`: optional OpenAI-compatible chat-completions endpoint; defaults to `https://api.openai.com/v1/chat/completions`.
3. Deploy the function from the repository root:
   ```bash
   supabase functions deploy drinel-assistant
   ```
4. Sign in to Drinel and open **AI Assistant**. The function checks the signed-in user's Supabase session before contacting the provider.

The Edge Function does not require a new database migration. AI-provider usage may incur charges under the provider's terms. If the function is not deployed or the secret is missing, the UI displays a setup message and a non-AI starter checklist; it does not silently claim that a model answered.

## New Intelligence features

- The Knowledge Base is a curated link directory, not a retrieval-augmented generation system. Verify the original source, edition, date and relevant page before citing it in academic work.
- Planner task durations are rough estimates and do not account automatically for procurement delays, lab access or review time.
- AI responses are advisory. Independently verify equations, source claims, component ratings and safety-critical decisions.

## Product principle

A project should become a structured workspace, not just a chat. Drinel is being developed to keep requirements, hardware, software, calculations, experiments, documents, and decisions connected throughout a project's lifecycle.

## Development philosophy

- Build the smallest useful version first.
- Keep project context structured and editable.
- Make calculations and assumptions traceable.
- Distinguish measured data, sourced information, and estimates.
- Design for practical constraints, including local component availability and budget.
- Avoid implying a result is verified when it has not been tested.

## License

Private repository. Licensing will be decided before public release.
