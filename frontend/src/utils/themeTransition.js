/**
 * Buttery smooth circular wave theme transition utility.
 * - Light -> Dark: Expanding circular wave outward from click origin to corners.
 * - Dark -> Light: Retracts / collapses along the exact same circular path back into the button.
 * Uses native View Transitions API when supported with seamless fallback.
 */

export function toggleThemeWithWave(currentTheme, setTheme, event) {
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-theme-transitioning')) {
    return;
  }

  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  const isToDark = nextTheme === 'dark';
  const transitionType = isToDark ? 'to-dark' : 'to-light';

  // Extract origin coordinates (x, y) from event or fallback to top-right
  let x = window.innerWidth - 48;
  let y = 48;

  if (event) {
    if (event.touches && event.touches[0]) {
      x = event.touches[0].clientX;
      y = event.touches[0].clientY;
    } else if (typeof event.clientX === 'number' && typeof event.clientY === 'number' && (event.clientX || event.clientY)) {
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
    document.documentElement.setAttribute('data-theme-transition', transitionType);

    const transition = document.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      setTheme(nextTheme);
      localStorage.setItem('gm_theme', nextTheme);
    });

    const cleanup = () => {
      document.documentElement.removeAttribute('data-theme-transitioning');
      document.documentElement.removeAttribute('data-theme-transition');
    };

    transition.ready.then(() => {
      const circleOrigin = `${x}px ${y}px`;
      const expandPath = [
        `circle(0px at ${circleOrigin})`,
        `circle(${endRadius}px at ${circleOrigin})`,
      ];
      const collapsePath = [
        `circle(${endRadius}px at ${circleOrigin})`,
        `circle(0px at ${circleOrigin})`,
      ];

      // Light -> Dark: new dark layer expands from button (0px -> endRadius)
      // Dark -> Light: old dark layer retracts into button along same path (endRadius -> 0px)
      const targetPseudo = isToDark
        ? '::view-transition-new(root)'
        : '::view-transition-old(root)';

      const keyframes = isToDark ? { clipPath: expandPath } : { clipPath: collapsePath };

      const anim = document.documentElement.animate(keyframes, {
        duration: 480,
        easing: 'cubic-bezier(0.4, 0, 0.15, 1)',
        pseudoElement: targetPseudo,
      });

      // Wavefront ripple ring along the wavefront
      createWaveRipple(x, y, endRadius, 480, isToDark ? 'expand' : 'contract');

      anim.onfinish = cleanup;
    }).catch(cleanup);

    transition.finished.then(cleanup).catch(cleanup);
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

function createWaveRipple(x, y, endRadius, durationMs, direction = 'expand') {
  if (typeof document === 'undefined') return;

  const ring = document.createElement('div');
  ring.className = 'theme-wave-ring';
  ring.style.boxSizing = 'border-box';
  ring.style.position = 'fixed';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.style.borderRadius = '50%';
  ring.style.border = '2px solid rgba(214, 122, 78, 0.65)';
  ring.style.boxShadow = '0 0 24px 6px rgba(184, 66, 24, 0.35), inset 0 0 16px rgba(184, 66, 24, 0.2)';
  ring.style.transform = 'translate(-50%, -50%)';
  ring.style.pointerEvents = 'none';
  ring.style.zIndex = '9999999';

  document.body.appendChild(ring);

  const keyframes = direction === 'expand'
    ? [
        { width: '0px', height: '0px', opacity: 0.9 },
        { width: `${endRadius * 2}px`, height: `${endRadius * 2}px`, opacity: 0 },
      ]
    : [
        { width: `${endRadius * 2}px`, height: `${endRadius * 2}px`, opacity: 0 },
        { width: `${endRadius * 1.5}px`, height: `${endRadius * 1.5}px`, opacity: 0.85, offset: 0.2 },
        { width: '0px', height: '0px', opacity: 0 },
      ];

  const ringAnim = ring.animate(keyframes, {
    duration: durationMs,
    easing: 'cubic-bezier(0.4, 0, 0.15, 1)',
  });

  ringAnim.onfinish = () => {
    ring.remove();
  };
}

function createFallbackCircularWave(nextTheme, x, y, endRadius, setTheme) {
  if (typeof document === 'undefined') return;

  const isToDark = nextTheme === 'dark';
  const overlay = document.createElement('div');
  overlay.className = 'theme-wave-fallback';
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.zIndex = '999999';
  overlay.style.pointerEvents = 'none';
  overlay.style.backgroundColor = '#12100e';

  const circleOrigin = `${x}px ${y}px`;

  if (isToDark) {
    overlay.style.clipPath = `circle(0px at ${circleOrigin})`;
    document.body.appendChild(overlay);

    createWaveRipple(x, y, endRadius, 480, 'expand');

    const anim = overlay.animate(
      [
        { clipPath: `circle(0px at ${circleOrigin})` },
        { clipPath: `circle(${endRadius}px at ${circleOrigin})` },
      ],
      {
        duration: 480,
        easing: 'cubic-bezier(0.4, 0, 0.15, 1)',
      }
    );

    anim.onfinish = () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      setTheme('dark');
      localStorage.setItem('gm_theme', 'dark');
      overlay.remove();
    };
  } else {
    // Dark -> Light: Switch DOM theme underneath immediately,
    // and dark overlay retracts along same path back into button
    document.documentElement.setAttribute('data-theme', 'light');
    setTheme('light');
    localStorage.setItem('gm_theme', 'light');

    overlay.style.clipPath = `circle(${endRadius}px at ${circleOrigin})`;
    document.body.appendChild(overlay);

    createWaveRipple(x, y, endRadius, 480, 'contract');

    const anim = overlay.animate(
      [
        { clipPath: `circle(${endRadius}px at ${circleOrigin})` },
        { clipPath: `circle(0px at ${circleOrigin})` },
      ],
      {
        duration: 480,
        easing: 'cubic-bezier(0.4, 0, 0.15, 1)',
      }
    );

    anim.onfinish = () => {
      overlay.remove();
    };
  }
}
