/* frame by frame: the game is frozen and stepped by hand, a picture after each step.
   node step.js <scene: fake|shot|layup|dunk|pass|steal|block> <view: side|front|back> <frames> <dt seconds> [cols] -> .shots/step-<scene>-<view>.png */
const { chromium } = require('playwright'); const { execFileSync } = require('child_process');
const [SCENE = 'fake', VIEW = 'side', NF = '8', DT = '0.05', COLS = '4'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  const srv = await require('./serve-test').serve(); await pg.goto(srv.url);
  await pg.waitForFunction(() => window.PB && PB.R && PB.R.modelReady && PB.R.modelReady(), null, { timeout: 60000 });
  await pg.click('#qg'); await pg.waitForTimeout(400); await pg.evaluate(() => document.querySelector('#go').click());
  if (SCENE === 'tip') await pg.waitForFunction(() => PB.Game.active && PB.Game.dbg.state() && PB.Game.dbg.state().phase === 'tip', null, { timeout: 180000 });
  else await pg.waitForFunction(() => PB.Game.active && PB.Game.dbg.state() && PB.Game.dbg.state().phase === 'live', null, { timeout: 180000 });
  await pg.evaluate(([SCENE, VIEW]) => {
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.appendChild(st);
    const G = PB.Game.dbg.state(), u = G.user, hz = u.team === 0 ? 1 : -1; PB.R.lock.fov = 60; PB.R.resize(); PB.settings = PB.settings || {}; PB.settings.replays = false;
    if (SCENE === 'tip') {   // the opening tip as the game sets it up: nothing is moved
      G.paused = true; { const o = PB.R.update; PB.R.update = (g, dt) => { const k = window._dt || 0; window._dt = 0; return o(g, k); }; }
      if (PB.R.setIntro) PB.R.setIntro(0); const iv = document.querySelector('#intro'); if (iv) iv.hidden = true; G.tipT = 1.1;
      window._S = { G, u, d: G.pl.find(p => p.team !== u.team), m8: u, hz, n: 0 }; window._cam = () => { PB.R.studio = [13, 8.5, -3, 0, 6.2, 0]; }; window._cam(); return; }
    G.paused = true; { const o = PB.R.update; PB.R.update = (g, dt) => { const k = window._dt || 0; window._dt = 0; return o(g, k); }; } const d = G.pl.find(p => p.team !== u.team), m8 = G.pl.find(p => p.team === u.team && p !== u);
    for (const p of G.pl) if (p !== u && p !== d && p !== m8) { p.x = 44; p.z = -44 * hz; }
    G.phase = 'live'; G.ball.holder = u; G.ball.state = 'held'; G.poss = u.team; u.shoot = null; u.y = 0; u.vy = 0; u.vx = u.vz = 0; G.clock = 300; G.shotClock = 20; u.inb = false; u.face = Math.atan2(0, hz);
    const far = SCENE === 'shot' || SCENE === 'contested' || SCENE === 'fake' || SCENE === 'pass' || SCENE === 'steal';
    u.x = 0; u.z = (far ? 22 : SCENE === 'dunk' ? 34 : 33) * hz; d.x = 0.5; d.z = u.z + 3.2 * hz; d.y = 0; m8.x = -16; m8.z = u.z - 6 * hz;
    if (SCENE === 'layup' || SCENE === 'dunk') { d.x = 30; u.vz = 12 * hz; if (SCENE === 'dunk') { u.r.dunk = 99; u.r.vert = 95; } }
    if (SCENE === 'screen') { m8.x = 2.4; m8.z = u.z + 3.4 * hz; m8.vx = m8.vz = 0; m8.screen = 3; m8.face = Math.atan2(d.x - m8.x, d.z - m8.z); window._scr = m8; }
    if (SCENE === 'post') { u.d.pos = 'C'; u.x = 5; u.z = 32 * hz; d.x = 4; d.z = 34.6 * hz; }
    if (SCENE === 'hook') { u.d.pos = 'C'; u.x = 3; u.z = 33.5 * hz; d.x = 2.6; d.z = 36.3 * hz; u.face = Math.atan2(-3, 8 * hz); }
    if (SCENE === 'fade') { u.x = 0; u.z = 26 * hz; u.vz = -8 * hz; d.x = 0.4; d.z = 29 * hz; }
    if (SCENE === 'floater') { u.x = 0; u.z = 30.5 * hz; u.vz = 11 * hz; d.x = 0.5; d.z = 39 * hz; }
    if (SCENE === 'steal' || SCENE === 'jump') { G.ball.holder = d; G.poss = d.team; d.x = 0; d.z = -20 * hz; d.vx = d.vz = 0; u.x = 0.3; u.z = -23.2 * hz; m8.x = -20; m8.z = 0; }
    if (SCENE === 'guard') { G.ball.holder = d; G.poss = d.team; d.x = 0; d.z = -20 * hz; d.vx = d.vz = 0; u.x = 0.3; u.z = -23.6 * hz; m8.x = -20; m8.z = 0; }
    if (SCENE === 'slide') { G.ball.holder = d; G.poss = d.team; d.x = 0; d.z = -20 * hz; d.vx = d.vz = 0; u.x = 0.3; u.z = -24 * hz; m8.x = -20; m8.z = 0; }
    if (SCENE === 'block') { G.ball.holder = d; G.poss = d.team; d.x = 0; d.z = -30 * hz; d.vx = d.vz = 0; d.hold = 2; u.x = 0.2; u.z = -32.6 * hz; u.face = Math.atan2(0, hz); u.r.block = 99; u.r.vert = 95; m8.x = -20; m8.z = 0; G.shotClock = 1.0; }
    if (SCENE === 'hands') { G.ball.holder = d; G.poss = d.team; d.x = 0; d.z = -22 * hz; d.vx = d.vz = 0; d.hold = 2; u.x = 0.3; u.z = -25.4 * hz; u.face = Math.atan2(0, hz); m8.x = -20; m8.z = 0; G.shotClock = 1.2; }
    if (SCENE.startsWith('c-')) { G.ball.holder = m8; G.poss = u.team; d.x = 30; m8.x = -25; u.celebK = SCENE.slice(2); u.celebT = 9; u.pose = u.celebK; }
    window._S = { G, u, d, m8, hz, n: 0 };
    PB.Game.dbg.run(0.05);
    if (SCENE === 'catch') { m8.x = 9; m8.z = u.z + 2 * hz; d.x = -25; }
    if (SCENE === 'rebound') { u.x = 0.6; u.z = 38.6 * hz; d.x = -3.5; d.z = 37.5 * hz; m8.x = 14; m8.z = 30 * hz; const b = G.ball; b.holder = null; b.state = 'loose'; b.x = 0.4; b.y = 13.5; b.z = 39.4 * hz; b.vx = 0; b.vz = -1 * hz; b.vy = 1; G.reb = { team: d.team, t: G.t }; }
    if (SCENE === 'inbound') { PB.Game.dbg.auto(true); for (let k = 0; k < 2400 && !(G.inb && G.phase === 'live' && G.ball.holder && G.ball.holder.inb); k++) PB.Game.dbg.run(0.1); window._S.ft = G.ball.holder; }
    if (SCENE === 'tip') { /* the opening tip: nothing to set up */ }
    if (SCENE === 'ft') { PB.Game.dbg.auto(true); for (let k = 0; k < 2400 && G.phase !== 'ft'; k++) PB.Game.dbg.run(0.25); window._S.ft = G.ftq && G.ftq.shooter; }
    window._cam = () => { const w = (SCENE === 'ft' || SCENE === 'inbound') && window._S.ft ? window._S.ft : SCENE === 'catch' || SCENE === 'screen' ? m8 : SCENE === 'contested' ? d : u, a = VIEW === 'front' ? 0 : VIEW === 'back' ? Math.PI : Math.PI / 2, fx = Math.sin(w.face + a), fz = Math.cos(w.face + a), h = (w.ht || 78) / 12;
      PB.R.studio = [w.x + fx * 13, h * 0.8 + 1.5 + w.y * 0.6, w.z + fz * (SCENE === 'contested' ? 16 : 13), w.x, h * 0.62 + w.y * 0.8, w.z]; };
    window._cam();
  }, [SCENE, VIEW]);
  const act = n => pg.evaluate(([SCENE, n, DT]) => { const { G, u, d, m8, hz } = window._S, D = PB.Game.dbg;
    if (n === 1) { if (SCENE === 'fake') { D.press('A', true); D.run(0.08); D.press('A', false); } else if (['shot', 'contested', 'layup', 'dunk', 'hook', 'fade', 'floater'].includes(SCENE)) { D.press('A', true); }
      else if (SCENE.startsWith('m-')) { u.moveCd = 0; D.press('C', true, SCENE.slice(2), SCENE.slice(2) === 'cross' ? 1 : 0); }
      else if (SCENE === 'pass' || SCENE === 'catch') D.press('B');
      else if (SCENE === 'sizeup') { d.x = 0; d.z = u.z + 8 * hz; u.sizeN = 0.1; }
      else if (SCENE === 'steal') D.press('B'); else if (SCENE === 'jump') { D.press('A', true); D.press('A', false); }
      else if (SCENE === 'rebound') { /* he goes up on the next step */ }
      else if (SCENE === 'post') { u.moveCd = 0; D.press('C', true, 'step', 0); }
      else if (SCENE === 'walk') D.stick(0, -0.45);
      else if (SCENE === 'run') D.stick(0, -1); else if (SCENE === 'slide') D.stick(1, 0); else if (SCENE === 'block') { G.ball.holder = d; d.face = Math.atan2(u.x - d.x, u.z - d.z); } }
    if (['shot', 'contested', 'layup', 'dunk', 'hook', 'fade', 'floater'].includes(SCENE) && u.shoot && u.shoot.t / u.shoot.T > 0.8) D.press('A', false);
    if (n > 0) D.run(DT); window._dt = DT; window._cam(); if (SCENE.startsWith('c-')) { G.ball.holder = m8; m8.x = -25; d.x = 30; u.vx = u.vz = 0; u.celebT = 9; u.pose = u.celebK; }
    if (SCENE === 'block') { if (G.ball.holder === d && !d.shoot) G.shotClock = Math.min(G.shotClock, 1.0); for (const p of G.pl) if (p !== u && p !== d) { p.x = 44; p.z = 44 * hz; } if (d.shoot && d.shoot.t / d.shoot.T > 0.3 && !window._S.jumped) { window._S.jumped = 1; D.press('A', true); D.press('A', false); } }
    if (SCENE === 'screen') { const q = window._scr; q.screen = 3; q.vx = q.vz = 0; q.x = 2.4; q.z = u.z + 3.4 * hz; q.pose = ''; }
    if (SCENE === 'hands') { G.shotClock = Math.min(G.shotClock, 1.2); for (const p of G.pl) if (p !== u && p !== d) { p.x = 44; p.z = 44 * hz; } }
    if (SCENE === 'sizeup') { d.x = 0; d.z = u.z + 8 * hz; d.vx = d.vz = 0; } if (SCENE === 'rebound' && n === 3) { D.press('A', true); D.press('A', false); } if (SCENE === 'steal' || SCENE === 'jump') { G.ball.holder = G.ball.holder || d; d.vx = d.vz = 0; G.shotClock = 20; } if (SCENE === 'guard') { G.ball.holder = d; d.x = Math.sin(n * 0.5) * 2.5; d.z = -20 * hz; d.vx = d.vz = 0; G.shotClock = 20; D.stick(Math.cos(n * 0.5) > 0 ? 0.8 : -0.8, 0); } if (SCENE === 'walk' || SCENE === 'stand') { d.x = 20; d.z = u.z; d.vx = d.vz = 0; u.sizeT = 0; }
    return [n, u.pose, u.shoot ? +(u.shoot.t / u.shoot.T).toFixed(2) : null, +u.y.toFixed(1), G.ball.state, +G.ball.y.toFixed(1), d.pose, +d.y.toFixed(1)]; }, [SCENE, n, +DT]);
  require('fs').mkdirSync('.shots', { recursive: true }); const files = [], log = [];
  for (let n = 0; n < +NF; n++) { log.push(await act(n)); await pg.waitForTimeout(350); const f = `.shots/step-${SCENE}-${VIEW}-${String(n).padStart(2, '0')}.png`; await pg.screenshot({ path: f, clip: { x: 0, y: 222, width: 390, height: 400 } }); files.push(f); }
  console.log(JSON.stringify(log)); console.log('errors', errs); await b.close();
  execFileSync('node', [require('path').join(__dirname, 'montage.js'), `.shots/step-${SCENE}-${VIEW}.png`, COLS, ...files]); console.log(`.shots/step-${SCENE}-${VIEW}.png`); process.exit(0);
})();
