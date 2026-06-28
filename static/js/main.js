// PhishGuard AI - main.js (Google Antigravity Spiral Vortex Engine)

// ── 0. Global Diagnostic Error Handler ──
window.onerror = function(message, source, lineno, colno, error) {
  const div = document.createElement('div');
  div.style.position = 'fixed';
  div.style.top = '0';
  div.style.left = '0';
  div.style.width = '100%';
  div.style.background = '#ea4335';
  div.style.color = '#fff';
  div.style.padding = '12px';
  div.style.zIndex = '99999';
  div.style.fontFamily = 'monospace';
  div.style.fontSize = '12px';
  div.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
  div.innerHTML = `<strong>Front-end Error Detected:</strong> ${message} at <u>${source}:${lineno}:${colno}</u>`;
  document.body.appendChild(div);
  return false;
};

document.addEventListener('DOMContentLoaded', function() {
  
  // ── 1. Navbar Glass Scroll Effect ──
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }, { passive: true });
  }

  // ── 2. Scroll Reveal Intersection Observer ──
  const revealElements = document.querySelectorAll('.scroll-reveal, .scroll-stagger');
  if ('IntersectionObserver' in window && revealElements.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target); // Reveal only once
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(el => {
      observer.observe(el);
    });
  } else {
    revealElements.forEach(el => el.classList.add('is-visible'));
  }

  // ── 3. Mobile Hamburger Navigation ──
  window.toggleNav = function() {
    const mob = document.getElementById('mobile-nav');
    const burger = document.getElementById('hamburger');
    if (mob && burger) {
      mob.classList.toggle('open');
      burger.classList.toggle('active');
    }
  };

  window.closeNav = function() {
    const mob = document.getElementById('mobile-nav');
    const burger = document.getElementById('hamburger');
    if (mob && burger) {
      mob.classList.remove('open');
      burger.classList.remove('active');
    }
  };

  // ── 4. Google Antigravity Spiral Vortex & Water Simulation ──
  const canvas = document.getElementById('swirl-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }, { passive: true });

    // Interactive Click Ripples
    const ripples = [];
    window.addEventListener('click', (e) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        maxRadius: 110 + Math.random() * 60,
        speed: 2.2 + Math.random() * 1.5,
        opacity: 0.6
      });
    }, { passive: true });

    // Global rotation for the vortex arms
    let vortexAngle = 0;
    
    // Wave parameters (subtle water waves at bottom)
    let waveTime = 0;

    // Spiral Vortex Particle definition
    class SwirlParticle {
      constructor() {
        this.reset(true);
      }

      reset(init = false) {
        this.cx = width / 2;
        this.cy = height / 2;
        
        // Max radius is half the diagonal
        this.maxR = Math.sqrt(width * width + height * height) * 0.55;
        
        // Randomize starting radius. If init, distribute them across the screen; if reset, start near center
        this.r = init ? Math.random() * this.maxR : 10 + Math.random() * 40;
        
        // Angle offsets
        this.theta0 = Math.random() * Math.PI * 2;
        
        // Radial speed (outward speed)
        this.speed = 0.4 + Math.random() * 1.2;
        
        // Visual size
        this.length = 5 + Math.random() * 8;
        this.thickness = 1.0 + Math.random() * 1.6;
        
        // Opacity amplitude phase
        this.phase = Math.random() * Math.PI * 2;
      }

      update() {
        this.cx = width / 2;
        this.cy = height / 2;
        this.r += this.speed;
        
        if (this.r > this.maxR) {
          this.reset(false);
        }
      }

      draw() {
        // spiralStrength governs the wind curvature of the spiral arms
        const spiralStrength = 0.0065;
        const theta = this.theta0 + spiralStrength * this.r + vortexAngle;

        // Position coordinates
        const x = this.cx + this.r * Math.cos(theta);
        const y = this.cy + this.r * Math.sin(theta);

        // Tangent vector derivative (dx/dr, dy/dr)
        const vx = Math.cos(theta) - this.r * spiralStrength * Math.sin(theta);
        const vy = Math.sin(theta) + this.r * spiralStrength * Math.cos(theta);

        // Normalize tangent vector
        const len = Math.sqrt(vx * vx + vy * vy);
        if (len === 0) return;
        const tx = vx / len;
        const ty = vy / len;

        // Color based on distance r from center (Blue -> Purple -> Red -> Yellow)
        const ratio = this.r / this.maxR;
        let r, g, b;
        if (ratio < 0.28) {
          const u = ratio / 0.28;
          r = Math.round((1 - u) * 66 + u * 160);
          g = Math.round((1 - u) * 133 + u * 78);
          b = Math.round((1 - u) * 244 + u * 246);
        } else if (ratio < 0.56) {
          const u = (ratio - 0.28) / 0.28;
          r = Math.round((1 - u) * 160 + u * 234);
          g = Math.round((1 - u) * 78 + u * 67);
          b = Math.round((1 - u) * 246 + u * 53);
        } else {
          const u = Math.min(1.0, (ratio - 0.56) / 0.44);
          r = Math.round((1 - u) * 234 + u * 251);
          g = Math.round((1 - u) * 67 + u * 188);
          b = Math.round((1 - u) * 53 + u * 5);
        }

        // Fade transitions
        let opacity = 0.55;
        if (this.r < 50) {
          opacity = ((this.r - 10) / 40) * 0.55;
        } else if (ratio > 0.82) {
          opacity = ((1.0 - ratio) / 0.18) * 0.55;
        }
        
        opacity *= 0.8 + 0.2 * Math.sin(this.r * 0.05 + this.phase);
        if (opacity < 0) opacity = 0;

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        ctx.lineWidth = this.thickness;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(x - tx * this.length, y - ty * this.length);
        ctx.lineTo(x + tx * this.length, y + ty * this.length);
        ctx.stroke();
      }
    }

    // Background Dust Particles (tiny light-gray dots)
    class DustParticle {
      constructor() {
        this.reset(true);
      }

      reset(init = false) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.radius = 0.4 + Math.random() * 0.8;
        this.speedX = (Math.random() - 0.5) * 0.15;
        this.speedY = -0.1 - Math.random() * 0.2; // drift slowly upward
        this.opacity = 0.15 + Math.random() * 0.25;
        this.phase = Math.random() * Math.PI * 2;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        
        if (this.y < -10 || this.x < -10 || this.x > width + 10) {
          this.reset(false);
          this.y = height + 5;
        }
      }

      draw() {
        const alpha = this.opacity * (0.8 + 0.2 * Math.sin(waveTime * 2 + this.phase));
        ctx.fillStyle = `rgba(180, 190, 210, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const swirlParticles = [];
    const maxSwirlParticles = 380; // Dense swirl matching screenshot
    for (let i = 0; i < maxSwirlParticles; i++) {
      swirlParticles.push(new SwirlParticle());
    }

    const dustParticles = [];
    const maxDustParticles = 220; // Background dust matching screenshot
    for (let i = 0; i < maxDustParticles; i++) {
      dustParticles.push(new DustParticle());
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      // 1. Update and draw background dust
      for (let i = 0; i < dustParticles.length; i++) {
        const d = dustParticles[i];
        d.update();
        d.draw();
      }

      // Rotate vortex slowly
      vortexAngle -= 0.0012;

      // 2. Update and draw spiral vortex dashes
      for (let i = 0; i < swirlParticles.length; i++) {
        const p = swirlParticles[i];
        p.update();
        p.draw();
      }

      // 3. Draw overlapping ocean water waves at the bottom (very subtle)
      waveTime += 0.008;
      
      // Wave 1: Google Blue
      ctx.fillStyle = 'rgba(66, 133, 244, 0.04)';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 15) {
        const y = height - 25 + Math.sin(x * 0.004 + waveTime) * 10 + Math.cos(x * 0.0015 + waveTime * 0.5) * 4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.fill();

      // Wave 2: Google Purple
      ctx.fillStyle = 'rgba(160, 78, 246, 0.02)';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 15) {
        const y = height - 20 + Math.sin(x * 0.006 - waveTime * 0.7) * 8 + Math.cos(x * 0.0025 + waveTime * 0.6) * 3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.fill();

      // 4. Draw & update interactive ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += r.speed;
        r.opacity = (1 - r.radius / r.maxRadius) * 0.6;
        if (r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        // Ripple ring 1 (Cyan/Blue)
        ctx.strokeStyle = `rgba(66, 133, 244, ${r.opacity})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Ripple ring 2 (Purple offset)
        if (r.radius > 16) {
          ctx.strokeStyle = `rgba(160, 78, 246, ${r.opacity * 0.5})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius - 16, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      requestAnimationFrame(animate);
    }

    animate();
  }
});
