/* Paddle Panic: a small break-out that runs on the hero screen.
   Vanilla canvas, no dependencies. The score is real: it is the bricks
   cleared so far, not a number invented for the page. Reduced motion
   shows one settled frame instead of the loop. */
(() => {
  const canvas = document.querySelector('[data-canvas="game"]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hud = document.querySelector('.game__hud .figure');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = 800, H = 500;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  // Read the palette from CSS so the game speaks in the theme's colours.
  const css = getComputedStyle(document.documentElement);
  const C = {
    brick: css.getPropertyValue('--color-accent').trim() || '#e07b1f',
    paddle: css.getPropertyValue('--color-accent-2').trim() || '#e4f0a0',
    ball: css.getPropertyValue('--color-ink').trim() || '#f2f2f7',
    clear: css.getPropertyValue('--color-crt-g').trim() || '#c6f0a8',
    ground: css.getPropertyValue('--color-shade').trim() || '#0b0b16',
  };

  const PADDLE = { w: 96, h: 14, x: (W - 96) / 2, y: H - 30, speed: 0 };
  const BALL = { r: 8, x: W / 2, y: H - 50, vx: 4.2, vy: -4.6 };
  const COLS = 8, ROWS = 4, GAP = 8, BW = 78, BH = 20, OX = 20, OY = 20;

  let bricks = [];
  let score = 0;
  let last = 0;

  function buildBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({ x: OX + c * (BW + GAP), y: OY + r * (BH + GAP), hit: false, tone: r % 2 });
      }
    }
  }

  function reset() {
    buildBricks();
    BALL.x = W / 2; BALL.y = H - 50; BALL.vx = 4.2; BALL.vy = -4.6;
    PADDLE.x = (W - PADDLE.w) / 2;
    score = 0;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // bricks
    for (const b of bricks) {
      if (b.hit) continue;
      ctx.fillStyle = b.tone ? C.brick : C.clear;
      ctx.fillRect(b.x, b.y, BW, BH);
    }
    // paddle
    ctx.fillStyle = C.paddle;
    ctx.fillRect(PADDLE.x, PADDLE.y, PADDLE.w, PADDLE.h);
    // ball
    ctx.fillStyle = C.ball;
    ctx.beginPath();
    ctx.arc(BALL.x, BALL.y, BALL.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function step(dt) {
    const k = Math.min(dt / 16.6, 2); // frame-rate independent, capped

    // paddle eases toward the pointer
    PADDLE.x += PADDLE.speed * k;
    PADDLE.x = Math.max(0, Math.min(W - PADDLE.w, PADDLE.x));

    BALL.x += BALL.vx * k;
    BALL.y += BALL.vy * k;

    // walls
    if (BALL.x < BALL.r) { BALL.x = BALL.r; BALL.vx *= -1; }
    if (BALL.x > W - BALL.r) { BALL.x = W - BALL.r; BALL.vx *= -1; }
    if (BALL.y < BALL.r) { BALL.y = BALL.r; BALL.vy *= -1; }

    // paddle
    if (BALL.vy > 0 && BALL.y + BALL.r >= PADDLE.y && BALL.y + BALL.r <= PADDLE.y + PADDLE.h + 8 && BALL.x >= PADDLE.x && BALL.x <= PADDLE.x + PADDLE.w) {
      const off = (BALL.x - PADDLE.x) / PADDLE.w; // -0.5..0.5 across the paddle
      BALL.vx = off * 7;
      BALL.vy = -5.4;
      BALL.y = PADDLE.y - BALL.r;
    }

    // bricks
    for (const b of bricks) {
      if (b.hit) continue;
      if (BALL.x + BALL.r > b.x && BALL.x - BALL.r < b.x + BW && BALL.y + BALL.r > b.y && BALL.y - BALL.r < b.y + BH) {
        b.hit = true;
        score++;
        if (hud) hud.textContent = String(score);
        BALL.vy *= -1;
      }
    }

    // win / lose both reset, but only when the loop is live
    if (score === ROWS * COLS || BALL.y > H) reset();

    draw();
  }

  function loop(t) {
    const dt = last ? t - last : 16;
    last = t;
    step(dt);
    raf = requestAnimationFrame(loop);
  }

  let raf = 0;

  // pointer steering: convert to canvas space, let the paddle ease toward it
  function steer(e) {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * W;
    PADDLE.speed = Math.max(-10, Math.min(10, (px - PADDLE.x - PADDLE.w / 2) * 0.25));
  }
  canvas.addEventListener('pointermove', steer);
  canvas.addEventListener('pointerdown', steer);

  // reduced motion: one settled frame, no loop
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw();
    return;
  }
  reset();
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    else if (!raf) raf = requestAnimationFrame(loop);
  });
})();
