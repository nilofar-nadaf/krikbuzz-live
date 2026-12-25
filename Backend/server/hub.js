import { WebSocketServer } from 'ws';
import { db } from './db.js';

const clients = new Set();

const toMessage = (ball) =>
  JSON.stringify({ type: 'ball', ...ball, is_wicket: Boolean(ball.is_wicket) });

// sends a ball only if this fan hasn't already received it
function send(client, ball) {
  if (ball.seq <= client.lastSeq || client.socket.readyState !== 1) return;
  client.socket.send(toMessage(ball));
  client.lastSeq = ball.seq;
}

export function attachHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (socket, req) => {
    const params = new URL(req.url, 'http://localhost').searchParams;
    const matchId = params.get('matchId');
    const since = params.get('since');

    // queue holds live balls that arrive while we load the missed ones
    const client = { socket, matchId, lastSeq: Number(since) || 0, queue: [] };
    clients.add(client);
    socket.on('close', () => clients.delete(client));
    socket.on('error', () => clients.delete(client));

    try {
      if (since !== null) {
        const [missed] = await db.query(
          'SELECT * FROM balls WHERE match_id = ? AND seq > ? ORDER BY seq',
          [matchId, client.lastSeq]
        );
        missed.forEach((ball) => send(client, ball));
      }
      client.queue.forEach((ball) => send(client, ball));
      client.queue = null; // from now on, send live
    } catch (err) {
      console.error('WebSocket:', err.message);
      socket.close();
    }
  });
}

export function broadcast(ball) {
  for (const client of clients) {
    if (client.matchId !== ball.match_id) continue;
    if (client.queue) client.queue.push(ball);
    else send(client, ball);
  }
}

export function broadcastChat(message) {
  const data = JSON.stringify({ type: 'chat', ...message });
  for (const client of clients) {
    if (client.matchId === message.matchId && client.socket.readyState === 1) {
      client.socket.send(data);
    }
  }
}
