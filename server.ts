import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_DIR = path.resolve('/tmp', 'cleancanteen-uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseApiKey = '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const rawConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    firebaseApiKey = typeof rawConfig.apiKey === 'string' ? rawConfig.apiKey : '';
  } catch {
    firebaseApiKey = '';
  }
}

async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096 || !firebaseApiKey) {
    return null;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as { users?: Array<{ localId?: string }> };
    const uid = payload.users?.[0]?.localId;
    return typeof uid === 'string' && uid.length > 0 ? uid : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Authenticated fallback image upload endpoint when Firebase Storage bucket rules are unavailable
  app.post('/api/uploads', async (req, res) => {
    try {
      const uid = await verifyFirebaseIdToken(req.headers.authorization);
      if (!uid) {
        return res.status(401).json({ error: 'Authentication required to upload hygiene photos.' });
      }

      const { imageBase64, mimeType, folder } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        folder?: string;
      };

      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (!mimeType || !allowedMimes.has(mimeType)) {
        return res.status(400).json({ error: 'Unsupported image format. Use JPEG, PNG, or WebP.' });
      }
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Missing image payload.' });
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image exceeds 2 MB limit or is empty.' });
      }

      const isJpeg =
        mimeType === 'image/jpeg' &&
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff;
      const isPng =
        mimeType === 'image/png' &&
        buffer.length >= 4 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isWebp =
        mimeType === 'image/webp' &&
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      if (!isJpeg && !isPng && !isWebp) {
        return res.status(400).json({ error: 'Uploaded file does not match a valid image signature.' });
      }

      const safeFolder =
        folder === 'resolution-photos' || folder === 'profile-photos'
          ? folder
          : 'complaint-photos';
      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const fileId = `${safeFolder}-${Date.now()}-${crypto.randomBytes(16).toString('hex')}.${ext}`;
      const targetPath = path.resolve(UPLOAD_DIR, fileId);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }

      fs.writeFileSync(targetPath, buffer);
      return res.json({ url: `/api/uploads/${fileId}` });
    } catch (error) {
      console.error('Upload error:', error);
      return res.status(500).json({ error: 'Failed to store uploaded photograph.' });
    }
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(filename)) {
      return res.status(400).send('Invalid filename');
    }
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(targetPath)) {
      return res.status(404).send('Image not found');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(targetPath);
  });

  // Optional Gemini AI hygiene photo inspection endpoint
  app.post('/api/analyze-hygiene', async (req, res) => {
    try {
      const uid = await verifyFirebaseIdToken(req.headers.authorization);
      if (!uid) {
        return res.status(401).json({ error: 'Please sign in to use AI hygiene analysis.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
      }

      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Captured image data is required.' });
      }

      const allowedMime =
        mimeType === 'image/png' || mimeType === 'image/webp' ? mimeType : 'image/jpeg';
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: allowedMime,
                data: cleanBase64,
              },
            },
            {
              text: 'Inspect this college canteen photograph and provide hygiene suggestions (not final decisions). Identify the visible cleanliness issue, closest complaint category, canteen location, suggested severity, a practical recommended cleaning action for housekeeping staff, and a concise 1-2 sentence complaint description.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              visibleIssue: {
                type: Type.STRING,
              },
              category: {
                type: Type.STRING,
                enum: [
                  'Dirty Tables',
                  'Dirty Floors',
                  'Overflowing Dustbins',
                  'Dirty Washbasins',
                  'Food Counter Hygiene',
                  'Drinking Water Area',
                  'Washroom Cleanliness',
                  'Other',
                ],
              },
              location: {
                type: Type.STRING,
                enum: [
                  'Canteen Hall',
                  'Mess Area',
                  'Kitchen',
                  'Dining Tables',
                  'Washing Area',
                  'Washroom',
                  'Other',
                ],
              },
              severity: {
                type: Type.STRING,
                enum: ['Low', 'Medium', 'High', 'Critical'],
              },
              recommendedAction: {
                type: Type.STRING,
              },
              description: {
                type: Type.STRING,
              },
              summary: {
                type: Type.STRING,
              },
            },
            required: [
              'visibleIssue',
              'category',
              'location',
              'severity',
              'recommendedAction',
              'description',
              'summary',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (error) {
      console.error('Gemini hygiene analysis error:', error);
      return res.status(500).json({
        error: 'Unable to analyze photograph right now. Please select fields manually.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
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
    console.log(`CleanCanteen server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
