import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns/promises';
import net from 'net';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && (b === 0 || b === 168)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (version === 4) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (version === 6) {
    if (ip === '::' || ip === '::1') return true;
    const mappedV4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mappedV4) return isPrivateOrReservedIpv4(mappedV4[1]);
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // unique local
    if (/^fe[89ab]/.test(ip)) return true; // link-local
    if (ip.startsWith('ff')) return true; // multicast
    return false;
  }
  return true;
}

async function validatePublicHttpUrl(raw: string): Promise<URL | null> {
  if (!raw || raw.length > 600) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return null;
  }

  const cleanLiteral = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(cleanLiteral) !== 0) {
    return isBlockedIp(cleanLiteral) ? null : parsed;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) return null;
    for (const record of records) {
      if (isBlockedIp(record.address)) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function extractPreviewImageFromHtml(html: string, baseUrl: string): string | null {
  const headEnd = html.search(/<\/head>/i);
  const section = headEnd > 0 ? html.slice(0, headEnd) : html.slice(0, 65536);

  const metaTags = section.match(/<meta\s+[^>]*>/gi) || [];
  const preferredKeys = ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src'];
  const candidates: Record<string, string> = {};

  for (const tag of metaTags) {
    const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
    const attrs: Record<string, string> = {};
    let match: RegExpExecArray | null;
    while ((match = attrRegex.exec(tag)) !== null) {
      const key = match[1].toLowerCase();
      const val = match[2] ?? match[3] ?? match[4] ?? '';
      attrs[key] = decodeBasicHtmlEntities(val.trim());
    }
    const metaKey = (attrs.property || attrs.name || '').toLowerCase();
    const content = attrs.content || '';
    if (metaKey && content && preferredKeys.includes(metaKey) && !candidates[metaKey]) {
      candidates[metaKey] = content;
    }
  }

  for (const key of preferredKeys) {
    const rawCandidate = candidates[key];
    if (!rawCandidate) continue;
    try {
      const resolved = new URL(rawCandidate, baseUrl);
      if (
        (resolved.protocol === 'https:' || resolved.protocol === 'http:') &&
        !resolved.username &&
        !resolved.password
      ) {
        const finalStr = resolved.toString();
        if (finalStr.length <= 600) {
          return finalStr;
        }
      }
    } catch {
      continue;
    }
  }

  return null;
}

async function readLimitedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let total = 0;
  let output = '';

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      output += decoder.decode(value, { stream: true });
      if (output.toLowerCase().includes('</head>')) {
        break;
      }
    }
    output += decoder.decode();
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return output;
}

function buildScreenshotFallback(targetUrl: string): string | null {
  const fallback = `https://image.thum.io/get/width/1200/crop/675/${encodeURIComponent(targetUrl)}`;
  return fallback.length <= 600 ? fallback : null;
}

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firestoreProjectId = '';
let firestoreDatabaseId = '';
try {
  const parsedConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
    projectId?: string;
    firestoreDatabaseId?: string;
  };
  firestoreProjectId = parsedConfig.projectId || '';
  firestoreDatabaseId = parsedConfig.firestoreDatabaseId || '(default)';
} catch {
  console.warn('Could not read firebase-applet-config.json for thumbnail route.');
}

const thumbnailCache = new Map<string, { buffer: Buffer; contentType: string }>();
const MAX_THUMBNAIL_CACHE_ENTRIES = 40;
const ALLOWED_THUMBNAIL_MIME_TYPES = new Set(['image/webp', 'image/jpeg']);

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

  app.get('/api/thumbnails/:id', async (req, res) => {
    const thumbId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(thumbId)) {
      res.status(400).send('Invalid thumbnail ID.');
      return;
    }

    const cached = thumbnailCache.get(thumbId);
    if (cached) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(cached.buffer);
      return;
    }

    if (!firestoreProjectId || !firestoreDatabaseId) {
      res.status(500).send('Thumbnail store is not configured.');
      return;
    }

    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firestoreProjectId
    )}/databases/${encodeURIComponent(
      firestoreDatabaseId
    )}/documents/thumbnails/${encodeURIComponent(thumbId)}`;

    try {
      const response = await fetch(docUrl, { method: 'GET' });
      if (response.status === 404) {
        res.status(404).send('Thumbnail not found.');
        return;
      }
      if (!response.ok) {
        res.status(502).send('Failed to load thumbnail.');
        return;
      }

      const payload = (await response.json()) as {
        fields?: {
          data?: { stringValue?: string };
          contentType?: { stringValue?: string };
        };
      };

      const rawBase64 = payload.fields?.data?.stringValue || '';
      const contentType = payload.fields?.contentType?.stringValue || '';

      if (
        !rawBase64 ||
        rawBase64.length > 400_000 ||
        !ALLOWED_THUMBNAIL_MIME_TYPES.has(contentType)
      ) {
        res.status(404).send('Invalid thumbnail record.');
        return;
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      if (thumbnailCache.size >= MAX_THUMBNAIL_CACHE_ENTRIES) {
        const oldestKey = thumbnailCache.keys().next().value;
        if (oldestKey) thumbnailCache.delete(oldestKey);
      }
      thumbnailCache.set(thumbId, { buffer, contentType });

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch {
      res.status(502).send('Unable to retrieve thumbnail.');
    }
  });

  app.get('/api/website-preview', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const initialUrl = await validatePublicHttpUrl(rawUrl);

    if (!initialUrl) {
      res.status(400).json({ error: 'Please enter a valid public http(s) website URL.' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      let currentUrl = initialUrl;
      let finalResponse: Response | null = null;

      for (let hop = 0; hop < 3; hop += 1) {
        const response = await fetch(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
            'User-Agent': 'Mozilla/5.0 (compatible; PortfolioPreviewBot/1.0)',
          },
        });

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          await response.body?.cancel().catch(() => undefined);
          if (!location) break;
          const nextCandidate = new URL(location, currentUrl).toString();
          const safeNext = await validatePublicHttpUrl(nextCandidate);
          if (!safeNext) {
            finalResponse = null;
            break;
          }
          currentUrl = safeNext;
          continue;
        }

        finalResponse = response;
        break;
      }

      if (finalResponse && finalResponse.ok) {
        const contentType = (finalResponse.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
          const html = await readLimitedText(finalResponse, 262144);
          const ogImage = extractPreviewImageFromHtml(html, currentUrl.toString());
          if (ogImage) {
            const safeOg = await validatePublicHttpUrl(ogImage);
            if (safeOg) {
              res.json({ previewUrl: safeOg.toString(), source: 'og' });
              return;
            }
          }
        } else {
          await finalResponse.body?.cancel().catch(() => undefined);
        }
      }
    } catch {
      // Fall through to screenshot fallback cleanly
    } finally {
      clearTimeout(timeout);
    }

    const screenshotUrl = buildScreenshotFallback(initialUrl.toString());
    if (screenshotUrl) {
      res.json({ previewUrl: screenshotUrl, source: 'screenshot' });
      return;
    }

    res.json({ previewUrl: null, source: 'none' });
  });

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
      server: {
        middlewareMode: true,
        hmr: false,
      },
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
