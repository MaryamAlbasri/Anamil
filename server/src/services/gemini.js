import { createError } from "../utils/httpError.js";

// Calls Google Gemini and returns its answer as a JavaScript object.
// Settings (server/.env locally, Environment on Render):
//   AI_API_KEY  your Gemini API key from https://aistudio.google.com (never commit it)
//   AI_MODEL    optional, the model to try first (default: gemini-3.5-flash-lite)
//
// Free Gemini models are sometimes overloaded ("high demand"). When that happens
// we try the next model in the list before giving up.
// Flash-Lite models are fast (1 to 2 seconds) and good enough for short answers like ours.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const BACKUP_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];
const TIMEOUT_MS = 12000; // per model
const TRY_NEXT_MODEL = [404, 429, 500, 503]; // not found, quota, Google error, overloaded

export async function generateJson({ prompt, schema, temperature = 0.7 }) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw createError(503, "The AI assistant is not set up yet. Please try again later.");
  }

  const models = [...new Set([process.env.AI_MODEL || DEFAULT_MODEL, ...BACKUP_MODELS])];
  let lastProblem = "unavailable"; // "busy" | "timeout" | "unavailable"

  for (const model of models) {
    const result = await callModel({ model, apiKey, prompt, schema, temperature });
    if (result.ok) return result.data;

    console.error(`Gemini ${model} failed (${result.reason}): ${result.details}`);
    lastProblem = result.problem;
    if (!result.tryNext) break; // e.g. a bad request: another model would fail the same way
  }

  if (lastProblem === "busy") {
    throw createError(503, "The AI assistant is busy right now. Please try again in a minute.");
  }
  if (lastProblem === "timeout") {
    throw createError(502, "The AI assistant took too long to answer. Please try again.");
  }
  throw createError(502, "The AI assistant is not available right now. Please try again.");
}

// One request to one model. Never throws; returns { ok, data } or why it failed.
async function callModel({ model, apiKey, prompt, schema, temperature }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: "application/json", // ask Gemini for JSON only
          responseSchema: schema, // and in exactly this shape
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      // Logged for us only; Google's error (and the key) never go to the browser
      const details = (await response.text().catch(() => "")).slice(0, 300);
      return {
        ok: false,
        reason: `HTTP ${response.status}`,
        details,
        tryNext: TRY_NEXT_MODEL.includes(response.status),
        problem: [429, 503].includes(response.status) ? "busy" : "unavailable",
      };
    }

    const data = await response.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("");
    return { ok: true, data: JSON.parse(text) };
  } catch (err) {
    const timedOut = err.name === "AbortError";
    return {
      ok: false,
      reason: timedOut ? "timeout" : "bad answer",
      details: err.message,
      tryNext: true,
      problem: timedOut ? "timeout" : "unavailable",
    };
  } finally {
    clearTimeout(timer);
  }
}
