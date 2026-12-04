// src/__tests__/replay/ReplayTriggerButton.test.jsx
import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReplayTriggerButton from '../../components/ReplayTriggerButton';
import { __resetReplayPluginCache } from '../../replay/replayEngine';

const toastMock = vi.hoisted(() => {
  const t = vi.fn();
  t.success = vi.fn();
  t.error = vi.fn();
  return t;
});
vi.mock('react-hot-toast', () => ({ default: toastMock }));

function installPlugin(statusState = 'RECORDING') {
  const plugin = {
    getStatus: vi.fn().mockResolvedValue({ state: statusState }),
    listClips: vi.fn().mockResolvedValue({ clips: [] }),
    triggerReplay: vi.fn().mockResolvedValue({ clipId: 1, segments: 13, complete: true }),
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: () => plugin };
  return plugin;
}

afterEach(() => {
  delete window.Capacitor;
  __resetReplayPluginCache();
  vi.clearAllMocks();
});

describe('ReplayTriggerButton', () => {
  it('no navegador não renderiza nada', () => {
    const { container } = render(<ReplayTriggerButton matchId="m1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('no app, sem gravação, não renderiza nada', async () => {
    const p = installPlugin('IDLE');
    const { container } = render(<ReplayTriggerButton matchId="m1" />);
    await waitFor(() => expect(p.getStatus).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('gravando: mostra o botão e aciona com matchId e rótulo da partida', async () => {
    const p = installPlugin('RECORDING');
    render(<ReplayTriggerButton matchId="m1" label="Time A x Time B" />);
    await userEvent.click(await screen.findByRole('button', { name: /replay/i }));
    await waitFor(() => expect(p.triggerReplay).toHaveBeenCalledWith({ matchId: 'm1', label: 'Time A x Time B' }));
    expect(toastMock.success).toHaveBeenCalled();
  });

  it('acionamentos consecutivos não são bloqueados', async () => {
    const p = installPlugin('RECORDING');
    render(<ReplayTriggerButton matchId="m1" />);
    const btn = await screen.findByRole('button', { name: /replay/i });
    await userEvent.click(btn);
    await userEvent.click(btn);
    await userEvent.click(btn);
    await waitFor(() => expect(p.triggerReplay).toHaveBeenCalledTimes(3));
  });

  it('buffer curto avisa que o clipe será mais curto', async () => {
    const p = installPlugin('RECORDING');
    p.triggerReplay.mockResolvedValue({ clipId: 2, segments: 3, complete: false });
    render(<ReplayTriggerButton matchId="m1" />);
    await userEvent.click(await screen.findByRole('button', { name: /replay/i }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(toastMock.mock.calls[0][0]).toMatch(/mais curto/i);
  });

  it('erro do plugin aparece como aviso de erro', async () => {
    const p = installPlugin('RECORDING');
    p.triggerReplay.mockRejectedValue(new Error('O buffer ainda está vazio.'));
    render(<ReplayTriggerButton matchId="m1" />);
    await userEvent.click(await screen.findByRole('button', { name: /replay/i }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('O buffer ainda está vazio.'));
  });

  it('perto do limite de armazenamento avisa', async () => {
    const p = installPlugin('RECORDING');
    p.triggerReplay.mockResolvedValue({ clipId: 3, segments: 13, complete: true, nearLimit: true });
    render(<ReplayTriggerButton matchId="m1" />);
    await userEvent.click(await screen.findByRole('button', { name: /replay/i }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(toastMock.mock.calls[0][0]).toMatch(/quase cheio/i);
  });

  it('limite atingido: mostra a mensagem clara do aplicativo (nada é apagado)', async () => {
    const p = installPlugin('RECORDING');
    const msg = 'Limite de armazenamento de replays atingido (2.0 GB de 2.0 GB). Nenhum replay salvo foi apagado.';
    p.triggerReplay.mockRejectedValue(Object.assign(new Error(msg), { code: 'STORAGE_LIMIT' }));
    render(<ReplayTriggerButton matchId="m1" />);
    await userEvent.click(await screen.findByRole('button', { name: /replay/i }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(msg));
  });
});
