import path from 'node:path';
import { createDatabase } from './db/sqlite.js';
import { createAppServer } from './app.js';
import { startReminderScheduler } from './worker.js';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'server', 'data', 'thanhtraso.sqlite');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'server', 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SERVE_STATIC = process.env.SERVE_STATIC === 'true' || process.argv.includes('--static');

const db = createDatabase(DB_PATH, { seedDemo: true });
const server = createAppServer({
  db,
  uploadDir: UPLOAD_DIR,
  distDir: DIST_DIR,
  serveStatic: SERVE_STATIC,
});

const stopWorker = startReminderScheduler(db);

server.listen(PORT, HOST, () => {
  console.log(`[Thanh tra so API] Listening on http://${HOST}:${PORT}`);
  console.log(`[Thanh tra so DB]  SQLite WAL at ${DB_PATH}`);
});

const shutdown = () => {
  stopWorker();
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
