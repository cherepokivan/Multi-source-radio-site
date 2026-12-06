import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowDownRight,
  Check,
  ChevronDown,
  CircleHelp,
  ExternalLink,
  Headphones,
  Home,
  Info,
  LockKeyhole,
  Menu,
  Mic2,
  Pause,
  Play,
  Radio,
  RadioTower,
  RefreshCw,
  Signal,
  Volume1,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";
import type { PlaybackState, PublicConfig, RadioChannel } from "./types";

const PLAYBACK_LABELS: Record<PlaybackState, string> = {
  idle: "Готов к воспроизведению",
  connecting: "Подключение к эфиру",
  live: "В эфире",
  error: "Нет соединения",
};

function App() {
  return (
    <BrowserRouter>
      <SiteShell />
    </BrowserRouter>
  );
}

function SiteShell() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setNavOpen(false), [location.pathname]);

  return (
    <div className="site-shell">
      <button
        className="mobile-menu-toggle icon-button"
        type="button"
        aria-label={navOpen ? "Закрыть меню" : "Открыть меню"}
        onClick={() => setNavOpen((open) => !open)}
      >
        {navOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      {navOpen && <button className="mobile-scrim" type="button" aria-label="Закрыть меню" onClick={() => setNavOpen(false)} />}
      <aside className={`sidebar ${navOpen ? "sidebar-open" : ""}`}>
        <NavLink to="/" className="brand" aria-label="Multi-source Radio — главная">
          <span className="brand-mark"><Radio size={20} strokeWidth={2.2} /></span>
          <span className="brand-wordmark">multi<span>source</span></span>
        </NavLink>

        <div className="sidebar-caption">РАДИОСТАНЦИЯ</div>
        <nav className="primary-nav" aria-label="Основная навигация">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
            <Home size={17} /><span>Обзор</span>
          </NavLink>
          <NavLink to="/listen" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
            <Headphones size={17} /><span>Слушать эфир</span><span className="nav-live-dot" />
          </NavLink>
          <NavLink to="/control" className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
            <Mic2 size={17} /><span>Пульт управления</span>
          </NavLink>
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <div className="sidebar-note-icon"><RadioTower size={16} /></div>
          <div>
            <strong>Сигнал с вашего сервера</strong>
            <p>Сайт не проксирует аудио — поток идёт напрямую с Icecast.</p>
          </div>
        </div>
        <div className="sidebar-footer"><span className="footer-led" /> СТАНЦИЯ В СЕТИ</div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs"><span>MULTI-SOURCE RADIO</span><span className="crumb-slash">/</span><strong>{pageTitle(location.pathname)}</strong></div>
          <div className="topbar-right"><span className="system-chip"><span className="system-led" /> СЕРВЕРНЫЙ МИКШЕР</span><span className="topbar-divider" /><span className="topbar-status">Vercel · Icecast</span></div>
        </header>
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/listen" element={<ListenPage />} />
          <Route path="/control" element={<ControlPlaceholder />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <footer className="page-footer"><span>Смешивание источников выполняется на сервере.</span><span>Multi-source Radio <span className="footer-separator">·</span> веб-панель</span></footer>
      </main>
    </div>
  );
}

function pageTitle(path: string) {
  if (path === "/listen") return "СЛУШАТЬ ЭФИР";
  if (path === "/control") return "ПУЛЬТ УПРАВЛЕНИЯ";
  if (path === "/") return "ОБЗОР";
  return "СТРАНИЦА НЕ НАЙДЕНА";
}

function OverviewPage() {
  return (
    <section className="page-content overview-page">
      <div className="page-kicker"><span className="kicker-line" /> СТУДИЙНАЯ ПАНЕЛЬ <span className="kicker-dot">/</span> ОБЗОР</div>
      <div className="overview-heading-row">
        <div>
          <h1>Один эфир.<br /><span>Все источники.</span></h1>
          <p className="page-lead">Общий сигнал собирается на вашем аудиосервере и раздаётся слушателям через Icecast.</p>
        </div>
        <div className="overview-orbit" aria-hidden="true"><span className="orbit-ring orbit-ring-one" /><span className="orbit-ring orbit-ring-two" /><span className="orbit-core"><Waves size={28} /></span><span className="orbit-pip" /></div>
      </div>
      <div className="overview-cards">
        <NavLink to="/listen" className="overview-card overview-card-primary">
          <span className="overview-card-index">01 / LISTEN</span><span className="overview-card-icon"><Headphones size={20} /></span>
          <strong>Слушать эфир</strong><span>Откройте готовый поток с вашего Icecast-сервера.</span><span className="overview-card-action">К плееру <ArrowDownRight size={16} /></span>
        </NavLink>
        <NavLink to="/control" className="overview-card">
          <span className="overview-card-index">02 / CONTROL</span><span className="overview-card-icon"><Mic2 size={20} /></span>
          <strong>Пульт эфира</strong><span>Браузерный микрофон и Soundboard появятся следующим этапом.</span><span className="overview-card-action">Открыть раздел <ArrowDownRight size={16} /></span>
        </NavLink>
      </div>
      <div className="architecture-strip"><div className="architecture-item"><span className="architecture-number">01</span><div><b>Источники</b><small>Микрофоны и звуки</small></div></div><span className="architecture-connector" /><div className="architecture-item"><span className="architecture-number architecture-number-active">02</span><div><b>Серверный микшер</b><small>Один общий сигнал</small></div></div><span className="architecture-connector" /><div className="architecture-item"><span className="architecture-number">03</span><div><b>Icecast</b><small>Прямой поток слушателям</small></div></div></div>
    </section>
  );
}

function ListenPage() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const resumeAfterChannelChange = useRef(false);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [configState, setConfigState] = useState<"loading" | "ready" | "error">("loading");
  const [configMessage, setConfigMessage] = useState("");
  const [selectedChannelId, setSelectedChannelId] = useState("");
  const [playbackState, setPlaybackState] = useState<PlaybackState>("idle");
  const [isPaused, setIsPaused] = useState(true);
  const [volume, setVolume] = useState(0.78);
  const [previousVolume, setPreviousVolume] = useState(0.78);
  const [playbackMessage, setPlaybackMessage] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setConfigState("loading");
    setConfigMessage("");
    fetch("/api/public-config", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null) as (PublicConfig & { message?: string }) | null;
        if (!response.ok || !data) throw new Error(data?.message || "Не удалось прочитать настройки эфира.");
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setConfig(data);
        setSelectedChannelId((current) => current || data.channels[0]?.channelId || "");
        setConfigState("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setConfigState("error");
        setConfigMessage(error instanceof Error ? error.message : "Не удалось загрузить настройки эфира.");
      });
    return () => { cancelled = true; };
  }, [reloadNonce]);

  const channels = config?.channels ?? [];
  const selectedChannel = channels.find((channel) => channel.channelId === selectedChannelId) ?? channels[0] ?? null;
  const streamUrl = useMemo(() => {
    if (!config?.icecastBaseUrl || !selectedChannel) return "";
    try {
      return new URL(selectedChannel.mountpoint, `${config.icecastBaseUrl}/`).toString();
    } catch {
      return "";
    }
  }, [config?.icecastBaseUrl, selectedChannel]);
  const missingIcecastUrl = configState === "ready" && !config?.icecastBaseUrl;
  const canPlay = configState === "ready" && Boolean(streamUrl);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPaused(true);
    setPlaybackMessage("");
    if (!streamUrl) {
      audio.removeAttribute("src");
      audio.load();
      setPlaybackState("idle");
      return;
    }
    audio.src = streamUrl;
    audio.load();
    if (resumeAfterChannelChange.current) {
      resumeAfterChannelChange.current = false;
      void startPlayback(audio);
    }
    // Channel changes intentionally refresh the stream URL and never autoplay unless the user was already listening.
  }, [streamUrl]);

  function handleChannelSelect(channel: RadioChannel) {
    const audio = audioRef.current;
    resumeAfterChannelChange.current = Boolean(audio && !audio.paused && !audio.ended);
    if (audio) audio.pause();
    setSelectedChannelId(channel.channelId);
    setPlaybackMessage("");
    setPlaybackState(canPlay ? "idle" : playbackState);
  }

  async function startPlayback(audio: HTMLAudioElement) {
    setPlaybackMessage("");
    setPlaybackState("connecting");
    try {
      await audio.play();
      setIsPaused(false);
    } catch (error) {
      setIsPaused(true);
      setPlaybackState("idle");
      const name = error instanceof DOMException ? error.name : "";
      setPlaybackMessage(name === "NotAllowedError"
        ? "Браузер заблокировал воспроизведение. Нажмите «Слушать эфир» ещё раз после разрешения звука."
        : "Не удалось начать воспроизведение. Проверьте HTTPS-адрес и доступность потока.");
    }
  }

  function handlePlayClick() {
    const audio = audioRef.current;
    if (!audio || !canPlay) return;
    if (audio.paused) void startPlayback(audio);
    else audio.pause();
  }

  function handleVolumeChange(value: number) {
    const next = Math.max(0, Math.min(1, value));
    if (next > 0) setPreviousVolume(next);
    setVolume(next);
  }

  function toggleMute() {
    if (volume > 0) {
      setPreviousVolume(volume);
      setVolume(0);
    } else {
      setVolume(previousVolume || 0.78);
    }
  }

  function setAudioState(state: PlaybackState) {
    setPlaybackState(state);
    if (state === "live") {
      setIsPaused(false);
      setPlaybackMessage("");
    } else if (state === "idle") {
      setIsPaused(true);
    }
  }

  function explainAudioError(audio: HTMLAudioElement) {
    const code = audio.error?.code;
    if (code === MediaError.MEDIA_ERR_ABORTED) return "Воспроизведение остановлено.";
    if (code === MediaError.MEDIA_ERR_NETWORK) return "Не удаётся получить поток. Проверьте mountpoint, TLS и доступность Icecast-сервера.";
    if (code === MediaError.MEDIA_ERR_DECODE) return "Браузер не смог декодировать поток. Проверьте формат аудио на выбранном mountpoint.";
    return "Поток недоступен или его формат не поддерживается браузером.";
  }

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.45 ? Volume1 : Volume2;

  return (
    <section className="page-content listen-page">
      <div className="page-kicker"><span className="kicker-line" /> ПРИЁМНИК <span className="kicker-dot">/</span> ПУБЛИЧНЫЙ ЭФИР</div>
      <div className="page-heading-row">
        <div><h1>Слушать <span>эфир</span></h1><p className="page-lead">Готовый эфир с вашего Icecast-сервера. Аудио передаётся слушателю напрямую — Vercel раздаёт только сайт.</p></div>
        <div className="stream-route"><span className="route-icon"><Signal size={16} /></span><div><small>МАРШРУТ АУДИО</small><b>Ваш Icecast <span>→</span> браузер</b></div><span className="route-external"><ExternalLink size={14} /></span></div>
      </div>

      {configState === "loading" && <div className="notice notice-loading"><span className="loading-spinner" /> Загружаем настройки каналов…</div>}
      {configState === "error" && <div className="notice notice-error"><AlertCircle size={18} /><div><strong>Настройки эфира не загружены</strong><span>{configMessage}</span></div><button className="text-button" type="button" onClick={() => setReloadNonce((value) => value + 1)}><RefreshCw size={15} /> Повторить</button></div>}
      {missingIcecastUrl && <div className="notice notice-warning"><Info size={18} /><div><strong>Адрес Icecast пока не настроен</strong><span>Добавьте в Vercel Environment Variables: <code>ICECAST_PUBLIC_BASE_URL</code> (HTTPS-домен вашего сервера). Здесь не используется тестовый адрес.</span></div></div>}

      <div className="listen-layout">
        <div className="listen-main-column">
          <article className={`player-card ${playbackState === "live" ? "player-card-live" : ""}`}>
            <div className="player-card-top"><div className="on-air-label"><span className={`on-air-led ${playbackState === "live" ? "on-air-led-active" : ""}`} />{playbackState === "live" ? "СЕЙЧАС В ЭФИРЕ" : "ОБЩИЙ ЭФИР"}</div><button className="icon-button help-button" type="button" aria-label="Как работает поток" title="Поток отдаёт ваш Icecast-сервер"><CircleHelp size={17} /></button></div>
            <div className="player-identity">
              <div className={`station-art ${playbackState === "live" ? "station-art-playing" : ""}`}><div className="art-grid" /><div className="art-glow" /><RadioTower size={30} strokeWidth={1.7} /><span className="art-ring art-ring-one" /><span className="art-ring art-ring-two" /></div>
              <div className="track-copy"><div className="track-eyebrow">MULTI-SOURCE RADIO <span>·</span> ICECAST</div><h2>{selectedChannel?.name ?? "Канал не настроен"}</h2><p>{selectedChannel ? `Общий поток · ${selectedChannel.mountpoint}` : "Добавьте каналы в RADIO_CHANNELS_JSON"}</p></div>
              <span className={`playback-badge playback-badge-${playbackState}`}><span className="badge-dot" />{PLAYBACK_LABELS[playbackState]}</span>
            </div>
            <div className={`waveform ${playbackState === "live" ? "waveform-active" : ""}`} aria-hidden="true">
              {Array.from({ length: 52 }, (_, index) => <span key={index} style={{ "--bar-height": `${18 + ((index * 17 + (index % 5) * 9) % 55)}%`, "--bar-delay": `${(index % 11) * -0.08}s` } as React.CSSProperties} />)}
            </div>
            <div className="player-controls">
              <div className="play-control-group">
                <button className={`play-button ${isPaused ? "" : "play-button-active"}`} type="button" onClick={handlePlayClick} disabled={!canPlay} aria-label={isPaused ? "Начать воспроизведение" : "Поставить на паузу"}>
                  {isPaused ? <Play size={22} fill="currentColor" /> : <Pause size={22} fill="currentColor" />}
                </button>
                <div className="play-button-copy"><strong>{isPaused ? "Слушать эфир" : "Пауза"}</strong><span>{isPaused ? "Нажмите для подключения" : "Нажмите, чтобы приостановить"}</span></div>
              </div>
              <div className="volume-control"><button className="icon-button volume-icon" type="button" onClick={toggleMute} aria-label={volume === 0 ? "Включить звук" : "Выключить звук"}><VolumeIcon size={19} /></button><input aria-label="Громкость" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => handleVolumeChange(Number(event.target.value))} style={{ "--volume-level": `${volume * 100}%` } as React.CSSProperties} /><span className="volume-value">{Math.round(volume * 100)}%</span></div>
            </div>
            {(playbackMessage || playbackState === "error") && <div className="playback-message"><AlertCircle size={15} /><span>{playbackMessage || "Проверьте, что сервер и mountpoint доступны по HTTPS."}</span></div>}
            <div className="player-card-bottom"><span><LockKeyhole size={13} /> Прямое подключение к вашему серверу</span><span className="bottom-live"><span className="bottom-led" /> {playbackState === "live" ? "ПОЛУЧАЕМ АУДИО" : "ОЖИДАЕТ ПОДКЛЮЧЕНИЯ"}</span></div>
          </article>

          <div className="listen-footnote"><div className="footnote-icon"><Info size={17} /></div><p><strong>Без аудиопрокси.</strong> Сайт на Vercel не принимает и не пересылает непрерывный поток. Браузер открывает выбранный HTTPS mountpoint непосредственно на сервере Icecast.</p></div>
        </div>

        <aside className="channel-panel">
          <div className="panel-heading"><div><div className="panel-overline">ИСТОЧНИК ВОСПРОИЗВЕДЕНИЯ</div><h2>Каналы</h2></div><span className="channel-count">{channels.length.toString().padStart(2, "0")}</span></div>
          {channels.length > 0 ? <div className="channel-list">{channels.map((channel, index) => {
            const active = channel.channelId === selectedChannel?.channelId;
            return <button key={channel.channelId} className={`channel-option ${active ? "channel-option-active" : ""}`} type="button" onClick={() => handleChannelSelect(channel)} aria-pressed={active}>
              <span className={`channel-number ${active ? "channel-number-active" : ""}`}>{String(index + 1).padStart(2, "0")}</span><span className="channel-copy"><strong>{channel.name}</strong><small>{channel.mountpoint}</small></span>{active ? <span className="channel-selected"><Check size={14} /></span> : <ChevronDown className="channel-chevron" size={15} />}
            </button>;
          })}</div> : <div className="empty-channels"><Radio size={20} /><strong>Каналы не заданы</strong><span>Укажите список каналов в RADIO_CHANNELS_JSON.</span></div>}
          <div className="panel-divider" />
          <div className="connection-detail"><div className="connection-detail-icon"><RadioTower size={16} /></div><div><span>СЕРВЕР ЭФИРА</span><strong>{config?.icecastBaseUrl ? new URL(config.icecastBaseUrl).host : "Не настроен"}</strong></div><span className={`connection-mark ${config?.icecastBaseUrl ? "connection-mark-ready" : ""}`} /></div>
          <div className="connection-detail"><div className="connection-detail-icon connection-detail-icon-muted"><Signal size={15} /></div><div><span>АДРЕС ПОТОКА</span><strong className="mountpoint-value">{selectedChannel?.mountpoint ?? "—"}</strong></div><span className="connection-mark connection-mark-muted" /></div>
          {streamUrl && <a className="direct-stream-link" href={streamUrl} target="_blank" rel="noreferrer"><span>Открыть поток напрямую</span><ExternalLink size={14} /></a>}
          <div className="panel-note"><span className="note-small-led" /><span>Только публичный stream URL. Source/admin credentials не используются на странице.</span></div>
        </aside>
      </div>
      <audio ref={audioRef} preload="none" onLoadStart={() => { if (!audioRef.current?.paused) setAudioState("connecting"); }} onPlaying={() => setAudioState("live")} onPause={() => { setIsPaused(true); if (playbackState !== "error") setPlaybackState("idle"); }} onWaiting={() => { if (!audioRef.current?.paused) setPlaybackState("connecting"); }} onStalled={() => { if (!audioRef.current?.paused) setPlaybackState("connecting"); }} onError={() => { setIsPaused(true); setPlaybackState("error"); setPlaybackMessage(explainAudioError(audioRef.current!)); }} />
    </section>
  );
}

function ControlPlaceholder() {
  return <section className="page-content placeholder-page"><div className="page-kicker"><span className="kicker-line" /> СТУДИЙНАЯ ПАНЕЛЬ <span className="kicker-dot">/</span> CONTROL</div><div className="placeholder-card"><div className="placeholder-icon"><Mic2 size={23} /></div><div className="panel-overline">РАЗДЕЛ В РАЗРАБОТКЕ</div><h1>Пульт эфира</h1><p>Следующий этап — защищённое управление аудиобэкендом, browser PTT и Soundboard с отдельными WebRTC-источниками. До завершения настройки микрофон не подключается, а source-токены браузеру не выдаются.</p><NavLink className="secondary-button" to="/listen"><Headphones size={16} /> Перейти к прослушиванию</NavLink></div></section>;
}

function NotFound() {
  return <section className="page-content placeholder-page"><div className="placeholder-card"><div className="panel-overline">404 · НЕТ ТАКОЙ ЧАСТОТЫ</div><h1>Страница не найдена</h1><p>Проверьте адрес или вернитесь на главную панель.</p><NavLink className="secondary-button" to="/"><Home size={16} /> На главную</NavLink></div></section>;
}

export default App;
