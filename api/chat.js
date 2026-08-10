export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return response.status(500).json({
      error: 'ANTHROPIC_API_KEY がVercelに設定されていません。',
    });
  }

  const { system, messages } = request.body ?? {};
  if (typeof system !== 'string' || !Array.isArray(messages) || messages.length === 0) {
    return response.status(400).json({ error: 'Invalid conversation payload' });
  }

  try {
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system,
        messages,
      }),
    });

    const payload = await anthropicResponse.json();
    if (!anthropicResponse.ok) {
      console.error('Anthropic API error:', payload);
      return response.status(anthropicResponse.status).json({
        error: payload.error?.message || 'Anthropic API request failed',
      });
    }

    return response.status(200).json({ content: payload.content ?? [] });
  } catch (error) {
    console.error('Anthropic request failed:', error);
    return response.status(502).json({ error: 'Anthropic API に接続できませんでした。' });
  }
}
