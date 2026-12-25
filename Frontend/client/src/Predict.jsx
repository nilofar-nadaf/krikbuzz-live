import { useEffect, useState } from 'react';
import { request } from './api.js';

export default function Predict({ last, loggedIn, send }) {
  const [note, setNote] = useState('');
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    const load = () =>
      request('/api/matches/demo/leaderboard')
        .then((data) => setLeaders(data.leaderboard))
        .catch(() => {});
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  const next = last && (last.over_no < 20
    ? { innings: last.innings, over: last.over_no + 1 }
    : { innings: last.innings + 1, over: 1 });

  async function predict(bucket) {
    try {
      await send('/api/matches/demo/predictions', { ...next, bucket });
      setNote(`Saved: over ${next.over}, ${bucket} runs`);
    } catch (err) {
      setNote(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Predict over {next?.over ?? ''}</h2>
      {loggedIn && next ? (
        <div className="row">
          {['0-5', '6-10', '11+'].map((bucket) => (
            <button key={bucket} onClick={() => predict(bucket)}>{bucket} runs</button>
          ))}
        </div>
      ) : (
        <p>Log in to predict.</p>
      )}
      <p role="status">{note}</p>

      <h3>Leaderboard</h3>
      {leaders.length === 0 ? (
        <p>No points yet.</p>
      ) : (
        <ol>
          {leaders.map((l, i) => <li key={i}>{l.name}: {l.points}</li>)}
        </ol>
      )}
    </section>
  );
}
