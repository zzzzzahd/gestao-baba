// src/replay/replayEngine.js
//
// Ponte JS -> plugin nativo "ReplayEngine" (Capacitor/Android).
//
// DIRETRIZ DO DRAFT PLAY REPLAY: o vídeo NUNCA passa por aqui. Este módulo só manda comandos
// (iniciar/parar) e lê números de status. Nenhum upload, nenhum Supabase Storage.
//
// Usa window.Capacitor.registerPlugin (injetado pelo app nativo) em vez de importar
// @capacitor/core: o bundle web da Vercel continua idêntico e sem dependência nova.

import { isNativePlatform } from '../utils/platform';

const PLUGIN_NAME = 'ReplayEngine';
let cached = null;

/** Plugin nativo, ou null quando não está no app Android (navegador/PWA). */
export function getReplayPlugin() {
  if (!isNativePlatform()) return null;
  if (cached) return cached;
  const cap = typeof window !== 'undefined' ? window.Capacitor : null;
  if (!cap || typeof cap.registerPlugin !== 'function') return null;
  cached = cap.registerPlugin(PLUGIN_NAME);
  return cached;
}

/** Só para testes: zera o plugin em cache. */
export function __resetReplayPluginCache() {
  cached = null;
}

export function isReplayAvailable() {
  return getReplayPlugin() !== null;
}

/**
 * Perfis de qualidade. 720p é o padrão (menos espaço e menos calor); 1080p fica opcional.
 * bitrate em kbps.
 */
export const QUALITY_PRESETS = {
  '720p': { width: 1280, height: 720, fps: 30, bitrateKbps: 4000 },
  '1080p': { width: 1920, height: 1080, fps: 30, bitrateKbps: 8000 },
};

/** Orientação do aparelho -> rotação em graus esperada pelo plugin. */
export const ORIENTATIONS = {
  landscape: 90, // celular deitado (o normal num tripé de campo)
  portrait: 0,
};

/**
 * Inicia a sessão de gravação (buffer circular). O início é assíncrono: acompanhe com getStatus()
 * até o estado virar RECORDING (ou ERROR).
 */
export async function startSession({
  quality = '720p',
  orientation = 'landscape',
  camera = 'back',
  segmentSeconds = 5,
  windowSeconds = 60,
  sessionId,
} = {}) {
  const plugin = getReplayPlugin();
  if (!plugin) throw new Error('O Replay só está disponível no app Android.');
  const preset = QUALITY_PRESETS[quality] || QUALITY_PRESETS['720p'];
  return plugin.startSession({
    ...preset,
    camera,
    segmentSeconds,
    windowSeconds,
    rotation: ORIENTATIONS[orientation] ?? ORIENTATIONS.landscape,
    ...(sessionId ? { sessionId } : {}),
  });
}

export async function stopSession() {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.stopSession();
}

/** Estado atual. Sem plugin devolve null. */
export async function getStatus() {
  const plugin = getReplayPlugin();
  if (!plugin) return null;
  return plugin.getStatus();
}

/**
 * Teto de arquivos esperado no disco para o buffer ficar "saudável":
 * segmentos que cobrem (janela + folga) + o que está sendo gravado + margem.
 * Mesma conta do RingPolicy.maxExpectedSegments do plugin (+1 por causa do arquivo ".part").
 */
export function expectedMaxFiles(windowSeconds = 60, segmentSeconds = 5) {
  const allowance = Math.max(5, segmentSeconds);
  return Math.ceil((windowSeconds + allowance) / segmentSeconds) + 3 + 1;
}

// ───────────────────────────────────── replay (Sprint 2) ─────────────────────────────────────

/**
 * Aciona o replay agora: o plugin protege os últimos 60 s do buffer e gera o clipe em segundo plano.
 * Retorna {clipId, segments, complete}. `complete=false` quando o buffer ainda não tinha 60 s.
 */
export async function triggerReplay({ triggerId, matchId, label } = {}) {
  const plugin = getReplayPlugin();
  if (!plugin) throw new Error('O Replay só está disponível no app Android.');
  return plugin.triggerReplay({
    ...(triggerId ? { triggerId } : {}),
    ...(matchId ? { matchId: String(matchId) } : {}),
    ...(label ? { label } : {}),
  });
}

/** Clipes salvos no aparelho (mais novo primeiro). */
export async function listClips() {
  const plugin = getReplayPlugin();
  if (!plugin) return [];
  const res = await plugin.listClips();
  return Array.isArray(res?.clips) ? res.clips : [];
}

export async function deleteClip(id) {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.deleteClip({ id });
}

/** Abre o player nativo em tela cheia. */
export async function playClip(id) {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.playClip({ id });
}

/** Abre a folha de compartilhamento do Android (o vídeo só sai do app por escolha do usuário). */
export async function shareClip(id, title) {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.shareClip({ id, ...(title ? { title } : {}) });
}

/** Copia o clipe para Movies/DraftPlay (galeria). Requer Android 10+. */
export async function exportClip(id) {
  const plugin = getReplayPlugin();
  if (!plugin) return null;
  return plugin.exportClip({ id });
}

// ─────────────────────────────────── armazenamento (Sprint 3) ───────────────────────────────────

/** Opções de limite de armazenamento dos replays salvos, em GB. */
export const LIMIT_OPTIONS_GB = [2, 5, 10];

/** Muda o limite (2, 5 ou 10 GB). Reduzir o limite nunca apaga replays já salvos. */
export async function setClipsLimit(gb) {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.setClipsLimit({ gb });
}

/** "Tentar de novo" para um replay que falhou (depois de liberar espaço, por exemplo). */
export async function retryClip(id) {
  const plugin = getReplayPlugin();
  if (!plugin) return;
  await plugin.retryClip({ id });
}
