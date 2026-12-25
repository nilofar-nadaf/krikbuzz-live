import { useState } from 'react';
import { request } from './api.js';

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  async function submit(e) {
    e.preventDefault();
    setAnswer('Thinking...');
    try {
      const data = await request('/api/matches/demo/ask', { question });
      setAnswer(data.answer);
    } catch (err) {
      setAnswer(err.message);
    }
  }

  return (
    <section className="card">
      <h2>Ask the match</h2>
      <form onSubmit={submit}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label="Question"
          placeholder="Who is the top scorer?" maxLength={200} required />
        <button>Ask</button>
      </form>
      <p aria-live="polite">{answer}</p>
    </section>
  );
}
