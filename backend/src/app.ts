import express from 'express';

// Builds the Express app without opening a port, so tests can import it.
export const app = express();

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
