// 50 fans on one server: node loadtest.js https://your-backend.onrender.com
import WebSocket from 'ws';

const api = process.argv[2] || 'http://localhost:4000';
const url = `${api.replace('http', 'ws')}/ws?matchId=demo`;
const FANS = 50;
const arrivals = new Map(); // seq -> times each fan received it

const sockets = Array.from({ length: FANS }, () => {
  const socket = new WebSocket(url);
  socket.on('message', (raw) => {
    const data = JSON.parse(raw);
    if (data.type !== 'ball') return;
    if (!arrivals.has(data.seq)) arrivals.set(data.seq, []);
    arrivals.get(data.seq).push(Date.now());
  });
  socket.on('error', (err) => console.log(err.message));
  return socket;
});

setTimeout(() => {
  const balls = [...arrivals.values()].slice(1, -1); // skip partly received first and last
  const complete = balls.filter((t) => t.length === FANS).length;
  const spread = Math.max(0, ...balls.map((t) => Math.max(...t) - Math.min(...t)));
  console.log(`balls checked: ${balls.length}, reached all ${FANS} fans: ${complete}`);
  console.log(`slowest gap between first and last fan: ${spread} ms`);
  sockets.forEach((s) => s.close());
  process.exit();
}, 30000);
