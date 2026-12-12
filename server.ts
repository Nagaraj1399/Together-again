import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import OpenAI from 'openai';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_NEBIUS_BASE_URL,
  DEFAULT_NEBIUS_MODEL,
} from './src/services/ai/config.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
const NEBIUS_MODEL =
  process.env.NEBIUS_MODEL_ID?.trim() ||
  process.env.NEBIUS_MODEL?.trim() ||
  DEFAULT_NEBIUS_MODEL;
const NEBIUS_BASE_URL = (process.env.NEBIUS_BASE_URL?.trim() || DEFAULT_NEBIUS_BASE_URL).replace(/\/$/, '');

const app = express();
app.use(express.json({ limit: '4mb' }));

type AITask =
  | 'story'
  | 'yearbook'
  | 'awards'
  | 'greeting'
  | 'poster'
  | 'summary'
  | 'activity';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getNebiusClient(): { client: OpenAI; model: string; baseUrl: string } | null {
  const apiKey = process.env.NEBIUS_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    client: new OpenAI({
      apiKey,
      baseURL: NEBIUS_BASE_URL,
    }),
    baseUrl: NEBIUS_BASE_URL,
    model: NEBIUS_MODEL,
  };
}

function resolveDefaultProvider(): 'nebius' | 'gemini' {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (explicit === 'gemini') return 'gemini';
  if (explicit === 'nebius') return 'nebius';
  // Default to Nebius Token Factory whenever NEBIUS_API_KEY is set
  return getNebiusClient() ? 'nebius' : 'gemini';
}

function parseJsonSafe(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return JSON.parse(fenced ? fenced[1].trim() : trimmed);
}

function buildSystemInstruction(task: AITask): string {
  const baseRule =
    'You are the warm, editorial memory writer for "Together, Again". ' +
    'CRITICAL GROUNDING RULE: Use ONLY the facts, people, dates, locations, and stories explicitly supplied in the user payload. ' +
    'NEVER invent events, dates, trips, or histories that are not in the supplied memories or answers. ' +
    'If a brief creative line or title suggestion goes beyond literal facts, keep it gentle and clearly mark creative suggestions where requested. ' +
    'Write in warm, refined, human editorial prose — no clichés, no buzzwords, no robotic phrasing.';

  switch (task) {
    case 'story':
      return `${baseRule} Return JSON matching the schema with a title, evocative subtitle, and 2–5 cohesive story sections referencing the supplied memoryIds accurately.`;
    case 'yearbook':
      return `${baseRule} Create a 7-page editorial yearbook grounded strictly in the provided circle members, memories, and Q&A answers. Do not invent names or moments.`;
    case 'awards':
      return `${baseRule} Generate kind, playful, affectionate group awards ONLY from submitted memories and answers. STRICT SAFETY RULE: Absolutely forbid insulting, mean-spirited, appearance-based, body-shaming, medical, cultural, or sensitive assumptions. Every award must celebrate a lighthearted habit or joyful moment mentioned in the data.`;
    case 'greeting':
      return `${baseRule} Write a heartfelt, shareable celebration greeting card message suited for the chosen occasion and optional memory context. Keep it warm, timeless, and concise.`;
    case 'poster':
      return `${baseRule} Suggest a crisp, editorial poster title, short subtitle, and poetic caption (1–2 sentences) inspired strictly by the selected memories and mood.`;
    case 'summary':
      return `${baseRule} Produce a warm, clear summary of the circle's shared memories, highlighting recurring themes and memorable moments without fabricating anything.`;
    case 'activity':
      return `${baseRule} Suggest a thoughtful, public-venue group meetup plan (minimum 3 participants) with a welcoming description, realistic itinerary steps, and a practical public-safety reminder. Never suggest private homes or residential addresses.`;
    default:
      return baseRule;
  }
}

function buildResponseSchema(task: AITask) {
  switch (task) {
    case 'story':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                body: { type: Type.STRING },
                memoryIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['heading', 'body', 'memoryIds'],
            },
          },
        },
        required: ['title', 'subtitle', 'sections'],
      };

    case 'yearbook':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          intro: { type: Type.STRING },
          memberHighlights: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                nickname: { type: Type.STRING },
                highlight: { type: Type.STRING },
              },
              required: ['nickname', 'highlight'],
            },
          },
          favouriteMemories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                note: { type: Type.STRING },
                memoryId: { type: Type.STRING },
              },
              required: ['title', 'note'],
            },
          },
          funnyMoments: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
            },
          },
          specialMessages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                from: { type: Type.STRING },
                message: { type: Type.STRING },
              },
              required: ['from', 'message'],
            },
          },
          closingMessage: { type: Type.STRING },
        },
        required: [
          'title',
          'subtitle',
          'intro',
          'memberHighlights',
          'favouriteMemories',
          'funnyMoments',
          'specialMessages',
          'closingMessage',
        ],
      };

    case 'awards':
      return {
        type: Type.OBJECT,
        properties: {
          awards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                recipient: { type: Type.STRING },
                reason: { type: Type.STRING },
                memoryId: { type: Type.STRING },
              },
              required: ['title', 'recipient', 'reason'],
            },
          },
        },
        required: ['awards'],
      };

    case 'greeting':
      return {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          body: { type: Type.STRING },
          closingLine: { type: Type.STRING },
          isCreativeSuggestion: { type: Type.BOOLEAN },
        },
        required: ['headline', 'body', 'closingLine', 'isCreativeSuggestion'],
      };

    case 'poster':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          caption: { type: Type.STRING },
          isCreativeSuggestion: { type: Type.BOOLEAN },
        },
        required: ['title', 'subtitle', 'caption', 'isCreativeSuggestion'],
      };

    case 'summary':
      return {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          summary: { type: Type.STRING },
          highlights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          themes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['headline', 'summary', 'highlights', 'themes'],
      };

    case 'activity':
      return {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          category: { type: Type.STRING },
          itinerary: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          safetyTip: { type: Type.STRING },
        },
        required: ['name', 'description', 'category', 'itinerary', 'safetyTip'],
      };
  }
}

function getExpectedJsonHint(task: AITask): string {
  switch (task) {
    case 'story':
      return '{"title": string, "subtitle": string, "sections": [{"heading": string, "body": string, "memoryIds": string[]}]}';
    case 'yearbook':
      return '{"title": string, "subtitle": string, "intro": string, "memberHighlights": [{"nickname": string, "highlight": string}], "favouriteMemories": [{"title": string, "note": string, "memoryId"?: string}], "funnyMoments": string[], "specialMessages": [{"from": string, "message": string}], "closingMessage": string}';
    case 'awards':
      return '{"awards": [{"title": string, "recipient": string, "reason": string, "memoryId"?: string}]}';
    case 'greeting':
      return '{"headline": string, "body": string, "closingLine": string, "isCreativeSuggestion": boolean}';
    case 'poster':
      return '{"title": string, "subtitle": string, "caption": string, "isCreativeSuggestion": boolean}';
    case 'summary':
      return '{"headline": string, "summary": string, "highlights": string[], "themes": string[]}';
    case 'activity':
      return '{"name": string, "description": string, "category": string, "itinerary": string[], "safetyTip": string}';
  }
}

app.get('/api/ai/status', (_req, res) => {
  const geminiReady = Boolean(getGeminiClient());
  const nebiusReady = Boolean(getNebiusClient());
  const defaultProvider = resolveDefaultProvider();

  res.json({
    defaultProvider,
    providers: {
      gemini: { configured: geminiReady, model: GEMINI_MODEL },
      nebius: { configured: nebiusReady, model: NEBIUS_MODEL, endpoint: NEBIUS_BASE_URL },
    },
  });
});

interface CompletionEnvelope {
  data: unknown;
  provider: 'nebius' | 'gemini';
  model: string;
  latencyMs: number;
  tokensPerSec?: number;
  promptTokens?: number;
  completionTokens?: number;
}

async function runNebiusCompletion(
  task: AITask,
  systemInstruction: string,
  promptText: string,
): Promise<CompletionEnvelope> {
  const nebius = getNebiusClient();
  if (!nebius) {
    const err = new Error(
      'NEBIUS_API_KEY is not configured on the server. Add NEBIUS_API_KEY in your environment to enable Nebius Token Factory.',
    );
    (err as Error & { code?: string }).code = 'NO_API_KEY';
    throw err;
  }

  const startMs = performance.now();
  const completion = await nebius.client.chat.completions.create({
    model: nebius.model,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `${systemInstruction}\nReturn strictly valid JSON (no markdown fences) matching: ${getExpectedJsonHint(task)}`,
      },
      { role: 'user', content: promptText },
    ],
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - startMs));

  const rawContent = completion.choices?.[0]?.message?.content?.trim();
  if (!rawContent) {
    throw new Error('Nebius Token Factory returned an empty response.');
  }

  const promptTokens = completion.usage?.prompt_tokens;
  const completionTokens = completion.usage?.completion_tokens;
  const tokensPerSec =
    typeof completionTokens === 'number' && completionTokens > 0
      ? Number((completionTokens / (latencyMs / 1000)).toFixed(1))
      : undefined;

  return {
    data: parseJsonSafe(rawContent),
    provider: 'nebius',
    model: completion.model || nebius.model,
    latencyMs,
    tokensPerSec,
    promptTokens,
    completionTokens,
  };
}

async function runGeminiCompletion(
  task: AITask,
  systemInstruction: string,
  promptText: string,
): Promise<CompletionEnvelope> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in your AI Studio Secrets panel or server .env to enable live generation.',
    );
    (err as Error & { code?: string }).code = 'NO_API_KEY';
    throw err;
  }

  const startMs = performance.now();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: promptText,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: buildResponseSchema(task),
    },
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - startMs));

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Gemini API returned an empty response.');
  }

  const usage = response.usageMetadata;
  const promptTokens = usage?.promptTokenCount;
  const completionTokens = usage?.candidatesTokenCount;
  const tokensPerSec =
    typeof completionTokens === 'number' && completionTokens > 0
      ? Number((completionTokens / (latencyMs / 1000)).toFixed(1))
      : undefined;

  return {
    data: parseJsonSafe(rawText),
    provider: 'gemini',
    model: GEMINI_MODEL,
    latencyMs,
    tokensPerSec,
    promptTokens,
    completionTokens,
  };
}

const NEBIUS_HOT_PATH_TASKS: Set<AITask> = new Set([
  'story',
  'poster',
  'awards',
  'greeting',
  'yearbook',
  'summary',
]);

app.post('/api/ai/generate', async (req, res) => {
  const { task, payload, provider: requestedProvider } = req.body as {
    task?: AITask;
    payload?: Record<string, unknown>;
    provider?: 'gemini' | 'nebius';
  };

  const validTasks: AITask[] = ['story', 'yearbook', 'awards', 'greeting', 'poster', 'summary', 'activity'];
  if (!task || !validTasks.includes(task)) {
    res.status(400).json({ ok: false, error: 'Invalid AI task requested.', code: 'BAD_REQUEST' });
    return;
  }

  const nebiusAvailable = Boolean(getNebiusClient());
  const geminiAvailable = Boolean(getGeminiClient());

  // Determine primary provider: respect explicit override; otherwise prefer Nebius on hot path whenever NEBIUS_API_KEY is set
  let primaryProvider: 'nebius' | 'gemini';
  if (requestedProvider === 'nebius' || requestedProvider === 'gemini') {
    primaryProvider = requestedProvider;
  } else if (nebiusAvailable && NEBIUS_HOT_PATH_TASKS.has(task)) {
    primaryProvider = 'nebius';
  } else {
    primaryProvider = resolveDefaultProvider();
  }

  const systemInstruction = buildSystemInstruction(task);
  const promptText = `Task: ${task}\nSupplied data (JSON):\n${JSON.stringify(payload ?? {}, null, 2)}`;

  if (primaryProvider === 'nebius') {
    try {
      const result = await runNebiusCompletion(task, systemInstruction, promptText);
      res.json({ ok: true, ...result });
      return;
    } catch (nebiusErr) {
      const nebiusMessage =
        nebiusErr instanceof Error ? nebiusErr.message : 'Nebius Token Factory request failed.';
      const code = (nebiusErr as Error & { code?: string })?.code;

      // Automatic fallback to Gemini when Nebius errors and Gemini key is configured
      if (geminiAvailable) {
        try {
          const fallback = await runGeminiCompletion(task, systemInstruction, promptText);
          res.json({
            ok: true,
            ...fallback,
            fallbackFrom: 'nebius',
            fallbackReason: nebiusMessage,
          });
          return;
        } catch (geminiErr) {
          const geminiMessage = geminiErr instanceof Error ? geminiErr.message : 'Gemini fallback failed.';
          res.status(502).json({
            ok: false,
            code: 'UPSTREAM_ERROR',
            provider: 'nebius',
            model: NEBIUS_MODEL,
            error: `Nebius failed (${nebiusMessage}); Gemini fallback also failed (${geminiMessage}).`,
          });
          return;
        }
      }

      res.status(code === 'NO_API_KEY' ? 503 : 502).json({
        ok: false,
        code: code || 'UPSTREAM_ERROR',
        provider: 'nebius',
        model: NEBIUS_MODEL,
        error: nebiusMessage,
      });
      return;
    }
  }

  // Primary: Gemini
  try {
    const result = await runGeminiCompletion(task, systemInstruction, promptText);
    res.json({ ok: true, ...result });
  } catch (err) {
    const code = (err as Error & { code?: string })?.code;
    const rawMessage = err instanceof Error ? err.message : 'Unexpected server error during AI generation.';
    res.status(code === 'NO_API_KEY' ? 503 : 500).json({
      ok: false,
      code: code || 'UPSTREAM_ERROR',
      provider: 'gemini',
      model: GEMINI_MODEL,
      error: rawMessage,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Together, Again server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
