(function () {
  const $ = (id) => document.getElementById(id);
  const SITE = !location.host || /^(127\.|localhost)/.test(location.host) ? 'gramoty-chata.vercel.app' : location.host;
  const C = { red: '#a8141f', redDeep: '#6f0a12', paper: '#fdfaf2', gold: '#e0ad2e', goldDeep: '#a3781a', ink: '#1d1a16', blue: '#1e3a94', soft: '#8a8174' };
  const F = { slav: '"Ruslan Display", Georgia, serif', hand: '"Marck Script", cursive', text: '"Golos Text", system-ui, sans-serif' };
  let S = null, CHAT = null;

  const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/[\s  ]/g, ' ');
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const dayStr = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const plural = (n, a, b, c) => { const k = n % 10, kk = n % 100; return k === 1 && kk !== 11 ? a : k >= 2 && k <= 4 && (kk < 12 || kk > 14) ? b : c; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const chatName = (s) => s.title || 'наш чат';
  const yearOf = (s) => String(s.to.getUTCFullYear());
  const periodStr = (s) => (s.scope === 'year' ? 'за последний год' : `с ${dayStr(s.from)} по ${dayStr(s.to)}`);

  // ───── отрисовка грамоты 1080×1520 ─────
  async function fontsReady() {
    await Promise.all([document.fonts.load(`400 40px ${F.slav}`), document.fonts.load(`400 40px ${F.hand}`), document.fonts.load(`800 40px ${F.text}`), document.fonts.load(`400 40px ${F.text}`), document.fonts.load(`italic 400 40px ${F.text}`)]).catch(() => {});
    await document.fonts.ready;
  }
  function wrap(g, text, max) {
    const out = []; let line = '';
    for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line);
    return out;
  }
  function fit(g, text, max, font, size, min = 24) { let z = size; g.font = font(z); while (g.measureText(text).width > max && z > min) { z -= 2; g.font = font(z); } return z; }
  const SIGN = new Path2D('M4 26 C 14 4, 22 4, 24 20 S 34 34, 40 14 S 52 2, 56 22 S 70 30, 78 12 C 84 2, 90 26, 98 18 S 110 8, 116 16');

  function star(g, x, y, r, color) {
    g.save(); g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
    g.closePath(); g.fill(); g.restore();
  }
  function frame(g, W, H) {
    g.fillStyle = C.red; g.fillRect(0, 0, W, H);
    g.fillStyle = C.paper; g.fillRect(34, 34, W - 68, H - 68);
    g.strokeStyle = C.gold; g.lineWidth = 4; g.strokeRect(48, 48, W - 96, H - 96);
    g.lineWidth = 1.5; g.strokeRect(60, 60, W - 120, H - 120);
    for (const [x, y] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) star(g, x, y, 22, C.gold);
  }
  function stamp(g, x, y, r, ring, center) {
    g.save(); g.translate(x, y); g.rotate(-0.18); g.globalAlpha = 0.82;
    g.strokeStyle = C.blue; g.fillStyle = C.blue;
    g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r - 46, 0, Math.PI * 2); g.stroke();
    g.font = `800 26px ${F.text}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...ring], step = (Math.PI * 2) / chars.length;
    chars.forEach((ch, i) => { g.save(); g.rotate(i * step); g.translate(0, -(r - 23)); g.fillText(ch, 0, 0); g.restore(); });
    star(g, 0, -18, 26, C.blue);
    g.font = `800 34px ${F.text}`; g.fillText(center, 0, 30);
    g.restore();
  }

  async function gramota(nom, s) {
    await fontsReady();
    const W = 1080, H = 1520, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    frame(g, W, H);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    star(g, W / 2, 168, 46, C.red);
    g.fillStyle = C.red; fit(g, 'ГРАМОТА', 880, (z) => `400 ${z}px ${F.slav}`, 156); g.fillText('ГРАМОТА', W / 2, 360);
    g.fillStyle = C.soft; fit(g, `чат «${chatName(s)}» · ${yearOf(s)}`, 820, (z) => `600 ${z}px ${F.text}`, 34); g.fillText(`чат «${chatName(s)}» · ${yearOf(s)}`, W / 2, 432);
    g.fillStyle = C.ink; g.font = `italic 400 44px ${F.text}`; g.fillText('награждается', W / 2, 548);
    g.fillStyle = C.blue; fit(g, nom.who, 860, (z) => `400 ${z}px ${F.hand}`, 136, 48); g.fillText(nom.who, W / 2, 700);
    g.fillStyle = C.soft; for (let x = 150; x < W - 150; x += 14) g.fillRect(x, 728, 6, 2);
    g.fillStyle = C.ink; g.font = `400 40px ${F.text}`; g.fillText('в номинации', W / 2, 820);
    g.fillStyle = C.red; const tz = fit(g, `«${nom.title}»`, 900, (z) => `800 ${z}px ${F.text}`, 76, 44); g.fillText(`«${nom.title}»`, W / 2, 820 + tz + 22);
    g.fillStyle = C.ink; g.font = `400 40px ${F.text}`;
    const lines = wrap(g, nom.reason, 820);
    lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 1020 + i * 56));
    // подпись и печать
    g.save(); g.translate(150, 1262); g.scale(2.3, 2.3); g.strokeStyle = C.blue; g.lineWidth = 2; g.lineCap = 'round'; g.stroke(SIGN); g.restore();
    g.fillStyle = C.soft; g.fillRect(140, 1334, 400, 2);
    g.textAlign = 'left'; g.font = `400 28px ${F.text}`; g.fillText('Классный руководитель чата', 140, 1374);
    stamp(g, 820, 1290, 128, `ГРАМОТЫ ЧАТА ★ ${chatName(s).toUpperCase().slice(0, 18)} ★ `, yearOf(s));
    g.textAlign = 'center'; g.fillStyle = C.soft; g.font = `600 26px ${F.text}`; g.fillText(SITE, W / 2, H - 90);
    return c;
  }

  // ───── доска почёта 1080×1920 ─────
  async function boardPNG(s) {
    await fontsReady();
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = C.red; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 6) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 2, H); }
    const X = 60, Y = 110, PW = W - 120, PH = H - 230;
    g.shadowColor = 'rgba(40,0,0,.6)'; g.shadowBlur = 60; g.shadowOffsetY = 24;
    g.fillStyle = C.paper; g.fillRect(X, Y, PW, PH); g.shadowColor = 'transparent';
    g.strokeStyle = C.gold; g.lineWidth = 4; g.strokeRect(X + 16, Y + 16, PW - 32, PH - 32); g.lineWidth = 1.5; g.strokeRect(X + 28, Y + 28, PW - 56, PH - 56);
    g.textAlign = 'center';
    g.fillStyle = C.red; fit(g, 'ДОСКА ПОЧЁТА', PW - 140, (z) => `400 ${z}px ${F.slav}`, 104); g.fillText('ДОСКА ПОЧЁТА', W / 2, Y + 170);
    g.fillStyle = C.soft; const sub = `чат «${chatName(s)}» · ${fmt(s.total)} ${plural(s.total, 'сообщение', 'сообщения', 'сообщений')}`;
    fit(g, sub, PW - 160, (z) => `600 ${z}px ${F.text}`, 32); g.fillText(sub, W / 2, Y + 230);
    const L = X + 80, R = X + PW - 80, n = s.noms.length;
    const rowH = Math.min(130, (PH - 360) / Math.max(1, n));
    let y = Y + 300;
    for (const nm of s.noms) {
      g.textAlign = 'left'; g.fillStyle = C.red; fit(g, nm.title, (R - L) * 0.5, (z) => `800 ${z}px ${F.text}`, 34, 22);
      const tw = g.measureText(nm.title).width; g.fillText(nm.title, L, y + rowH * 0.58);
      g.textAlign = 'right'; g.fillStyle = C.blue; fit(g, nm.who, (R - L) * 0.45, (z) => `400 ${z}px ${F.hand}`, Math.min(70, rowH * 0.62), 30);
      const nw = g.measureText(nm.who).width; g.fillText(nm.who, R, y + rowH * 0.6);
      g.fillStyle = '#c9bfae'; for (let x = L + tw + 16; x < R - nw - 16; x += 14) g.fillRect(x, y + rowH * 0.56, 5, 3);
      y += rowH;
    }
    g.textAlign = 'center'; g.fillStyle = C.gold; g.font = `600 34px ${F.text}`; g.fillText(`Раздай грамоты своему чату: ${SITE}`, W / 2, H - 52);
    return c;
  }
  const toBlob = (c) => new Promise((res) => c.toBlob(res, 'image/png'));

  // ───── истории ─────
  async function slides(s) {
    const out = [];
    const facts = [
      `<b>${fmt(s.members)}</b> ${plural(s.members, 'участник', 'участника', 'участников')}, в среднем <b>${fmt(s.perDay)}</b> ${plural(Math.round(s.perDay), 'сообщение', 'сообщения', 'сообщений')} в день`,
      s.busyDay ? `Самый жаркий день: <b>${dayStr(s.busyDay)}</b>, ${fmt(s.busyN)} ${plural(s.busyN, 'сообщение', 'сообщения', 'сообщений')}` : '',
      `Чаще всего пишете в <b>${String(s.topHour).padStart(2, '0')}:00</b>`,
      s.topEmoji[0] ? `Главный смайл чата: ${esc(s.topEmoji[0].w)}` : '',
    ].filter(Boolean).map((f) => `<p>${f}</p>`).join('');
    out.push({ html: `<div class="kicker">Итоги чата</div><div class="big">«${esc(chatName(s))}»</div><div class="num" data-to="${s.total}">0</div><div class="unit">${plural(s.total, 'сообщение', 'сообщения', 'сообщений')} ${periodStr(s)}</div><div class="facts">${facts}</div>` });
    out.push({ bg: C.redDeep, html: `<div class="kicker">Учительская посовещалась</div><div class="big">и выдала ${fmt(s.noms.length)} ${plural(s.noms.length, 'грамоту', 'грамоты', 'грамот')}</div><p class="facts">Листай дальше, чтобы узнать, кто есть кто.</p>` });
    for (const nm of s.noms) {
      const url = URL.createObjectURL(await toBlob(await gramota(nm, s)));
      out.push({ paper: true, html: `<img src="${url}" alt="Грамота: ${esc(nm.who)}, номинация «${esc(nm.title)}». ${esc(nm.reason)}">` });
    }
    out.push({ bg: C.redDeep, html: `<div class="kicker">Это все грамоты</div><div class="big">Доска почёта</div><p class="facts">Скинь её в чат и посмотри, кто обидится первым.</p><button class="btn primary cta" data-board>Открыть доску почёта</button>` });
    return out;
  }

  let cur = 0, timer = null, list = [];
  const DUR = 5000;
  function countUp(el) {
    const to = +el.dataset.to, t0 = performance.now(), d = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000;
    const tick = (t) => { const k = d ? Math.min(1, (t - t0) / d) : 1; el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function go(i) {
    if (i < 0) i = 0;
    if (i >= list.length) return openBoard();
    cur = i;
    [...$('slides').children].forEach((el, k) => el.classList.toggle('on', k === i));
    [...$('bars').children].forEach((el, k) => { el.className = k < i ? 'done' : k === i ? 'now' : ''; });
    $('slides').children[i].querySelectorAll('[data-to]').forEach(countUp);
    clearTimeout(timer);
    if (i < list.length - 1) timer = setTimeout(() => go(cur + 1), DUR);
  }
  async function startStory(s) {
    list = await slides(s);
    $('slides').innerHTML = list.map((x) => `<section class="slide${x.paper ? ' paper-slide' : ''}" style="${x.bg ? `--bg:${x.bg}` : ''}">${x.html}</section>`).join('');
    $('bars').innerHTML = list.map(() => '<i><b></b></i>').join('');
    $('bars').style.setProperty('--dur', DUR + 'ms');
    $('home').hidden = true; $('result').hidden = true; $('story').hidden = false;
    go(0);
  }
  function openBoard() {
    clearTimeout(timer);
    $('story').hidden = true; $('home').hidden = true; $('result').hidden = false;
    window.scrollTo(0, 0);
    $('boardSub').textContent = `Чат «${chatName(S)}», ${fmt(S.total)} ${plural(S.total, 'сообщение', 'сообщения', 'сообщений')} ${periodStr(S)}`;
    $('board').innerHTML = S.noms.map((n, i) => `<li><div><div class="tt">${esc(n.title)}</div><div class="nm">${esc(n.who)}</div><div class="rs">${esc(n.reason)}</div></div><button data-g="${i}" aria-label="Отправить грамоту: ${esc(n.who)}">Грамота</button></li>`).join('');
  }
  $('skip').addEventListener('click', (e) => { e.stopPropagation(); openBoard(); });
  $('replay').addEventListener('click', () => startStory(S));
  let downAt = 0;
  $('slides').addEventListener('pointerdown', () => { downAt = Date.now(); $('story').classList.add('paused'); clearTimeout(timer); });
  $('slides').addEventListener('pointerup', (e) => {
    $('story').classList.remove('paused');
    if (e.target.closest('[data-board]')) return openBoard();
    if (Date.now() - downAt > 400) { if (cur < list.length - 1) timer = setTimeout(() => go(cur + 1), DUR / 2); return; }
    go(e.clientX < innerWidth * 0.3 ? cur - 1 : cur + 1);
  });
  document.addEventListener('keydown', (e) => {
    if ($('story').hidden) return;
    if (e.key === 'ArrowRight' || e.key === ' ') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
    if (e.key === 'Escape') openBoard();
  });

  // ───── загрузка ─────
  function showError(msg) { const e = $('error'); e.textContent = msg; e.hidden = !msg; }
  const titleFromFile = (n) => {
    const t = n.replace(/\.(zip|txt|json)$/i, '').replace(/^(WhatsApp Chat( with| -)?|Чат WhatsApp с|WhatsApp-чат с)\s*/i, '').trim();
    return t && !/^(_chat|result|chat)$/i.test(t) ? t : null;
  };
  async function readFile(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dec = (b) => new TextDecoder().decode(b);
    if (buf[0] === 0x50 && buf[1] === 0x4b) {
      const files = fflate.unzipSync(buf, { filter: (f) => /\.(txt|json)$/i.test(f.name) && !/__MACOSX/.test(f.name) });
      const names = Object.keys(files).sort((a, b) => (/_chat\.txt$/i.test(b) ? 1 : 0) - (/_chat\.txt$/i.test(a) ? 1 : 0) || files[b].length - files[a].length);
      if (!names.length) throw new Error('empty');
      return { name: file.name, text: dec(files[names[0]]) };
    }
    return { name: file.name, text: dec(buf) };
  }
  async function useChat(chat, fileName) {
    if (!chat.title) chat.title = titleFromFile(fileName);
    const s = ChatParse.stats(chat);
    if (s.error) throw new Error(s.error);
    if (!s.noms.length) throw new Error('nonoms');
    S = s; CHAT = chat;
    await startStory(S);
  }
  async function handle(file) {
    showError(''); $('picker').hidden = true;
    const drop = $('drop');
    drop.classList.add('busy'); drop.querySelector('.drop-title').textContent = 'Читаю чат...';
    try {
      const { name, text } = await readFile(file);
      const r = ChatParse.parseAny(name, text);
      if (r.kind === 'tghtml') throw new Error('tghtml');
      if (!r.chats.length) throw new Error(r.kind === 'telegram' ? 'tgempty' : 'unknown');
      if (r.chats.length > 1) {
        $('pickerList').innerHTML = r.chats.slice(0, 30).map((c, i) => `<button data-i="${i}">${esc(c.title || 'Без названия')}<span>${fmt(c.messages.length)} сообщ.</span></button>`).join('');
        $('picker').hidden = false;
        $('pickerList').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; try { await useChat(r.chats[+b.dataset.i], name); } catch (err) { report(err); } };
        return;
      }
      await useChat(r.chats[0], name);
    } catch (e) { report(e); }
    finally { drop.classList.remove('busy'); drop.querySelector('.drop-title').textContent = 'Загрузить чат'; $('file').value = ''; }
  }
  function report(e) {
    const m = e.message;
    showError(
      m === 'tghtml' ? 'Это экспорт Telegram в формате HTML. Экспортируй заново и внизу выбери формат JSON.' :
      m === 'tgempty' ? 'В этом файле Telegram нет сообщений. Экспортируй историю конкретного чата в формате JSON.' :
      m === 'few' ? 'В чате слишком мало сообщений. Нужно хотя бы 30, лучше несколько сотен.' :
      m === 'nonoms' ? 'В чате мало активных участников, грамоты выдавать некому. Попробуй чат, где пишут хотя бы двое.' :
      m === 'empty' ? 'В архиве нет файла с перепиской. Экспортируй чат заново, выбрав «Без медиафайлов».' :
      'Не получилось прочитать чат. Загрузи txt или zip из «Экспорт чата» в WhatsApp или result.json из Telegram Desktop.'
    );
  }
  $('file').addEventListener('change', (e) => e.target.files[0] && handle(e.target.files[0]));
  const drop = $('drop');
  ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); e.dataTransfer.files[0] && handle(e.dataTransfer.files[0]); });
  $('again').addEventListener('click', () => { $('result').hidden = true; $('home').hidden = false; S = null; CHAT = null; });

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.tab));
  }));

  // ───── поделиться ─────
  function download(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function shareFile(b, name, text) {
    const f = new File([b], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text }); } catch (_) {} }
    else download(b, name);
  }
  $('share').addEventListener('click', async () => shareFile(await toBlob(await boardPNG(S)), 'doska-pochyota.png', `Доска почёта нашего чата 🏆 Раздай грамоты своему: ${SITE}`));
  $('save').addEventListener('click', async () => download(await toBlob(await boardPNG(S)), 'doska-pochyota.png'));
  $('board').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const nm = S.noms[+b.dataset.g];
    shareFile(await toBlob(await gramota(nm, S)), 'gramota.png', `${nm.who}, тебе грамота «${nm.title}» 🏆 ${SITE}`);
  });

  window.__gram = { state: () => S, gramota, boardPNG, toBlob, handle, go, startStory: async (s) => { S = s; await startStory(s); }, openBoard: (s) => { S = s; openBoard(); } };
})();
