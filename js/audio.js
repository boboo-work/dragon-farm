/* ==========================================================================
   audio.js — ÂM THANH & PHÁT ÂM
   - Hiệu ứng âm thanh tạo bằng Web Audio API (không cần file mp3)
   - Phát âm tiếng Anh bằng Web Speech API (SpeechSynthesis)
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';

  const Audio = DF.Audio = {
    ctx: null,

    // Tạo / mở khóa AudioContext (trình duyệt chỉ cho phát sau khi người dùng chạm)
    ensure() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { this.ctx = null; }
      return this.ctx;
    },

    // Phát một nốt nhạc ngắn
    tone(freq, dur = 0.1, type = 'sine', vol = 0.12, delay = 0) {
      const ctx = this.ctx;
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },

    // Bộ hiệu ứng âm thanh theo tên
    play(name) {
      if (!DF.state || !DF.state.settings.sound) return;
      if (!this.ensure()) return;
      try {
        const T = (f, d, ty, v, dl) => this.tone(f, d, ty, v, dl);
        switch (name) {
          case 'click':   T(660, 0.05, 'triangle', 0.06); break;
          case 'plant':   T(392, 0.08, 'triangle'); T(587, 0.1, 'triangle', 0.1, 0.06); break;
          case 'harvest': T(659, 0.08, 'triangle'); T(880, 0.08, 'triangle', 0.12, 0.07); T(1175, 0.14, 'triangle', 0.1, 0.14); break;
          case 'coin':    T(988, 0.07, 'square', 0.05); T(1319, 0.16, 'square', 0.05, 0.07); break;
          case 'correct': T(784, 0.1, 'sine', 0.14); T(1047, 0.18, 'sine', 0.14, 0.09); break;
          case 'wrong':   T(220, 0.18, 'triangle', 0.14); T(185, 0.22, 'triangle', 0.12, 0.12); break;
          case 'feed':    T(330, 0.07, 'sine', 0.15); T(294, 0.07, 'sine', 0.15, 0.09); T(440, 0.12, 'sine', 0.12, 0.18); break;
          case 'newword': T(784, 0.1, 'sine', 0.1); T(988, 0.1, 'sine', 0.1, 0.08); T(1175, 0.2, 'sine', 0.1, 0.16); break;
          case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.16, 'triangle', 0.12, i * 0.1)); break;
          case 'pet':     T(880, 0.06, 'sine', 0.08); T(1100, 0.1, 'sine', 0.08, 0.06); break;
          case 'error':   T(200, 0.12, 'square', 0.04); break;
        }
      } catch (e) { /* bỏ qua lỗi âm thanh */ }
    },

    /* ---------- Phát âm (Speech Synthesis) ---------- */
    canSpeak() {
      return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';
    },

    // Chọn giọng tiếng Anh tốt nhất có sẵn trên máy
    pickVoice() {
      try {
        const voices = window.speechSynthesis.getVoices() || [];
        const en = voices.filter(v => /^en[-_]/i.test(v.lang));
        const prefer = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Alex', 'Daniel', 'Karen'];
        for (const name of prefer) {
          const v = en.find(x => x.name.indexOf(name) !== -1);
          if (v) return v;
        }
        return en.find(v => /en[-_]US/i.test(v.lang)) || en[0] || null;
      } catch (e) { return null; }
    },

    speak(text) {
      if (!this.canSpeak() || !text) return false;
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        u.rate = (DF.state && DF.state.settings.speechRate) || 0.9;
        const v = this.pickVoice();
        if (v) u.voice = v;
        synth.speak(u);
        return true;
      } catch (e) { return false; }
    }
  };

  // Một số trình duyệt tải danh sách giọng đọc chậm
  if (Audio.canSpeak()) {
    try { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = () => {}; } catch (e) { /* */ }
  }
})(window.DF);
