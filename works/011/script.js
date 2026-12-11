(function () {
  const canvas = document.getElementById('sphereCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth < 768;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let points = [];
  let rotX = 0.35;
  let rotY = 0.2;
  let zoom = 1;
  let targetZoom = 1;
  let offsetX = 0;
  let offsetY = 0;
  let autoSpin = !reducedMotion;
  let mode = null; // 'pan' | 'rotate'
  let lastX = 0;
  let lastY = 0;
  let rafId = 0;

  const MIN_ZOOM = 0.35;
  const MAX_ZOOM = 6;
  const POINT_COUNT_DESKTOP = 900;
  const POINT_COUNT_MOBILE = 420;

  function fibonacciSphere(count, radius) {
    const result = [];
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const huePick = Math.random();

      result.push({
        x: x * radius,
        y: y * radius,
        z: z * radius,
        color:
          huePick > 0.72
            ? '#ff7b02'
            : huePick > 0.45
              ? '#ffb36f'
              : huePick > 0.2
                ? '#7dffc9'
                : '#ffffff'
      });
    }

    return result;
  }

  function rebuildPoints() {
    const count = isMobile() ? POINT_COUNT_MOBILE : POINT_COUNT_DESKTOP;
    points = fibonacciSphere(count, 160);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = Math.max(
      window.innerHeight -
        (document.querySelector('.site-header')?.offsetHeight || 76) -
        (document.querySelector('.site-footer')?.offsetHeight || 80),
      420
    );

    const page = canvas.parentElement;
    if (page) {
      height = page.clientHeight || height;
    }

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildPoints();
  }

  function rotatePoint(p, ax, ay) {
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);
    let x = p.x * cosY - p.z * sinY;
    let z = p.x * sinY + p.z * cosY;
    let y = p.y;

    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);
    const y2 = y * cosX - z * sinX;
    const z2 = y * sinX + z * cosX;

    return { x, y: y2, z: z2, color: p.color };
  }

  function centerX() {
    return width / 2 + offsetX;
  }

  function centerY() {
    return height / 2 + offsetY;
  }

  function project(p) {
    const perspective = 520;
    const scale =
      (perspective / (perspective + p.z + 220)) *
      zoom *
      (Math.min(width, height) / 520);
    return {
      x: centerX() + p.x * scale,
      y: centerY() + p.y * scale,
      r: Math.max(1.1, (2.8 - p.z / 180) * scale * 0.55),
      alpha: Math.max(0.15, Math.min(1, (1 - p.z / 260) * 0.95))
    };
  }

  function drawLinks(projected) {
    const maxDist = 46;
    const step = 3;

    for (let i = 0; i < projected.length; i += step) {
      let links = 0;
      for (let j = i + 1; j < projected.length && links < 2; j += step) {
        const a = projected[i];
        const b = projected[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDist) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(255, 179, 111, ${(1 - dist / maxDist) * 0.2 * Math.min(a.alpha, b.alpha)})`;
          ctx.lineWidth = 1;
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          links++;
        }
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    zoom += (targetZoom - zoom) * 0.14;

    const rotated = points
      .map((p) => rotatePoint(p, rotX, rotY))
      .sort((a, b) => a.z - b.z);

    const projected = rotated.map(project);
    const cx = centerX();
    const cy = centerY();

    const glow = ctx.createRadialGradient(
      cx,
      cy,
      10,
      cx,
      cy,
      Math.min(width, height) * 0.28 * zoom
    );
    glow.addColorStop(0, 'rgba(255, 123, 2, 0.18)');
    glow.addColorStop(0.45, 'rgba(125, 255, 201, 0.05)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(width, height) * 0.3 * zoom, 0, Math.PI * 2);
    ctx.fill();

    if (!isMobile()) {
      drawLinks(projected);
    }

    for (let i = 0; i < projected.length; i++) {
      const p = projected[i];
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = rotated[i].color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function tick() {
    if (autoSpin && !mode && !reducedMotion) {
      rotY += 0.004;
      rotX += 0.0008;
    }
    render();
    rafId = requestAnimationFrame(tick);
  }

  function onPointerDown(e) {
    lastX = e.clientX;
    lastY = e.clientY;
    // Right button / Shift / Alt = rotate, otherwise pan/move
    mode = e.shiftKey || e.altKey || e.button === 2 ? 'rotate' : 'pan';
    if (mode === 'pan') {
      autoSpin = false;
    }
    canvas.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!mode) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    if (mode === 'pan') {
      offsetX += dx;
      offsetY += dy;
    } else {
      rotY += dx * 0.005;
      rotX += dy * 0.005;
      rotX = Math.max(-1.4, Math.min(1.4, rotX));
    }

    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerUp() {
    mode = null;
    if (!reducedMotion) {
      autoSpin = true;
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const prevZoom = targetZoom;
    const direction = e.deltaY > 0 ? -1 : 1;
    const nextZoom = Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, targetZoom * (direction > 0 ? 1.12 : 1 / 1.12))
    );

    // Keep point under cursor stable while zooming
    const cx = centerX();
    const cy = centerY();
    const ratio = nextZoom / prevZoom;
    offsetX = mx - (mx - cx) * ratio - width / 2;
    offsetY = my - (my - cy) * ratio - height / 2;
    targetZoom = nextZoom;
  }

  let pinchStart = 0;
  let pinchZoomStart = 1;
  let pinchMidX = 0;
  let pinchMidY = 0;

  function distance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', onWheel, { passive: false });

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        const rect = canvas.getBoundingClientRect();
        pinchStart = distance(e.touches[0], e.touches[1]);
        pinchZoomStart = targetZoom;
        pinchMidX =
          (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
        pinchMidY =
          (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
        mode = null;
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 2 && pinchStart) {
        e.preventDefault();
        const d = distance(e.touches[0], e.touches[1]);
        const prevZoom = targetZoom;
        const nextZoom = Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, pinchZoomStart * (d / pinchStart))
        );
        const cx = centerX();
        const cy = centerY();
        const ratio = nextZoom / Math.max(prevZoom, 0.001);
        offsetX = pinchMidX - (pinchMidX - cx) * ratio - width / 2;
        offsetY = pinchMidY - (pinchMidY - cy) * ratio - height / 2;
        targetZoom = nextZoom;
      }
    },
    { passive: false }
  );

  document.getElementById('resetSphere')?.addEventListener('click', () => {
    targetZoom = 1;
    zoom = 1;
    offsetX = 0;
    offsetY = 0;
    rotX = 0.35;
    rotY = 0.2;
    autoSpin = !reducedMotion;
  });

  window.addEventListener('resize', resize);

  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    new ResizeObserver(() => resize()).observe(canvas.parentElement);
  }

  resize();
  setTimeout(resize, 120);
  setTimeout(resize, 400);
  rafId = requestAnimationFrame(tick);

  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId);
  });
})();
