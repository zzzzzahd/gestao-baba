// src/__tests__/replay/replayEngine.test.js
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getReplayPlugin,
  isReplayAvailable,
  startSession,
  stopSession,
  getStatus,
  expectedMaxFiles,
  QUALITY_PRESETS,
  __resetReplayPluginCache,
} from '../../replay/replayEngine';

function installNativePlugin() {
  const plugin = {
    startSession: vi.fn().mockResolvedValue({ accepted: true }),
    stopSession: vi.fn().mockResolvedValue(undefined),
    getStatus: vi.fn().mockResolvedValue({ state: 'IDLE' }),
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    registerPlugin: vi.fn(() => plugin),
  };
  return plugin;
}

beforeEach(() => __resetReplayPluginCache());
afterEach(() => {
  delete window.Capacitor;
  __resetReplayPluginCache();
});

describe('replayEngine — fora do app Android', () => {
  it('no navegador não há plugin nem disponibilidade', async () => {
    expect(getReplayPlugin()).toBeNull();
    expect(isReplayAvailable()).toBe(false);
    expect(await getStatus()).toBeNull();
    await expect(stopSession()).resolves.toBeUndefined();
  });

  it('iniciar sessão no navegador falha com mensagem clara', async () => {
    await expect(startSession()).rejects.toThrow(/app Android/);
  });
});

describe('replayEngine — dentro do app Android', () => {
  it('registra o plugin ReplayEngine uma única vez', () => {
    installNativePlugin();
    getReplayPlugin();
    getReplayPlugin();
    expect(window.Capacitor.registerPlugin).toHaveBeenCalledTimes(1);
    expect(window.Capacitor.registerPlugin).toHaveBeenCalledWith('ReplayEngine');
    expect(isReplayAvailable()).toBe(true);
  });

  it('startSession usa 720p, paisagem, segmentos de 5 s e janela de 60 s por padrão', async () => {
    const plugin = installNativePlugin();
    await startSession();
    expect(plugin.startSession).toHaveBeenCalledWith({
      ...QUALITY_PRESETS['720p'],
      camera: 'back',
      segmentSeconds: 5,
      windowSeconds: 60,
      rotation: 90,
    });
  });

  it('startSession aceita 1080p e retrato', async () => {
    const plugin = installNativePlugin();
    await startSession({ quality: '1080p', orientation: 'portrait' });
    const arg = plugin.startSession.mock.calls[0][0];
    expect(arg.width).toBe(1920);
    expect(arg.height).toBe(1080);
    expect(arg.rotation).toBe(0);
  });

  it('qualidade desconhecida cai para 720p', async () => {
    const plugin = installNativePlugin();
    await startSession({ quality: '4k' });
    expect(plugin.startSession.mock.calls[0][0].width).toBe(1280);
  });

  it('stopSession e getStatus chamam o plugin', async () => {
    const plugin = installNativePlugin();
    plugin.getStatus.mockResolvedValue({ state: 'RECORDING', filesOnDisk: 14 });
    await stopSession();
    expect(plugin.stopSession).toHaveBeenCalled();
    expect(await getStatus()).toEqual({ state: 'RECORDING', filesOnDisk: 14 });
  });

  it('nenhum método do plugin envia vídeo: só comandos e status (diretriz)', () => {
    const plugin = installNativePlugin();
    getReplayPlugin();
    expect(Object.keys(plugin).sort()).toEqual(['getStatus', 'startSession', 'stopSession']);
  });
});

describe('expectedMaxFiles', () => {
  it('para janela de 60 s e segmentos de 5 s o teto é 17 arquivos', () => {
    expect(expectedMaxFiles(60, 5)).toBe(17);
  });
  it('cresce quando os segmentos ficam menores', () => {
    expect(expectedMaxFiles(60, 2)).toBeGreaterThan(expectedMaxFiles(60, 5));
  });
});

describe('replayEngine — acionamento e clipes (Sprint 2)', () => {
  const plugin = () => {
    const p = {
      startSession: vi.fn(),
      stopSession: vi.fn(),
      getStatus: vi.fn().mockResolvedValue({ state: 'RECORDING' }),
      triggerReplay: vi.fn().mockResolvedValue({ clipId: 7, segments: 13, complete: true }),
      listClips: vi.fn().mockResolvedValue({ clips: [{ id: 7, status: 'DONE' }] }),
      deleteClip: vi.fn().mockResolvedValue(undefined),
      playClip: vi.fn().mockResolvedValue(undefined),
      shareClip: vi.fn().mockResolvedValue(undefined),
      exportClip: vi.fn().mockResolvedValue({ uri: 'content://x' }),
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: () => p };
    return p;
  };

  it('triggerReplay envia matchId como texto e só o que foi informado', async () => {
    const { triggerReplay } = await import('../../replay/replayEngine');
    const p = plugin();
    const r = await triggerReplay({ matchId: 42, label: 'A x B' });
    expect(p.triggerReplay).toHaveBeenCalledWith({ matchId: '42', label: 'A x B' });
    expect(r.clipId).toBe(7);
  });

  it('triggerReplay no navegador falha com mensagem clara', async () => {
    const { triggerReplay } = await import('../../replay/replayEngine');
    await expect(triggerReplay()).rejects.toThrow(/app Android/);
  });

  it('listClips devolve a lista e [] no navegador', async () => {
    const { listClips } = await import('../../replay/replayEngine');
    expect(await listClips()).toEqual([]);
    plugin();
    expect(await listClips()).toEqual([{ id: 7, status: 'DONE' }]);
  });

  it('assistir, compartilhar, exportar e excluir chamam o plugin com o id', async () => {
    const { playClip, shareClip, exportClip, deleteClip } = await import('../../replay/replayEngine');
    const p = plugin();
    await playClip(7);
    await shareClip(7, 'Gol');
    await exportClip(7);
    await deleteClip(7);
    expect(p.playClip).toHaveBeenCalledWith({ id: 7 });
    expect(p.shareClip).toHaveBeenCalledWith({ id: 7, title: 'Gol' });
    expect(p.exportClip).toHaveBeenCalledWith({ id: 7 });
    expect(p.deleteClip).toHaveBeenCalledWith({ id: 7 });
  });
});

describe('replayEngine — armazenamento (Sprint 3)', () => {
  const GB = 1024 * 1024 * 1024;
  it('as opções de limite são 2, 5 e 10 GB', async () => {
    const { LIMIT_OPTIONS_GB } = await import('../../replay/replayEngine');
    expect(LIMIT_OPTIONS_GB).toEqual([2, 5, 10]);
  });

  it('setClipsLimit e retryClip chamam o plugin; no navegador não fazem nada', async () => {
    const { setClipsLimit, retryClip } = await import('../../replay/replayEngine');
    await expect(setClipsLimit(5)).resolves.toBeUndefined();
    await expect(retryClip(3)).resolves.toBeUndefined();
    const p = {
      setClipsLimit: vi.fn().mockResolvedValue(undefined),
      retryClip: vi.fn().mockResolvedValue(undefined),
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: () => p };
    await setClipsLimit(5);
    await retryClip(3);
    expect(p.setClipsLimit).toHaveBeenCalledWith({ gb: 5 });
    expect(p.retryClip).toHaveBeenCalledWith({ id: 3 });
    expect(GB).toBeGreaterThan(0);
  });
});
