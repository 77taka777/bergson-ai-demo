export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.ELEVENLABS_API_KEY || !process.env.ELEVENLABS_VOICE_ID) {
    return response.status(500).json({ error: 'ElevenLabs voice is not configured.' });
  }

  const { text } = request.body ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 500) {
    return response.status(400).json({ error: 'Invalid speech text.' });
  }

  try {
    const elevenResponse = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.65,
            similarity_boost: 0.7,
            style: 0.1,
            use_speaker_boost: true,
            speed: 0.82,
          },
        }),
      },
    );

    if (!elevenResponse.ok) {
      const detail = await elevenResponse.text();
      console.error('ElevenLabs API error:', detail);
      return response.status(elevenResponse.status).json({ error: 'Voice generation failed.' });
    }

    response.setHeader('Content-Type', 'audio/mpeg');
    response.setHeader('Cache-Control', 'no-store');
    return response.status(200).send(Buffer.from(await elevenResponse.arrayBuffer()));
  } catch (error) {
    console.error('ElevenLabs request failed:', error);
    return response.status(502).json({ error: 'Voice service is unavailable.' });
  }
}
