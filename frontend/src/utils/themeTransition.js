import { flushSync } from 'react-dom';

let isTransitioning = false;

export async function toggleThemeWithWave(currentTheme, setTheme, event) {
  if (isTransitioning) return;

  const isSwitchingToLight = currentTheme === 'dark';
  const nextTheme = isSwitchingToLight ? 'light' : 'dark';

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof document === 'undefined' || !document.startViewTransition || prefersReducedMotion) {
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
    localStorage.setItem('gm_theme', nextTheme);
    return;
  }

  isTransitioning = true;
  document.documentElement.classList.add('theme-transitioning');
  if (isSwitchingToLight) {
    document.documentElement.classList.add('theme-to-light');
  }

  let x = window.innerWidth - 40;
  let y = 40;

  if (event) {
    if (typeof event.clientX === 'number' && typeof event.clientY === 'number' && (event.clientX || event.clientY)) {
      x = event.clientX;
      y = event.clientY;
    } else if (event.currentTarget?.getBoundingClientRect) {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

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
    // Graceful fallback if transition is aborted by browser
  } finally {
    document.documentElement.classList.remove('theme-transitioning', 'theme-to-light');
    isTransitioning = false;
  }
}
