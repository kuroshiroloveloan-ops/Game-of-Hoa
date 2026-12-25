const KEY_HIGH_SCORE = 'brc_high_score';
const KEY_LANG = 'brc_lang';
const KEY_MUTED = 'brc_muted';

function resolveDefaultBackingStore() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function createSafeStorage(...args) {
  const store = args.length === 0 ? resolveDefaultBackingStore() : (args[0] ?? null);
  const memory = new Map();
  const failedWrites = new Set();

  function readRaw(key) {
    if (!failedWrites.has(key) && store && typeof store.getItem === 'function') {
      try {
        const value = store.getItem(key);
        return value === null || value === undefined ? null : String(value);
      } catch {
        // Fall through to in-memory session fallback when getItem throws
      }
    }
    return memory.has(key) ? memory.get(key) : null;
  }

  function writeRaw(key, value) {
    const strValue = String(value);
    memory.set(key, strValue);
    if (store && typeof store.setItem === 'function') {
      try {
        store.setItem(key, strValue);
        failedWrites.delete(key);
      } catch {
        failedWrites.add(key);
      }
    } else {
      failedWrites.add(key);
    }
  }

  return {
    getHighScore() {
      const raw = readRaw(KEY_HIGH_SCORE);
      if (raw === null || raw.trim() === '') {
        return 0;
      }
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return 0;
      }
      return Math.floor(parsed);
    },

    setHighScore(score) {
      const num = Number(score);
      const safeScore = Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
      writeRaw(KEY_HIGH_SCORE, String(safeScore));
    },

    getLang() {
      const raw = readRaw(KEY_LANG);
      return raw === 'zh' ? 'zh' : 'vi';
    },

    setLang(lang) {
      const safeLang = lang === 'zh' ? 'zh' : 'vi';
      writeRaw(KEY_LANG, safeLang);
    },

    getMuted() {
      const raw = readRaw(KEY_MUTED);
      return raw === 'true' || raw === '1';
    },

    setMuted(muted) {
      writeRaw(KEY_MUTED, Boolean(muted) ? 'true' : 'false');
    },
  };
}
