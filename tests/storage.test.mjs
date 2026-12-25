import test from 'node:test';
import assert from 'node:assert/strict';
import { createSafeStorage } from '../src/storage.js';

function createMemoryBackingStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
  };
}

test('returns expected defaults when backing store is empty', () => {
  const backing = createMemoryBackingStore();
  const storage = createSafeStorage(backing);

  assert.equal(storage.getHighScore(), 0);
  assert.equal(storage.getLang(), 'vi');
  assert.equal(storage.getMuted(), false);
});

test('persists high score, language, and muted state to exact brc_* keys', () => {
  const backing = createMemoryBackingStore();
  const storage = createSafeStorage(backing);

  storage.setHighScore(185);
  storage.setLang('zh');
  storage.setMuted(true);

  assert.equal(backing.data.get('brc_high_score'), '185');
  assert.equal(backing.data.get('brc_lang'), 'zh');
  assert.equal(backing.data.get('brc_muted'), 'true');

  assert.equal(storage.getHighScore(), 185);
  assert.equal(storage.getLang(), 'zh');
  assert.equal(storage.getMuted(), true);

  storage.setMuted(false);
  storage.setLang('vi');
  assert.equal(storage.getMuted(), false);
  assert.equal(storage.getLang(), 'vi');
});

test('sanitizes invalid or corrupted values for high score, language, and muted', () => {
  const backing = createMemoryBackingStore({
    brc_high_score: '-42',
    brc_lang: 'fr',
    brc_muted: 'not-a-bool',
  });
  const storage = createSafeStorage(backing);

  assert.equal(storage.getHighScore(), 0);
  assert.equal(storage.getLang(), 'vi');
  assert.equal(storage.getMuted(), false);

  backing.setItem('brc_high_score', 'not-a-number');
  assert.equal(storage.getHighScore(), 0);

  backing.setItem('brc_high_score', '37.9');
  assert.equal(storage.getHighScore(), 37);

  storage.setHighScore(-10);
  assert.equal(storage.getHighScore(), 0);

  storage.setHighScore(99.8);
  assert.equal(storage.getHighScore(), 99);

  storage.setLang('invalid');
  assert.equal(storage.getLang(), 'vi');
});

test('works seamlessly in-memory when backingStore is null or undefined', () => {
  for (const missingStore of [null, undefined]) {
    const storage = createSafeStorage(missingStore);

    assert.equal(storage.getHighScore(), 0);
    assert.equal(storage.getLang(), 'vi');
    assert.equal(storage.getMuted(), false);

    storage.setHighScore(64);
    storage.setLang('zh');
    storage.setMuted(true);

    assert.equal(storage.getHighScore(), 64);
    assert.equal(storage.getLang(), 'zh');
    assert.equal(storage.getMuted(), true);
  }
});

test('falls back to in-memory map when backingStore throws SecurityError on getItem and setItem', () => {
  const hostileStore = {
    getItem() {
      const err = new Error('The operation is insecure.');
      err.name = 'SecurityError';
      throw err;
    },
    setItem() {
      const err = new Error('The operation is insecure.');
      err.name = 'SecurityError';
      throw err;
    },
  };

  const storage = createSafeStorage(hostileStore);

  assert.doesNotThrow(() => {
    assert.equal(storage.getHighScore(), 0);
    assert.equal(storage.getLang(), 'vi');
    assert.equal(storage.getMuted(), false);

    storage.setHighScore(320);
    storage.setLang('zh');
    storage.setMuted(true);
  });

  assert.equal(storage.getHighScore(), 320);
  assert.equal(storage.getLang(), 'zh');
  assert.equal(storage.getMuted(), true);
});

test('preserves new session values in-memory when setItem throws QuotaExceededError', () => {
  const quotaStore = {
    saved: new Map([
      ['brc_high_score', '12'],
      ['brc_lang', 'vi'],
      ['brc_muted', 'false'],
    ]),
    getItem(key) {
      return this.saved.get(key) ?? null;
    },
    setItem() {
      const err = new Error('Setting the value exceeded the quota.');
      err.name = 'QuotaExceededError';
      throw err;
    },
  };

  const storage = createSafeStorage(quotaStore);
  assert.equal(storage.getHighScore(), 12);

  assert.doesNotThrow(() => {
    storage.setHighScore(999);
    storage.setLang('zh');
    storage.setMuted(true);
  });

  assert.equal(storage.getHighScore(), 999);
  assert.equal(storage.getLang(), 'zh');
  assert.equal(storage.getMuted(), true);
});

test('handles default argument safely even if globalThis.localStorage is absent or throws', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        const err = new Error('Blocked localStorage getter');
        err.name = 'SecurityError';
        throw err;
      },
    });

    const storage = createSafeStorage();
    storage.setHighScore(45);
    assert.equal(storage.getHighScore(), 45);
  } finally {
    if (descriptor) {
      Object.defineProperty(globalThis, 'localStorage', descriptor);
    } else {
      delete globalThis.localStorage;
    }
  }
});
