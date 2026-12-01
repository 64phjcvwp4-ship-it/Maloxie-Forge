import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseGeminiJson<T = Record<string, unknown>>(raw: string | undefined): T {
  const trimmed = (raw ?? '{}').trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced || '{}') as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Maloxie AI Crystal Ball — Workout Coach & Program Builder
  app.post('/api/ai/workout-coach', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to unlock AI coaching.',
      });
      return;
    }

    try {
      const { goal, equipment, daysPerWeek, isDeload, recentSummary } = req.body ?? {};
      const prompt = [
        `Design a focused strength workout template for an athlete.`,
        `Goal: ${String(goal || 'Hypertrophy & balanced strength')}`,
        `Equipment: ${String(equipment || 'Full gym (barbell, dumbbell, cables, machines)')}`,
        `Weekly Frequency: ${Number(daysPerWeek || 4)} days/week`,
        `Deload Week Active: ${Boolean(isDeload) ? 'Yes — reduce volume by 40% and cap RPE at 6-7' : 'No — standard progressive overload'}`,
        recentSummary ? `Recent training context: ${String(recentSummary)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an evidence-based strength & conditioning coach inside Maloxie Forge. Return concise, practical workout programming in strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              templateName: { type: Type.STRING },
              splitType: { type: Type.STRING },
              coachNote: { type: Type.STRING },
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    muscleGroup: { type: Type.STRING },
                    targetSets: { type: Type.INTEGER },
                    targetReps: { type: Type.STRING },
                    targetRpe: { type: Type.NUMBER },
                    restSeconds: { type: Type.INTEGER },
                    cue: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseGeminiJson(response.text);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate workout recommendation.';
      res.status(500).json({ error: message });
    }
  });

  // Maloxie AI Habit Coach
  app.post('/api/ai/habit-insights', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to unlock AI habit insights.',
      });
      return;
    }

    try {
      const { habits, focusGoal } = req.body ?? {};
      const prompt = [
        `Analyze the user's current daily habits and provide practical cue-stacking and streak protection advice.`,
        focusGoal ? `User focus: ${String(focusGoal)}` : '',
        `Current habits JSON: ${JSON.stringify(habits ?? [])}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a behavioral science habit coach inside Maloxie Forge. Be grounded, concrete, and encouraging without fluff.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                    cue: { type: Type.STRING },
                  },
                },
              },
              suggestedHabit: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  reminderTime: { type: Type.STRING },
                },
              },
            },
          },
        },
      });

      const parsed = parseGeminiJson(response.text);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate habit insights.';
      res.status(500).json({ error: message });
    }
  });

  // Maloxie AI Study Sprint Planner
  app.post('/api/ai/study-plan', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to unlock AI study planning.',
      });
      return;
    }

    try {
      const { subject, topic, availableMinutes, examDate } = req.body ?? {};
      const prompt = [
        `Create a concrete study block plan.`,
        `Course: ${String(subject || 'General Study')}`,
        `Topic / Objective: ${String(topic || 'Review core concepts and practice problems')}`,
        `Available Time: ${Number(availableMinutes || 90)} minutes`,
        examDate ? `Upcoming Exam Date: ${String(examDate)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an academic study strategist inside Maloxie Forge. Break study sessions into actionable active-recall tasks and time blocks.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategyNote: { type: Type.STRING },
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    method: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseGeminiJson(response.text);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate study sprint plan.';
      res.status(500).json({ error: message });
    }
  });

  // Maloxie AI Meal Architect
  app.post('/api/ai/meal-suggest', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to unlock AI meal creation.',
      });
      return;
    }

    try {
      const { craving, mealSlot, targetCalories, targetProtein } = req.body ?? {};
      const prompt = [
        `Create a balanced, realistic home-cooked recipe tailored to the user's targets.`,
        `Meal Slot: ${String(mealSlot || 'Dinner')}`,
        `Preferences / Craving: ${String(craving || 'High-protein, batch-friendly, fresh ingredients')}`,
        `Target per serving: ~${Number(targetCalories || 550)} kcal, ~${Number(targetProtein || 38)}g protein.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a practical culinary nutritionist inside Maloxie Forge. Return a clean recipe with realistic pantry ingredients and accurate macros.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              prepMinutes: { type: Type.INTEGER },
              cookMinutes: { type: Type.INTEGER },
              servings: { type: Type.INTEGER },
              calories: { type: Type.INTEGER },
              protein: { type: Type.INTEGER },
              carbs: { type: Type.INTEGER },
              fat: { type: Type.INTEGER },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    qty: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    aisle: { type: Type.STRING },
                    estimatedUsd: { type: Type.NUMBER },
                  },
                },
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = parseGeminiJson(response.text);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate meal suggestion.';
      res.status(500).json({ error: message });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const message = err instanceof Error ? err.message : 'Unexpected API error.';
      res.status(400).json({ error: message });
    },
  );

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maloxie Forge running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Maloxie Forge server:', err);
  process.exit(1);
});
