// Vercel serverless function — proxies requests to Gemini API
// The API key stays on the server, never exposed to the client

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { input } = req.body;

  if (!input || typeof input !== 'string' || input.trim().length < 2) {
    return res.status(400).json({ error: 'Input must be at least 2 characters' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server misconfigured' });
  }

  const prompt = `You are an AI assistant for the Uyghur language. The user has started typing in Uyghur Arabic script.
Their partial input is: "${input.trim()}"

Predict 3 natural sentence completions or continuations in Uyghur Arabic script.
Rules:
- Each suggestion must be a complete or meaningful sentence/phrase
- Include the user's typed text at the start of each suggestion
- Keep suggestions natural and conversational
- Arabic script only (right-to-left Uyghur)
- Return ONLY a JSON object like: {"suggestions": ["...", "...", "..."]}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 512,
          },
        }),
        signal: AbortSignal.timeout(10000), // 10s timeout
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini returned ${response.status}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return res.status(200).json({ suggestions: [] });
    }

    // Strip markdown code fences if present (e.g. ```json ... ```)
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleaned);
    const suggestions = Array.isArray(parsed?.suggestions)
      ? parsed.suggestions.slice(0, 3)
      : [];

    return res.status(200).json({ suggestions });
  } catch (err) {
    console.error('Gemini proxy error:', err.message);
    return res.status(200).json({ suggestions: [] }); // fail gracefully
  }
}
