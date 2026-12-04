// src/replay/useReplayRecorder.js
//
// Hook da tela do Replay: controla a sessão e atualiza o status a cada segundo.
// Mesmo ao reabrir a tela, ele reflete uma gravação que já estava rodando (o serviço nativo
// continua vivo com a tela apagada).

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteClip,
  exportClip,
  getStatus,
  isReplayAvailable,
  listClips,
  playClip,
  retryClip,
  setClipsLimit,
  shareClip,
  startSession,
  stopSession,
  triggerReplay,
} from './replayEngine';

const POLL_MS = 1000;

function friendlyError(err) {
  const code = err?.code;
  if (code === 'PERMISSION_DENIED') {
    return 'Permissão de câmera negada. Libere a câmera para o Draft Play nas configurações do Android.';
  }
  if (code === 'ALREADY_RUNNING') return 'Já existe uma gravação em andamento.';
  if (code === 'NOT_RECORDING') return err?.message || 'Inicie a gravação antes de acionar o replay.';
  // STORAGE_LIMIT / STORAGE_DEVICE: a mensagem do app nativo já é clara (mostra números e que nada foi apagado).
  if (code === 'CLIP_BUSY') return 'Esse clipe ainda está sendo gerado. Tente de novo em instantes.';
  return err?.message || 'Não foi possível concluir a operação.';
}

export function useReplayRecorder() {
  const available = isReplayAvailable();
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [clips, setClips] = useState([]);
  const [notice, setNotice] = useState(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      // A lista de clipes não pode esconder o status se falhar (ex.: plugin nativo desatualizado).
      const [s, c] = await Promise.all([getStatus(), listClips().catch(() => [])]);
      if (alive.current && s) setStatus(s);
      if (alive.current) setClips(c);
    } catch (e) {
      if (alive.current) setError(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    if (!available) return undefined;
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => {
      alive.current = false;
      clearInterval(id);
    };
  }, [available, refresh]);

  const start = useCallback(
    async (options) => {
      setError(null);
      setBusy(true);
      try {
        await startSession(options);
        await refresh();
      } catch (e) {
        setError(friendlyError(e));
      } finally {
        if (alive.current) setBusy(false);
      }
    },
    [refresh]
  );

  const stop = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      await stopSession();
      await refresh();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  }, [refresh]);

  const trigger = useCallback(
    async (opts) => {
      setError(null);
      setNotice(null);
      try {
        const t = await triggerReplay(opts);
        setNotice(
          t.complete
            ? 'Replay acionado: gerando o clipe dos últimos 60 s…'
            : 'Replay acionado, mas o buffer ainda não tinha 60 s: o clipe será mais curto.'
        );
        await refresh();
        return t;
      } catch (e) {
        setError(friendlyError(e));
        return null;
      }
    },
    [refresh]
  );

  const runClipAction = useCallback(
    async (fn, successMsg) => {
      setError(null);
      setNotice(null);
      try {
        const r = await fn();
        if (successMsg) setNotice(successMsg);
        await refresh();
        return r;
      } catch (e) {
        setError(friendlyError(e));
        return null;
      }
    },
    [refresh]
  );

  const play = useCallback((id) => runClipAction(() => playClip(id)), [runClipAction]);
  const share = useCallback((id) => runClipAction(() => shareClip(id)), [runClipAction]);
  const exportToGallery = useCallback(
    (id) => runClipAction(() => exportClip(id), 'Clipe exportado para a galeria (Movies/DraftPlay).'),
    [runClipAction]
  );
  const retry = useCallback(
    (id) => runClipAction(() => retryClip(id), 'Tentando gerar o replay de novo…'),
    [runClipAction]
  );
  const setLimit = useCallback(
    (gb) => runClipAction(() => setClipsLimit(gb), `Limite de replays: ${gb} GB. Nenhum replay foi apagado.`),
    [runClipAction]
  );
  const remove = useCallback((id) => runClipAction(() => deleteClip(id), 'Clipe excluído.'), [runClipAction]);

  const state = status?.state || 'IDLE';
  return {
    available,
    status,
    state,
    recording: state === 'RECORDING',
    starting: state === 'STARTING',
    error: error || (state === 'ERROR' ? status?.lastError || 'Erro na gravação.' : null),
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
  };
}
