import { useEffect, useState } from 'react';
import './App.css';
import { request, API } from './api.js';
import useMatch from './useMatch.js';
import Login from './Login.jsx';
import Predict from './Predict.jsx';
import Chat from './Chat.jsx';
import Ask from './Ask.jsx';

function savedUser() {
  try {
    return JSON.parse(localStorage.getItem('session'));
  } catch {
    return null;
  }
}

export default function App() {
  const { balls, messages, status } = useMatch(API);
  const [session, setSession] = useState(savedUser);

  useEffect(() => {
    try {
      localStorage.setItem('session', JSON.stringify(session));
    } catch {
      // private window: the login just won't be remembered
    }
  }, [session]);

  // every request from a logged-in fan carries the token
  async function send(path, body) {
    try {
      return await request(path, body, session?.token);
    } catch (err) {
      if (err.status === 401) setSession(null);
      throw err;
    }
  }

  const runs = balls.reduce((sum, b) => sum + b.runs + b.extras, 0);
  const wickets = balls.filter((b) => b.is_wicket).length;
  const legal = balls.filter((b) => b.extra_type !== 'wide' && b.extra_type !== 'noball').length;
  const team = balls[0]?.innings % 2 === 0 ? 'Australia' : 'India';
  const runRate = legal ? ((runs * 6) / legal).toFixed(2) : '0.00';

  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <span role="status" className="status">{status}</span>
      </header>

      <section className="card score" aria-label="Scoreboard">
        {balls.length === 0 ? (
          <p>Waiting for the first ball...</p>
        ) : (
          <>
            <h2>{team} {runs}/{wickets}</h2>
            <p>Overs {Math.floor(legal / 6)}.{legal % 6} · Run rate {runRate}</p>
          </>
        )}
      </section>

      <section className="card">
        <h2>Ball by ball</h2>
        <ul className="feed">
          {balls.slice(-12).reverse().map((b) => (
            <li key={b.seq}>
              <span className="over">{b.over_no - 1}.{b.ball_no}</span>
              <span className={b.is_wicket ? 'runs out' : 'runs'}>
                {b.is_wicket ? 'W' : b.runs + b.extras}
              </span>
              <span>{b.commentary || `${b.bowler} to ${b.batter}`}</span>
            </li>
          ))}
        </ul>
      </section>

      {session ? (
        <p className="who">
          Logged in as {session.user.name}{' '}
          <button onClick={() => setSession(null)}>Log out</button>
        </p>
      ) : (
        <Login onLogin={setSession} />
      )}

      <Predict last={balls.at(-1)} loggedIn={!!session} send={send} />
      <Chat messages={messages} loggedIn={!!session} send={send} />
      <Ask />
    </main>
  );
}
