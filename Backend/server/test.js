// run the server first, then: node test.js
const API = process.env.API || 'http://localhost:4000';
let token;

async function call(path, body) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

function check(name, result, expected) {
  const ok = result.status === expected;
  console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${result.status} ${JSON.stringify(result.data)}`);
}

check('health', await call('/api/health'), 200);

const user = { name: 'Tester', email: `t${Date.now()}@test.com`, password: 'test12345' };
const signup = await call('/api/auth/signup', user);
check('signup', signup, 201);
token = signup.data.token;

check('chat', await call('/api/matches/demo/chat', { text: 'Great shot!' }), 201);
check('abuse blocked', await call('/api/matches/demo/chat', { text: 'you are an idiot' }), 422);

let last;
for (let i = 0; i < 5; i++) last = await call('/api/matches/demo/chat', { text: 'Nice over' });
check('rate limit', last, 429);

const { balls } = (await call('/api/matches/demo/score')).data;
const ball = balls.at(-1);
const next = ball.over_no < 20
  ? { innings: ball.innings, over: ball.over_no + 1 }
  : { innings: ball.innings + 1, over: 1 };
const guess = { ...next, bucket: '6-10' };

check('prediction', await call('/api/matches/demo/predictions', guess), 201);
check('no double prediction', await call('/api/matches/demo/predictions', guess), 409);
check('leaderboard', await call('/api/matches/demo/leaderboard'), 200);

for (const question of ['Who is the top scorer?', 'What is the score?', 'Who won the 2011 World Cup?']) {
  const r = await call('/api/matches/demo/ask', { question });
  console.log(r.status, question, '->', r.data.answer);
}
