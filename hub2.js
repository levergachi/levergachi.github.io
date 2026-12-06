/* ===== 레버가치 허브 v2: 히어로 · 브랜드 링크 · 오늘 요약 · 큰 버튼 2개 · 모바일 하단 탭 ===== */
(function () {
  if (window.__hub2) return; window.__hub2 = 1;
  try { if (!document.getElementById('h2Font')) { const l = document.createElement('link'); l.id = 'h2Font'; l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/@fontsource/jua@5/index.css'; document.head.appendChild(l); } } catch (e) {}
  const L = { yt: 'https://www.youtube.com/@lega_value', ig: 'https://www.instagram.com/lega_value/', bl: 'https://blog.naver.com/leverage_expert', kk: 'https://open.kakao.com/o/gq92qKDi', tg: 'https://t.me/lever_stock_bot?start=web' };
  const ANT = 'https://levergachi.github.io/min/room3d.html';
  const ev = n => { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: 'event/hub2-' + n, title: n, event: true }); } catch (e) {} };
  function openAnt() { ev('ant'); const b = document.getElementById('wbOpen'); if (b) b.click(); else location.href = ANT; }
  function tab(t) { const b = document.querySelector(`nav[role=tablist] button[data-t="${t}"]`); if (b) { b.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
  function build() {
    const H = document.querySelector('header'); if (!H || document.querySelector('.hx')) return;
    const X = document.createElement('div'); X.className = 'hx';
    X.innerHTML = `<div class="hxTop"><span class="hxAv">🐜</span><div><div class="t">레버가치 허브</div><small>저점매수 신호 · 오늘의 시장 · 개미시티 — 레버가치전문가가 직접 만들고 운영해요</small></div></div>
<div class="hxLk"><a class="yt" href="${L.yt}" target="_blank" rel="noopener" data-e="yt">▶ 유튜브</a><a class="ig" href="${L.ig}" target="_blank" rel="noopener" data-e="ig">📷 인스타</a><a class="tg" href="${L.tg}" target="_blank" rel="noopener" data-e="tg">✈️ 텔레그램 봇</a><a class="bl" href="${L.bl}" target="_blank" rel="noopener" data-e="bl">📝 블로그</a><a class="kk" href="${L.kk}" target="_blank" rel="noopener" data-e="kk">💬 오픈채팅</a></div>
<div class="hxSum" id="hxSum"><span>📊 오늘의 시장 불러오는 중…</span></div>
<div class="hxCta"><a class="hxC tg" href="${L.tg}" target="_blank" rel="noopener" data-e="tg-cta"><span class="e">✈️</span><span class="t">매일 아침 7시, 신호 받기</span><p>싸졌고 · 튼튼하고 · 다시 오르는 종목만 텔레그램으로 알려 드려요. 무료예요.</p><span class="go">텔레그램에서 시작 ›</span></a>
<button type="button" class="hxC ant" id="hxAnt"><span class="e">🎮</span><span class="t">개미시티 놀러 가기</span><p>주식 개미들이 사는 귀여운 3D 도시. 사냥하고 강화하고, 오늘의 예측도 맞혀 봐요.</p><span class="go">바로 입장 ›</span></button></div>`;
    H.insertBefore(X, H.firstChild);
    X.querySelectorAll('a[data-e]').forEach(a => a.addEventListener('click', () => ev(a.dataset.e)));
    X.querySelector('#hxAnt').onclick = openAnt;
    fetch('data.json?' + Math.floor(Date.now() / 6e5)).then(r => r.json()).then(d => {
      const m = d.market || {}, fg = +m.fg, s = (d.signals || []).length, n = (d.near || []).length, c = fg < 25 ? '#3d7bff' : fg < 45 ? '#4aa3ff' : fg < 55 ? '#e09a00' : fg < 75 ? '#ff7a3d' : '#ff3d5a';
      const S = document.getElementById('hxSum'); if (!S) return;
      S.innerHTML = (isFinite(fg) ? `<span>😱 공포·탐욕 <b style="color:${c}">${fg.toFixed(0)}</b> ${m.label || ''}</span>` : '') + `<span>🚦 신호 켜진 종목 <b>${s}</b>개</span><span>🟡 문턱 <b>${n}</b>개</span>` + (d.n_stocks ? `<span>🔎 오늘 <b>${d.n_stocks}</b>종목 점검</span>` : '');
      S.querySelectorAll('span').forEach((x, i) => { x.style.cursor = 'pointer'; x.onclick = () => tab('today'); });
    }).catch(() => { const S = document.getElementById('hxSum'); if (S) S.remove(); });
    // 모바일 하단 탭
    const N = document.createElement('div'); N.className = 'hxNav'; N.setAttribute('role', 'navigation'); N.setAttribute('aria-label', '빠른 메뉴');
    N.innerHTML = `<button type="button" data-t="today"><i>☀️</i>오늘</button><button type="button" data-t="find"><i>🔎</i>종목 찾기</button><button type="button" data-t="my"><i>⭐</i>내 종목</button><button type="button" data-t="play"><i>🎲</i>놀이터</button><button type="button" class="ant" data-t="ant"><i>🐜</i>개미시티</button>`;
    document.body.appendChild(N);
    const sync = () => { const cur = document.querySelector('nav[role=tablist] button[aria-selected=true]'); N.querySelectorAll('button[data-t]').forEach(b => b.classList.toggle('on', !!cur && b.dataset.t === cur.dataset.t)); };
    N.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.t === 'ant') { openAnt(); return; } tab(b.dataset.t); setTimeout(sync, 50); });
    document.querySelectorAll('nav[role=tablist] button').forEach(b => b.addEventListener('click', () => setTimeout(sync, 50)));
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
