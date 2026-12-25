import { db } from './db.js';
import { commentaryFor } from './commentary.js';

const MATCH_ID = 'demo';
const TEAMS = [
  ['Arjun', 'Rohan', 'Vikram', 'Sameer', 'Karan', 'Nikhil', 'Aditya', 'Manish', 'Imran', 'Suresh', 'Deepak'],
  ['Smith', 'Jones', 'Brown', 'Wilson', 'Taylor', 'White', 'Martin', 'Clark', 'Lewis', 'Walker', 'Young'],
];

const isLegal = (b) => b.extra_type !== 'wide' && b.extra_type !== 'noball';

// works out who is batting and the score, from the balls of one innings
export function inningsState(innings, balls) {
  const order = TEAMS[(innings - 1) % 2];
  let striker = 0, other = 1, next = 2, runs = 0, wickets = 0, legal = 0;
  for (const b of balls) {
    runs += b.runs + b.extras;
    const ran = b.runs + (b.extra_type === 'bye' || b.extra_type === 'legbye' ? b.extras : 0);
    if (b.is_wicket) { wickets++; striker = next++; }
    else if (ran % 2 === 1) [striker, other] = [other, striker];
    if (isLegal(b)) {
      legal++;
      if (legal % 6 === 0) [striker, other] = [other, striker]; // end of over
    }
  }
  return { order, striker, runs, wickets, legal };
}

// random result of one delivery
function randomDelivery() {
  const r = Math.random();
  const d = { runs: 0, extras: 0, extra_type: null, is_wicket: false };
  if (r < 0.04) return { ...d, extras: 1, extra_type: 'wide' };
  if (r < 0.06) return { ...d, extras: 1, extra_type: 'noball' };
  if (r < 0.08) return { ...d, extras: 1, extra_type: 'legbye' };
  if (r < 0.13) return { ...d, is_wicket: true };
  const options = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 4, 6];
  return { ...d, runs: options[Math.floor(Math.random() * options.length)] };
}

async function inningsBalls(innings) {
  const [rows] = await db.query(
    'SELECT * FROM balls WHERE match_id = ? AND innings = ? ORDER BY seq',
    [MATCH_ID, innings]
  );
  return rows;
}

export async function bowlBall() {
  const [[last]] = await db.query(
    'SELECT seq, innings FROM balls WHERE match_id = ? ORDER BY seq DESC LIMIT 1',
    [MATCH_ID]
  );
  const seq = (last?.seq ?? 0) + 1;
  let innings = last?.innings ?? 1;
  let state = inningsState(innings, await inningsBalls(innings));

  // is the innings over? (all out, 20 overs, or target chased)
  let over = state.wickets >= 10 || state.legal >= 120;
  if (!over && innings % 2 === 0) {
    const first = inningsState(innings - 1, await inningsBalls(innings - 1));
    over = state.runs > first.runs;
  }
  if (over) {
    innings++; // keeps increasing, so the match loops forever
    state = inningsState(innings, []);
  }

  const bowlingTeam = TEAMS[innings % 2];
  const overNo = Math.floor(state.legal / 6) + 1;
  const ball = {
    match_id: MATCH_ID,
    seq,
    innings,
    over_no: overNo,
    ball_no: (state.legal % 6) + 1,
    batter: state.order[state.striker],
    bowler: bowlingTeam[10 - ((overNo - 1) % 5)],
    ...randomDelivery(),
  };
  ball.commentary = commentaryFor(ball);
  await db.query('INSERT INTO balls SET ?', ball);
  return ball;
}

export function startSimulator(onBall = () => {}) {
  async function tick() {
    try {
      const ball = await bowlBall();
      onBall(ball);
      console.log(`#${ball.seq} ${ball.over_no}.${ball.ball_no} ${ball.batter}: ${ball.is_wicket ? 'WICKET' : ball.runs + ball.extras}`);
    } catch (err) {
      console.error('Simulator:', err.message);
    }
    setTimeout(tick, 2500); // next ball only after this one is saved
  }
  tick();
}
