function startShootEffect() {
    const canvas = document.getElementById('shootCanvas');
    if (!canvas) {
        return;
    }

    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const colors = ['#ff7b02', 'lime', 'white', '#800026', '#337ab7'];
    const particles = [];

    const PARTICLE_DENSITY = isMobile ? 32000 : 18000;
    const LINK_DISTANCE = isMobile ? 90 : 120;
    const DRAW_LINKS = !isMobile && !reducedMotion;

    let rafId = 0;
    let running = false;
    let resizeTimer = 0;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    class Particle {
        constructor() {
            this.reset();
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.alpha -= this.decay;

            if (this.alpha <= 0) {
                this.reset();
            }
        }

        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.vx = (Math.random() - 0.5) * 0.3;
            this.vy = (Math.random() - 0.5) * 0.3;
            this.radius = Math.random() * 3 + 2;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = 1;
            this.decay = Math.random() * 0.0005 + 0.0002;
        }

        draw(context) {
            context.globalAlpha = this.alpha;
            context.beginPath();
            context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            context.fillStyle = this.color;
            context.fill();
            context.globalAlpha = 1;
        }
    }

    function initParticles() {
        const count = Math.max(
            12,
            Math.floor((canvas.width * canvas.height) / PARTICLE_DENSITY)
        );

        particles.length = 0;
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }
    }

    function drawLines() {
        if (!DRAW_LINKS) {
            return;
        }

        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < LINK_DISTANCE) {
                    ctx.strokeStyle = `rgba(144,238,144,${1 - dist / LINK_DISTANCE})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
    }

    function renderStaticFrame() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach((p) => p.draw(ctx));
        drawLines();
    }

    function animate() {
        if (!running) {
            return;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach((p) => {
            p.update();
            p.draw(ctx);
        });
        drawLines();
        rafId = requestAnimationFrame(animate);
    }

    function start() {
        if (running || reducedMotion) {
            return;
        }
        running = true;
        rafId = requestAnimationFrame(animate);
    }

    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    resizeCanvas();
    initParticles();
    canvas.classList.add('visible');

    if (reducedMotion) {
        renderStaticFrame();
    } else {
        start();
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stop();
        } else if (!reducedMotion) {
            start();
        }
    });

    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            resizeCanvas();
            initParticles();
            if (!running) {
                renderStaticFrame();
            }
        }, 150);
    });
}
