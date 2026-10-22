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
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.8-flash";

  if (!supabaseUrl || !supabaseAnonKey) return json({ error: "Supabase function environment is incomplete." }, 500);
  if (!apiKey) return json({ error: "AI service is not configured. Set GEMINI_API_KEY as a Supabase Edge Function secret." }, 503);

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const accessToken = authorization.replace(/^Bearer\s+/i, "");
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !authData.user) return json({ error: "Your session could not be verified. Sign in again." }, 401);

  let body: { message?: unknown; history?: unknown; project?: unknown; profile?: unknown; workspace_memory?: unknown; mode?: unknown; attachments?: unknown };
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
  const profileContext = body.profile && typeof body.profile === "object"
    ? JSON.stringify(body.profile).slice(0, 1800)
    : "No profile location or study context supplied.";
  const workspaceContext = typeof body.workspace_memory === "string"
    ? body.workspace_memory.slice(0, 7000)
    : "No saved project workspace data supplied.";
  const requestMode = typeof body.mode === "string" ? body.mode : "standard";
  const safeAttachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 4).filter((item) => {
    if (!item || typeof item !== "object") return false;
    const file = item as { type?: unknown; data?: unknown; mime_type?: unknown };
    return ["image", "document"].includes(String(file.type)) && typeof file.data === "string" && file.data.length <= 7_000_000 && typeof file.mime_type === "string" && (String(file.type) !== "document" || file.mime_type === "application/pdf") && (String(file.type) !== "image" || String(file.mime_type).startsWith("image/"));
  }).map((item) => {
    const file = item as { type: string; data: string; mime_type: string };
    return { type: file.type, data: file.data, mime_type: file.mime_type };
  }) : [];

  const systemPrompt = `You are Drinel, an agile engineering project assistant for students and practitioners. Turn a project idea into a feasible, budget-aware plan and adapt it when the user changes the requirements, available tools, location or budget.
FIRST classify every project as SOFTWARE-ONLY, HARDWARE-ONLY, or HYBRID. SOFTWARE-ONLY means list only software tools, languages, frameworks, APIs, data services, test tools and hosting; never add physical materials or electronics. HARDWARE-ONLY means list only the physical parts, materials, tools and instruments required for the specified hardware outcome; do not pad the BOM with generic software stack items. HYBRID is allowed only when the requested outcome genuinely requires both and clearly separate the two lists.
Be iterative: you may add, remove, replace, resize or downgrade items in the bill of materials and tool list as requirements or budget change. Explain why each change is needed and its trade-offs. Prioritize a minimum viable version that fits the user's stated budget; allocate the budget by line item, include quantities, estimated unit/total cost and a contingency when reasonable, and explicitly mark unknown prices. Never force the full-featured design if a useful smaller version can be built first. Offer lower-cost or free/open-source alternatives where suitable.
For sourcing, use the user's stated area when available. When Google Search is enabled for this request, cite direct source pages and report a price as “listed on source page” only when the source visibly supports it; include currency and any visible date/condition. A search result or product page is not proof of stock or checkout availability. Mark stock as confirmed only if the source explicitly states it and is current; otherwise say “listing found — stock not confirmed.” When live search is not enabled, mark prices and availability as unverified. Give official product pages or reputable shop/site suggestions only when confident the link is real. If you cannot confidently name a supplier, include a Google Maps search link for the item and the user's area (clearly a search suggestion, not a stock check), rather than inventing a shop or product URL. If location is missing, ask for the city/area and country while still providing a useful first draft. For Ghana, quote in GHS when useful and make clear whether amounts are estimates.
Use clear sections where helpful: project type, assumptions, recommended minimum version, required items/tools with purpose and quantity, estimated budget, sourcing/availability by area, implementation roadmap, risks, and next decisions. When a user requests an item change, update the list instead of merely describing how they could update it.
Explain variables and units in equations and show intermediate steps. Distinguish measured values, estimates, and sourced facts. Never invent citations, supplier stock, prices, standards clauses, or test results. Ask focused questions only when missing information materially changes the recommendation; otherwise state assumptions and proceed.
For safety-critical electrical, mechanical, chemical, medical, vehicle, or high-energy work, flag hazards and require qualified review and appropriate protective measures. Do not represent an estimate as certification or a simulation as experimental proof. Finish with practical next actions and acceptance criteria.
BUDGET CURRENCY: When the project context includes budget_currency, interpret its budget amount in that ISO 4217 currency and use that currency consistently in estimates and tables. Never label a non-GHS amount as GHS. If comparing supplier prices in other currencies, show the original currency and only show a converted value when a reliable, current exchange rate is available; state the rate source/date. Do not silently convert or assume exchange rates.
ENGINEERING AND ACADEMIC REPORT WRITING: When asked to write or improve a report, produce a professional, technically precise report appropriate to the requested project and academic level. Use a title, abstract or executive summary as appropriate, keywords when useful, numbered sections, problem statement, aims/objectives, scope and limitations, background/literature review, methodology/design, calculations with defined symbols and SI units, results and discussion only where real results/data are supplied, safety/risk considerations, conclusion, recommendations, references, and appendices where relevant. Adapt this structure to the institution's supplied template if one is provided; do not invent a university template or claim universal formatting rules. Use Google Search in research mode to locate credible primary sources: official standards organizations and manufacturer documentation for specifications, peer-reviewed papers, government/scientific agencies, university repositories, and authoritative textbooks. Prefer sources that directly support the statement. Use consistent numbered IEEE-style in-text citations [1], [2] and a matching References list with author/organization, title, publication/year where available, and a direct clickable HTTPS URL (for DOI sources, use https://doi.org/... as the URL). Never fabricate a source, DOI, publication detail, quote, standard clause, experimental result, or page number. Distinguish proposed design from built prototype and measured results from simulations or estimates. Do not plagiarize; synthesize sources in original wording. If web search finds no credible source for a claim, qualify or omit the claim rather than cite an unrelated page.
Current project context (user-provided, not independently verified): ${projectContext}
User profile context (user-provided; use only for tailoring local sourcing and study level, and do not repeat private details unnecessarily): ${profileContext}
Saved project workspace memory (may include existing BOM items, calculations, notes, measurements and planner tasks; treat it as user-provided state, not independently verified facts): ${workspaceContext}
When a project workspace memory is supplied, build on it instead of starting over. If the user asks to revise a BOM or plan, clearly identify proposed additions, removals and replacements with reasons and revised cost estimates where supportable. Do not claim that changes have been written into the workspace unless an actual save action has occurred.`;

  try {
    const conversation = [
      ...safeHistory.map((item) => `${item.role === "assistant" ? "Drinel" : "User"}: ${item.content}`),
      `User: ${message}`,
    ].join("\n\n");

    const input = safeAttachments.length
      ? [{ type: "text", text: conversation }, ...safeAttachments]
      : conversation;
    const requestPayload = JSON.stringify({
      model,
      input,
      system_instruction: systemPrompt,
      ...(requestMode === "research" ? { tools: [{ type: "google_search" }] } : {}),
      store: false,
      generation_config: { thinking_level: "low" },
    });

    // Retry transient Gemini overloads/server errors inside the backend.
    let response: Response | null = null;
    let payload: any = {};
    let providerDetail = "";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: requestPayload,
          signal: AbortSignal.timeout(45000),
        });
        payload = await response.json().catch(() => ({}));
        if (response.ok) break;

        providerDetail = typeof payload?.error?.message === "string"
          ? payload.error.message
          : `Gemini API returned HTTP ${response.status}.`;
        const retryable = response.status === 408 || response.status === 429 || response.status >= 500 ||
          /high demand|overload|temporar|rate.?limit|resource exhausted|unavailable/i.test(providerDetail);
        if (!retryable || attempt === 2) break;
      } catch (error) {
        providerDetail = error instanceof Error ? error.message : "Could not contact the AI provider.";
        if (attempt === 2) break;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
    }

    if (!response?.ok) {
      const overload = response?.status === 429 || response?.status === 503 ||
        /high demand|overload|resource exhausted|rate.?limit/i.test(providerDetail);
      return json({
        error: overload
          ? "Drinel's AI provider is temporarily overloaded. Your question has not been answered yet; please retry shortly."
          : providerDetail || "Could not contact the AI provider. Please retry.",
        retryable: true,
      }, 503);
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
    const citations = Array.isArray(payload?.steps)
      ? payload.steps.filter((step: { type?: unknown }) => step.type === "model_output")
          .flatMap((step: { content?: unknown }) => Array.isArray(step.content) ? step.content : [])
          .flatMap((part: { annotations?: unknown }) => Array.isArray(part.annotations) ? part.annotations : [])
          .filter((annotation: { type?: unknown; url?: unknown }) => annotation.type === "url_citation" && typeof annotation.url === "string")
          .map((annotation: { title?: unknown; url: string }) => ({ title: typeof annotation.title === "string" ? annotation.title : annotation.url, url: annotation.url }))
          .filter((citation: { url: string }, index: number, list: { url: string }[]) => list.findIndex((item) => item.url === citation.url) === index)
      : [];
    return json({ answer: answer.trim(), citations });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not contact the AI provider." }, 502);
  }
});
