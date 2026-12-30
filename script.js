/* 全ページ共通：メニュー、部分の境目、3Dの読み込み */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);

/* スマホのメニュー */
const nav = document.querySelector('nav'), menu = nav.querySelector('.menu');
const toggle = on => { nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); menu.textContent = on ? '閉じる' : 'メニュー'; };
menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
addEventListener('click', e => { if (!nav.contains(e.target)) toggle(false); });

/* 部分の境目の弧（スクロールでゆるやかに動く）と、上のロゴの色 */
const edges = [...document.querySelectorAll('.edge')], first = document.querySelector('main > section');
function onScroll() {
  const vh = innerHeight;
  for (const e of edges) {
    const r = e.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    const w = r.width, h = r.height, p = calm ? .15 : Math.min(1, Math.max(0, (vh - r.top) / vh)), c = h * (1 - .92 * p);
    e.firstElementChild.setAttribute('fill', e.dataset.color);
    e.firstElementChild.setAttribute('d', 'flip' in e.dataset ? `M0 ${h}V${c}Q${w / 2} ${h * 2 - c} ${w} ${c}V${h}Z` : `M0 0H${w}Q${w / 2} ${2 * h * p} 0 0Z`);
  }
  document.querySelector('header').classList.toggle('dark', scrollY > first.offsetHeight - 90);
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('load', onScroll); onScroll();

/* トップの商品選び。3Dが使えないときは写真を切り替える */
const picks = $('stage-canvas') ? [...$('picker').children] : [];
function show(i) {
  const p = picks[i];
  $('name').textContent = p.textContent.trim(); $('text').textContent = p.dataset.text; $('more').href = p.href; $('stage-fallback').src = p.querySelector('img').src;
}
let choose = show;
picks.forEach((p, i) => p.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); picks.forEach(q => q.removeAttribute('aria-current')); p.setAttribute('aria-current', 'true'); choose(i);
}));
picks[0]?.setAttribute('aria-current', 'true');

/* 3D。読み込めない、または使えない端末では写真を出す */
if (document.querySelector('canvas')) {
  try {
    const view = await import('./js/can3d.js');
    if ($('hero-canvas')) view.mountHero($('hero-canvas'));
    if ($('can-canvas')) view.mountCan($('can-canvas'), $('can-canvas').dataset.id);
    if (picks.length) choose = view.mountStage($('stage-canvas'), picks.map(p => ({ id: p.dataset.id, name: p.textContent.trim() })), show);
    view.run();
  } catch (e) { choose = show; document.body.classList.add('no3d'); console.warn('3D表示なし', e); }
}
