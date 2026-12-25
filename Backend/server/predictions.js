import { Router } from 'express';
import { db } from './db.js';
import { requireAuth } from './auth.js';

export const predictionRouter = Router();
const BUCKETS = ['0-5', '6-10', '11+'];

predictionRouter.post('/:id/predictions', requireAuth, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  const matchId = req.params.id;
  if (!Number.isInteger(innings) || !Number.isInteger(over) || !BUCKETS.includes(bucket)) {
    return res.status(400).json({ error: 'innings, over and a valid bucket are required' });
  }

  const [[last]] = await db.query(
    'SELECT innings, over_no FROM balls WHERE match_id = ? ORDER BY seq DESC LIMIT 1',
    [matchId]
  );
  const isNext = last &&
    ((innings === last.innings && over === last.over_no + 1 && over <= 20) ||
     (innings === last.innings + 1 && over === 1));
  if (!isNext) return res.status(409).json({ error: 'You can only predict the next over' });

  try {
    // one statement: saves only if that over still has no balls
    const [result] = await db.query(
      `INSERT INTO predictions (user_id, match_id, innings, over_no, bucket)
       SELECT ?, id, ?, ?, ? FROM matches WHERE id = ? AND NOT EXISTS
         (SELECT 1 FROM balls WHERE match_id = ? AND innings = ? AND over_no = ?)`,
      [req.user.id, innings, over, bucket, matchId, matchId, innings, over]
    );
    if (!result.affectedRows) return res.status(409).json({ error: 'This over is locked' });
    res.status(201).json({ innings, over, bucket });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'You already predicted this over' });
    }
    throw err;
  }
});

predictionRouter.get('/:id/leaderboard', async (req, res) => {
  const [leaderboard] = await db.query(
    `SELECT u.name, SUM(p.points) AS points
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE p.match_id = ? AND p.points IS NOT NULL
     GROUP BY u.id, u.name ORDER BY points DESC LIMIT 20`,
    [req.params.id]
  );
  res.json({ leaderboard });
});

export function pointsFor(guess, runs) {
  const actual = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
  const gap = Math.abs(BUCKETS.indexOf(guess) - actual);
  return gap === 0 ? 10 : gap === 1 ? 3 : 0;
}

// gives points for every finished over that isn't scored yet
export async function scoreOvers(ball) {
  const [pending] = await db.query(
    'SELECT DISTINCT innings, over_no FROM predictions WHERE match_id = ? AND points IS NULL',
    [ball.match_id]
  );
  for (const { innings, over_no } of pending) {
    const [[over]] = await db.query(
      `SELECT COUNT(*) AS balls, SUM(runs + extras) AS runs,
         SUM(extra_type IS NULL OR extra_type IN ('bye','legbye')) AS legal
       FROM balls WHERE match_id = ? AND innings = ? AND over_no = ?`,
      [ball.match_id, innings, over_no]
    );
    const movedOn = ball.innings > innings || (ball.innings === innings && ball.over_no > over_no);
    if (Number(over.legal) < 6 && !movedOn) continue; // still being played

    const [rows] = await db.query(
      'SELECT user_id, bucket FROM predictions WHERE match_id = ? AND innings = ? AND over_no = ?',
      [ball.match_id, innings, over_no]
    );
    for (const p of rows) {
      const points = over.balls ? pointsFor(p.bucket, Number(over.runs)) : 0;
      await db.query(
        'UPDATE predictions SET points = ? WHERE user_id = ? AND match_id = ? AND innings = ? AND over_no = ?',
        [points, p.user_id, ball.match_id, innings, over_no]
      );
    }
  }
}
