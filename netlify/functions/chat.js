// Netlify Serverless Function: Hugging Face chat proxy
// This keeps your HF token server-side (NOT in browser JS).

const HF_API_URL = "https://router.huggingface.co/v1/chat/completions";
const DEFAULT_MODEL_NAME = "meta-llama/Llama-3.1-8B-Instruct";

exports.handler = async (event) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const hfToken = process.env.HF_TOKEN;
    if (!hfToken) {
      return {
        statusCode: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Missing HF_TOKEN environment variable" }),
      };
    }

    const payload = event.body ? JSON.parse(event.body) : {};
    const model = payload.model || DEFAULT_MODEL_NAME;
    const messages = payload.messages || [];
    const max_tokens = payload.max_tokens ?? 500;

    const hfRes = await fetch(HF_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens,
      }),
    });

    const dataText = await hfRes.text();
    let data;
    try {
      data = JSON.parse(dataText);
    } catch {
      data = { error: dataText };
    }

    // Return HF response directly so frontend can read `choices[0].message.content`.
    return {
      statusCode: hfRes.status,
      headers: corsHeaders,
      body: JSON.stringify(data),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: err?.message || "Unexpected server error" }),
    };
  }
};

