import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'dist-electron',
  '.git',
  '.playwright-cli',
  '.aistudio',
]);

async function addDirectoryToZip(zip: JSZip, dirPath: string, zipPrefix: string): Promise<void> {
  const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    const relPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      await addDirectoryToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      const content = await fs.promises.readFile(fullPath);
      zip.file(relPath, content);
    }
  }
}

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'PDF Cloner' });
  });

  app.get('/api/download-desktop-bundle', async (_req, res) => {
    try {
      const zip = new JSZip();
      await addDirectoryToZip(zip, __dirname, 'pdf-cloner-desktop');
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="PDF-Cloner-EXE-Builder.zip"');
      res.send(buffer);
    } catch (error) {
      console.error('Desktop bundle export error:', error);
      res.status(500).json({ error: 'Desktop loyiha paketini tayyorlashda xatolik yuz berdi.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PDF Cloner server running on http://localhost:${PORT}`);
  });
}

startServer();
