import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("DRINEL_ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign in to use the Drinel assistant." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";

  if (!supabaseUrl || !supabaseAnonKey) return json({ error: "Supabase function environment is incomplete." }, 500);
  if (!apiKey) return json({ error: "AI service is not configured. Set GEMINI_API_KEY as a Supabase Edge Function secret." }, 503);

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const accessToken = authorization.replace(/^Bearer\s+/i, "");
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !authData.user) return json({ error: "Your session could not be verified. Sign in again." }, 401);

  let body: { message?: unknown; history?: unknown; project?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Request body must be valid JSON." }, 400); }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return json({ error: "Enter an engineering question first." }, 400);
  if (message.length > 12000) return json({ error: "Keep each message under 12,000 characters." }, 413);

  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
  const safeHistory = history
    .filter((item): item is { role: string; content: string } =>
      !!item && typeof item === "object" &&
      ["user", "assistant"].includes(String((item as { role?: unknown }).role)) &&
      typeof (item as { content?: unknown }).content === "string")
    .map((item) => ({ role: item.role, content: item.content.slice(0, 6000) }));
  const projectContext = body.project && typeof body.project === "object"
    ? JSON.stringify(body.project).slice(0, 3000)
    : "No project selected.";

  const systemPrompt = `You are Drinel, a careful engineering project assistant for students and practitioners.
Help the user move from problem definition through feasibility, requirements, budget, design, calculations, component selection, code, building, testing, analysis, reporting, and defense.
Be practical, clear, structured, and educational. Explain variables and units in equations. Show assumptions and intermediate steps for calculations. Distinguish measured values, estimates, and sourced facts. Never invent citations, current supplier stock, prices, standards clauses, or test results; say when something must be checked against an original source. Ask focused questions when missing details materially affect the answer, but offer a useful first pass where possible.
For safety-critical electrical, mechanical, chemical, medical, vehicle, or high-energy work, flag hazards and require qualified review and appropriate protective measures. Do not represent an estimate as certification or a simulation as experimental proof. Prefer a concise plan with next actions and acceptance criteria.
Current project context (user-provided, not independently verified): ${projectContext}`;

  try {
    const conversation = [
      ...safeHistory.map((item) => `${item.role === "assistant" ? "Drinel" : "User"}: ${item.content}`),
      `User: ${message}`,
    ].join("\n\n");

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        model,
        input: conversation,
        system_instruction: systemPrompt,
        store: false,
        generation_config: { thinking_level: "low" },
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof payload?.error?.message === "string" ? payload.error.message : `Gemini API returned HTTP ${response.status}.`;
      return json({ error: detail }, 502);
    }
    const answer = typeof payload?.output_text === "string"
      ? payload.output_text
      : Array.isArray(payload?.steps)
        ? payload.steps
            .filter((step: { type?: unknown }) => step.type === "model_output")
            .flatMap((step: { content?: unknown }) => Array.isArray(step.content) ? step.content : [])
            .map((part: { type?: unknown; text?: unknown }) => part.type === "text" && typeof part.text === "string" ? part.text : "")
            .join("")
        : Array.isArray(payload?.outputs)
          ? payload.outputs.map((item: { text?: unknown; content?: unknown }) =>
              typeof item.text === "string" ? item.text :
              Array.isArray(item.content) ? item.content.map((part: { text?: unknown }) => typeof part.text === "string" ? part.text : "").join("") : ""
            ).join("")
          : "";
    if (!answer.trim()) {
      const status = typeof payload?.status === "string" ? payload.status : "unknown";
      return json({ error: `Gemini returned no text answer (interaction status: ${status}). Please retry. ` }, 502);
    }
    return json({ answer: answer.trim() });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not contact the AI provider." }, 502);
  }
});
