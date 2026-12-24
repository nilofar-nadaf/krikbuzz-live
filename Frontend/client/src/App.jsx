import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function App() {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('Loading...');

  useEffect(() => {
    let socket, timer, lastSeq = 0, stopped = false;

    function connect() {
      socket = new WebSocket(`${API.replace('http', 'ws')}/ws?matchId=demo&since=${lastSeq}`);
      socket.onopen = () => setStatus('Live');
      socket.onmessage = (event) => {
        const ball = JSON.parse(event.data);
        lastSeq = ball.seq;
        // a new innings starts a fresh list
        setBalls((old) => (old.length && old[0].innings !== ball.innings ? [ball] : [...old, ball]));
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus('Reconnecting...');
        timer = setTimeout(connect, 2000);
      };
    }

    async function load() {
      try {
        const res = await fetch(`${API}/api/matches/demo/score`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (stopped) return;
        setBalls(data.balls);
        lastSeq = data.balls.at(-1)?.seq ?? 0;
        connect();
      } catch {
        if (stopped) return;
        setStatus('Cannot reach the server. Retrying...');
        timer = setTimeout(load, 3000);
      }
    }

    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket?.close();
    };
  }, []);

  const runs = balls.reduce((sum, b) => sum + b.runs + b.extras, 0);
  const wickets = balls.filter((b) => b.is_wicket).length;
  const legal = balls.filter((b) => b.extra_type !== 'wide' && b.extra_type !== 'noball').length;
  const team = balls[0]?.innings % 2 === 0 ? 'Australia' : 'India';
  const runRate = legal ? ((runs * 6) / legal).toFixed(2) : '0.00';

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <h1>Krikbuzz Live</h1>
      <p role="status">{status}</p>

      {balls.length === 0 ? (
        <p>No balls yet.</p>
      ) : (
        <>
          <h2>{team} {runs}/{wickets}</h2>
          <p>Overs: {Math.floor(legal / 6)}.{legal % 6} | Run rate: {runRate}</p>
          <ul>
            {balls.slice(-12).reverse().map((b) => (
              <li key={b.seq}>
                {b.over_no}.{b.ball_no} {b.bowler} to {b.batter}:{' '}
                {b.is_wicket ? 'WICKET' : `${b.runs + b.extras} run(s)`} {b.extra_type}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}