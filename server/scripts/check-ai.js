// Checks that the Gemini key works with each model the server uses.
// Run from the server folder:  node scripts/check-ai.js
// Prints status and timing only, never the key.
import "dotenv/config";

const models = [process.env.AI_MODEL || "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];
const schema = {
  type: "OBJECT",
  properties: {
    matches: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { slug: { type: "STRING", enum: ["pottery", "weaving"] }, reason: { type: "STRING" } },
        required: ["slug", "reason"],
      },
    },
  },
  required: ["matches"],
};

if (!process.env.AI_API_KEY) {
  console.log("AI_API_KEY is empty in server/.env");
  process.exit(1);
}

for (const model of models) {
  const start = Date.now();
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.AI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Pick crafts for someone who wants calm weekends." }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: schema },
      }),
      signal: AbortSignal.timeout(30000),
    });
    const text = (await response.text()).replace(/\s+/g, " ").slice(0, 250);
    console.log(`${model}: ${response.status} in ${((Date.now() - start) / 1000).toFixed(1)}s\n  ${text}\n`);
  } catch (err) {
    console.log(`${model}: failed after ${((Date.now() - start) / 1000).toFixed(1)}s (${err.name})\n`);
  }
}
