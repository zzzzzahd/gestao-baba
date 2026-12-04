// src/pages/ReplayLabPage.jsx
//
// Tela de teste do Draft Play Replay (Sprint 1: buffer circular de 1 câmera).
// Só funciona no app Android. Serve para ligar a câmera, ver o buffer de 60 s se manter estável
// e conferir os números dos testes 1 e 2 da diretriz (sem acúmulo de arquivos).

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Video, Square, Smartphone, Play, Share2, Download, Trash2, RotateCcw } from 'lucide-react';
import { useReplayRecorder } from '../replay/useReplayRecorder';
import { expectedMaxFiles, LIMIT_OPTIONS_GB } from '../replay/replayEngine';

function fmtDuration(ms = 0) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function fmtMb(bytes = 0) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtSize(bytes = 0) {
  const gb = bytes / (1024 * 1024 * 1024);
  return gb >= 1 ? `${gb.toFixed(2)} GB` : fmtMb(bytes);
}

const CLIP_LABEL = {
  QUEUED: 'Na fila',
  RUNNING: 'Gerando…',
  DONE: 'Pronto',
  FAILED: 'Falhou',
};

function fmtWhen(ms) {
  try {
    return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

function ClipCard({ clip, onPlay, onShare, onExport, onDelete, onRetry }) {
  const done = clip.status === 'DONE';
  const failed = clip.status === 'FAILED';
  const btn = 'flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-surface-2 border border-border-subtle text-[9px] font-black uppercase tracking-widest text-text-low disabled:opacity-40';
  return (
    <div className="p-3 rounded-2xl bg-surface-1 border border-border-subtle space-y-2" data-testid="clip-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-black text-text-high">{clip.label || 'Replay'}</p>
          <p className="text-[9px] text-text-muted">
            {fmtWhen(clip.createdAtMs)} · câmera {String(clip.cameraId || '').replace('cam', '') || '—'}
          </p>
        </div>
        <span
          className={`text-[9px] font-black uppercase tracking-widest ${
            done ? 'text-emerald-400' : failed ? 'text-red-400' : 'text-amber-300'
          }`}
        >
          {CLIP_LABEL[clip.status] || clip.status}
        </span>
      </div>
      {done && (
        <p className="text-[10px] text-text-low">
          {fmtDuration(clip.durationMs)} · {fmtMb(clip.sizeBytes)}
          {clip.complete === false ? ' · mais curto (buffer ainda não tinha 60 s)' : ''}
        </p>
      )}
      {failed && clip.error && <p className="text-[10px] text-red-300">{clip.error}</p>}
      {failed && (
        <button onClick={() => onRetry(clip.id)} className={btn}>
          <RotateCcw size={12} /> Tentar de novo
        </button>
      )}
      <div className="flex gap-2">
        <button disabled={!done} onClick={() => onPlay(clip.id)} className={btn}>
          <Play size={12} /> Assistir
        </button>
        <button disabled={!done} onClick={() => onShare(clip.id)} className={btn}>
          <Share2 size={12} /> Enviar
        </button>
        <button disabled={!done} onClick={() => onExport(clip.id)} className={btn}>
          <Download size={12} /> Galeria
        </button>
        <button disabled={clip.status === 'RUNNING'} onClick={() => onDelete(clip.id)} className={btn}>
          <Trash2 size={12} /> Excluir
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }) {
  return (
    <div className="p-3 rounded-2xl bg-surface-1 border border-border-subtle">
      <p className="text-[9px] font-black uppercase text-text-muted tracking-widest">{label}</p>
      <p className="text-lg font-black text-text-high mt-1">{value}</p>
      {hint && <p className="text-[9px] text-text-muted mt-0.5">{hint}</p>}
    </div>
  );
}

export default function ReplayLabPage() {
  const navigate = useNavigate();
  const {
    available,
    status,
    recording,
    starting,
    error,
    busy,
    start,
    stop,
    clips,
    notice,
    trigger,
    play,
    share,
    exportToGallery,
    remove,
    retry,
    setLimit,
  } = useReplayRecorder();
  const [quality, setQuality] = useState('720p');
  const [orientation, setOrientation] = useState('landscape');

  if (!available) {
    return (
      <div className="p-5 space-y-4 max-w-md mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-text-low text-xs font-bold">
          <ArrowLeft size={14} /> Voltar
        </button>
        <div className="p-5 rounded-3xl bg-surface-1 border border-border-subtle text-center space-y-3">
          <Smartphone className="mx-auto text-cyan-electric" size={28} />
          <h1 className="text-sm font-black uppercase tracking-widest text-text-high">Draft Play Replay</h1>
          <p className="text-xs text-text-low">
            O Replay grava com a câmera do celular e guarda tudo no próprio aparelho. Ele só existe no app
            Android do Draft Play, não no navegador.
          </p>
        </div>
      </div>
    );
  }

  const active = recording || starting;
  const windowSeconds = status?.windowSeconds || 60;
  const segmentSeconds = status?.segmentSeconds || 5;
  const maxFiles = expectedMaxFiles(windowSeconds, segmentSeconds);
  const stable = recording && status ? status.filesOnDisk <= maxFiles : null;

  return (
    <div className="p-5 space-y-4 max-w-md mx-auto pb-24">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-text-low text-xs font-bold">
        <ArrowLeft size={14} /> Voltar
      </button>

      <div>
        <h1 className="text-sm font-black uppercase tracking-widest text-text-high">Draft Play Replay</h1>
        <p className="text-[10px] text-text-muted mt-1">
          Tela de teste do buffer. A câmera mantém só os últimos {windowSeconds} s e descarta o resto. Nada é enviado
          para a internet.
        </p>
      </div>

      {status && status.clipsLimitBytes != null && (
        <div className="space-y-2 p-4 rounded-2xl bg-surface-1 border border-border-subtle" data-testid="storage-panel">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-widest text-text-low">Espaço dos replays</p>
            <select
              aria-label="Limite de armazenamento"
              value={status.clipsLimitGb}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="rounded-lg bg-surface-2 border border-border-subtle px-2 py-1 text-[10px] text-text-high"
            >
              {LIMIT_OPTIONS_GB.map((gb) => (
                <option key={gb} value={gb}>
                  Limite {gb} GB
                </option>
              ))}
            </select>
          </div>
          <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
            <div
              className={`h-full ${
                status.storageLevel === 'FULL' ? 'bg-red-500' : status.storageLevel === 'NEAR' ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{
                width: `${Math.min(100, ((status.clipsBytes + status.reservedBytes) / Math.max(1, status.clipsLimitBytes)) * 100)}%`,
              }}
            />
          </div>
          <p className="text-[10px] text-text-low">
            {fmtSize(status.clipsBytes + status.reservedBytes)} de {fmtSize(status.clipsLimitBytes)} usados ·{' '}
            {fmtSize(Math.max(0, status.clipsLimitBytes - status.clipsBytes - status.reservedBytes))} livres ·{' '}
            {status.clipsCount} replay(s) salvo(s)
          </p>
          {status.storageLevel === 'NEAR' && (
            <p role="status" className="text-[10px] font-bold text-amber-300">
              Atenção: o espaço de replays está quase cheio. Exclua replays antigos ou aumente o limite.
            </p>
          )}
          {status.storageLevel === 'FULL' && (
            <p role="alert" className="text-[10px] font-bold text-red-300">
              Limite atingido: novos replays não serão salvos. Nenhum replay salvo é apagado sozinho.
            </p>
          )}
          {status.lowSpace && (
            <p role="alert" className="text-[10px] font-bold text-red-300">
              Pouco espaço no aparelho ({fmtSize(status.deviceFreeBytes)} livres). Libere espaço.
            </p>
          )}
          <p className="text-[9px] text-text-muted" data-testid="temp-files">
            Arquivos temporários de vídeo no aparelho: {status.bufferFilesTotal} ({fmtMb(status.bufferBytesTotal)})
            {!recording && status.pendingClips === 0 && status.failedClips === 0
              ? status.bufferFilesTotal === 0
                ? ' · buffer limpo ✔'
                : ' · atenção: deveria estar zerado'
              : ''}
          </p>
          {status.recoveryNote && <p className="text-[9px] text-cyan-electric">{status.recoveryNote}</p>}
        </div>
      )}

      {!active && (
        <div className="space-y-3 p-4 rounded-2xl bg-surface-1 border border-border-subtle">
          <label className="block text-[10px] font-black uppercase text-text-low tracking-widest">
            Qualidade
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="mt-1 w-full rounded-xl bg-surface-2 border border-border-subtle p-2 text-xs text-text-high"
            >
              <option value="720p">720p (menos espaço e calor)</option>
              <option value="1080p">1080p (mais detalhe)</option>
            </select>
          </label>
          <label className="block text-[10px] font-black uppercase text-text-low tracking-widest">
            Celular
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
              className="mt-1 w-full rounded-xl bg-surface-2 border border-border-subtle p-2 text-xs text-text-high"
            >
              <option value="landscape">Deitado (paisagem)</option>
              <option value="portrait">Em pé (retrato)</option>
            </select>
          </label>
          <p className="text-[9px] text-text-muted">
            Deixe o celular na tomada e firme no tripé. Gravar o tempo todo esquenta e gasta bateria.
          </p>
        </div>
      )}

      <button
        disabled={busy || starting}
        onClick={() => (active ? stop() : start({ quality, orientation }))}
        className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-60 ${
          active ? 'bg-red-500 text-white' : 'bg-cyan-electric text-black'
        }`}
      >
        {active ? <Square size={16} /> : <Video size={16} />}
        {starting ? 'Iniciando…' : active ? 'Parar gravação' : 'Iniciar gravação'}
      </button>

      {error && (
        <div role="alert" className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-2xl bg-cyan-electric/10 border border-cyan-electric/30 text-xs text-cyan-electric">
          {notice}
        </div>
      )}

      {recording && (
        <button
          onClick={() => trigger({ label: 'Teste manual' })}
          className="w-full flex items-center justify-center gap-2 py-5 rounded-2xl bg-red-500/90 text-white text-sm font-black uppercase tracking-widest active:scale-[0.98] transition-transform"
        >
          <Video size={18} /> REPLAY (últimos {windowSeconds} s)
        </button>
      )}

      {recording && status && (
        <>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-400">
            <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Gravando
            <span className="text-text-muted">
              {status.width}×{status.height} · {status.fps} fps
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Tempo de sessão" value={fmtDuration(status.elapsedMs)} />
            <Stat
              label="Buffer coberto"
              value={`${Math.round(status.bufferedMs / 1000)} s`}
              hint={`meta: ${windowSeconds} s`}
            />
            <Stat label="Arquivos no disco" value={status.filesOnDisk} hint={`teto esperado: ${maxFiles}`} />
            <Stat label="Espaço do buffer" value={fmtMb(status.bytesOnDisk)} />
            <Stat label="Segmentos gravados" value={status.totalWritten} />
            <Stat label="Segmentos apagados" value={status.totalDeleted} />
          </div>

          <div
            className={`p-3 rounded-2xl text-xs font-bold border ${
              stable
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {stable
              ? 'Buffer estável: o número de arquivos não está acumulando.'
              : 'Atenção: há mais arquivos do que o esperado. Anote o horário e avise.'}
          </div>

          {status.logPath && (
            <p className="text-[9px] text-text-muted break-all">
              Registro por minuto (evidência do teste de 2 h): {status.logPath}
            </p>
          )}
        </>
      )}

      <div className="space-y-2 pt-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-text-low">
          Replays salvos neste aparelho ({clips.length})
        </p>
        {clips.length === 0 && (
          <p className="text-[10px] text-text-muted">
            Nenhum ainda. Grave, aguarde alguns segundos e toque em REPLAY.
          </p>
        )}
        {clips.map((c) => (
          <ClipCard
            key={c.id}
            clip={c}
            onPlay={play}
            onShare={share}
            onExport={exportToGallery}
            onRetry={retry}
            onDelete={(id) => {
              if (window.confirm('Excluir este replay do aparelho? Isso não pode ser desfeito.')) remove(id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
