/* ==========================================================================
   srs.js — HỆ THỐNG TỪ VỰNG, ÔN TẬP NGẮT QUÃNG (LEITNER) VÀ QUIZ
   - Chuẩn hóa bộ từ từ vocab.js
   - Leitner 5 hộp: khoảng ôn 1 / 2 / 4 / 7 / 14 ngày
   - Tạo câu hỏi quiz: chọn nghĩa / điền từ / nghe và chọn từ
   ========================================================================== */
window.DF = window.DF || {};
(function (DF) {
  'use strict';
  const C = DF.CONFIG;

  /* ---------------- Chuẩn hóa bộ từ vựng ---------------- */
  const seen = new Set();
  DF.VOCAB = [];
  (window.DF_VOCAB || []).forEach((w, i) => {
    if (!w || !w.word || !w.vi) { console.warn('Từ vựng #' + i + ' thiếu "word" hoặc "vi", đã bỏ qua.'); return; }
    const id = String(w.id || w.word).toLowerCase().trim();
    if (seen.has(id)) { console.warn('Từ bị trùng, đã bỏ qua:', w.word); return; }
    seen.add(id);
    const topic = w.topic || 'common';
    if (!DF.TOPICS[topic]) DF.TOPICS[topic] = { name: topic, icon: '📌' }; // chủ đề mới do người dùng thêm
    DF.VOCAB.push({
      id, word: String(w.word).trim(), ipa: w.ipa || '', pos: w.pos || '', vi: String(w.vi).trim(), topic,
      examples: Array.isArray(w.examples) ? w.examples.filter(e => e && e.en) : []
    });
  });
  DF.VOCAB_BY_ID = Object.fromEntries(DF.VOCAB.map(w => [w.id, w]));

  /* ---------------- Leitner SRS ---------------- */
  const SRS = DF.SRS = {
    // Độ dài 1 "ngày" ôn tập (chế độ demo: 1 ngày = 1 phút để dễ thử)
    dayMs() { return DF.state.settings.demo ? 86400000 / C.DEMO_SPEED / 24 : 86400000; },

    // Mở khóa từ mới → vào hộp 1
    learn(id) {
      const now = Date.now();
      DF.state.words[id] = { box: 1, due: now + C.SRS_INTERVALS[0] * this.dayMs(), learnedAt: now, reviews: 0, correct: 0, wrong: 0, last: now };
    },

    // Ghi nhận kết quả ôn: đúng → lên hộp, sai → về hộp 1
    review(id, ok) {
      const r = DF.state.words[id];
      if (!r) return;
      const now = Date.now();
      r.reviews++;
      if (ok) { r.correct++; r.box = Math.min(5, r.box + 1); }
      else { r.wrong++; r.box = 1; }
      r.due = now + C.SRS_INTERVALS[r.box - 1] * this.dayMs();
      r.last = now;
    },

    // Danh sách từ đến hạn ôn (cũ nhất trước)
    dueIds(now = Date.now()) {
      const words = DF.state.words;
      return Object.keys(words)
        .filter(id => DF.VOCAB_BY_ID[id] && words[id].due <= now)
        .sort((a, b) => words[a].due - words[b].due);
    },

    learnedIds() { return Object.keys(DF.state.words).filter(id => DF.VOCAB_BY_ID[id]); },

    // Trạng thái: new (mới, chưa ôn lần nào) | learning (đang học) | mastered (đã thuộc = hộp 5)
    status(r) {
      if (!r) return 'locked';
      if (r.box >= 5) return 'mastered';
      if (r.reviews === 0) return 'new';
      return 'learning';
    }
  };
  DF.STATUS_LABELS = { new: 'Mới', learning: 'Đang học', mastered: 'Đã thuộc' };

  /* ---------------- Quiz ---------------- */
  const esc = DF.esc;
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const Quiz = DF.Quiz = {
    // Các dạng biến đổi thường gặp của từ (số nhiều, quá khứ, -ing...)
    variants(word) {
      const w = word.toLowerCase();
      const set = new Set([w, w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing']);
      if (w.endsWith('e')) set.add(w.slice(0, -1) + 'ing');
      if (w.endsWith('y')) { set.add(w.slice(0, -1) + 'ies'); set.add(w.slice(0, -1) + 'ied'); }
      if (w.endsWith('f')) set.add(w.slice(0, -1) + 'ves');
      if (/[^aeiou][aeiou][bdgmnprt]$/.test(w)) { const dbl = w + w.slice(-1); set.add(dbl + 'ed'); set.add(dbl + 'ing'); }
      return Array.from(set).sort((a, b) => b.length - a.length);
    },

    wordRegex(word) {
      return new RegExp('(^|[^A-Za-z])(' + this.variants(word).map(escRe).join('|') + ')(?![A-Za-z])', 'i');
    },

    // Câu ví dụ có đánh dấu từ (dùng cho thẻ từ)
    highlight(sentence, word) {
      return esc(sentence).replace(this.wordRegex(word), (m, pre, wd) => pre + '<mark>' + wd + '</mark>');
    },

    // Tạo câu điền từ từ câu ví dụ (nếu tìm được từ trong câu)
    blankSentence(w) {
      const re = this.wordRegex(w.word);
      for (const ex of w.examples) {
        if (re.test(ex.en)) return { en: ex.en.replace(re, (m, pre) => pre + '_____'), vi: ex.vi };
      }
      return null;
    },

    availableTypes() {
      const t = ['meaning', 'fill'];
      if (DF.Audio.canSpeak()) t.push('listen');
      return t;
    },

    // Chọn 3 đáp án nhiễu, ưu tiên cùng chủ đề / cùng loại từ để quiz không quá dễ
    distractors(w, n, type) {
      const pool = DF.VOCAB.filter(x => x.id !== w.id && x.vi !== w.vi && x.word.toLowerCase() !== w.word.toLowerCase());
      return pool
        .map(x => ({ x, s: (x.topic === w.topic ? 2 : 0) + (x.pos === w.pos ? (type === 'fill' ? 3 : 1) : 0) + Math.random() * 2 }))
        .sort((a, b) => b.s - a.s)
        .slice(0, n)
        .map(o => o.x);
    },

    // Tạo một câu hỏi. Trả về { type, promptHTML, options: [{text, correct}] }
    build(w, forced) {
      const types = this.availableTypes();
      let type = forced && types.includes(forced) ? forced : types[Math.floor(Math.random() * types.length)];
      let blank = null;
      if (type === 'fill') { blank = this.blankSentence(w); if (!blank) type = 'meaning'; }
      const opts = DF.shuffle([w].concat(this.distractors(w, 3, type)));

      if (type === 'meaning') {
        return {
          type,
          promptHTML: `<div class="q-word">${esc(w.word)}</div>
            <div class="q-ipa">${esc(w.ipa)} <button class="speak-mini" data-action="speak" data-text="${esc(w.word)}" aria-label="Phát âm">🔊</button></div>
            <div class="q-ask">nghĩa là gì?</div>`,
          options: opts.map(x => ({ text: x.vi, correct: x === w }))
        };
      }
      if (type === 'fill') {
        return {
          type,
          promptHTML: `<div class="q-sentence">${esc(blank.en).replace('_____', '<span class="blank">_____</span>')}</div>
            <div class="q-vi">“${esc(blank.vi)}”</div>
            <div class="q-hint">Từ có thể đổi dạng (số nhiều, -ed, -ing...)</div>`,
          options: opts.map(x => ({ text: x.word, correct: x === w }))
        };
      }
      // listen
      return {
        type,
        promptHTML: `<button class="listen-btn" data-action="speak" data-text="${esc(w.word)}" aria-label="Nghe lại">🔊</button>
          <div class="q-ask">Nghe và chọn từ bạn nghe được</div>`,
        options: opts.map(x => ({ text: x.word, correct: x === w }))
      };
    }
  };
  DF.QUIZ_LABELS = { meaning: 'Chọn nghĩa đúng', fill: 'Điền từ vào chỗ trống', listen: 'Nghe và chọn từ' };
})(window.DF);
