import { askGemini } from './ai.js';

// used until the AI lines arrive, or if the AI is down
const lines = {
  dot: ['{batter} defends, no run.'], one: ['{batter} takes a single.'],
  two: ['{batter} picks up two.'], three: ['{batter} runs three.'],
  four: ['FOUR! {batter} finds the boundary.'], six: ['SIX! {batter} clears the rope.'],
  wicket: ['OUT! {bowler} removes {batter}.'], wide: ['Wide from {bowler}.'],
  noball: ['No-ball from {bowler}.'], legbye: ['Leg bye off the pads of {batter}.'],
};

export async function loadCommentary() {
  try {
    const answer = await askGemini(
      `Write 5 different one-line cricket commentary lines for each of these events: ${Object.keys(lines).join(', ')}.
Use {batter} and {bowler} for names. No numbers, scores or statistics.
Reply with only JSON like {"dot":["..."],"one":["..."]}.`
    );
    const json = JSON.parse(answer.replace(/```json|```/g, ''));
    for (const key of Object.keys(lines)) {
      // reject lines with numbers or broken {placeholders}
const good = json[key]?.filter((l) =>
  typeof l === 'string' && !/[\d{}]/.test(l.replace(/\{(batter|bowler)\}/g, '')));
      if (good?.length) lines[key] = good;
    }
    console.log('AI commentary ready');
  } catch (err) {
    console.error('Commentary:', err.message);
  }
}

export function commentaryFor(ball) {
  const byRuns = ['dot', 'one', 'two', 'three', 'four', 'dot', 'six'];
  const key = ball.is_wicket ? 'wicket' : ball.extra_type ?? byRuns[ball.runs];
  const list = lines[key] ?? lines.dot;
  return list[Math.floor(Math.random() * list.length)]
    .replaceAll('{batter}', ball.batter)
    .replaceAll('{bowler}', ball.bowler)
    .slice(0, 300);
}
