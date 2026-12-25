import { useEffect, useState } from 'react';
import { request } from './api.js';

// loads the current innings, then listens for live balls and chat
export default function useMatch(API) {
  const [balls, setBalls] = useState([]);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('Loading...');

  useEffect(() => {
    let socket, timer, lastSeq = 0, stopped = false;

    function connect() {
      socket = new WebSocket(`${API.replace('http', 'ws')}/ws?matchId=demo&since=${lastSeq}`);
      socket.onopen = () => setStatus('Live');
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'chat') {
          setMessages((old) => [...old.slice(-49), data]);
        } else if (data.type === 'ball') {
          lastSeq = data.seq; // used to fetch missed balls after a reconnect
          setBalls((old) =>
            old.length && old[0].innings !== data.innings ? [data] : [...old, data]
          );
        }
      };
      socket.onclose = () => {
        if (stopped) return;
        setStatus('Reconnecting...');
        timer = setTimeout(connect, 2000);
      };
    }

    async function load() {
      try {
        const data = await request('/api/matches/demo/score');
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
  }, [API]);

  return { balls, messages, status };
}
