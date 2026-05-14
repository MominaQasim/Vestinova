import express from 'express';

const router = express.Router();

const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const XAI_MODEL = process.env.XAI_MODEL || 'grok-2-latest';
const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';
const GEMINI_MODEL = 'gemini-2.0-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const CLOTHING_KNOWLEDGE = [
  {
    keywords: ['size', 'fit', 'measure', 'length', 'chest', 'waist'],
    response:
      'For best fit, compare chest, waist, and length with a similar item you already own. If between sizes, choose one size up for relaxed styles and true size for structured formal wear.',
  },
  {
    keywords: ['wash', 'care', 'fabric', 'iron', 'dry', 'clean'],
    response:
      'Care tips: Hand wash delicate pieces, use cold water for colors, and avoid high heat drying. For embroidered or bridal items, prefer gentle dry cleaning.',
  },
  {
    keywords: ['bridal', 'wedding', 'lehenga', 'formal', 'event'],
    response:
      'For bridal or wedding looks, prioritize fit first, then match accessories by tone. Gold jewelry pairs well with warm palettes, while silver works with cool tones.',
  },
  {
    keywords: ['casual', 'everyday', 'daily', 'outfit', 'style', 'look'],
    response:
      'For daily wear, start with one statement piece and keep the rest minimal. Neutral footwear and one accent color usually create a clean, balanced outfit.',
  },
  {
    keywords: ['shoe', 'footwear', 'bag', 'clutch', 'accessories'],
    response:
      'Match shoes and bags by texture and occasion. For party wear, metallic accents are versatile. For daytime casual looks, matte neutrals are easiest to style.',
  },
  {
    keywords: ['discount', 'sale', 'offer', 'price', 'budget'],
    response:
      'You can usually find the best value in sale-tagged listings and bundles. Compare original price, current price, and condition before buying.',
  },
  {
    keywords: ['quality', 'condition', 'used', 'wear', 'stain', 'damage'],
    response:
      'Before purchase, inspect photos for neckline, cuffs, hems, and closures. These areas reveal actual wear level better than front-only images.',
  },
  {
    keywords: ['delivery', 'shipping', 'arrival', 'time', 'days'],
    response:
      'Delivery time depends on city pair and seller dispatch speed. For urgent orders, message the seller first and confirm timeline before checkout.',
  },
];

const getLocalClothingReply = (rawInput) => {
  const input = String(rawInput || '').toLowerCase().trim();

  if (!input) {
    return 'Please ask a clothing-related question like size, fabric care, styling, or quality check.';
  }

  if (['hi', 'hello', 'hey'].some((greet) => input.includes(greet))) {
    return 'Hi. I am your clothing assistant. Ask me about size, styling, fabric care, accessories, or quality checks.';
  }

  const bestMatch = CLOTHING_KNOWLEDGE
    .map((item) => ({
      response: item.response,
      score: item.keywords.reduce((score, keyword) => (input.includes(keyword) ? score + 1 : score), 0),
    }))
    .sort((a, b) => b.score - a.score)[0];

  if (bestMatch && bestMatch.score > 0) {
    return bestMatch.response;
  }

  return 'I am trained on clothing topics only. Try asking about size guide, outfit styling, fabric care, shoes and bags, discounts, or item condition.';
};

const buildSystemPrompt = () => `
You are the VestiNova clothing assistant.

Rules:
- Keep answers helpful, concise, and directly related to fashion, clothing, sizing, styling, fabric care, shopping, shipping, returns, and item quality.
- If the user asks something outside clothing or shopping, politely steer them back to VestiNova fashion help.
- Give practical, easy-to-follow advice.
- Do not mention that you are using a prompt or internal instructions.
- If the user asks for sizing help, recommend comparing measurements.
- If the user asks about item quality, suggest checking photos, condition, stitching, and fabric details.
`;

const askXai = async (message, apiKey) => {
  const response = await fetch(XAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: XAI_MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 512,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error?.message || data.message || 'xAI request failed');
    error.status = response.status;
    throw error;
  }

  const reply = String(data?.choices?.[0]?.message?.content || '').trim();

  if (!reply) {
    throw new Error('xAI returned an empty response');
  }

  return reply;
};

const askGroq = async (message, apiKey) => {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 512,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error?.message || data.message || 'Groq request failed');
    error.status = response.status;
    throw error;
  }

  const reply = String(data?.choices?.[0]?.message?.content || '').trim();

  if (!reply) {
    throw new Error('Groq returned an empty response');
  }

  return reply;
};

const askGemini = async (message, apiKey) => {
  const response = await fetch(`${GEMINI_API_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemPrompt() }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topP: 0.9,
        maxOutputTokens: 512,
      },
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error?.message || 'Gemini request failed');
    error.status = response.status;
    throw error;
  }

  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((part) => part?.text || '')
    .join('')
    .trim();

  if (!reply) {
    throw new Error('Gemini returned an empty response');
  }

  return reply;
};

router.post('/ask', async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim();

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required',
      });
    }

    const groqKey = process.env.GROQ_API_KEY || process.env.GSK_API_KEY;
    const xaiKey = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;

    if (groqKey) {
      try {
        const reply = await askGroq(message, groqKey);
        return res.json({
          success: true,
          message: 'Reply generated successfully',
          reply,
          source: 'groq',
        });
      } catch (groqError) {
        if (xaiKey) {
          try {
            const reply = await askXai(message, xaiKey);
            return res.json({
              success: true,
              message: 'Reply generated successfully',
              reply,
              source: 'xai',
            });
          } catch (xaiError) {
            if (geminiKey) {
              try {
                const reply = await askGemini(message, geminiKey);
                return res.json({
                  success: true,
                  message: 'Reply generated successfully',
                  reply,
                  source: 'gemini',
                });
              } catch (geminiError) {
                return res.json({
                  success: true,
                  message: `${groqError.message}. ${xaiError.message}. ${geminiError.message}. Using local fallback reply.`,
                  reply: getLocalClothingReply(message),
                  source: 'fallback',
                });
              }
            }

            return res.json({
              success: true,
              message: `${groqError.message}. ${xaiError.message}. Using local fallback reply.`,
              reply: getLocalClothingReply(message),
              source: 'fallback',
            });
          }
        }

        if (geminiKey) {
          try {
            const reply = await askGemini(message, geminiKey);
            return res.json({
              success: true,
              message: 'Reply generated successfully',
              reply,
              source: 'gemini',
            });
          } catch (geminiError) {
            return res.json({
              success: true,
              message: `${groqError.message}. ${geminiError.message}. Using local fallback reply.`,
              reply: getLocalClothingReply(message),
              source: 'fallback',
            });
          }
        }

        return res.json({
          success: true,
          message: `${groqError.message}. Using local fallback reply.`,
          reply: getLocalClothingReply(message),
          source: 'fallback',
        });
      }
    }

    if (xaiKey) {
      try {
        const reply = await askXai(message, xaiKey);
        return res.json({
          success: true,
          message: 'Reply generated successfully',
          reply,
          source: 'xai',
        });
      } catch (xaiError) {
        if (geminiKey) {
          try {
            const reply = await askGemini(message, geminiKey);
            return res.json({
              success: true,
              message: 'Reply generated successfully',
              reply,
              source: 'gemini',
            });
          } catch (geminiError) {
            return res.json({
              success: true,
              message: `${xaiError.message}. ${geminiError.message}. Using local fallback reply.`,
              reply: getLocalClothingReply(message),
              source: 'fallback',
            });
          }
        }

        return res.json({
          success: true,
          message: `${xaiError.message}. Using local fallback reply.`,
          reply: getLocalClothingReply(message),
          source: 'fallback',
        });
      }
    }

    if (geminiKey) {
      try {
        const reply = await askGemini(message, geminiKey);
        return res.json({
          success: true,
          message: 'Reply generated successfully',
          reply,
          source: 'gemini',
        });
      } catch (geminiError) {
        return res.json({
          success: true,
          message: `${geminiError.message}. Using local fallback reply.`,
          reply: getLocalClothingReply(message),
          source: 'fallback',
        });
      }
    }

    return res.json({
      success: true,
      message: 'No AI API key is configured on the server, using local fallback reply',
      reply: getLocalClothingReply(message),
      source: 'fallback',
    });
  } catch (error) {
    return res.json({
      success: true,
      message: 'AI request failed, using local fallback reply',
      reply: getLocalClothingReply(req.body?.message),
      source: 'fallback',
    });
  }
});

export default router;
