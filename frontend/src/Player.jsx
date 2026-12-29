import { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward, RotateCcw, Volume2, VolumeX, AudioLines } from 'lucide-react';
import { Cover } from './Cover.jsx';
import { elapsed, time } from './useStudio.js';

function AudioOutput({ state, song, volume }) {
  const ref = useRef(null);
  const [problem, setProblem] = useState('');
  const current = state.queue[0];
  useEffect(() => { ref.current.volume = volume; }, [volume, current?.id]);
  useEffect(() => {
    const audio = ref.current;
    let active = true;
    function sync() {
      const target = Math.min(elapsed(state), song.duration);
      if (Math.abs(audio.currentTime - target) > 0.25) audio.currentTime = target;
      if (!state.playing) {
        audio.pause();
        setProblem('');
      } else if (audio.paused && target < song.duration) {
        audio.play().then(() => { if (active) setProblem(''); }).catch(error => {
          if (active && error.name !== 'AbortError') setProblem('Bật âm thanh');
        });
      }
    }
    if (audio.readyState) sync();
    audio.addEventListener('loadedmetadata', sync);
    return () => {
      active = false;
      audio.removeEventListener('loadedmetadata', sync);
    };
  }, [state, song]);
  return <>
    <audio key={current?.id ?? 0} ref={ref} preload="auto" src={'/audio/' + song.id + '.mp3'}
      onError={() => setProblem('Không tải được bài. Thử lại')} />
    {problem && <button className="unlock" onClick={async () => {
      const audio = ref.current;
      if (audio.error) { setProblem(''); audio.load(); return; }
      audio.currentTime = elapsed(state);
      try { await audio.play(); setProblem(''); } catch { setProblem('Thử bật lại âm thanh'); }
    }}>{problem}</button>}
  </>;
}

function Progress({ state, song, control }) {
  const [position, setPosition] = useState(() => elapsed(state));
  const max = Math.max(0, Math.ceil(song.duration * 10) - 1) / 10;
  const pendingSeek = useRef(null);
  useEffect(() => () => clearTimeout(pendingSeek.current), []);
  useEffect(() => {
    const update = () => {
      if (!pendingSeek.current) setPosition(Math.min(elapsed(state), song.duration));
    };
    update();
    if (!state.playing) return;
    const tick = setInterval(update, 200);
    return () => clearInterval(tick);
  }, [state, song]);
  return <div className="progress">
    <input aria-label="Tua bài" type="range" min="0" max={max} step="0.1"
      value={Math.min(position, max)} disabled={!state.queue.length || max === 0}
      style={{ '--fill': position / song.duration * 100 + '%' }}
      onChange={event => {
        const next = Number(event.target.value);
        setPosition(next);
        clearTimeout(pendingSeek.current);
        pendingSeek.current = setTimeout(() => {
          pendingSeek.current = null;
          control('seek', next);
        }, 120);
      }} />
    <div><span>{time(position)}</span><span>{time(song.duration)}</span></div>
  </div>;
}

export function Player({ state, request, control, overlay }) {
  const item = state.queue[0];
  const song = state.songs.find(track => track.id === item?.songId) || state.songs[0];
  const [volume, setVolume] = useState(0.7);
  if (!song) return null;
  const { playing } = state;
  const status = playing ? 'Đang phát' : item ? 'Tạm dừng' : 'Sẵn sàng';
  const toggle = () => item ? control(playing ? 'pause' : 'play') : request({ songId: song.id, play: true });
  if (overlay) {
    const options = new URLSearchParams(location.search);
    if (!item) return options.has('preview')
      ? <main className="overlay"><AudioLines/><div><h1>Đang chờ bài</h1>
          <p>Thêm bài trong LiveTune để xem overlay.</p></div></main>
      : null;
    return <main className="overlay">
      <Cover song={song} />
      <div><span className="label"><AudioLines size={16}/>{status}</span>
        <h1>{song.title}</h1><p>Yêu cầu bởi {item.viewer}</p></div>
      {options.get('audio') === '1' &&
        <AudioOutput state={state} song={song} volume={1} />}
    </main>;
  }
  return <section className="player panel" aria-label="Trình phát">
    <AudioOutput state={state} song={song} volume={volume} />
    <div className="sleeve"><Cover song={song} /></div>
    <div className="details">
      <span className="label"><AudioLines size={16}/>{status}</span>
      <h1>{song.title}</h1>
      <p>{item ? 'Yêu cầu bởi ' + item.viewer : song.genre}</p>
    </div>
    <div className="transport">
      <Progress key={item?.id} state={state} song={song} control={control} />
      <div className="controls">
        <button title="Phát lại từ đầu" aria-label="Phát lại từ đầu" disabled={!item}
          onClick={() => control('seek', 0)}><RotateCcw size={19}/></button>
        <button className="play" aria-label={playing ? 'Tạm dừng' : 'Phát nhạc'} onClick={toggle}>
          {playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
        <button title="Bỏ qua" aria-label="Bỏ qua" disabled={!item}
          onClick={() => control('skip')}><SkipForward size={19} fill="currentColor"/></button>
        <button className="volume" aria-label={volume ? 'Tắt tiếng' : 'Bật tiếng'}
          onClick={() => setVolume(volume ? 0 : 0.7)}>{volume ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
        <input type="range" aria-label="Âm lượng" value={volume} min="0" max="1" step="0.01"
          style={{ '--fill': volume * 100 + '%' }} onChange={e => setVolume(Number(e.target.value))} />
      </div>
    </div>
  </section>;
}
