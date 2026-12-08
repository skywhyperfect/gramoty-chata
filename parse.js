// Разбор экспорта чата WhatsApp (txt) и Telegram (JSON) + подсчёт номинаций.
// Работает в браузере и в Node. Ничего не отправляет в сеть.
(function (root) {
  const LRM = /[‎‏‪-‮⁦-⁩﻿]/g;

  // ───────── WhatsApp ─────────
  // iOS:     [08.12.2026, 21:05:33] Алихан: текст
  // Android: 08.12.2026, 21:05 - Алихан: текст      12/8/26, 9:05 PM - Alikhan: text
  const WA = /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]?\s*(?:[-–—]\s*)?(.*)$/;
  const WA_SYS = /сквозным шифрованием|end-to-end encrypted|создал[аи]? (группу|чат)|created (group|this group)|добавил[аи]?|added|удалил[аи]?|removed|вышел|вышла|left$|изменил[аи]? (тему|описание|значок|фото)|changed (the subject|this group|the group)|присоединил|joined using|теперь администратор|now an admin|сообщение удалено|this message was deleted|you deleted this message|вы удалили это сообщение/i;
  const WA_VOICE = /аудио|audio|\.opus|ptt-|голосов/i;
  const WA_STICKER = /стикер|sticker|\.webp/i;
  const WA_MEDIA = /медиафайл|media omitted|<прикреплено|<attached|изображение отсутствует|image omitted|video omitted|видео отсутствует|файл отсутствует|gif omitted|gif отсутствует|document omitted/i;

  function parseWhatsApp(text) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const raw = [];
    for (const line0 of lines) {
      const line = line0.replace(LRM, '');
      const m = WA.exec(line);
      if (m && m[8] !== undefined) {
        const rest = m[8];
        const c = rest.indexOf(': ');
        // «Имя: текст». Строки без двоеточия — системные (кто-то вошёл/вышел)
        if (c > 0 && c < 60) { raw.push({ a: +m[1], b: +m[2], y: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0), ap: m[7], from: rest.slice(0, c).trim(), text: rest.slice(c + 2), sys: /:\s[\u200e\u200f]/.test(line0) }); continue; }
        if (c < 0 || c >= 60) { raw.push({ skip: true }); continue; }
      }
      // продолжение многострочного сообщения
      const last = raw[raw.length - 1];
      if (last && !last.skip) last.text += '\n' + line;
    }
    const rows = raw.filter((r) => !r.skip);
    if (!rows.length) return null;
    // порядок день/месяц: если где-то первое число > 12 — это день; если второе > 12 — первое месяц
    let dmy = true;
    if (rows.some((r) => r.b > 12) && !rows.some((r) => r.a > 12)) dmy = false;
    const out = [];
    let title = null;
    for (const r of rows) {
      let d = dmy ? r.a : r.b, mo = dmy ? r.b : r.a, y = r.y;
      if (r.a > 31) { y = r.a; mo = r.b; d = r.y; } // 2026-12-08
      if (y < 100) y += 2000;
      let h = r.h;
      if (r.ap) { const pm = /p/i.test(r.ap); if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
      const t = r.text.trim();
      if (r.sys && WA_SYS.test(t)) { if (!title && /шифрован|encrypted/i.test(t)) title = r.from; continue; } // системные строки iOS: после «Имя: » стоит скрытый символ \u200e
      let kind = 'text';
      if (WA_MEDIA.test(t) || /^<.*>$/.test(t) || /^\S+\.(opus|jpg|jpeg|png|webp|mp4|pdf)\b/i.test(t)) kind = WA_VOICE.test(t) ? 'voice' : WA_STICKER.test(t) ? 'sticker' : 'media';
      out.push({ t: Date.UTC(y, mo - 1, d, h, r.mi, r.s), from: r.from, text: kind === 'text' ? t : '', kind });
    }
    return { title, messages: out };
  }

  // ───────── Telegram (Telegram Desktop → Экспорт → JSON) ─────────
  const tgText = (x) => (typeof x === 'string' ? x : Array.isArray(x) ? x.map((p) => (typeof p === 'string' ? p : p && p.text) || '').join('') : '');
  function tgChat(chat) {
    const out = [];
    for (const m of chat.messages || []) {
      if (m.type !== 'message' || !m.from) continue;
      const dt = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/.exec(m.date || '');
      if (!dt) continue;
      const kind = m.media_type === 'voice_message' || m.media_type === 'video_message' ? 'voice' : m.media_type === 'sticker' ? 'sticker' : m.media_type || m.photo || m.file ? 'media' : 'text';
      out.push({ t: Date.UTC(+dt[1], +dt[2] - 1, +dt[3], +dt[4], +dt[5], +dt[6]), from: String(m.from), text: kind === 'text' || tgText(m.text) ? tgText(m.text) : '', kind: kind === 'text' || !tgText(m.text) ? kind : 'text' });
    }
    return { title: chat.name || null, messages: out };
  }
  // Полный экспорт содержит список чатов: возвращаем все, пусть человек выберет
  function parseTelegram(json) {
    if (json && Array.isArray(json.messages)) return [tgChat(json)];
    const list = json && json.chats && json.chats.list;
    if (Array.isArray(list)) return list.filter((c) => Array.isArray(c.messages) && c.messages.length > 20).map(tgChat).sort((a, b) => b.messages.length - a.messages.length);
    return [];
  }

  // ───────── подсчёт ─────────
  const STOP = new Set(('это как что так все она они оно его ему её ней них там тут вот уже еще ещё если тоже когда где кто мне меня тебя тебе тебя себя сам сама было были была быть будет буду будем есть нет надо нужно можно может могу хочу просто очень потом сейчас тогда только даже вообще ладно короче типа давай давайте спасибо пожалуйста привет пока хорошо норм нормально ничего чего чем кого кому почему зачем какой какая какие который которые этот эта эти этого этом того той тот чтобы чтоб либо или или ведь вроде будто через после перед около между для без под над про при из-за сегодня завтра вчера здесь туда сюда тебе твой твоя твои свой своя свои наш наша наши ваш ваша ваши мой моя мои один одна одно два три много мало больше меньше сразу снова опять всегда никогда иногда весь всё всем всех всего сказал сказала знаю знаешь думаю понял поняла ладна щас тока мда ахах хаха ахаха хахаха ахахах lol that this with have what your just like and the you for are not but okay okey окей окк сообщение удалено медиафайлов отсутствует изображение аудиофайл прикреплено omitted media deleted message деп мен сен ол біз сендер олар бұл мына сол және бар жоқ иә жок керек болды қалай неге қашан мынау кейін қазір ғой ғана да де ма ме ба бе па пе').split(' '));
  const LAUGH = /(?:а?х[ах]{3,}|х?а[ха]{3,}|\bлол\b|\blol\b|\bору\b|\bржу\b|😂|🤣|😹|\bkek\b|\bкек\b)/i;
  const EMOJI = /\p{Extended_Pictographic}/gu;
  const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

  function stats(chat, opts = {}) {
    let msgs = chat.messages.filter((m) => Number.isFinite(m.t) && m.from).sort((a, b) => a.t - b.t);
    if (msgs.length < 30) return { error: 'few' };
    // долгий чат → последние 365 дней
    let scope = 'all';
    const last = msgs[msgs.length - 1].t;
    if (last - msgs[0].t > 400 * 864e5) { msgs = msgs.filter((m) => m.t > last - 365 * 864e5); scope = 'year'; }
    if (msgs.length < 30) return { error: 'few' };

    const P = new Map();
    const get = (n) => { if (!P.has(n)) P.set(n, { name: n, n: 0, chars: 0, words: new Map(), emoji: new Map(), voice: 0, sticker: 0, media: 0, night: 0, laugh: 0, caps: 0, replies: [], starts: 0, enders: 0, longest: 0 }); return P.get(n); };
    const H6 = 6 * 3600e3, H12 = 12 * 3600e3;
    const hours = new Array(24).fill(0), days = new Map(), wdays = new Array(7).fill(0);
    const allEmoji = new Map();
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i], p = get(m.from), prev = msgs[i - 1], next = msgs[i + 1];
      p.n++;
      const d = new Date(m.t), hr = d.getUTCHours();
      hours[hr]++; wdays[(d.getUTCDay() + 6) % 7]++;
      const dk = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      days.set(dk, (days.get(dk) || 0) + 1);
      if (hr < 5) p.night++;
      if (m.kind === 'voice') p.voice++;
      else if (m.kind === 'sticker') p.sticker++;
      else if (m.kind === 'media') p.media++;
      if (m.text) {
        const t = m.text;
        p.chars += t.length; if (t.length > p.longest) p.longest = t.length;
        if (LAUGH.test(t)) p.laugh++;
        const letters = t.replace(/[^\p{L}]/gu, '');
        if (letters.length >= 6 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) p.caps++;
        for (const w of t.toLowerCase().replace(/ё/g, 'е').split(/[^\p{L}\p{N}]+/u)) {
          if (w.length < 4 || w.length > 20 || STOP.has(w) || /^\d+$/.test(w) || /^(а?х[ах]+|http\S*|www)$/.test(w)) continue;
          p.words.set(w, (p.words.get(w) || 0) + 1);
        }
        for (const e of t.match(EMOJI) || []) { p.emoji.set(e, (p.emoji.get(e) || 0) + 1); allEmoji.set(e, (allEmoji.get(e) || 0) + 1); }
      }
      if (!prev || m.t - prev.t >= H6) p.starts++;
      if (!next || next.t - m.t >= H6) p.enders++;
      if (prev && prev.from !== m.from && m.t - prev.t < H12) p.replies.push(m.t - prev.t);
    }
    const total = msgs.length;
    const people = [...P.values()].sort((a, b) => b.n - a.n);
    // в номинациях только заметные участники
    const active = people.filter((p) => p.n >= Math.max(15, total * 0.02));
    const top = (arr, k) => [...arr.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([w, c]) => ({ w, c }));
    for (const p of people) {
      p.share = p.n / total;
      p.replyMed = p.replies.length >= 10 ? median(p.replies) : null;
      p.topWords = top(p.words, 3);
      p.topEmoji = top(p.emoji, 1)[0] || null;
      p.avgLen = p.n - p.voice - p.sticker - p.media > 0 ? p.chars / (p.n - p.voice - p.sticker - p.media) : 0;
      delete p.words; delete p.emoji; delete p.replies;
    }
    let busyDay = null, busyN = 0;
    for (const [k, v] of days) if (v > busyN) { busyN = v; busyDay = new Date(k); }
    const from = new Date(msgs[0].t), to = new Date(msgs[msgs.length - 1].t);
    const spanDays = Math.max(1, Math.round((to - from) / 864e5) + 1);

    // ───── номинации ─────
    const N = [];
    const pick = (list, val, min = 1) => { const c = list.filter((p) => val(p) != null && val(p) >= min).sort((a, b) => val(b) - val(a)); return c[0] || null; };
    const nom = (key, title, who, reason, value) => who && N.push({ key, title, who: who.name, reason, value });
    const fmtDur = (ms) => { const m = Math.round(ms / 60000); if (m < 1) return `${Math.max(1, Math.round(ms / 1000))} сек`; if (m < 60) return `${m} мин`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} ч ${r} мин` : `${h} ч`; };
    const pct = (x) => `${Math.round(x * 100)}%`;
    const pl = (n, a, b, c) => { const k = n % 10, kk = n % 100; return k === 1 && kk !== 11 ? a : k >= 2 && k <= 4 && (kk < 12 || kk > 14) ? b : c; };

    const b1 = active[0];
    if (b1) nom('talker', 'Главный болтун', b1, `написал(а) ${b1.n} ${pl(b1.n, 'сообщение', 'сообщения', 'сообщений')}, это ${pct(b1.share)} всего чата`, b1.n);
    const repl = active.filter((p) => p.replyMed != null);
    if (repl.length >= 2) {
      const fast = repl.reduce((a, p) => (p.replyMed < a.replyMed ? p : a));
      const slow = repl.reduce((a, p) => (p.replyMed > a.replyMed ? p : a));
      nom('fast', 'Отвечает быстрее всех', fast, `в среднем через ${fmtDur(fast.replyMed)}`, fast.replyMed);
      if (slow !== fast) nom('slow', 'Отвечает, когда захочет', slow, `в среднем через ${fmtDur(slow.replyMed)}`, slow.replyMed);
    }
    const st = pick(active, (p) => p.starts, 3);
    if (st) nom('starter', 'Заводила', st, `${st.starts} ${pl(st.starts, 'раз', 'раза', 'раз')} первым(ой) оживлял(а) чат после тишины`, st.starts);
    const ni = pick(active, (p) => p.night, 5);
    if (ni) nom('night', 'Ночной житель', ni, `${ni.night} ${pl(ni.night, 'сообщение', 'сообщения', 'сообщений')} между полуночью и пятью утра`, ni.night);
    const vo = pick(active, (p) => p.voice, 3);
    if (vo) nom('voice', 'Голосовушник', vo, `${vo.voice} ${pl(vo.voice, 'голосовое', 'голосовых', 'голосовых')}. Текст для слабых`, vo.voice);
    const la = pick(active, (p) => p.laugh, 5);
    if (la) nom('laugh', 'Главный ржун', la, `смеялся(ась) ${la.laugh} ${pl(la.laugh, 'раз', 'раза', 'раз')}: «ахахах», «ору» и 😂`, la.laugh);
    const sk = pick(active, (p) => p.sticker, 5);
    if (sk) nom('sticker', 'Король стикеров', sk, `${sk.sticker} ${pl(sk.sticker, 'стикер', 'стикера', 'стикеров')} вместо слов`, sk.sticker);
    const wr = pick(active.filter((p) => p.n - p.voice - p.sticker - p.media >= 20), (p) => p.avgLen, 1);
    if (wr) nom('writer', 'Писатель', wr, `в среднем ${Math.round(wr.avgLen)} ${pl(Math.round(wr.avgLen), 'символ', 'символа', 'символов')} в сообщении. Почти роман`, wr.avgLen);
    const en = pick(active, (p) => p.enders, 3);
    if (en) nom('ender', 'Говорит в пустоту', en, `${en.enders} ${pl(en.enders, 'раз', 'раза', 'раз')} его(её) сообщение было последним, и до утра никто не ответил`, en.enders);
    const cp = pick(active, (p) => p.caps, 5);
    if (cp) nom('caps', 'КРИЧИТ КАПСОМ', cp, `${cp.caps} ${pl(cp.caps, 'сообщение', 'сообщения', 'сообщений')} БОЛЬШИМИ БУКВАМИ`, cp.caps);

    return {
      title: chat.title, scope, from, to, spanDays, total,
      people: people.map((p) => ({ name: p.name, n: p.n, share: p.share, voice: p.voice, sticker: p.sticker, night: p.night, laugh: p.laugh, replyMed: p.replyMed, topWords: p.topWords, topEmoji: p.topEmoji })),
      members: people.length,
      perDay: total / spanDays,
      busyDay, busyN,
      topHour: hours.indexOf(Math.max(...hours)),
      topEmoji: top(allEmoji, 3),
      noms: N,
    };
  }

  // Определить формат по содержимому
  function parseAny(name, text) {
    const t = text.replace(/^﻿/, '').trimStart();
    if (t[0] === '{') { try { return { kind: 'telegram', chats: parseTelegram(JSON.parse(t)) }; } catch (_) { return { kind: 'badjson', chats: [] }; } }
    if (/<html|<!DOCTYPE/i.test(t.slice(0, 300))) return { kind: 'tghtml', chats: [] };
    const wa = parseWhatsApp(t);
    return { kind: 'whatsapp', chats: wa && wa.messages.length ? [wa] : [] };
  }

  root.ChatParse = { parseWhatsApp, parseTelegram, parseAny, stats };
})(typeof window !== 'undefined' ? window : globalThis);
