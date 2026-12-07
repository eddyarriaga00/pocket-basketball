/* PocketBasketball: Season mode. Exposes PB.Season.
   One team, the whole team under your thumbs (you are whoever has the ball, or the man guarding it), through a
   season of 10, 20, 41 or 82 games, the standings, team leaders, and an eight-team playoff (the top four in each
   conference) in series (best of one, three, five or seven by the season's length) to a champion and a Finals MVP. Saved on the device under its own key, apart from careers. */
(() => {
  'use strict';
  const PB = window.PB;
  const $ = s => document.querySelector(s);
  const KEY = 'pbb.season.v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Z)); } catch (e) { /* fine */ } };
  const badge = t => `<i class="tb" style="background:${t.c1};color:${PB.ink(t.c1, t.c2)}">${esc(t.ab || t.id)}</i>`;
  let Z = null;
  const show = html => { const s = $('#screen'); s.classList.remove('over3d'); s.innerHTML = html; s.hidden = false; s.scrollTop = 0; };
  const S = () => PB.settings || { qlen: 3, level: 'Pro', season: 20 };
  const strength = id => PB.teamOvr(Z.rosters[id]);
  const winP = (a, b, home) => 1 / (1 + Math.exp(-(strength(a) - strength(b) + (home ? 2 : -2)) / 4));
  /* two-way contracts: up to two young men at the end of your bench play in the G League instead, where they get
     games and grow (about five points over a season, whatever its length), and are called up when you want them */
  const twoIds = () => new Set((Z.two || []).filter(id => Z.rosters[Z.team].some(p => p.id === id)));
  const active = id => id === Z.team ? Z.rosters[id].filter(p => !twoIds().has(p.id)) : Z.rosters[id];
  const twoOk = p => p.age <= 24 && Z.rosters[Z.team].slice().sort((a, b) => b.ovr - a.ovr).indexOf(p) >= 10;
  const best5 = id => PB.POS.map(pos => active(id).filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr)[0]);
  /* your starting five is yours to set (Z.line: five ids, point guard to center); everyone else starts their best at each spot */
  const five = id => { if (id === Z.team && Z.line) { const f = Z.line.map(pid => active(id).find(p => p.id === pid)); if (f.every(Boolean) && new Set(Z.line).size === 5) return f; } return best5(id); };
  const rank = conf => PB.TEAMS.filter(t => !conf || t.conf === conf).map(t => t.id)
    .sort((a, b) => (Z.st[b].w - Z.st[b].l) - (Z.st[a].w - Z.st[a].l) || strength(b) - strength(a));

  function start() {
    Z = load();
    if (Z && Z.rosters) for (const id of Object.keys(Z.rosters)) { const ro = Z.rosters[id]; if (Array.isArray(ro) && ro.length && ro.length < 15) { const top = ro.map(p => +p.ovr || 60).sort((a, b) => b - a); PB.fillRoster(ro, top[Math.min(2, top.length - 1)], Z.rosters); } }   // rosters of ten from before: fifteen now
    if (Z && Z.team) { hub(); return; }
    pick();
  }
  function pick() {
    show(`<div class="page"><button class="back" id="bk">‹ Back</button><h2>Season</h2>
      <p class="mute">Pick a team. You control the whole team: whoever has the ball, and on defense the man guarding it (Switch moves you to the defender nearest the ball).</p>
      ${PB.teamGrid()}</div>`);
    $('#bk').onclick = () => PB.Career.title();
    document.querySelectorAll('.trow').forEach(b => b.onclick = () => begin(b.dataset.id));
  }
  /* the next season: everyone a year older (the young grow, the old slow), the oldest retire for rookies, a fresh
     schedule; your titles stay */
  function nextSeason() {
    if (Z.champ === Z.team) (Z.titles = Z.titles || []).push(Z.year || 1);
    Z.year = (Z.year || 1) + 1;
    for (const id in Z.rosters) {
      const ro = Z.rosters[id];
      for (let i = 0; i < ro.length; i++) {
        const p = ro[i];
        const d = p.age < 24 ? 2 : p.age < 29 ? 0.5 : p.age < 32 ? -1 : -3;
        p.age++; for (const k in p.r) p.r[k] = PB.clamp(Math.round(p.r[k] + d + PB.gauss()), 25, 99); p.ovr = PB.ovr(p.r, p.pos);
        if (p.age >= 36 || (p.age >= 33 && PB.rand() < 0.35)) { const r = PB.makePlayer(p.pos, Math.round(PB.rr(62, 75)), PB.ri(19, 22)); r.num = p.num; ro[i] = r; PB.freshName(r, ro, Z.rosters); }
      }
    }
    Z.two = [...twoIds()].filter(id => { const p = Z.rosters[Z.team].find(x => x.id === id); return p && p.age <= 24; });
    for (const p of Z.rosters[Z.team]) p.gl = 0;
    const n = Z.games.length, others = PB.TEAMS.map(t => t.id).filter(id => id !== Z.team), sched = [];
    while (sched.length < n) for (const o of others.slice().sort(() => PB.rand() - 0.5)) if (sched.length < n) sched.push(o);
    for (const t of PB.TEAMS) Z.st[t.id] = { w: 0, l: 0 };
    Z.games = sched.map((o, i) => ({ opp: o, home: i % 2 === 0, done: false })); Z.gi = 0; Z.lead = {}; Z.po = null; Z.champ = null; Z.cf = 0; Z.mvp = null;
    save(); hub();
  }
  function begin(team) {
    const rosters = {}, st = {};
    { const taken = new Set(); for (const t of PB.TEAMS) { rosters[t.id] = PB.makeRoster(Math.round(PB.rr(70, 82)), taken); st[t.id] = { w: 0, l: 0 }; } }
    const n = S().season || 20, others = PB.TEAMS.map(t => t.id).filter(id => id !== team), sched = [];
    while (sched.length < n) for (const o of others.slice().sort(() => PB.rand() - 0.5)) if (sched.length < n) sched.push(o);
    Z = { team, rosters, st, games: sched.map((o, i) => ({ opp: o, home: i % 2 === 0, done: false })), gi: 0, lead: {}, po: null, champ: null };
    save(); hub();
  }
  /* one day of the league: every other team plays someone */
  function leagueDay(skip) {
    const ids = PB.TEAMS.map(t => t.id).filter(id => !skip.includes(id)).sort(() => PB.rand() - 0.5);
    for (let i = 0; i + 1 < ids.length; i += 2) { const w = PB.rand() < winP(ids[i], ids[i + 1], true) ? ids[i] : ids[i + 1]; Z.st[w].w++; Z.st[w === ids[i] ? ids[i + 1] : ids[i]].l++; }
  }
  function nextGame() {
    if (!Z.po) { const g = Z.games[Z.gi]; return g && { opp: g.opp, home: g.home, label: `Game ${Z.gi + 1} of ${Z.games.length} · ${g.home ? 'Home' : 'Away'}`, g }; }
    const m = Z.po.round.find(x => !x.w && (x.a === Z.team || x.b === Z.team));
    if (!m) return null;
    const gn = (m.wa || 0) + (m.wb || 0) + 1, top = m.a === Z.team, home = [1, 2, 5, 7].includes(gn) ? top : !top;
    const mine = top ? m.wa || 0 : m.wb || 0, theirs = top ? m.wb || 0 : m.wa || 0;
    return { opp: top ? m.b : m.a, home, label: `Playoffs · ${['Quarterfinal', 'Semifinal', 'Final'][Z.po.r]}${m.bo > 1 ? ` · Game ${gn} (${mine}-${theirs})` : ''}`, m };
  }
  function hub() {
    if (PB.audio) PB.audio.music(true);
    const t = PB.team(Z.team), st = Z.st[Z.team], nx = nextGame();
    const conf = c => rank(c).map((id, i) => `<tr class="${id === Z.team ? 'me' : ''} ${i === 4 ? 'cut' : ''}"><td>${i + 1}</td><td>${badge(PB.team(id))} ${esc(PB.team(id).name)}</td><td>${Z.st[id].w}</td><td>${Z.st[id].l}</td></tr>`).join('');
    const mine = new Set(Z.rosters[Z.team].map(p => p.id)), L = Object.entries(Z.lead).filter(([id, x]) => x.gp && mine.has(id)).map(([, x]) => x).map(x => ({ ...x, ppg: x.pts / x.gp, rpg: (x.reb || 0) / x.gp, apg: (x.ast || 0) / x.gp })).sort((a, b) => b.ppg - a.ppg).slice(0, 5);
    let card;
    if (Z.champ && Z.champ === Z.team && !Z.cf && PB.confetti) { Z.cf = 1; PB.confetti([PB.team(Z.team).c1, PB.team(Z.team).c2], 7); }
    if (Z.champ) card = `<div class="next"><p class="kick">Champions</p><h3>The ${esc(PB.team(Z.champ).city)} ${esc(PB.team(Z.champ).name)}</h3><p>${Z.champ === Z.team ? 'You did it. A title.' : 'Not this year.'}</p><button class="big" id="next">Next season<small>same team, a year older, a new rookie class</small></button><button class="ghost" id="again">Start over with a new team</button></div>`;
    else if (nx) { const o = PB.team(nx.opp); card = `<div class="next"><p class="kick">${nx.label}</p><div class="vs"><div>${badge(t)}<b>${esc(t.name)}</b><span>${st.w}-${st.l} · ${strength(Z.team)}</span></div><em>vs</em><div>${badge(o)}<b>${esc(o.name)}</b><span>${Z.st[o.id].w}-${Z.st[o.id].l} · ${strength(o.id)}</span></div></div>
      ${midMine(nx) ? `<button class="big" id="play">Resume game<small>${esc(saved().names[0])} ${saved().score[0]} – ${saved().score[1]} ${esc(saved().names[1])} · Q${Math.min(saved().q, 4)}${saved().q > 4 ? ' OT' : ''}</small></button>` : '<button class="big" id="play">Play game</button>'}<button class="ghost" id="sim">Sim game</button></div>`; }
    else card = `<div class="next"><p class="kick">Playoffs</p><p>${Z.po ? 'You are out. The playoffs go on.' : 'The regular season is over.'}</p><button class="big" id="po">${Z.po ? 'Sim the rest' : 'To the playoffs'}</button></div>`;
    show(`<div class="hub" style="--c1:${t.c1};--c2:${t.c2}"><div class="hubtop"><div class="me">${badge(t)}<div><b>${esc(t.city)} ${esc(t.name)}</b><span>Season ${Z.year || 1} · ${st.w}-${st.l}${(Z.titles || []).length ? ` · ${Z.titles.length} title${Z.titles.length > 1 ? 's' : ''}` : ''}</span></div></div><button class="ic" id="menu" aria-label="Menu">⌂</button></div>
      ${card}
      ${Z.po ? `<div class="card bracket"><h3>Playoffs</h3>${Z.po.round.map(m => `<div class="sr ${m.a === Z.team || m.b === Z.team ? 'me' : ''}">${badge(PB.team(m.a))}<b>${m.bo > 1 ? m.wa || 0 : m.w ? (m.w === m.a ? 'W' : 'L') : ''}</b><em>–</em><b>${m.bo > 1 ? m.wb || 0 : m.w ? (m.w === m.b ? 'W' : 'L') : ''}</b>${badge(PB.team(m.b))}<span>${m.w ? esc(PB.team(m.w).name) : ''}</span></div>`).join('')}</div>` : ''}
      ${tradeOpen() ? `<button class="ghost" id="trades">Trades<small>${tradeNote()}</small></button>` : ''}
      ${rosterCard()}
      ${twoCard()}
      ${L.length ? `<div class="card"><h3>Your leaders <small>a game</small></h3><table class="std"><tr><th></th><th>PTS</th><th>REB</th><th>AST</th></tr>${L.map(x => `<tr><td>${esc(x.name)}</td><td>${x.ppg.toFixed(1)}</td><td>${x.rpg.toFixed(1)}</td><td>${x.apg.toFixed(1)}</td></tr>`).join('')}</table></div>` : ''}
      ${Z.mvp ? `<div class="card earn"><b>${esc(Z.mvp.title)}</b><span>${esc(Z.mvp.name)} · ${Z.mvp.line}</span></div>` : ''}
      ${['East', 'West'].map(c => `<div class="card"><h3>${c}</h3><table class="std"><tr><th></th><th>Team</th><th>W</th><th>L</th></tr>${conf(c)}</table></div>`).join('')}
      <button class="ghost sm" id="quit">Start over with another team</button></div>`);
    $('#menu').onclick = () => PB.Career.title();
    /* the lineup: tap one player, then another, and they trade places */
    let pick1 = null;
    document.querySelectorAll('#screen .ros[data-pid]').forEach(el => el.onclick = () => {
      const id = el.dataset.pid;
      if (!pick1) { pick1 = id; el.classList.add('sel'); return; }
      if (pick1 !== id) { const line = five(Z.team).map(p => p.id), i = line.indexOf(pick1), j = line.indexOf(id);
        if (i >= 0 && j >= 0) { line[i] = id; line[j] = pick1; } else if (i >= 0) line[i] = id; else if (j >= 0) line[j] = pick1;
        if (i >= 0 || j >= 0) { Z.line = line; save(); } }
      const y = $('#screen').scrollTop; hub(); $('#screen').scrollTop = y; });
    heads();
    if ($('#trades')) $('#trades').onclick = () => trades();
    document.querySelectorAll('#screen [data-two]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.two, l = [...twoIds()];
      if (l.includes(id)) Z.two = l.filter(x => x !== id); else if (l.length < 2) { Z.two = l.concat(id); if (Z.line && Z.line.includes(id)) Z.line = null; }
      save(); const y = $('#screen').scrollTop; hub(); $('#screen').scrollTop = y; });
    if ($('#play')) $('#play').onclick = () => play(nx, midMine(nx));
    if ($('#sim')) $('#sim').onclick = () => { const w = PB.rand() < winP(Z.team, nx.opp, nx.home); result(nx, w, null); };
    if ($('#po')) $('#po').onclick = () => { if (!Z.po) startPO(); else { while (!Z.champ) simRound(); } save(); hub(); };
    if ($('#again')) $('#again').onclick = () => { if (confirm('Leave this team and start over?')) { localStorage.removeItem(KEY); pick(); } };
    if ($('#next')) $('#next').onclick = nextSeason;
    $('#quit').onclick = () => { if (confirm('Leave this season and pick another team?')) { localStorage.removeItem(KEY); pick(); } };
  }
  function grow() {
    const ids = twoIds(), per = 3 / Math.max(10, Z.games.length);   // three points a rating, which the overall stretches to about five
    for (const p of Z.rosters[Z.team]) if (ids.has(p.id)) {
      p.gl = (p.gl || 0) + 1;
      for (const k in p.r) if (PB.rand() < per) p.r[k] = Math.min(99, p.r[k] + 1);
      p.ovr = PB.ovr(p.r, p.pos);
    }
  }
  function twoCard() {
    const ids = twoIds(), ro = Z.rosters[Z.team], on = ro.filter(p => ids.has(p.id)), can = ro.filter(p => !ids.has(p.id) && twoOk(p)).sort((a, b) => b.ovr - a.ovr);
    if (!on.length && !can.length) return '';
    const row = (p, b) => `<div class="ros two"><b class="no">${p.num}</b><div><b>${esc(PB.full(p))}</b><span>${p.pos} · ${p.age}${p.gl ? ` · ${p.gl} G League game${p.gl > 1 ? 's' : ''}` : ''}</span></div><em>${p.ovr}</em><button class="ghost sm" data-two="${esc(p.id)}">${b}</button></div>`;
    return `<div class="card"><h3>Two-way contracts <small>${on.length} of 2</small></h3>
      <p class="fine">Young men (24 and under) at the end of your bench can play in the G League: real minutes there, so they grow about five points over a season. They sit out your games until you call them up.</p>
      ${on.map(p => row(p, 'Call up')).join('')}${on.length < 2 ? can.slice(0, 4).map(p => row(p, 'Send down')).join('') : ''}</div>`;
  }
  function rosterCard() {
    const f = five(Z.team), tw = twoIds(), rest = Z.rosters[Z.team].filter(p => !f.includes(p) && !tw.has(p.id)).sort((a, b) => b.ovr - a.ovr);
    const row = (p, i) => { const e = Z.lead[p.id], gp = e && e.gp;
      return `<div class="ros" data-pid="${esc(p.id)}" role="button" tabindex="0"><img alt="" data-head="${esc(p.id)}"><b class="no">${p.num}</b>
        <div><b>${esc(PB.full(p))}</b><span>${i < 5 ? PB.POS[i] + (p.pos !== PB.POS[i] ? ' (a ' + p.pos + ')' : '') : p.pos} · ${PB.fmtH(p.ht)}${p.age ? ' · ' + p.age : ''}${gp ? ` · ${(e.pts / gp).toFixed(1)} pts` : ''}</span></div><em>${p.ovr}</em></div>`; };
    return `<div class="card"><h3>Your team <small>tap two players to swap them</small></h3><p class="kick" style="margin:8px 0 2px">Starting five</p>${f.map(row).join('')}<p class="kick" style="margin:12px 0 2px">Bench</p>${rest.map((p, i) => row(p, i + 5)).join('')}</div>`;
  }
  /* headshots, drawn one at a time after the screen is up and kept for the session */
  const headCache = {};
  function heads() {
    const imgs = [...document.querySelectorAll('#screen img[data-head]')];
    if (!imgs.length || PB.noGL || !PB.R || !PB.R.modelReady || !PB.R.modelReady()) return;
    const step = () => { const img = imgs.shift(); if (!img || !img.isConnected) return; const tm = img.dataset.team || Z.team, p = (Z.rosters[tm] || []).find(x => x.id === img.dataset.head);
      if (p) { const key = tm + p.id; if (!(key in headCache)) headCache[key] = PB.R.portrait(p, PB.team(tm), 96, { close: true }); if (headCache[key]) img.src = headCache[key]; }
      setTimeout(step, 0); };
    step();
  }
  /* a season game saved in the middle belongs to one night of the schedule: the season, the game, the series */
  const tag = nx => [Z.year || 1, Z.gi, Z.po ? Z.po.r : -1, nx.m ? `${nx.m.a}${nx.m.b}${nx.m.wa || 0}-${nx.m.wb || 0}` : '', nx.opp].join(':');
  const saved = () => { const rs = PB.Game && PB.Game.saved ? PB.Game.saved() : null; return rs && rs.save && rs.save.kind === 'season' ? rs : null; };
  function midMine(nx) { const rs = saved(); if (!rs || !Z || !nx) return null; if (rs.save.tag !== tag(nx)) { PB.Game.dropSave(); return null; } return rs; }
  function resume(rs) {
    Z = load(); const nx = Z && Z.team && nextGame();
    if (!nx || !midMine(nx)) { alert('That game is not next on the schedule any more, so the save was let go.'); if (Z && Z.team) hub(); else pick(); return; }
    play(nx, rs);
  }
  function play(nx, rs) {
    const t = PB.team(Z.team), o = PB.team(nx.opp), me = five(Z.team);
    $('#screen').hidden = true;
    const of5 = five(o.id), rest = (id, f) => active(id).filter(p => !f.includes(p)).sort((a, b) => b.ovr - a.ovr).slice(0, 4);
    PB.Game.start({ teams: [t, o], rosters: [me, of5], bench: [rest(Z.team, me), rest(o.id, of5)], userId: me[0].id, switching: true, qlen: S().qlen, level: S().level,
      floor: nx.home ? t : o, strength: [strength(t.id), strength(o.id)], playoff: !!nx.m,
      onEnd: r => result(nx, r.score[0] > r.score[1], r), save: { kind: 'season', tag: tag(nx) }, resume: rs || undefined });
  }
  function result(nx, win, r) {
    const sc = 1, q = (S().qlen || 3) / 12;   // lines as they were played; a simulated game is played at the same quarter length
    if (!r) {   /* a simulated game: lines for the top eight, shared out by rating */
      const ro = active(Z.team).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 8), w = ro.map((p, i) => Math.pow(p.ovr, 3) * (i < 5 ? 1.6 : 0.7)), W = w.reduce((a, x) => a + x, 0);
      const pts = (112 + PB.gauss() * 9 + (win ? 5 : -5)) * q;
      ro.forEach((p, i) => { const e = Z.lead[p.id] || (Z.lead[p.id] = { name: PB.full(p), gp: 0, pts: 0, reb: 0, ast: 0 }); const f = w[i] / W;
        e.gp++; e.pts += Math.max(0, Math.round(pts * f + PB.gauss() * 2 * Math.sqrt(q))); e.reb += Math.max(0, Math.round(44 * q * f * (['PF', 'C'].includes(p.pos) ? 1.6 : 0.8) + PB.gauss() * Math.sqrt(q))); e.ast += Math.max(0, Math.round(26 * q * f * (p.pos === 'PG' ? 2 : 0.8) + PB.gauss() * Math.sqrt(q))); });
    }
    if (r) for (const b of r.box.filter(x => x.team === 0)) { const e = Z.lead[b.d.id] || (Z.lead[b.d.id] = { name: PB.full(b.d), gp: 0, pts: 0, reb: 0, ast: 0 }); e.gp++; e.pts += b.st.pts * sc; e.reb = (e.reb || 0) + b.st.reb * sc; e.ast = (e.ast || 0) + b.st.ast * sc; if (nx.m) { e.ppts = (e.ppts || 0) + b.st.pts * sc; e.pgp = (e.pgp || 0) + 1; } }
    if (!nx.m) {
      const g = nx.g; g.done = true; g.win = win;
      Z.st[Z.team][win ? 'w' : 'l']++; Z.st[g.opp][win ? 'l' : 'w']++;
      leagueDay([Z.team, g.opp]); Z.gi++;
    } else {
      const m = nx.m; if (win === (m.a === Z.team)) m.wa = (m.wa || 0) + 1; else m.wb = (m.wb || 0) + 1;
      decide(m);
      for (const o of Z.po.round) if (o !== m && !o.w) { simOne(o); decide(o); }   // the other series play a game too
      advance();
    }
    grow();
    save();
    const o = PB.team(nx.opp);
    show(`<div class="page post"><p class="kick">${r ? 'Final' : 'Simulated'}${r && r.line && r.line.length > 4 ? ' · ' + (r.line.length > 5 ? r.line.length - 4 : '') + 'OT' : ''}</p>
      <div class="final"><div>${badge(PB.team(Z.team))}<b>${r ? r.score[0] : win ? 'W' : ''}</b></div><em>${win ? 'WIN' : 'LOSS'}</em><div><b>${r ? r.score[1] : win ? '' : 'L'}</b>${badge(o)}</div></div>
      ${r && PB.Career.gameStats ? PB.Career.gameStats(r) : ''}
      ${r ? `<div class="card"><h3>${esc(PB.team(Z.team).name)}</h3><table class="std"><tr><th></th><th>PTS</th><th>REB</th><th>AST</th></tr>${r.box.filter(x => x.team === 0).map(b => `<tr><td>${esc(b.d.last)}</td><td>${b.st.pts}</td><td>${b.st.reb}</td><td>${b.st.ast}</td></tr>`).join('')}</table></div>` : ''}
      ${r && r.reels && r.reels.length ? `<button class="ghost" id="reel">▶ Your highlights <small>${r.reels.length} from tonight</small></button>` : ''}
      <button class="big" id="go">Continue</button></div>`);
    $('#go').onclick = hub;
    if ($('#reel')) $('#reel').onclick = () => PB.Game.reel(r.reels, () => { $('#screen').hidden = false; });
  }
  /* ---------- trades you propose ----------
     Pick up to three of yours and up to three of theirs. A team says yes when what it gets is worth a little more
     than what it gives: worth grows fast with the rating (an 85 is worth about three 75s, and a second or third man counts for less than
     the first, so three 75s will not get you an 85) and falls with age (a
     young man is worth more than the same rating at 32). A team's best player costs a third more. Nobody is left
     without two men at a position; a team that takes on more men than it sends lets its least valuable go, and a
     team left short signs a young free agent. Open until the deadline (three quarters of the way through the regular
     season) and again after the Finals. */
  const worth = p => Math.pow(1.13, p.ovr - 60) * (p.age <= 23 ? 1.25 : p.age <= 26 ? 1.1 : p.age <= 29 ? 1 : p.age <= 31 ? 0.85 : p.age <= 33 ? 0.68 : 0.5);
  const deadline = () => Math.ceil(Z.games.length * 0.75);
  const tradeOpen = () => !!Z.champ || (!Z.po && Z.gi < deadline());
  const tradeNote = () => Z.champ ? 'the offseason: deals before next season' : `deadline after game ${deadline()}`;
  const posOk = ro => PB.POS.every(pos => ro.filter(p => p.pos === pos).length >= 2);
  /* what a deal does to a roster: the men out gone, the men in added, cut down to fifteen by worth (keeping two at a spot) */
  function after(ro, out, inn) {
    const r = ro.filter(p => !out.includes(p)).concat(inn), cut = [];
    while (r.length > 15) { const c = r.filter(p => !inn.includes(p) && r.filter(q => q.pos === p.pos).length > 2).sort((a, b) => worth(a) - worth(b))[0]; if (!c) break; r.splice(r.indexOf(c), 1); cut.push(c); }
    return { r, cut };
  }
  /* their answer: { ok, ratio, why } */
  function verdict(other, give, get) {
    if (!give.length || !get.length) return { ok: false, ratio: 0, why: '' };
    const top = Z.rosters[other].slice().sort((a, b) => b.ovr - a.ovr)[0];
    const need = get.includes(top) ? 1.33 : 1.08, ratio = give.map(worth).sort((a, b) => b - a).reduce((a, w, i) => a + w * [1, 0.6, 0.35][i], 0) / (get.reduce((a, p) => a + worth(p), 0) * need);
    if (get.length > give.length) return { ok: false, ratio, why: 'You can take on as many men as you send, not more' };
    if (!posOk(after(Z.rosters[Z.team], give, get).r)) return { ok: false, ratio, why: 'That leaves you without two men at a position' };
    const them = after(Z.rosters[other], get, give);
    if (them.r.length > 15 || !posOk(them.r)) return { ok: false, ratio, why: 'That leaves them short at a position' };
    if (ratio >= 1) return { ok: true, ratio, why: get.includes(top) ? 'They will part with their best man for that' : 'They would take that' };
    return { ok: false, ratio, why: ratio > 0.85 ? 'Close: they want a little more' : ratio > 0.6 ? 'They want more for that' : 'Not close' };
  }
  /* "what would it take": the least of yours (one man, two or three) that gets a yes for the men picked of theirs */
  function askFor(other, get) {
    const mine = Z.rosters[Z.team].filter(p => !get.includes(p)), opts = [];
    mine.forEach((a, i) => { opts.push([a]); mine.forEach((b, j) => { if (j > i) { opts.push([a, b]); mine.forEach((c, k) => { if (k > j) opts.push([a, b, c]); }); } }); });
    return opts.filter(g => verdict(other, g, get).ok).sort((x, y) => x.reduce((a, p) => a + worth(p), 0) - y.reduce((a, p) => a + worth(p), 0))[0] || null;
  }
  function doTrade(other, give, get) {
    const mineR = Z.rosters[Z.team], theirs = Z.rosters[other];
    const them = after(theirs, get, give);
    Z.rosters[Z.team] = mineR.filter(p => !give.includes(p)).concat(get);
    Z.rosters[other] = them.r;
    const top = PB.teamOvr(Z.rosters[Z.team]);
    PB.fillRoster(Z.rosters[Z.team], Math.max(60, top - 2), Z.rosters);
    /* numbers: a man who comes in wearing a number already taken picks another */
    for (const ro of [Z.rosters[Z.team], Z.rosters[other]]) { const used = new Set(); for (const p of ro) { while (used.has(p.num)) p.num = PB.ri(0, 55); used.add(p.num); } }
    if (Z.line && Z.line.some(id => give.some(p => p.id === id))) Z.line = null;
    const names = l => l.map(p => PB.full(p)).join(' and ');
    (Z.trades = Z.trades || []).unshift({ y: Z.year || 1, g: Z.gi, t: other, text: `${names(give)} to the ${PB.team(other).name} for ${names(get)}${them.cut.length ? ` (they let ${names(them.cut)} go)` : ''}` });
    Z.trades = Z.trades.slice(0, 12);
    save();
  }
  function trades(other, keep) {
    const t = PB.team(Z.team), give = (keep && keep.give) || [], get = (keep && keep.get) || [];
    other = other || (keep && keep.other) || null;
    const rows = (ro, sel, tm) => ro.slice().sort((a, b) => b.ovr - a.ovr).map(p => `<div class="ros ${sel.includes(p) ? 'sel' : ''}" data-pid="${esc(p.id)}" data-side="${tm === Z.team ? 'me' : 'them'}" role="button" tabindex="0"><img alt="" data-head="${esc(p.id)}" data-team="${esc(tm)}"><b class="no">${p.num}</b>
      <div><b>${esc(PB.full(p))}</b><span>${p.pos} · ${PB.fmtH(p.ht)} · ${p.age}</span></div><em>${p.ovr}</em></div>`).join('');
    const v = other ? verdict(other, give, get) : null, pct = v ? Math.min(100, Math.round(v.ratio * 100)) : 0;
    const log = (Z.trades || []).filter(x => x.y === (Z.year || 1));
    show(`<div class="page trade"><button class="back" id="bk">‹ Back</button><h2>Trades</h2>
      <p class="mute">${Z.champ ? 'The offseason. Deals made now hold for next season.' : `Open until the deadline, after game ${deadline()} of ${Z.games.length}.`} Pick who you send and who you want; they say yes when what they get is worth a bit more than what they give. Young men are worth more, and a team's best man costs extra.</p>
      <div class="card"><h3>Trade with</h3><div class="tpick">${PB.TEAMS.filter(x => x.id !== Z.team).map(x => `<button class="tbtn ${x.id === other ? 'on' : ''}" data-t="${esc(x.id)}" aria-label="${esc(x.city + ' ' + x.name)}">${badge(x)}<span>${strength(x.id)}</span></button>`).join('')}</div></div>
      ${other ? `<div class="card tdeal"><h3>The deal</h3>
        <div class="dside"><p class="kick">You send</p>${give.length ? give.map(p => `<b>${esc(PB.full(p))} <i>${p.ovr}</i></b>`).join('') : '<span class="mute">pick from your team below</span>'}</div>
        <div class="dside"><p class="kick">The ${esc(PB.team(other).name)} send</p>${get.length ? get.map(p => `<b>${esc(PB.full(p))} <i>${p.ovr}</i></b>`).join('') : '<span class="mute">pick from their team below</span>'}</div>
        ${keep && keep.note ? `<p class="why ${keep.done ? 'ok' : ''}">${esc(keep.note)}</p>` : ''}
        ${give.length && get.length ? `<div class="meter" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="why ${v.ok ? 'ok' : ''}">${esc(v.why)}</p>` : ''}
        <div class="row2"><button class="ghost sm" id="ask" ${get.length ? '' : 'disabled'}>What would it take?</button><button class="big" id="offer" ${v && v.ok ? '' : 'disabled'}>Make the trade</button></div></div>
        <div class="card"><h3>The ${esc(PB.team(other).name)} <small>tap up to three · ${strength(other)}</small></h3>${rows(Z.rosters[other], get, other)}</div>` : ''}
      <div class="card"><h3>${esc(t.name)} <small>tap up to three · ${strength(Z.team)}</small></h3>${rows(Z.rosters[Z.team], give, Z.team)}</div>
      ${log.length ? `<div class="card"><h3>Your deals this season</h3>${log.map(x => `<p class="tlog">${esc(x.text)}</p>`).join('')}</div>` : ''}
      </div>`);
    $('#bk').onclick = hub;
    document.querySelectorAll('#screen .tbtn').forEach(b => b.onclick = () => trades(b.dataset.t, { give, get: [] }));
    document.querySelectorAll('#screen .ros[data-pid]').forEach(el => el.onclick = () => {
      const me = el.dataset.side === 'me', ro = Z.rosters[me ? Z.team : other], p = ro.find(x => x.id === el.dataset.pid), l = me ? give : get;
      if (!p) return;
      const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(p);
      const y = $('#screen').scrollTop; trades(other, { give, get }); $('#screen').scrollTop = y; });
    if ($('#ask')) $('#ask').onclick = () => { const g = askFor(other, get), y = $('#screen').scrollTop;
      trades(other, { give: g || [], get, note: g ? '' : 'Nothing on your team gets that done' }); $('#screen').scrollTop = y; };
    if ($('#offer')) $('#offer').onclick = () => { if (!verdict(other, give, get).ok) return;
      const names = l => l.map(p => p.last).join(', ');
      if (!confirm(`Send ${names(give)} to the ${PB.team(other).name} for ${names(get)}?`)) return;
      doTrade(other, give, get); if (PB.audio && PB.audio.play) PB.audio.play('click');
      trades(other, { done: true, note: `Done: ${names(get)} ${get.length > 1 ? 'are' : 'is'} yours` }); };
    heads();
  }
  /* series: best of one, three, five or seven by the season's length; the higher seed is home in games 1, 2, 5 and 7 */
  const BO = () => ({ 10: 1, 20: 3, 41: 5, 82: 7 }[Z.games.length] || 3);
  const mk = (a, b) => ({ a, b, wa: 0, wb: 0, bo: BO() });
  function simOne(m) { const gn = m.wa + m.wb + 1, aHome = [1, 2, 5, 7].includes(gn); if (PB.rand() < winP(m.a, m.b, aHome)) m.wa++; else m.wb++; }
  function decide(m) { const need = Math.ceil((m.bo || 1) / 2); if ((m.wa || 0) >= need) m.w = m.a; else if ((m.wb || 0) >= need) m.w = m.b; }
  function startPO() {
    const seeds = c => rank(c).slice(0, 4);
    const e = seeds('East'), w = seeds('West');
    Z.po = { r: 0, round: [mk(e[0], e[3]), mk(e[1], e[2]), mk(w[0], w[3]), mk(w[1], w[2])] };
    if (![...e, ...w].includes(Z.team)) while (!Z.champ) simRound();
  }
  function simRound() { for (const m of Z.po.round) while (!m.w) { simOne(m); decide(m); } advance(); }
  function advance() {
    if (Z.po.round.some(m => !m.w)) return;
    const ws = Z.po.round.map(m => m.w);
    if (ws.length === 1) { Z.champ = ws[0]; seasonMVP(); return; }
    Z.po.r++; Z.po.round = []; for (let i = 0; i < ws.length; i += 2) Z.po.round.push(mk(ws[i], ws[i + 1]));
    if (!Z.po.round.some(m => m.a === Z.team || m.b === Z.team) && !Z.champ) { /* out: the rest plays on when asked */ }
  }
  /* the season's honor for your team: Finals MVP if you won it, else your team's MVP */
  function seasonMVP() {
    const won = Z.champ === Z.team, L = Object.values(Z.lead).filter(x => x.gp);
    if (!L.length) return;
    const by = won ? (x => (x.ppts || 0) / Math.max(1, x.pgp || 0)) : (x => (x.pts + (x.reb || 0) * 0.7 + (x.ast || 0)) / x.gp);
    const b = L.sort((a, c) => by(c) - by(a))[0];
    Z.mvp = { title: won ? 'Finals MVP' : 'Team MVP', name: b.name, line: `${(b.pts / b.gp).toFixed(1)} pts, ${((b.reb || 0) / b.gp).toFixed(1)} reb, ${((b.ast || 0) / b.gp).toFixed(1)} ast` };
  }
  PB.Season = { start, resume, _trade: { worth, verdict: (o, g, t) => verdict(o, g, t), askFor: (o, t) => askFor(o, t), Z: () => Z } };
})();
