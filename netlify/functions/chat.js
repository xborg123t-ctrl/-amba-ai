exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const send = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return send(405, { error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!apiKey) {
      return send(503, { error: "API key belum dipasang." });
    }

    const { messages = [], useSearch = true } =
      JSON.parse(event.body || "{}");

    if (!Array.isArray(messages) || !messages.length) {
      return send(400, { error: "Pesan masih kosong." });
    }

    const contents = messages.slice(-20).map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content || "").slice(0, 12000) }]
    })).filter(m => m.parts[0].text.trim());

    const payload = {
      system_instruction: {
        parts: [{
          text: "Kamu adalah AMBA AI, asisten yang pintar, teliti, dan komunikatif. Jawab secara alami dalam bahasa pengguna. Jangan mengarang fakta."
        }]
      },
      contents,
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 1800
      }
    };

    if (useSearch) {
      payload.tools = [{ google_search: {} }];
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return send(response.status, {
        error: data.error?.message || "Gemini API gagal."
      });
    }

    const candidate = data.candidates?.[0];
    const answer = (candidate?.content?.parts || [])
      .map(p => p.text || "")
      .join("\n").trim();

    const sources = (candidate?.groundingMetadata?.groundingChunks || [])
      .map(c => c.web?.uri
        ? { title: c.web.title || c.web.uri, url: c.web.uri }
        : null)
      .filter(Boolean);

    if (!answer) {
      return send(502, { error: "AI tidak memberikan jawaban." });
    }

    return send(200, {
      answer,
      sources,
      searched: sources.length > 0,
      model
    });

  } catch (error) {
    return send(500, { error: "Terjadi kesalahan server." });
  }
};
