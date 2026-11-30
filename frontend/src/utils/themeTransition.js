import { flushSync } from 'react-dom';

let isTransitioning = false;

export async function toggleThemeWithWave(currentTheme, setTheme, coordsOrEvent) {
  if (isTransitioning) return;

  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  const isToDark = nextTheme === 'dark';

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reduced motion: instant toggle without animation
  if (prefersReducedMotion) {
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
    localStorage.setItem('gm_theme', nextTheme);
    return;
  }

  isTransitioning = true;

  // Resolve (x, y) coordinates with exact precision from caller or button icon rect
  let x = typeof window !== 'undefined' ? window.innerWidth / 2 : 0;
  let y = typeof window !== 'undefined' ? window.innerHeight / 2 : 0;

  if (coordsOrEvent) {
    if (typeof coordsOrEvent.x === 'number' && typeof coordsOrEvent.y === 'number') {
      x = coordsOrEvent.x;
      y = coordsOrEvent.y;
    } else if (coordsOrEvent.currentTarget) {
      const icon = coordsOrEvent.currentTarget.querySelector?.('svg') || coordsOrEvent.currentTarget;
      const rect = icon.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (coordsOrEvent.target) {
      const icon = coordsOrEvent.target.closest?.('button')?.querySelector?.('svg') || coordsOrEvent.target;
      const rect = icon.getBoundingClientRect?.() || { left: 0, top: 0, width: 0, height: 0 };
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (coordsOrEvent.touches && coordsOrEvent.touches[0]) {
      x = coordsOrEvent.touches[0].clientX;
      y = coordsOrEvent.touches[0].clientY;
    } else if (typeof coordsOrEvent.clientX === 'number' && typeof coordsOrEvent.clientY === 'number' && (coordsOrEvent.clientX || coordsOrEvent.clientY)) {
      x = coordsOrEvent.clientX;
      y = coordsOrEvent.clientY;
    }
  }

  const vw = typeof window !== 'undefined' ? (window.visualViewport?.width || window.innerWidth) : 0;
  const vh = typeof window !== 'undefined' ? (window.visualViewport?.height || window.innerHeight) : 0;

  const endRadius = Math.hypot(
    Math.max(x, vw - x),
    Math.max(y, vh - y)
  );

  const transitionAttr = isToDark ? 'to-dark' : 'to-light';

  // 1. Native View Transitions API (Chrome Desktop/Android, Safari 18+)
  if (typeof document !== 'undefined' && document.startViewTransition) {
    document.documentElement.classList.add('theme-transitioning');
    document.documentElement.setAttribute('data-theme-transition', transitionAttr);

    try {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          document.documentElement.setAttribute('data-theme', nextTheme);
          setTheme(nextTheme);
          localStorage.setItem('gm_theme', nextTheme);
        });
      });

      await transition.ready;

      const origin = `${x}px ${y}px`;
      const expandPath = [
        `circle(0px at ${origin})`,
        `circle(${endRadius}px at ${origin})`,
      ];
      const contractPath = [
        `circle(${endRadius}px at ${origin})`,
        `circle(0px at ${origin})`,
      ];

      // Light -> Dark: new dark snapshot expands from toggle key (0px -> endRadius)
      // Dark -> Light: old dark snapshot contracts back along same path into toggle key (endRadius -> 0px)
      const targetPseudo = isToDark
        ? '::view-transition-new(root)'
        : '::view-transition-old(root)';

      const keyframes = isToDark
        ? { clipPath: expandPath }
        : { clipPath: contractPath };

      document.documentElement.animate(keyframes, {
        duration: 450,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        pseudoElement: targetPseudo,
      });

      await transition.finished;
    } catch {
      // Transition aborted or failed
    } finally {
      document.documentElement.classList.remove('theme-transitioning');
      document.documentElement.removeAttribute('data-theme-transition');
      isTransitioning = false;
    }
    return;
  }

  // 2. Hardware-accelerated circular wave fallback for Mobile WebKit / Safari (iOS 15-17) / Firefox
  if (typeof document !== 'undefined') {
    runFallbackWave(isToDark, nextTheme, x, y, endRadius, setTheme);
  }
}

function runFallbackWave(isToDark, nextTheme, x, y, endRadius, setTheme) {
  const origin = `${x}px ${y}px`;
  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.width = '100vw';
  overlay.style.height = '100dvh';
  overlay.style.zIndex = '999999';
  overlay.style.pointerEvents = 'none';
  overlay.style.backgroundColor = '#12100e';

  if (isToDark) {
    overlay.style.clipPath = `circle(0px at ${origin})`;
    document.documentElement.appendChild(overlay);

    const anim = overlay.animate(
      [
        { clipPath: `circle(0px at ${origin})` },
        { clipPath: `circle(${endRadius}px at ${origin})` },
      ],
      {
        duration: 450,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      setTheme('dark');
      localStorage.setItem('gm_theme', 'dark');
      overlay.remove();
      isTransitioning = false;
    };
  } else {
    // Switch underlying DOM to light immediately, then contract dark overlay into button
    document.documentElement.setAttribute('data-theme', 'light');
    setTheme('light');
    localStorage.setItem('gm_theme', 'light');

    overlay.style.clipPath = `circle(${endRadius}px at ${origin})`;
    document.documentElement.appendChild(overlay);

    const anim = overlay.animate(
      [
        { clipPath: `circle(${endRadius}px at ${origin})` },
        { clipPath: `circle(0px at ${origin})` },
      ],
      {
        duration: 450,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => {
      overlay.remove();
      isTransitioning = false;
    };
  }
}
