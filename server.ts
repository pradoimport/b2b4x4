import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import apiRouter from './src/server/api.ts';

// Handle uncaught exceptions so the process never exits abruptly
process.on('uncaughtException', (err) => {
  console.error('SERVER UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('SERVER UNHANDLED REJECTION:', reason);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Lightweight custom CORS middleware for the preview environment
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    next();
  });

  // Body parser with JSON syntax error handling
  app.use(express.json());
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Payload JSON inválido' });
    }
    next(err);
  });

  // Health and environment status check endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', environment: process.env.NODE_ENV || 'development' });
  });

  app.get('/healthz', (req, res) => {
    res.json({ status: 'ok' });
  });

  // API routes
  app.use('/api', apiRouter);

  // Determine build existence to prioritize static serving over Vite dev middleware
  const distPath = path.join(__dirname, 'dist');
  const hasDist = fs.existsSync(distPath);

  if (process.env.NODE_ENV === 'production' || hasDist) {
    console.log(`Serving static files from compiled dist: ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    console.log('Vite build folder not found or in dev mode. Initializing Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Global uncaught route/error handler for API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'Endpoint da API não encontrado', path: req.originalUrl });
  });

  // Fallback global error handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Erro de servidor:', err);
    res.status(err.status || 500).json({
      error: true,
      message: err.message || 'Erro interno do servidor'
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`B2B Off-Road Catalog server listening on http://localhost:${PORT}`);
  });
}

startServer();

