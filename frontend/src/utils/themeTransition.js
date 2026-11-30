import { flushSync } from 'react-dom';

let isTransitioning = false;

export async function toggleThemeWithWave(currentTheme, setTheme, coordsOrEvent) {
  if (isTransitioning) return;

  const isSwitchingToLight = currentTheme === 'dark';
  const nextTheme = isSwitchingToLight ? 'light' : 'dark';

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

  // Resolve (x, y) coordinates with 100% precision from caller or button rect
  let x = typeof window !== 'undefined' ? window.innerWidth / 2 : 0;
  let y = typeof window !== 'undefined' ? window.innerHeight / 2 : 0;

  if (coordsOrEvent) {
    if (typeof coordsOrEvent.x === 'number' && typeof coordsOrEvent.y === 'number') {
      x = coordsOrEvent.x;
      y = coordsOrEvent.y;
    } else if (coordsOrEvent.currentTarget?.getBoundingClientRect) {
      const rect = coordsOrEvent.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (typeof coordsOrEvent.clientX === 'number' && typeof coordsOrEvent.clientY === 'number' && (coordsOrEvent.clientX || coordsOrEvent.clientY)) {
      x = coordsOrEvent.clientX;
      y = coordsOrEvent.clientY;
    } else if (coordsOrEvent.target?.getBoundingClientRect) {
      const rect = coordsOrEvent.target.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  // 1. Native View Transitions API (Chrome Desktop/Android, Safari 18+)
  if (typeof document !== 'undefined' && document.startViewTransition) {
    document.documentElement.classList.add('theme-transitioning');
    if (isSwitchingToLight) {
      document.documentElement.classList.add('theme-to-light');
    }

    try {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          document.documentElement.setAttribute('data-theme', nextTheme);
          setTheme(nextTheme);
          localStorage.setItem('gm_theme', nextTheme);
        });
      });

      await transition.ready;

      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath: isSwitchingToLight ? [...clipPath].reverse() : clipPath,
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: isSwitchingToLight
            ? '::view-transition-old(root)'
            : '::view-transition-new(root)',
        }
      );

      await transition.finished;
    } catch {
      // Transition aborted or failed
    } finally {
      document.documentElement.classList.remove('theme-transitioning', 'theme-to-light');
      isTransitioning = false;
    }
    return;
  }

  // 2. Hardware-accelerated circular wave fallback for Mobile WebKit / Safari (iOS 15-17) / Firefox
  if (typeof document !== 'undefined') {
    runFallbackWave(nextTheme, isSwitchingToLight, x, y, endRadius, setTheme);
  }
}

function runFallbackWave(nextTheme, isSwitchingToLight, x, y, endRadius, setTheme) {
  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100vw';
  overlay.style.height = '100dvh';
  overlay.style.zIndex = '999999';
  overlay.style.pointerEvents = 'none';
  overlay.style.backgroundColor = '#12100e';

  const origin = `${x}px ${y}px`;

  if (!isSwitchingToLight) {
    // Light -> Dark: Expanding circular wave from button
    overlay.style.clipPath = `circle(0px at ${origin})`;
    document.body.appendChild(overlay);

    const anim = overlay.animate(
      [
        { clipPath: `circle(0px at ${origin})` },
        { clipPath: `circle(${endRadius}px at ${origin})` },
      ],
      {
        duration: 420,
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
    // Dark -> Light: DOM updates underneath, dark layer contracts back into button
    document.documentElement.setAttribute('data-theme', 'light');
    setTheme('light');
    localStorage.setItem('gm_theme', 'light');

    overlay.style.clipPath = `circle(${endRadius}px at ${origin})`;
    document.body.appendChild(overlay);

    const anim = overlay.animate(
      [
        { clipPath: `circle(${endRadius}px at ${origin})` },
        { clipPath: `circle(0px at ${origin})` },
      ],
      {
        duration: 420,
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
