// Simple Pong game
// Left paddle controlled by mouse and arrow keys. Right paddle is AI.

(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const leftScoreEl = document.getElementById('leftScore');
  const rightScoreEl = document.getElementById('rightScore');
  const restartBtn = document.getElementById('restart');

  const W = canvas.width;
  const H = canvas.height;

  // Game objects
  const paddleWidth = 12;
  const paddleHeight = 100;
  const paddleSpeed = 6; // for arrow keys
  const aiMaxSpeed = 4.2;

  const leftPaddle = {
    x: 20,
    y: (H - paddleHeight) / 2,
    width: paddleWidth,
    height: paddleHeight,
    dy: 0
  };

  const rightPaddle = {
    x: W - 20 - paddleWidth,
    y: (H - paddleHeight) / 2,
    width: paddleWidth,
    height: paddleHeight,
    dy: 0
  };

  let leftScore = 0;
  let rightScore = 0;

  const ball = {
    x: W / 2,
    y: H / 2,
    radius: 9,
    speed: 5,
    vx: 5,
    vy: 0
  };

  let running = true;
  let lastTime = performance.now();

  // Initialize ball with random direction
  function resetBall(servingToRight = Math.random() > 0.5) {
    ball.x = W / 2;
    ball.y = H / 2;
    ball.speed = 5;
    const angle = (Math.random() * 0.6) - 0.3; // -0.3 .. 0.3 radians
    const dir = servingToRight ? 1 : -1;
    ball.vx = dir * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  resetBall(true);

  // Draw helpers
  function drawRoundedRect(x, y, w, h, r = 4) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  function drawNet() {
    const segment = 14;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    const centerX = W / 2 - 1;
    for (let y = 10; y < H; y += segment * 1.4) {
      ctx.fillRect(centerX, y, 2, segment);
    }
  }

  function draw() {
    // Background
    ctx.clearRect(0, 0, W, H);

    // subtle board
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    drawRoundedRect(0, 0, W, H, 6);

    // Net
    drawNet();

    // Paddles
    ctx.fillStyle = '#ffd86b';
    drawRoundedRect(leftPaddle.x, leftPaddle.y, leftPaddle.width, leftPaddle.height, 6);
    drawRoundedRect(rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height, 6);

    // Ball
    ctx.beginPath();
    ctx.fillStyle = '#ffffff';
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Collision detection between circle and rect
  function circleRectCollision(circle, rect) {
    // Find closest point to circle center within rect
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

    const dx = circle.x - closestX;
    const dy = circle.y - closestY;

    return (dx * dx + dy * dy) < (circle.radius * circle.radius);
  }

  function update(delta) {
    if (!running) return;

    // Update paddles from dy (arrow keys)
    leftPaddle.y += leftPaddle.dy * delta;
    leftPaddle.y = Math.max(0, Math.min(H - leftPaddle.height, leftPaddle.y));

    // Ball movement
    ball.x += ball.vx * delta;
    ball.y += ball.vy * delta;

    // Top and bottom wall collision
    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius;
      ball.vy = -ball.vy;
    } else if (ball.y + ball.radius >= H) {
      ball.y = H - ball.radius;
      ball.vy = -ball.vy;
    }

    // Paddle collisions
    // Left paddle
    if (ball.vx < 0 && circleRectCollision(ball, leftPaddle)) {
      // place ball next to paddle to avoid sticking
      ball.x = leftPaddle.x + leftPaddle.width + ball.radius + 0.1;
      handlePaddleBounce(leftPaddle);
    }
    // Right paddle
    if (ball.vx > 0 && circleRectCollision(ball, rightPaddle)) {
      ball.x = rightPaddle.x - ball.radius - 0.1;
      handlePaddleBounce(rightPaddle);
    }

    // Score conditions
    if (ball.x < 0) {
      // right scores
      rightScore++;
      rightScoreEl.textContent = rightScore;
      running = false;
      setTimeout(() => {
        resetBall(true);
        running = true;
      }, 800);
    } else if (ball.x > W) {
      leftScore++;
      leftScoreEl.textContent = leftScore;
      running = false;
      setTimeout(() => {
        resetBall(false);
        running = true;
      }, 800);
    }

    // Simple AI for right paddle: follow ball with max speed
    const paddleCenter = rightPaddle.y + rightPaddle.height / 2;
    const diff = ball.y - paddleCenter;
    if (Math.abs(diff) > 6) {
      rightPaddle.y += Math.sign(diff) * Math.min(aiMaxSpeed * delta, Math.abs(diff));
    }
    rightPaddle.y = Math.max(0, Math.min(H - rightPaddle.height, rightPaddle.y));
  }

  // Ball bounce logic when hitting paddle
  function handlePaddleBounce(paddle) {
    // increase speed a bit each hit
    ball.speed = Math.min(12, ball.speed * 1.03);

    // Determine where on the paddle the ball hit
    const relativeIntersectY = (paddle.y + paddle.height / 2) - ball.y;
    const normalized = relativeIntersectY / (paddle.height / 2); // -1 .. 1
    const maxBounceAngle = Math.PI / 3 * 0.75; // limit angle
    const bounceAngle = normalized * maxBounceAngle;

    const dir = (paddle === leftPaddle) ? 1 : -1;
    ball.vx = dir * ball.speed * Math.cos(bounceAngle);
    ball.vy = -ball.speed * Math.sin(bounceAngle);
  }

  // Mouse control: follow Y
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseY = e.clientY - rect.top;
    leftPaddle.y = mouseY - leftPaddle.height / 2;
    leftPaddle.y = Math.max(0, Math.min(H - leftPaddle.height, leftPaddle.y));
  });

  // Keyboard controls
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'Up') {
      keys.up = true;
      leftPaddle.dy = -paddleSpeed;
    } else if (e.key === 'ArrowDown' || e.key === 'Down') {
      keys.down = true;
      leftPaddle.dy = paddleSpeed;
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      // toggle pause
      running = !running;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'Up') {
      keys.up = false;
    } else if (e.key === 'ArrowDown' || e.key === 'Down') {
      keys.down = false;
    }

    if (!keys.up && !keys.down) leftPaddle.dy = 0;
    else if (keys.up) leftPaddle.dy = -paddleSpeed;
    else if (keys.down) leftPaddle.dy = paddleSpeed;
  });

  restartBtn.addEventListener('click', () => {
    leftScore = 0;
    rightScore = 0;
    leftScoreEl.textContent = leftScore;
    rightScoreEl.textContent = rightScore;
    resetBall(Math.random() > 0.5);
    running = true;
  });

  // Cursor: show custom small paddle-like cursor for left paddle position
  // (Optional aesthetic: draw small indicator)
  function drawCursorIndicator() {
    // nothing here, cursor hidden via CSS. We use the paddle itself as indicator.
  }

  // Animation loop
  function loop(now) {
    const delta = Math.min(2, (now - lastTime) / (1000 / 60)); // normalize to ~60fps units, cap delta
    update(delta);
    draw();
    drawCursorIndicator();
    lastTime = now;
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  // Expose for debugging (optional)
  window.pong = {
    leftPaddle, rightPaddle, ball, resetBall
  };

})();