import { useState } from 'react';

export default function Chat({ messages, loggedIn, send }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await send('/api/matches/demo/chat', { text });
      setText('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Fan chat</h2>
      <ul className="chat" aria-live="polite">
        {messages.length === 0 && <li>No messages yet.</li>}
        {messages.map((m) => <li key={m.id}><strong>{m.name}:</strong> {m.text}</li>)}
      </ul>
      {loggedIn ? (
        <form onSubmit={submit}>
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message"
            placeholder="Say something" maxLength={500} required />
          <button>Send</button>
        </form>
      ) : (
        <p>Log in to chat.</p>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  );
}
