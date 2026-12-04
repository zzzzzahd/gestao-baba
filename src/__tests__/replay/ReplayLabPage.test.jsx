// src/__tests__/replay/ReplayLabPage.test.jsx
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ReplayLabPage from '../../pages/ReplayLabPage';
import { __resetReplayPluginCache } from '../../replay/replayEngine';

function installPlugin(statusSequence) {
  let i = 0;
  const plugin = {
    startSession: vi.fn().mockResolvedValue({ accepted: true }),
    stopSession: vi.fn().mockResolvedValue(undefined),
    listClips: vi.fn().mockResolvedValue({ clips: [] }),
    getStatus: vi.fn().mockImplementation(async () => {
      const s = statusSequence[Math.min(i, statusSequence.length - 1)];
      i += 1;
      return s;
    }),
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    registerPlugin: () => plugin,
  };
  return plugin;
}

const recordingStatus = (over = {}) => ({
  state: 'RECORDING',
  sessionId: 's1',
  elapsedMs: 125000,
  segmentsInIndex: 13,
  segmentsClosed: 13,
  bufferedMs: 65000,
  oldestAgeMs: 66000,
  newestAgeMs: 800,
  filesOnDisk: 14,
  bytesOnDisk: 31 * 1024 * 1024,
  totalWritten: 25,
  totalDeleted: 12,
  width: 1280,
  height: 720,
  fps: 30,
  segmentSeconds: 5,
  windowSeconds: 60,
  logPath: '/data/replay/logs/s1.csv',
  ...over,
});

afterEach(() => {
  delete window.Capacitor;
  __resetReplayPluginCache();
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <ReplayLabPage />
    </MemoryRouter>
  );

describe('ReplayLabPage', () => {
  it('no navegador explica que o Replay é só do app Android', () => {
    renderPage();
    expect(screen.getByText(/só existe no app/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /iniciar gravação/i })).not.toBeInTheDocument();
  });

  it('no app, parado: mostra o botão de iniciar e as opções', async () => {
    installPlugin([{ state: 'IDLE' }]);
    renderPage();
    expect(await screen.findByRole('button', { name: /iniciar gravação/i })).toBeInTheDocument();
    expect(screen.getByText(/qualidade/i)).toBeInTheDocument();
  });

  it('iniciar chama o plugin com 720p e paisagem', async () => {
    const plugin = installPlugin([{ state: 'IDLE' }, { state: 'RECORDING', ...recordingStatus() }]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /iniciar gravação/i }));
    await waitFor(() => expect(plugin.startSession).toHaveBeenCalled());
    expect(plugin.startSession.mock.calls[0][0]).toMatchObject({ width: 1280, height: 720, rotation: 90 });
  });

  it('gravando: mostra números do buffer e o aviso de buffer estável', async () => {
    installPlugin([recordingStatus()]);
    renderPage();
    expect(await screen.findByText(/buffer estável/i)).toBeInTheDocument();
    expect(screen.getByText('65 s')).toBeInTheDocument();
    expect(screen.getByText('31.0 MB')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /parar gravação/i })).toBeInTheDocument();
  });

  it('gravando com arquivos acumulando: mostra atenção', async () => {
    installPlugin([recordingStatus({ filesOnDisk: 40 })]);
    renderPage();
    expect(await screen.findByText(/mais arquivos do que o esperado/i)).toBeInTheDocument();
  });

  it('parar chama o plugin', async () => {
    const plugin = installPlugin([recordingStatus()]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /parar gravação/i }));
    await waitFor(() => expect(plugin.stopSession).toHaveBeenCalled());
  });

  it('erro de permissão aparece em português claro', async () => {
    const plugin = installPlugin([{ state: 'IDLE' }]);
    plugin.startSession.mockRejectedValue({ code: 'PERMISSION_DENIED', message: 'x' });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /iniciar gravação/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/permissão de câmera negada/i);
  });

  it('erro vindo do motor nativo é exibido', async () => {
    installPlugin([{ state: 'ERROR', lastError: 'A câmera foi desconectada.' }]);
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(/desconectada/i);
  });
});

describe('ReplayLabPage — replays e galeria (Sprint 2)', () => {
  const clip = (over = {}) => ({
    id: 1,
    status: 'DONE',
    createdAtMs: 1700000000000,
    durationMs: 61000,
    sizeBytes: 31 * 1024 * 1024,
    cameraId: 'cam0',
    label: 'Time A x Time B',
    complete: true,
    ...over,
  });

  function withClips(clips, status = recordingStatus()) {
    const plugin = installPlugin([status]);
    plugin.listClips = vi.fn().mockResolvedValue({ clips });
    plugin.triggerReplay = vi.fn().mockResolvedValue({ clipId: 9, segments: 13, complete: true });
    plugin.playClip = vi.fn().mockResolvedValue(undefined);
    plugin.shareClip = vi.fn().mockResolvedValue(undefined);
    plugin.exportClip = vi.fn().mockResolvedValue({ uri: 'content://x' });
    plugin.deleteClip = vi.fn().mockResolvedValue(undefined);
    return plugin;
  }

  it('gravando: botão REPLAY aciona o plugin', async () => {
    const plugin = withClips([]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /replay \(últimos 60 s\)/i }));
    await waitFor(() => expect(plugin.triggerReplay).toHaveBeenCalled());
    expect(await screen.findByText(/gerando o clipe/i)).toBeInTheDocument();
  });

  it('lista os clipes com estado, duração e tamanho', async () => {
    withClips([clip(), clip({ id: 2, status: 'RUNNING', label: 'Outro' }), clip({ id: 3, status: 'FAILED', error: 'Sem espaço' })]);
    renderPage();
    expect(await screen.findAllByTestId('clip-card')).toHaveLength(3);
    expect(screen.getByText('Pronto')).toBeInTheDocument();
    expect(screen.getByText('Gerando…')).toBeInTheDocument();
    expect(screen.getByText('Falhou')).toBeInTheDocument();
    expect(screen.getByText(/01:01 · 31\.0 MB/)).toBeInTheDocument();
    expect(screen.getByText('Sem espaço')).toBeInTheDocument();
  });

  it('só clipes prontos podem ser assistidos, enviados ou exportados', async () => {
    withClips([clip({ id: 2, status: 'RUNNING' })]);
    renderPage();
    await screen.findByTestId('clip-card');
    expect(screen.getByRole('button', { name: /assistir/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /enviar/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /galeria/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /excluir/i })).toBeDisabled();
  });

  it('assistir, enviar e exportar chamam o plugin com o id', async () => {
    const plugin = withClips([clip()]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /assistir/i }));
    await userEvent.click(screen.getByRole('button', { name: /enviar/i }));
    await userEvent.click(screen.getByRole('button', { name: /galeria/i }));
    await waitFor(() => expect(plugin.exportClip).toHaveBeenCalledWith({ id: 1 }));
    expect(plugin.playClip).toHaveBeenCalledWith({ id: 1 });
    expect(plugin.shareClip).toHaveBeenCalledWith({ id: 1 });
  });

  it('excluir pede confirmação e nunca apaga sem ela', async () => {
    const plugin = withClips([clip()]);
    const confirm = vi.spyOn(window, 'confirm');
    confirm.mockReturnValueOnce(false);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /excluir/i }));
    expect(plugin.deleteClip).not.toHaveBeenCalled();
    confirm.mockReturnValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: /excluir/i }));
    await waitFor(() => expect(plugin.deleteClip).toHaveBeenCalledWith({ id: 1 }));
    confirm.mockRestore();
  });
});

describe('ReplayLabPage — armazenamento e recuperação (Sprint 3)', () => {
  const GB = 1024 * 1024 * 1024;
  const MB = 1024 * 1024;
  const storage = (over = {}) => ({
    clipsBytes: 300 * MB,
    reservedBytes: 0,
    clipsLimitBytes: 2 * GB,
    clipsLimitGb: 2,
    clipsCount: 5,
    pendingClips: 0,
    failedClips: 0,
    storageLevel: 'OK',
    deviceFreeBytes: 20 * GB,
    lowSpace: false,
    bufferFilesTotal: 0,
    bufferBytesTotal: 0,
    recoveryNote: null,
    ...over,
  });

  function withStatus(status) {
    const plugin = installPlugin([status]);
    plugin.listClips = vi.fn().mockResolvedValue({ clips: [] });
    plugin.setClipsLimit = vi.fn().mockResolvedValue(undefined);
    plugin.retryClip = vi.fn().mockResolvedValue(undefined);
    return plugin;
  }

  it('mostra uso, limite e quantidade de replays', async () => {
    withStatus({ state: 'IDLE', ...storage() });
    renderPage();
    const panel = await screen.findByTestId('storage-panel');
    expect(panel).toHaveTextContent('300.0 MB de 2.00 GB usados');
    expect(panel).toHaveTextContent('5 replay(s) salvo(s)');
  });

  it('perto do limite avisa; cheio bloqueia com a garantia de que nada é apagado', async () => {
    withStatus({ state: 'IDLE', ...storage({ clipsBytes: 1.9 * GB, storageLevel: 'NEAR' }) });
    const { unmount } = renderPage();
    expect(await screen.findByText(/quase cheio/i)).toBeInTheDocument();
    unmount();
    delete window.Capacitor;
    __resetReplayPluginCache();
    withStatus({ state: 'IDLE', ...storage({ clipsBytes: 2 * GB, storageLevel: 'FULL' }) });
    renderPage();
    expect(await screen.findByText(/limite atingido/i)).toHaveTextContent(/nenhum replay salvo é apagado sozinho/i);
  });

  it('trocar o limite chama o plugin com o valor escolhido', async () => {
    const plugin = withStatus({ state: 'IDLE', ...storage() });
    renderPage();
    await userEvent.selectOptions(await screen.findByLabelText(/limite de armazenamento/i), '5');
    await waitFor(() => expect(plugin.setClipsLimit).toHaveBeenCalledWith({ gb: 5 }));
  });

  it('só oferece 2, 5 e 10 GB', async () => {
    withStatus({ state: 'IDLE', ...storage() });
    renderPage();
    const select = await screen.findByLabelText(/limite de armazenamento/i);
    expect(Array.from(select.querySelectorAll('option')).map((o) => o.value)).toEqual(['2', '5', '10']);
  });

  it('pouco espaço no aparelho mostra alerta', async () => {
    withStatus({ state: 'IDLE', ...storage({ lowSpace: true, deviceFreeBytes: 300 * MB }) });
    renderPage();
    expect(await screen.findByText(/pouco espaço no aparelho/i)).toBeInTheDocument();
  });

  it('parado e sem nada pendente: prova que o buffer está limpo', async () => {
    withStatus({ state: 'IDLE', ...storage() });
    renderPage();
    expect(await screen.findByTestId('temp-files')).toHaveTextContent(/buffer limpo/i);
  });

  it('parado com arquivos temporários sobrando: avisa que deveria estar zerado', async () => {
    withStatus({ state: 'IDLE', ...storage({ bufferFilesTotal: 4, bufferBytesTotal: 20 * MB }) });
    renderPage();
    expect(await screen.findByTestId('temp-files')).toHaveTextContent(/deveria estar zerado/i);
  });

  it('mostra o resumo da recuperação após encerramento inesperado', async () => {
    withStatus({ state: 'IDLE', ...storage({ recoveryNote: 'Recuperação após encerramento inesperado: 1 replay(s) retomado(s).' }) });
    renderPage();
    expect(await screen.findByText(/recuperação após encerramento inesperado/i)).toBeInTheDocument();
  });

  it('replay que falhou oferece "tentar de novo"', async () => {
    const plugin = withStatus({ state: 'IDLE', ...storage({ failedClips: 1 }) });
    plugin.listClips.mockResolvedValue({
      clips: [{ id: 4, status: 'FAILED', error: 'Limite atingido', createdAtMs: 1700000000000, cameraId: 'cam0' }],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /tentar de novo/i }));
    await waitFor(() => expect(plugin.retryClip).toHaveBeenCalledWith({ id: 4 }));
  });
});
