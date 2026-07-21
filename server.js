const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/chat', async (req, res) => {
  const {
    symptoms = '',
    concerns = '',
    ageGroup = 'adult',
    urgency = 'routine'
  } = req.body;

  const prompt = `You are a compassionate, evidence-based health awareness assistant. Provide a short, practical response for a user who reports symptoms: ${symptoms || 'no specific symptoms provided'}. Their concern is: ${concerns || 'general wellness guidance'}. The user is ${ageGroup}. The urgency is ${urgency}. Include: 1) a calm explanation of possible causes in plain language, 2) 3 preventive care suggestions, 3) a note on when to seek urgent medical help, and 4) a clear reminder that this is not a replacement for professional medical advice. Keep the answer warm, supportive, non-diagnostic, and safe.`;

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 500
            }
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (generatedText) {
          return res.json({
            reply: generatedText,
            mode: 'ai',
            disclaimer: 'This guidance is for awareness only and is not a replacement for professional medical advice.'
          });
        }
      }
    } catch (error) {
      console.warn('Gemini request failed, falling back to local guidance.', error.message);
    }
  }

  const fallbackReply = buildLocalReply({ symptoms, concerns, ageGroup, urgency });
  return res.json({
    reply: fallbackReply,
    mode: 'local',
    disclaimer: 'This guidance is for awareness only and is not a replacement for professional medical advice.'
  });
});

function buildLocalReply({ symptoms, concerns, ageGroup, urgency }) {
  const symptomText = symptoms ? symptoms : 'general wellness concerns';
  const concernText = concerns ? concerns : 'daily health awareness';
  const intro = `It sounds like you are noticing ${symptomText}. For ${concernText}, the safest next step is to focus on comfort, hydration, rest, and a careful review of your symptoms.`;
  const prevention = [
    'Keep fluids up and rest well so your body can recover.',
    'Track the timing, intensity, and duration of your symptoms.',
    'Avoid ignoring warning signs such as chest pain, severe shortness of breath, confusion, or persistent high fever.'
  ];

  if (urgency === 'urgent') {
    return `${intro}\n\nPlease seek urgent medical care if symptoms worsen quickly, cause severe pain, or make it hard to function normally. ${prevention.join(' ')}\n\nThis is not a replacement for professional medical advice.`;
  }

  return `${intro}\n\nHelpful preventive care steps: ${prevention.join(' ')}\n\nIf your symptoms continue for more than a few days, or if you are worried about a new change, talk with a licensed healthcare professional. This is not a replacement for professional medical advice.`;
}

app.listen(port, () => {
  console.log(`Health AI assistant listening at http://localhost:${port}`);
});
