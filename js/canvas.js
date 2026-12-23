function startScrambleEffect() {
    const canvas = document.getElementById('scrambleCanvas');
    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targetText = 'Senior Software Engineer (PHP / Full-Stack)';
    const symbols = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/@#$%&';

    let frames = 0;
    let rafId = 0;
    let running = false;
    let mouse = { x: -9999, y: -9999 };

    const particles = targetText.split('').map((char, index) => ({
        current: reducedMotion ? char : '',
        target: char,
        isDone: char === ' ' || reducedMotion,
        delay: index * 5,
        locked: char === ' ' || reducedMotion,
        x: 0,
        w: 0
    }));

    function resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();

        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame() {
        const rect = canvas.getBoundingClientRect();
        ctx.clearRect(0, 0, rect.width, rect.height);

        const fontSize = 18;
        ctx.font = `bold ${fontSize}px monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#44ff44';

        const step = rect.width / particles.length;
        let x = 0;
        const y = rect.height / 2;
        let allDone = true;

        particles.forEach((p) => {
            const isSpace = p.target === ' ';
            const w = isSpace ? step * 0.5 : step;

            p.x = x;
            p.w = w;

            const hovered =
                mouse.x >= x &&
                mouse.x <= x + w &&
                mouse.y >= y - fontSize &&
                mouse.y <= y + fontSize;

            if (hovered && p.target !== ' ') {
                p.locked = false;
                p.isDone = false;
            }

            if (!reducedMotion && frames > p.delay && !p.locked) {
                p.current = symbols[Math.floor(Math.random() * symbols.length)];
                allDone = false;

                if (frames > p.delay + 40 && Math.random() < 0.05 && !hovered) {
                    p.current = p.target;
                    p.isDone = true;
                    p.locked = true;
                }
            } else if (!p.locked) {
                p.current = '';
                allDone = false;
            } else {
                p.current = p.target;
            }

            ctx.fillText(p.current, x, y);
            x += w;
        });

        frames++;

        if (!allDone || mouse.x > -9990) {
            rafId = requestAnimationFrame(drawFrame);
        } else {
            running = false;
            rafId = 0;
        }
    }

    function start() {
        if (running) {
            return;
        }
        running = true;
        rafId = requestAnimationFrame(drawFrame);
    }

    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    resizeCanvas();
    window.addEventListener('resize', () => {
        resizeCanvas();
        if (!running) {
            drawFrame();
            stop();
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        if (!running && !reducedMotion) {
            start();
        }
    });

    canvas.addEventListener('mouseleave', () => {
        mouse.x = -9999;
        mouse.y = -9999;
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stop();
        } else if (!reducedMotion) {
            start();
        } else {
            drawFrame();
            stop();
        }
    });

    if (reducedMotion) {
        drawFrame();
        stop();
    } else {
        start();
    }
}
