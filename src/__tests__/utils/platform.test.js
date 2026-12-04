// src/__tests__/utils/platform.test.js
import { describe, it, expect, afterEach } from 'vitest';
import { isNativePlatform, getPlatform } from '../../utils/platform';
import { isAdEligiblePath, isAdScriptPath } from '../../utils/adEligibility';

afterEach(() => {
  delete window.Capacitor;
});

describe('platform — detecção do app nativo', () => {
  it('no navegador (sem window.Capacitor) não é nativo', () => {
    expect(isNativePlatform()).toBe(false);
    expect(getPlatform()).toBe('web');
  });

  it('Capacitor no navegador (isNativePlatform false) não é nativo', () => {
    window.Capacitor = { isNativePlatform: () => false, getPlatform: () => 'web' };
    expect(isNativePlatform()).toBe(false);
    expect(getPlatform()).toBe('web');
  });

  it('dentro do app Android é nativo', () => {
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
    expect(isNativePlatform()).toBe(true);
    expect(getPlatform()).toBe('android');
  });

  it('objeto Capacitor incompleto não conta como nativo', () => {
    window.Capacitor = {};
    expect(isNativePlatform()).toBe(false);
    expect(getPlatform()).toBe('web');
  });
});

describe('adEligibility — anúncios desligados no app nativo', () => {
  it('no navegador as páginas públicas continuam elegíveis', () => {
    expect(isAdEligiblePath('/sobre')).toBe(true);
    expect(isAdScriptPath('/sobre')).toBe(true);
  });

  it('no app nativo nenhuma rota é elegível a anúncio nem a script do AdSense', () => {
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
    expect(isAdEligiblePath('/')).toBe(false);
    expect(isAdEligiblePath('/sobre')).toBe(false);
    expect(isAdEligiblePath('/player/abc')).toBe(false);
    expect(isAdScriptPath('/sobre')).toBe(false);
  });
});
