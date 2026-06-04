import Groq from 'groq-sdk';

let groq;

function getGroq() {
  if (!groq) {
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'YOUR_GROQ_API_KEY') {
      throw new Error('GROQ_API_KEY is not configured. Set it in your .env file or Vercel environment variables.');
    }
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groq;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages: rawMessages } = req.body;

    if (!rawMessages || !Array.isArray(rawMessages) || rawMessages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const validMessages = rawMessages.map(m => {
      if (!m.role || !m.content) {
        throw new Error('Each message must have role and content');
      }
      return { role: m.role, content: m.content };
    });

    const systemMsg = {
      role: 'system',
      content: 'You are the Ethosh AI Wellness Assistant. You help users with wellness, productivity, habits, fitness, sleep, focus, and mental health. Be concise, supportive, and practical. Keep responses under 150 words. Use a warm but professional tone.'
    };

    const client = getGroq();
    const stream = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [systemMsg, ...validMessages],
      stream: true,
      temperature: 0.7,
      max_tokens: 512,
    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content || '';
      if (content) {
        res.write(content);
      }
    }

    res.end();
  } catch (error) {
    console.error('Groq API Error:', error);
    if (error.status === 401) {
      return res.status(500).json({ error: 'API configuration error' });
    }
    const msg = error.message || 'Internal server error';
    return res.status(500).json({ error: msg });
  }
}
