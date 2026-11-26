// src/utils/richText.jsx
// Texto simples com links internos no formato [texto](/caminho).
// Só aceita caminhos internos (começam com "/"): qualquer outra coisa fica como texto puro.

import React from 'react';
import { Link } from 'react-router-dom';

const LINK_RE = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

export function renderRich(text) {
  if (typeof text !== 'string' || !text.includes('](/')) return text;
  const out = [];
  let last = 0;
  let key = 0;
  LINK_RE.lastIndex = 0;
  let m = LINK_RE.exec(text);
  while (m) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Link key={key++} to={m[2]} className="text-cyan-electric hover:underline">
        {m[1]}
      </Link>
    );
    last = m.index + m[0].length;
    m = LINK_RE.exec(text);
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Remove a sintaxe de link e devolve só o texto (para contagem de palavras, meta etc.).
export const stripRich = (text) => String(text).replace(LINK_RE, '$1');
