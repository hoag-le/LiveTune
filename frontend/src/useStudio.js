import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export function useStudio() {
  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const socket = io();
    socket.on('state', data => {
      setState({ ...data, receivedAt: performance.now() });
      setConnected(true);
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));
    return () => socket.disconnect();
  }, []);

  async function send(path, body) {
    setError('');
    try {
      const response = await fetch('/api/' + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      return true;
    } catch (error) {
      setError(error.message || 'Không thể kết nối tới máy chủ.');
      return false;
    }
  }

  function request(comment, viewer = 'Streamer', source = 'Studio', play = false) {
    return send('requests', { eventId: crypto.randomUUID(), comment, viewer, source, play });
  }

  function control(action, position) {
    return send('player', { action, id: state.queue[0]?.id, position });
  }

  return { state, connected, error, request, control, clearError: () => setError('') };
}

export function elapsed(state) {
  const delta = state.playing ? (performance.now() - state.receivedAt) / 1000 : 0;
  return state.position + delta;
}

export function time(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
