// src/components/ReplayTriggerButton.jsx
//
// Botão "REPLAY" da partida. Só aparece dentro do app Android e enquanto o Replay estiver gravando
// (Perfil → Draft Play Replay → Iniciar gravação). Em qualquer outro caso não renderiza nada.
//
// Acionar não trava nada: o botão continua livre para novos acionamentos enquanto os clipes
// anteriores ainda estão sendo gerados (diretriz, seção 3).

import React from 'react';
import { Video } from 'lucide-react';
import toast from 'react-hot-toast';
import { useReplayRecorder } from '../replay/useReplayRecorder';
import { triggerReplay } from '../replay/replayEngine';

export default function ReplayTriggerButton({ matchId = null, label = null }) {
  const { available, recording } = useReplayRecorder();
  if (!available || !recording) return null;

  const handleClick = async () => {
    try {
      const t = await triggerReplay({ matchId, label });
      if (t?.complete === false) {
        toast('Replay acionado, mas o buffer ainda não tinha 60 s: o clipe será mais curto.', { icon: '⏺' });
      } else if (t?.nearLimit) {
        toast('Replay acionado, mas o espaço de replays está quase cheio. Exclua replays antigos ou aumente o limite.', { icon: '⚠️' });
      } else {
        toast.success('Replay acionado! Gerando o clipe…');
      }
    } catch (e) {
      toast.error(e?.message || 'Não foi possível acionar o replay.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-500/90 text-white text-xs font-black uppercase tracking-widest active:scale-[0.98] transition-transform"
    >
      <Video size={16} /> Replay (últimos 60 s)
    </button>
  );
}
