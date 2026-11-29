/* =========================================================
   Правда или Действие 18+
   Процедурный звук · чистый Web Audio API
   Без mp3/wav, без библиотек, без сборки.

   Публичный API: window.PID18Sound
     isEnabled()        — включён ли звук
     setEnabled(bool)   — включить/выключить (пишет в localStorage)
     toggle()           — переключить, возвращает новое состояние
     unlock()           — разблокировать AudioContext по тапу
     context()          — AudioContext или null (когда звук выключен)
     connect(node)      — подключить внешний узел к мастер-шине
     sfx(name, options) — проиграть эффект
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'pid18_sound';
  const MASTER_LEVEL = 0.62;
  const MAX_VOICES = 26;

  let ctx = null;
  let master = null;
  let enabled = readEnabled();
  let voices = 0;
  let noiseBuffer = null;
  let unlockBound = false;

  /* ---------------------------------------------------------
     Настройка и состояние
     --------------------------------------------------------- */

  function readEnabled() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) return true;
      return raw !== '0' && raw !== 'false';
    } catch (error) {
      return true;
    }
  }

  function persistEnabled() {
    try {
      window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch (error) {
      /* Приватный режим — просто не запоминаем выбор. */
    }
  }

  function buildAudioGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    try {
      const audioContext = new AudioContextClass();
      const masterGain = audioContext.createGain();
      const dynamics = audioContext.createDynamicsCompressor();

      masterGain.gain.value = MASTER_LEVEL;
      dynamics.threshold.value = -18;
      dynamics.knee.value = 24;
      dynamics.ratio.value = 6;
      dynamics.attack.value = 0.004;
      dynamics.release.value = 0.22;

      masterGain.connect(dynamics);
      dynamics.connect(audioContext.destination);

      ctx = audioContext;
      master = masterGain;
      return ctx;
    } catch (error) {
      return null;
    }
  }

  function ensureContext() {
    if (!enabled) return null;

    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    const created = buildAudioGraph();
    if (!created) return null;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  /* ---------------------------------------------------------
     Малые помощники синтеза
     --------------------------------------------------------- */

  function track(node) {
    voices += 1;
    node.onended = () => {
      voices = Math.max(0, voices - 1);
    };
  }

  function getNoise() {
    if (!ctx) return null;
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;

    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return noiseBuffer;
  }

  /**
   * Мягкий тон с экспоненциальной огибающей.
   * Громкости намеренно низкие: звук — украшение, а не удар по ушам.
   */
  function tone(options) {
    if (!ctx || !master) return;

    const at = Math.max(ctx.currentTime, options.at || ctx.currentTime) + 0.004;
    const duration = Math.max(0.03, options.dur || 0.12);
    const from = Math.max(20, options.freq || 440);
    const to = Math.max(20, options.to || from);
    const peak = Math.max(0.0001, options.gain == null ? 0.08 : options.gain);
    const attack = Math.max(0.001, Math.min(duration, options.attack || 0.008));
    const release = Math.max(attack + 0.02, duration);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = options.type || 'sine';
    if (options.detune) osc.detune.setValueAtTime(options.detune, at);

    osc.frequency.setValueAtTime(from, at);
    if (to !== from) {
      if (options.glide === 'linear') {
        osc.frequency.linearRampToValueAtTime(to, at + release);
      } else {
        osc.frequency.exponentialRampToValueAtTime(to, at + release);
      }
    }

    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + release);

    let tail = gain;

    if (options.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = options.filter.type || 'lowpass';
      filter.Q.value = options.filter.q == null ? 0.8 : options.filter.q;
      filter.frequency.setValueAtTime(Math.max(40, options.filter.freq || 1200), at);
      if (options.filter.to) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(40, options.filter.to),
          at + release
        );
      }
      gain.connect(filter);
      tail = filter;
    }

    osc.connect(gain);
    tail.connect(master);
    osc.start(at);
    osc.stop(at + release + 0.06);
    track(osc);
  }

  /** Шелест/свуш: шумовой буфер через полосовой фильтр с развёрткой. */
  function noiseSweep(options) {
    if (!ctx || !master) return;
    const buffer = getNoise();
    if (!buffer) return;

    const at = Math.max(ctx.currentTime, options.at || ctx.currentTime) + 0.004;
    const duration = Math.max(0.04, options.dur || 0.26);
    const peak = Math.max(0.0001, options.gain == null ? 0.055 : options.gain);
    const attack = Math.max(0.002, Math.min(duration * 0.5, options.attack || 0.02));

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = options.type || 'bandpass';
    filter.Q.value = options.q == null ? 0.9 : options.q;

    const from = Math.max(60, options.freq || 1200);
    const to = Math.max(60, options.to || from);
    filter.frequency.setValueAtTime(from, at);
    if (to !== from) {
      filter.frequency.exponentialRampToValueAtTime(to, at + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(at);
    source.stop(at + duration + 0.06);
    track(source);
  }

  /* ---------------------------------------------------------
     Палитра эффектов
     --------------------------------------------------------- */

  const SOUNDS = {
    /* Мягкий тактильный клик. */
    click(at) {
      tone({ at, type: 'triangle', freq: 1180, to: 700, dur: 0.055, gain: 0.045, attack: 0.003 });
      noiseSweep({ at, dur: 0.035, freq: 2600, to: 1200, gain: 0.016, q: 1.6, attack: 0.003 });
    },

    /* Чуть более плотный отклик для выбора режима. */
    tap(at) {
      tone({ at, type: 'sine', freq: 640, to: 520, dur: 0.1, gain: 0.05 });
      tone({ at: at + 0.01, type: 'triangle', freq: 1280, to: 1100, dur: 0.06, gain: 0.02 });
    },

    /* Переворот карточки: шелест бумаги + глухой удар. */
    flip(at) {
      noiseSweep({ at, dur: 0.22, freq: 2800, to: 420, gain: 0.062, q: 0.7, attack: 0.012 });
      tone({ at: at + 0.02, type: 'sine', freq: 250, to: 118, dur: 0.2, gain: 0.05, attack: 0.006 });
      tone({ at: at + 0.16, type: 'triangle', freq: 820, to: 1240, dur: 0.13, gain: 0.024 });
    },

    swoosh(at) {
      noiseSweep({ at, dur: 0.34, freq: 380, to: 2400, gain: 0.05, q: 0.8 });
      noiseSweep({ at: at + 0.2, dur: 0.26, freq: 2200, to: 500, gain: 0.032, q: 0.7 });
    },

    /* Звон монетки: серия металлических призвуков. */
    coin(at) {
      const steps = [1480, 1760, 2040, 2360, 2680, 3020];
      steps.forEach((frequency, index) => {
        const offset = at + index * 0.085;
        tone({
          at: offset,
          type: 'triangle',
          freq: frequency,
          to: frequency * 1.02,
          dur: 0.14,
          gain: 0.05 - index * 0.004,
          attack: 0.004
        });
        tone({
          at: offset,
          type: 'sine',
          freq: frequency * 2,
          dur: 0.09,
          gain: 0.014,
          attack: 0.003
        });
      });
      noiseSweep({ at: at + 0.04, dur: 0.5, freq: 5200, to: 3600, gain: 0.018, q: 2.2 });
    },

    /* Монетка приземлилась — короткий металлический стук. */
    coinLand(at) {
      tone({ at, type: 'triangle', freq: 1720, to: 900, dur: 0.16, gain: 0.05, attack: 0.003 });
      tone({ at: at + 0.03, type: 'sine', freq: 220, to: 150, dur: 0.14, gain: 0.035 });
      noiseSweep({ at, dur: 0.12, freq: 3400, to: 1400, gain: 0.022, q: 1.8 });
    },

    /* Напряжение перед броском: низкий гул с лёгким биением. */
    tension(at) {
      tone({
        at,
        type: 'sawtooth',
        freq: 48,
        to: 58,
        dur: 1.35,
        gain: 0.038,
        attack: 0.12,
        filter: { type: 'lowpass', freq: 170, to: 340, q: 1.1 }
      });
      tone({
        at,
        type: 'sine',
        freq: 52.6,
        to: 61,
        dur: 1.3,
        gain: 0.026,
        attack: 0.14
      });
      noiseSweep({ at, dur: 1.1, freq: 190, to: 420, gain: 0.016, q: 0.6, attack: 0.2 });
    },

    /* Атмосфера секретности при открытии «Паранойи». */
    secret(at) {
      tone({ at, type: 'sine', freq: 320, to: 240, dur: 0.9, gain: 0.028, attack: 0.16 });
      tone({ at: at + 0.08, type: 'triangle', freq: 480, to: 360, dur: 0.7, gain: 0.016, attack: 0.2 });
      noiseSweep({ at, dur: 0.7, freq: 900, to: 260, gain: 0.014, q: 0.7, attack: 0.12 });
    },

    /* Подброс: короткий «вдох» вверх. */
    launch(at) {
      noiseSweep({ at, dur: 0.3, freq: 320, to: 2600, gain: 0.045, q: 0.9, attack: 0.05 });
      tone({ at, type: 'triangle', freq: 300, to: 620, dur: 0.28, gain: 0.03, attack: 0.03 });
    },

    /* Вопрос вскрыт: восходящее сияние. */
    reveal(at) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        tone({
          at: at + index * 0.075,
          type: 'triangle',
          freq: frequency,
          dur: 0.36,
          gain: 0.045,
          attack: 0.01
        });
        tone({
          at: at + index * 0.075,
          type: 'sine',
          freq: frequency * 2,
          dur: 0.22,
          gain: 0.012,
          attack: 0.008
        });
      });
      noiseSweep({ at: at + 0.12, dur: 0.5, freq: 1800, to: 4800, gain: 0.02, q: 1.4 });
    },

    /* Вопрос сгорел: нисходящий выдох. */
    burn(at) {
      noiseSweep({ at, dur: 0.7, freq: 1600, to: 240, gain: 0.05, q: 0.55, attack: 0.05 });
      tone({
        at,
        type: 'sawtooth',
        freq: 320,
        to: 96,
        dur: 0.75,
        gain: 0.03,
        attack: 0.04,
        filter: { type: 'lowpass', freq: 900, to: 220, q: 0.9 }
      });
      tone({ at: at + 0.1, type: 'sine', freq: 120, to: 60, dur: 0.6, gain: 0.03 });
    },

    /* Глубокий зловещий аккорд при наложении проклятия. */
    curse(at) {
      const chord = [
        { freq: 43.65, gain: 0.05, type: 'sine' },
        { freq: 55, gain: 0.055, type: 'sawtooth' },
        { freq: 65.41, gain: 0.042, type: 'sawtooth' },
        { freq: 82.41, gain: 0.036, type: 'triangle' },
        { freq: 110, gain: 0.026, type: 'triangle' }
      ];

      chord.forEach((voice, index) => {
        tone({
          at: at + index * 0.012,
          type: voice.type,
          freq: voice.freq,
          to: voice.freq * 0.94,
          detune: index % 2 === 0 ? -6 : 7,
          dur: 1.5,
          gain: voice.gain,
          attack: 0.06,
          filter: { type: 'lowpass', freq: 240, to: 620, q: 1.2 }
        });
      });

      noiseSweep({ at, dur: 0.75, freq: 140, to: 320, gain: 0.03, q: 0.5, attack: 0.08 });
      noiseSweep({ at: at + 0.35, dur: 0.5, freq: 900, to: 160, gain: 0.018, q: 0.6, attack: 0.06 });
    },

    /* Проклятие снято. */
    curseLift(at) {
      [392, 523.25, 659.25].forEach((frequency, index) => {
        tone({ at: at + index * 0.06, type: 'triangle', freq: frequency, dur: 0.24, gain: 0.032, attack: 0.008 });
      });
    },

    /* Задание выполнено: позитивный короткий сигнал. */
    success(at) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        tone({
          at: at + index * 0.072,
          type: 'triangle',
          freq: frequency,
          dur: 0.26,
          gain: 0.052,
          attack: 0.006
        });
      });
      tone({ at: at + 0.12, type: 'sine', freq: 1568, dur: 0.3, gain: 0.014, attack: 0.02 });
    },

    /* Смена хода: два мягких акцента. */
    turn(at) {
      tone({ at, type: 'triangle', freq: 392, dur: 0.12, gain: 0.038, attack: 0.004 });
      tone({ at: at + 0.085, type: 'triangle', freq: 523.25, dur: 0.2, gain: 0.042, attack: 0.004 });
      tone({ at: at + 0.085, type: 'sine', freq: 1046.5, dur: 0.14, gain: 0.012 });
    },

    /* Общий замес: широкий вход. */
    group(at) {
      noiseSweep({ at, dur: 0.42, freq: 240, to: 2200, gain: 0.05, q: 0.7, attack: 0.04 });
      tone({
        at: at + 0.05,
        type: 'sawtooth',
        freq: 98,
        to: 130.81,
        dur: 0.5,
        gain: 0.045,
        attack: 0.03,
        filter: { type: 'lowpass', freq: 400, to: 900, q: 0.9 }
      });
      [392, 523.25, 659.25].forEach((frequency, index) => {
        tone({ at: at + 0.18 + index * 0.05, type: 'triangle', freq: frequency, dur: 0.3, gain: 0.03, attack: 0.01 });
      });
    },

    /* Таймер закончился. */
    alarm(at) {
      [880, 660, 880, 660].forEach((frequency, index) => {
        tone({
          at: at + index * 0.13,
          type: 'triangle',
          freq: frequency,
          dur: 0.12,
          gain: 0.07 - index * 0.008,
          attack: 0.004
        });
      });
    },

    /* Нейтральная плашка снизу. */
    toast(at) {
      tone({ at, type: 'sine', freq: 880, to: 660, dur: 0.1, gain: 0.028, attack: 0.006 });
    },

    /* Небольшая ошибка / отказ. */
    error(at) {
      tone({ at, type: 'triangle', freq: 300, to: 190, dur: 0.18, gain: 0.05, attack: 0.006 });
      tone({ at: at + 0.09, type: 'triangle', freq: 220, to: 140, dur: 0.2, gain: 0.035 });
    }
  };

  /* ---------------------------------------------------------
     Публичные операции
     --------------------------------------------------------- */

  function sfx(name, options) {
    if (!enabled) return;
    const audioContext = ensureContext();
    if (!audioContext) return;
    if (voices > MAX_VOICES) return;

    const builder = SOUNDS[name];
    if (!builder) return;

    try {
      const delay = Number(options && options.delay) || 0;
      builder(Math.max(0, audioContext.currentTime + delay));
    } catch (error) {
      /* Звук не имеет права ломать игру. */
    }
  }

  function unlock() {
    if (!enabled) return;
    const audioContext = ensureContext();
    if (!audioContext) return;
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
  }

  function setEnabled(next) {
    const value = Boolean(next);
    if (value === enabled) {
      if (value) unlock();
      return enabled;
    }

    enabled = value;
    persistEnabled();

    if (enabled) {
      unlock();
      if (ctx && master) {
        try {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(MASTER_LEVEL, ctx.currentTime, 0.04);
        } catch (error) {
          /* no-op */
        }
      }
      sfx('tap');
    } else if (ctx && master) {
      try {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      } catch (error) {
        /* no-op */
      }
    }

    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function bindUnlock() {
    if (unlockBound) return;
    unlockBound = true;

    const handler = () => {
      unlock();
      document.removeEventListener('pointerdown', handler, true);
      document.removeEventListener('touchstart', handler, true);
      document.removeEventListener('keydown', handler, true);
    };

    document.addEventListener('pointerdown', handler, true);
    document.addEventListener('touchstart', handler, { capture: true, passive: true });
    document.addEventListener('keydown', handler, true);
  }

  function connect(node) {
    if (!node) return false;
    const audioContext = enabled ? ensureContext() : null;
    if (!audioContext || !master) return false;
    try {
      node.connect(master);
      return true;
    } catch (error) {
      return false;
    }
  }

  window.PID18Sound = {
    isEnabled: () => enabled,
    setEnabled,
    toggle,
    unlock,
    context: () => ensureContext(),
    connect,
    sfx,
    prefsKey: STORAGE_KEY
  };

  bindUnlock();

  /* Возвращаемся на вкладку — AudioContext иногда засыпает в фоне. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (!enabled) return;
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  });

})();
