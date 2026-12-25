import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { db } from './db.js';
import { authRouter } from './auth.js';
import { predictionRouter, scoreOvers } from './predictions.js';
import { chatRouter } from './chat.js';
import { askRouter } from './ask.js';
import { loadCommentary } from './commentary.js';
import { startSimulator } from './simulator.js';
import { attachHub, broadcast } from './hub.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/matches', predictionRouter);
app.use('/api/matches', chatRouter);
app.use('/api/matches', askRouter);

app.get('/api/matches', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM matches');
  res.json(rows);
});

app.get('/api/matches/:id/balls', async (req, res) => {
  const since = Number(req.query.since) || 0;
  const [balls] = await db.query(
    'SELECT * FROM balls WHERE match_id = ? AND seq > ? ORDER BY seq',
    [req.params.id, since]
  );
  res.json({ balls });
});

app.get('/api/matches/:id/score', async (req, res) => {
  const [balls] = await db.query(
    `SELECT * FROM balls WHERE match_id = ? AND innings =
       (SELECT MAX(innings) FROM balls WHERE match_id = ?)
     ORDER BY seq`,
    [req.params.id, req.params.id]
  );
  res.json({ balls });
});

const server = http.createServer(app);
attachHub(server);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server on port ${PORT}`));

loadCommentary();
startSimulator((ball) => {
  broadcast(ball);
  scoreOvers(ball).catch((err) => console.error('Scoring:', err.message));
});
