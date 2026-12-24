import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { db } from './db.js';
import { authRouter } from './auth.js';
import { startSimulator } from './simulator.js';
import { attachHub, broadcast } from './hub.js';

const app = express();
app.use(cors());           // lets the React app call this API
app.use(express.json());   // reads JSON request bodies

app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
// balls of the current innings, to draw the scoreboard
app.get('/api/matches/:id/score', async (req, res) => {
  const [balls] = await db.query(
    `SELECT * FROM balls WHERE match_id = ? AND innings =
       (SELECT MAX(innings) FROM balls WHERE match_id = ?)
     ORDER BY seq`,
    [req.params.id, req.params.id]
  );
  res.json({ balls });
});
// a plain HTTP server, so WebSockets can share the same port later
const server = http.createServer(app);

attachHub(server);
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server on port ${PORT}`));

app.get('/api/matches', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM matches');
    res.json(rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Could not load matches' });
  }
});
app.get('/api/matches/:id/balls', async (req, res) => {
  const since = Number(req.query.since) || 0;
  const [balls] = await db.query(
    'SELECT * FROM balls WHERE match_id = ? AND seq > ? ORDER BY seq',
    [req.params.id, since]
  );
  res.json({ balls });
});
startSimulator(broadcast);