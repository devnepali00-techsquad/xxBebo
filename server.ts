import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/generate-description', async (req, res) => {
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const rawCategory =
      typeof req.body?.category === 'string' ? req.body.category.trim() : '';

    if (!rawTitle || rawTitle.length < 2) {
      res.status(400).json({ error: 'Please provide a project title.' });
      return;
    }

    const title = rawTitle.slice(0, 100);
    const category = rawCategory.slice(0, 60) || 'Creative Project';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You write ultra-concise, minimal-luxury portfolio captions. Output exactly one crisp sentence (10 to 16 words max) with no quotes, no hashtags, no emojis, and no markdown.',
        input: `Write a refined short description for a ${category} portfolio project titled "${title}".`,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const generated = (interaction.output_text ?? '')
        .trim()
        .replace(/^["'`]+|["'`]+$/g, '')
        .slice(0, 180);

      if (!generated) {
        res.status(502).json({
          error: 'The AI did not return a description. Please try again.',
        });
        return;
      }

      res.json({ description: generated });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate description.';
      console.error('Gemini description error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
