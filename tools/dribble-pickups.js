/* Start dribble moves at the bottom of a live bounce, on either hand. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { serve } = require('./serve-test');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const server = await serve();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(server.url);
    await page.waitForFunction(() => window.PB?.R.modelReady());
    const trials = await page.evaluate(() => {
      PB.seed(123);
      document.querySelector('#qg').click();
      document.querySelector('#go').click();
      const dbg = PB.Game.dbg, g = dbg.state(), p = g.user, ball = g.ball;
      Object.assign(g, { phase: 'live', paused: true, poss: p.team });
      const results = [];
      const step = () => { dbg.run(1 / 60); PB.R.update(g, 1 / 60); };
      for (const control of ['spin', 'step', 'escape']) for (const hand of [-1, 1]) {
        g.pl.filter(o => o !== p).forEach(o => Object.assign(o, { x: -20, z: -32 }));
        Object.assign(p, { x: 0, z: 16, vx: 0, vz: 0, y: 0, dribHand: hand,
          mv: null, moveCd: 0, move: 0, sizeT: 0, pose: 'dribble' });
        Object.assign(ball, { state: 'held', holder: p, pushCycle: null });
        for (let i = 0; i < 90; i++) {
          step();
          if (i > 20 && ball.y < 0.8) break;
        }
        const startY = ball.y;
        dbg.press('C', true, control, hand);
        step();
        const trial = { control, hand, startY, rise: ball.y - startY, move: p.mv?.k, from: p.mv?.a, to: p.mv?.b };
        if (control === 'escape') {
          const move = p.mv;
          while (g.t - move.t0 < move.T) {
            step();
            if (move.bn && trial.contactY === undefined) trial.contactY = ball.y;
          }
          trial.receivingHand = p.dribHand;
        }
        results.push(trial);
      }
      return results;
    });
    for (const trial of trials) {
      assert.equal(trial.move, ({ step: 'hesi', spin: 'spin', escape: 'btb' })[trial.control]);
      if (trial.control === 'escape') {
        assert.equal(trial.to, -trial.from);
        assert.equal(trial.receivingHand, trial.to);
        assert(trial.contactY >= 0.4 && trial.contactY < 1.2, JSON.stringify(trial));
      }
      assert(trial.startY < 0.8 && Math.abs(trial.rise) < 0.4, JSON.stringify(trial));
    }
    console.log('Both hands gathered low dribbles into spins, hesitations and behind-the-back escapes within one ball radius on the first frame.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
