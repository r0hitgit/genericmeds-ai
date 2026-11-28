/**
 * Circular wave theme transition utility.
 * Uses native View Transitions API with clip-path circle animation when supported,
 * and falls back to a smooth CSS circular ripple overlay for unsupported browsers.
 */

export function toggleThemeWithWave(currentTheme, setTheme, event) {
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-theme-transitioning')) {
    return;
  }

  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

  // Extract origin coordinates (x, y) from click event or element center
  let x = window.innerWidth - 48;
  let y = 48;

  if (event) {
    if (typeof event.clientX === 'number' && typeof event.clientY === 'number' && (event.clientX || event.clientY)) {
      x = event.clientX;
      y = event.clientY;
    } else if (event.currentTarget && event.currentTarget.getBoundingClientRect) {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  // Calculate distance to the farthest corner of the viewport
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Native View Transitions API (Chrome 111+, Edge 111+, Safari 18+)
  if (typeof document !== 'undefined' && document.startViewTransition && !prefersReducedMotion) {
    document.documentElement.setAttribute('data-theme-transitioning', 'true');

    const transition = document.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      setTheme(nextTheme);
      localStorage.setItem('gm_theme', nextTheme);
    });

    transition.ready.then(() => {
      // Circular wave reveal on the incoming new theme snapshot
      const anim = document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );

      // Expanding wave ripple ring along the wavefront
      createWaveRipple(x, y, endRadius, 480);

      anim.onfinish = () => {
        document.documentElement.removeAttribute('data-theme-transitioning');
      };
    });

    transition.finished.catch(() => {
      document.documentElement.removeAttribute('data-theme-transitioning');
    });

    return;
  }

  // 2. Fallback circular wave animation for browsers without View Transitions
  if (!prefersReducedMotion && typeof document !== 'undefined') {
    createFallbackCircularWave(nextTheme, x, y, endRadius, setTheme);
  } else {
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
    localStorage.setItem('gm_theme', nextTheme);
  }
}

function createWaveRipple(x, y, endRadius, durationMs) {
  if (typeof document === 'undefined') return;

  const ring = document.createElement('div');
  ring.className = 'theme-wave-ring';
  ring.style.boxSizing = 'border-box';
  ring.style.position = 'fixed';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.style.width = '0px';
  ring.style.height = '0px';
  ring.style.borderRadius = '50%';
  ring.style.border = '2px solid var(--terracotta-500)';
  ring.style.boxShadow = '0 0 24px 6px rgba(184, 66, 24, 0.45), inset 0 0 16px rgba(184, 66, 24, 0.2)';
  ring.style.transform = 'translate(-50%, -50%)';
  ring.style.pointerEvents = 'none';
  ring.style.zIndex = '9999999';
  ring.style.opacity = '1';

  document.body.appendChild(ring);

  const ringAnim = ring.animate(
    [
      { width: '0px', height: '0px', opacity: 1 },
      { width: `${endRadius * 2}px`, height: `${endRadius * 2}px`, opacity: 0 },
    ],
    {
      duration: durationMs,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    }
  );

  ringAnim.onfinish = () => {
    ring.remove();
  };
}

function createFallbackCircularWave(nextTheme, x, y, endRadius, setTheme) {
  if (typeof document === 'undefined') return;

  const overlay = document.createElement('div');
  overlay.className = 'theme-wave-fallback';
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.zIndex = '999999';
  overlay.style.pointerEvents = 'none';
  overlay.style.backgroundColor = nextTheme === 'dark' ? '#12100e' : '#faf8f5';
  overlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  document.body.appendChild(overlay);

  createWaveRipple(x, y, endRadius, 450);

  const anim = overlay.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${endRadius}px at ${x}px ${y}px)` },
    ],
    {
      duration: 450,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    }
  );

  anim.onfinish = () => {
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
    localStorage.setItem('gm_theme', nextTheme);
    overlay.remove();
  };
}
