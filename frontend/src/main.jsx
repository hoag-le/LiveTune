import { createRoot } from 'react-dom/client';
import { ArrowUpRight, MonitorPlay } from 'lucide-react';
import { useStudio } from './useStudio.js';
import { Player } from './Player.jsx';
import { Library, Requests } from './Requests.jsx';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './style.css';

const overlay = location.pathname === '/overlay';
if (overlay) {
  document.body.classList.add('transparent');
  document.title = 'LiveTune · Overlay';
}

function App() {
  const studio = useStudio();
  if (overlay) return studio.connected && <Player {...studio} overlay/>;
  return <>
    <header>
      <div className="wrap">
        <div className="brand"><img src="/logo.svg" width="32" height="32" alt=""/>LiveTune</div>
        <span className={'connection' + (studio.connected ? ' online' : '')} role="status">
          {studio.connected ? 'Đã kết nối' : 'Đang kết nối…'}
        </span>
        <a className="open" target="_blank" rel="noopener" href="/overlay?preview=1"><MonitorPlay size={18}/>Mở overlay<ArrowUpRight size={15}/></a>
      </div>
    </header>
    {studio.state ? <main className="wrap studio" inert={!studio.connected}>
      <Player {...studio}/>
      <Library {...studio}/>
      <Requests {...studio}/>
    </main> : <p className="loading">Đang kết nối tới phòng nhạc…</p>}
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
