'use strict';
const KEY = 'progeigo-tango-v1';
const SITE = 'https://progeigo.org/learning/essential-words-600-plus/';
const LEVELS = ['ベーシック', 'アドバンスト'];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const CARDS = WORDS.map(([w, lv, pos, mean, exp, en, ja]) => ({ w, lv, pos, mean, exp, en, ja }));
const BY = new Map(CARDS.map(c => [c.w, c]));
const app = $('#app');

/* ---------- 保存 ---------- */
// marks: { 単語: 'k'(覚えた) | 'u'(覚えてない) }  記録のない単語は「まだ」
// 「constructor」のような単語が JavaScript の内部名とぶつからないよう、プロトタイプなしにする
const fresh = () => ({ marks: Object.create(null), set: { lv: 'all', size: '20', order: 'random' }, run: null });
function clean(d) {
  const s = fresh();
  if (!d || typeof d !== 'object') return s;
  for (const [w, m] of Object.entries(d.marks || {})) if (BY.has(w) && (m === 'k' || m === 'u')) s.marks[w] = m;
  const t = d.set || {};
  if (['all', '0', '1'].includes(t.lv)) s.set.lv = t.lv;
  if (['20', '50', 'all'].includes(t.size)) s.set.size = t.size;
  if (['random', 'abc'].includes(t.order)) s.set.order = t.order;
  const r = d.run;
  if (r && Array.isArray(r.q) && r.q.length && r.q.every(w => BY.has(w)) && Array.isArray(r.log)
      && r.log.length <= r.q.length && r.log.every(l => l && 'ku'.includes(l.to))) {
    s.run = { q: r.q, log: r.log, review: !!r.review };
  }
  return s;
}
let S;
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = fresh(); }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('記録を保存できませんでした。プライベートブラウズを解除してください'); }
}

let toastTimer;
function toast(t) {
  const el = $('#toast');
  el.textContent = t; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2800);
}

/* ---------- 単語の選び出し ---------- */
const unknown = () => CARDS.filter(c => S.marks[c.w] === 'u');
const inLevel = () => CARDS.filter(c => S.set.lv === 'all' || c.lv === +S.set.lv);
function newPool() {
  const all = inLevel(), rest = all.filter(c => !S.marks[c.w]);
  return rest.length ? { list: rest, again: false } : { list: all, again: true };
}
const take = n => S.set.size === 'all' ? n : Math.min(n, +S.set.size);
function start(list, review, limit = true) {
  const q = list.map(c => c.w);
  if (S.set.order === 'random') {
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  } else q.sort((a, b) => a.localeCompare(b, 'en'));
  S.run = { q: limit ? q.slice(0, take(q.length)) : q, log: [], review };
  save();
  go('study');
}

/* ---------- 発音 ---------- */
const canSpeak = 'speechSynthesis' in window;
function speak(t) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'en-US'; u.rate = .9;
  const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-') === 'en-US');
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ---------- 画面の切り替え（端末の「戻る」でも動く） ---------- */
function go(name) {
  if (location.hash.slice(1) === name) render(); else location.hash = name;
}
function render() {
  if (canSpeak) speechSynthesis.cancel();
  const name = location.hash.slice(1);
  if (name === 'study' && S.run) (S.run.log.length < S.run.q.length ? study : done)();
  else if (name === 'list') list();
  else home();
  scrollTo(0, 0);
}
addEventListener('hashchange', render);

const seg = (name, label, opts, val) => `<fieldset><legend>${label}</legend><div class="seg">${
  opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === val ? ' checked' : ''}><span>${t}</span></label>`).join('')
}</div></fieldset>`;

/* ---------- ホーム ---------- */
function home() {
  const k = CARDS.filter(c => S.marks[c.w] === 'k').length, u = unknown().length, n = CARDS.length;
  const run = S.run && S.run.log.length < S.run.q.length ? S.run : null;
  app.innerHTML = `<div class="home">
    <header>
      <h1>プログラミング英単語帳</h1>
      <div class="meter" aria-hidden="true"><i class="k" style="width:${k / n * 100}%"></i><i class="u" style="width:${u / n * 100}%"></i></div>
      <p class="legend"><span class="k">覚えた ${k}語</span><span class="u">覚えてない ${u}語</span><span>まだ ${n - k - u}語</span></p>
    </header>
    ${run ? `<button class="btn main" id="resume">続きから（${run.log.length + 1}／${run.q.length}語目）</button>` : ''}
    <section class="notebook">
      <h2>覚えてない単語帳</h2>
      ${u ? `<p>${u}語あります。「覚えた」を選ぶと、ここから外れます。</p>
        <div class="pair"><button class="btn main" id="review">${take(u)}語を復習</button><button class="btn" id="see">一覧で見る</button></div>`
      : '<p style="margin:0">まだ空です。学習中に「覚えてない」を選んだ単語がここにたまります。</p>'}
    </section>
    <section>
      <h2>学習する</h2>
      <div class="stack">
        ${seg('lv', 'レベル', [['all', '両方'], ['0', LEVELS[0]], ['1', LEVELS[1]]], S.set.lv)}
        ${seg('size', '1回の語数', [['20', '20語'], ['50', '50語'], ['all', '全部']], S.set.size)}
        ${seg('order', '出題順', [['random', 'ランダム'], ['abc', 'アルファベット順']], S.set.order)}
        <button class="btn${run ? '' : ' main'}" id="start"></button>
        <p class="note" id="hint"></p>
      </div>
    </section>
    <section>
      <h2>単語と記録</h2>
      <div class="stack">
        <button class="btn" id="all">単語一覧を見る</button>
        <div class="pair"><button class="btn" id="out">記録を書き出す</button><button class="btn" id="in">記録を読み込む</button></div>
        <p class="note">記録はこの端末のブラウザーの中だけに保存されます。機種変更の前に書き出してください。</p>
        <button class="plain" id="reset" style="justify-self:start;margin-left:-8px">記録をすべて消す</button>
      </div>
    </section>
    <p class="credit">単語・品詞・意味は<a href="${SITE}" target="_blank" rel="noopener">プログラミング必須英単語600+</a>（© 2021 グローバリゼーションデザイン研究所）を<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ja" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>に基づき利用し、カード形式に改変しています。解説と例文は、元サイトのものではなくAIが作成したものです。単語データ全体を同じライセンスで提供します。</p>
  </div>`;

  const label = () => {
    const p = newPool();
    $('#start').textContent = p.again ? `もう一度${take(p.list.length)}語を学習` : `${take(p.list.length)}語を学習`;
    $('#hint').textContent = p.again ? 'このレベルはすべて振り分け済みです。全部の単語から出題します。' : `まだ振り分けていない${p.list.length}語から出題します。`;
    if ($('#review')) $('#review').textContent = `${take(unknown().length)}語を復習`;
  };
  label();
  $$('.seg input').forEach(i => i.onchange = () => { S.set[i.name] = i.value; save(); label(); });
  $('#start').onclick = () => start(newPool().list, false);
  if (run) $('#resume').onclick = () => go('study');
  if (u) { $('#review').onclick = () => start(unknown(), true); $('#see').onclick = () => { L.f = 'u'; L.q = ''; go('list'); }; }
  $('#all').onclick = () => { L.f = 'all'; L.q = ''; go('list'); };
  $('#out').onclick = exportData;
  $('#in').onclick = () => $('#file').click();
  $('#reset').onclick = () => {
    if (!confirm('覚えた・覚えてないの記録をすべて消します。元に戻せません。')) return;
    S = { ...fresh(), set: S.set }; save(); home(); toast('記録を消しました');
  };
}

/* ---------- 学習 ---------- */
const answer = c => `<p class="mean">${esc(c.mean)}</p><p class="pos">${esc(c.pos)}（${LEVELS[c.lv]}）</p>
  <p class="exp">${esc(c.exp)}</p>
  <div class="ex"><p class="en" lang="en">${esc(c.en)}</p><p class="ja">${esc(c.ja)}</p></div>
  <p class="links">${canSpeak ? '<button class="plain" data-say>例文を聞く</button>' : ''}<a href="${SITE}${encodeURIComponent(c.w.replace(/ /g, '-'))}" target="_blank" rel="noopener">元サイトで見る</a></p>`;

function study() {
  const r = S.run, i = r.log.length, c = BY.get(r.q[i]);
  app.innerHTML = `<div class="study">
    <div class="bar"><button class="plain" id="quit">中断</button><span class="n">${i + 1}／${r.q.length}</span><button class="plain" id="undo"${i ? '' : ' disabled'}>1つ戻る</button></div>
    <article class="card">
      <div class="front"><h1 class="word" lang="en" style="--len:${Math.max(c.w.length, 5)}">${esc(c.w)}</h1>${canSpeak ? '<button class="plain" id="say">発音を聞く</button>' : ''}</div>
      <div class="back"><div class="answer" tabindex="-1"></div><button class="sheet">タップして意味を見る</button></div>
    </article>
    <div class="judge"><button class="btn no" id="no">覚えてない</button><button class="btn yes" id="yes">覚えた</button></div>
  </div>`;
  $('#quit').onclick = () => go('');
  $('#undo').onclick = undo;
  if (canSpeak) $('#say').onclick = e => { e.stopPropagation(); speak(c.w); };
  $('.front').onclick = reveal;
  $('.sheet').onclick = reveal;
  $('#no').onclick = () => judge('u');
  $('#yes').onclick = () => judge('k');
}
function reveal() {
  const s = $('.sheet');
  if (!s || s.classList.contains('off')) return;
  const c = BY.get(S.run.q[S.run.log.length]), a = $('.answer');
  a.innerHTML = answer(c);           // 答えはめくるまでページに入れない
  bindSay(a, c);
  s.classList.add('off'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
  a.focus({ preventScroll: true });
}
function bindSay(root, c) { const b = $('[data-say]', root); if (b) b.onclick = () => speak(c.en); }
function judge(to) {
  const r = S.run, w = r.q[r.log.length];
  r.log.push({ from: S.marks[w] || null, to });
  S.marks[w] = to;
  save(); render();
}
function undo() {
  const r = S.run;
  if (!r || !r.log.length) return;
  const { from } = r.log.pop(), w = r.q[r.log.length];
  if (from === 'k' || from === 'u') S.marks[w] = from; else delete S.marks[w];
  save(); render();
}

function done() {
  const r = S.run, miss = r.q.filter((_, i) => r.log[i].to === 'u').map(w => BY.get(w));
  const left = r.review ? unknown() : newPool().list, again = !r.review && newPool().again;
  const next = left.length && !again;
  app.innerHTML = `<div class="home">
    <header><h1>${r.q.length}語おわりました</h1><p>覚えた ${r.q.length - miss.length}語、覚えてない ${miss.length}語</p></header>
    <div class="stack">
      ${miss.length ? `<button class="btn main" id="retry">覚えてない${miss.length}語をもう一度</button>` : ''}
      ${next ? `<button class="btn${miss.length ? '' : ' main'}" id="next">${r.review ? `覚えてない単語帳から${take(left.length)}語を復習` : `次の${take(left.length)}語を学習`}</button>` : ''}
      <button class="btn" id="top">ホームに戻る</button>
      <button class="plain" id="undo" style="justify-self:start;margin-left:-8px">1つ戻る</button>
    </div>
    ${miss.length ? `<section><h2>覚えてない単語</h2><ul class="missed">${miss.map(c => `<li><b lang="en">${esc(c.w)}</b><span>${esc(c.mean)}</span></li>`).join('')}</ul></section>` : ''}
  </div>`;
  if (miss.length) $('#retry').onclick = () => start(miss, true, false);
  if (next) $('#next').onclick = () => start(left, r.review);
  $('#top').onclick = () => go('');
  $('#undo').onclick = undo;
}

addEventListener('keydown', e => {
  if (!$('.study') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'ArrowLeft') judge('u');
  else if (e.key === 'ArrowRight') judge('k');
  else if (e.key === 'Backspace') undo();
  else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); reveal(); }
});

/* ---------- 一覧 ---------- */
const L = { f: 'all', q: '' };
function list() {
  app.innerHTML = `<div class="list">
    <div class="bar"><button class="plain" id="back">戻る</button><h1>単語一覧</h1><span></span></div>
    <div class="tools">
      <input type="search" id="q" placeholder="英語か日本語で探す" aria-label="単語を探す" autocapitalize="off" autocomplete="off" value="${esc(L.q)}">
      ${seg('f', '表示する単語', [['all', 'すべて'], ['u', '覚えてない'], ['k', '覚えた'], ['n', 'まだ']], L.f)}
    </div>
    <p class="note" id="cnt"></p><div class="rows"></div></div>`;
  $('#back').onclick = () => go('');
  $('#q').oninput = e => { L.q = e.target.value; rows(); };
  $$('.tools .seg input').forEach(i => i.onchange = () => { L.f = i.value; rows(); });
  rows();
}
function rows() {
  const q = L.q.trim().toLowerCase();
  const hit = CARDS.filter(c => (L.f === 'all' || (S.marks[c.w] || 'n') === L.f) && (!q || c.w.toLowerCase().includes(q) || c.mean.toLowerCase().includes(q)))
    .sort((a, b) => a.w.localeCompare(b.w, 'en'));
  $('#cnt').textContent = `${hit.length}語`;
  const box = $('.rows');
  box.innerHTML = hit.map(c => `<details data-w="${esc(c.w)}"><summary><i class="dot ${S.marks[c.w] || ''}"></i><span><b lang="en">${esc(c.w)}</b><span class="m">${esc(c.mean)}</span></span></summary></details>`).join('')
    || '<p class="empty">当てはまる単語はありません。</p>';
  $$('details', box).forEach(d => d.ontoggle = () => {
    if (!d.open || $('.body', d)) return;
    const c = BY.get(d.dataset.w), b = document.createElement('div');
    b.className = 'body';
    b.innerHTML = answer(c) + seg('m-' + c.w.replace(/\W/g, '-'), '振り分け', [['u', '覚えてない'], ['k', '覚えた'], ['n', 'まだ']], S.marks[c.w] || 'n');
    d.append(b);
    bindSay(b, c);
    $$('.seg input', b).forEach(i => i.onchange = () => {
      if (i.value === 'n') delete S.marks[c.w]; else S.marks[c.w] = i.value;
      save();
      $('.dot', d).className = 'dot ' + (S.marks[c.w] || '');
    });
  });
}

/* ---------- 書き出し・読み込み ---------- */
async function exportData() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const name = `tango-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
  const file = new File([JSON.stringify({ app: KEY, marks: S.marks, set: S.set }, null, 1)], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast('記録を書き出しました');
}
$('#file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let d;
  try { d = JSON.parse(await f.text()); } catch { /* 下で知らせる */ }
  if (!d || d.app !== KEY) return toast('この単語帳から書き出したファイルを選んでください');
  const s = clean(d);
  if (!confirm(`${Object.keys(s.marks).length}語分の記録を読み込みます。この端末の今の記録は置きかわります。`)) return;
  S = s; save(); render(); toast('記録を読み込みました');
};

/* ---------- 起動 ---------- */
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
