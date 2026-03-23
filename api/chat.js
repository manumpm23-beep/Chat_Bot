// Vercel Serverless Function: Hugging Face chat proxy
// Keeps your HF token server-side (NOT in browser JS).

const HF_API_URL = "https://router.huggingface.co/v1/chat/completions";
const DEFAULT_MODEL_NAME = "meta-llama/Llama-3.1-8B-Instruct";

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });

module.exports = async (req, res) => {
  // Same-origin endpoint, but include CORS in case you test from elsewhere.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const hfToken = process.env.HF_TOKEN;
    if (!hfToken) {
      res.status(500).json({ error: "Missing HF_TOKEN environment variable" });
      return;
    }

    const raw = await readBody(req);
    const payload = raw ? JSON.parse(raw) : {};
    const model = payload.model || DEFAULT_MODEL_NAME;
    const messages = payload.messages || [];
    const max_tokens = payload.max_tokens ?? 500;

    const hfRes = await fetch(HF_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages, max_tokens }),
    });

    // Return HF response directly so frontend can read:
    // `data.choices[0].message.content`
    const data = await hfRes.json().catch(() => null);

    res.status(hfRes.status).json(
      data ?? {
        error: "Failed to parse Hugging Face response",
      }
    );
  } catch (err) {
    res.status(500).json({ error: err?.message || "Unexpected server error" });
  }
};

