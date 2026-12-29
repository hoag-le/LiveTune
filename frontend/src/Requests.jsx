import { useState } from 'react';
import { AudioLines, History, ListMusic, MessageCircle, Plus, Search, SendHorizontal, X } from 'lucide-react';
import { Cover } from './Cover.jsx';
import { time } from './useStudio.js';

export function Library({ state, request }) {
  const [query, setQuery] = useState('');
  const matches = state.songs.filter(song =>
    (song.title + ' ' + song.genre).toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="panel library">
    <div className="heading">
      <h2>Thư viện <span className="count">{state.songs.length}</span></h2>
      <label className="search"><Search size={16}/>
        <input type="search" placeholder="Tìm bài" aria-label="Tìm bài hát"
          value={query} onChange={e => setQuery(e.target.value)} />
      </label>
    </div>
    <ul>{matches.map(song => <li className="song" key={song.id}>
      <Cover song={song} thumbnail/>
      <div className="metadata"><strong>{song.title}</strong><small>{song.genre}</small></div>
      <span className="duration">{time(song.duration)}</span>
      <button className="add" aria-label={'Thêm ' + song.title} title="Thêm vào hàng chờ"
        onClick={() => request({ songId: song.id })}><Plus size={19}/></button>
    </li>)}</ul>
    {!state.songs.length ? <p role="status">Thư viện chưa có bài hát.</p>
      : !matches.length && <div className="empty"><p>Không có bài phù hợp.</p>
      <button onClick={() => setQuery('')}>Xóa bộ lọc</button></div>}
  </section>;
}

function Chat({ example, request, onSuccess, error, clearError }) {
  const [source, setSource] = useState('YouTube');
  const [viewer, setViewer] = useState('Minh Anh');
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setSending(true);
    if (await request({ comment, viewer, source })) {
      setComment('');
      onSuccess();
    }
    setSending(false);
  }
  return <form className="chat" onSubmit={submit}>
    <h2><MessageCircle size={19}/>Mô phỏng chat</h2>
    <div className="sender">
      <label>Nền tảng<select value={source} onChange={e => setSource(e.target.value)}>
        <option>YouTube</option><option>TikTok</option><option>Khác</option>
      </select></label>
      <label>Người gửi<input value={viewer} required maxLength={40} onChange={e => setViewer(e.target.value)} /></label>
    </div>
    <div className="compose">
      <input aria-label="Bình luận" value={comment} onChange={e => setComment(e.target.value)}
        maxLength={150} placeholder={'!p ' + example} required />
      <button className="send" aria-label="Gửi bình luận" disabled={sending}><SendHorizontal size={18}/></button>
    </div>
    {error && <div className="error" role="alert">{error}
      <button type="button" aria-label="Đóng thông báo" onClick={clearError}><X size={16}/></button>
    </div>}
  </form>;
}

export function Requests({ state, ...props }) {
  const [past, setPast] = useState(false);
  const list = past ? state.history : state.queue;
  return <section className="panel sidebar">
    <div className="tabs">
      <button onClick={() => setPast(false)} aria-pressed={!past}><ListMusic size={19}/>
        Hàng chờ <span className="count">{state.queue.length}</span></button>
      <button onClick={() => setPast(true)} aria-pressed={past}><History size={17}/>Lịch sử</button>
    </div>
    <div className="queue" aria-live="polite">
      {!list.length ? <div className="empty">
        <div className="empty-icon">{past ? <History size={32}/> : <ListMusic size={34}/>}</div>
        <h3>{past ? 'Chưa có lịch sử' : 'Hàng chờ đang trống'}</h3>
        <p>{past ? 'Bài đã phát hết hoặc bỏ qua sẽ xuất hiện ở đây.' : 'Thêm bài từ thư viện hoặc thử gửi lệnh !p trong khung chat bên dưới.'}</p>
      </div> : <ol>{list.map((entry, index) => {
        const song = state.songs.find(s => s.id === entry.songId);
        if (!song) return null;
        return <li key={entry.id} className="song">
          {!past && <span className="index">{!index && state.playing ? <AudioLines size={16}/> : index + 1}</span>}
          <Cover song={song} thumbnail/>
          <div className="metadata"><strong>{song.title}</strong><small>{entry.viewer} · {entry.source}</small></div>
          <span className="duration">{past ? (entry.status === 'played' ? 'Đã phát' : 'Bỏ qua') : time(song.duration)}</span>
        </li>;
      })}</ol>}
    </div>
    {state.songs[0] && <Chat example={state.songs[0].title} {...props} onSuccess={() => setPast(false)}/>}
  </section>;
}
