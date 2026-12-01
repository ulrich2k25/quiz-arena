export const devices = [
  { name: 'Smartphone', width: 390, height: 844 },
  { name: 'Tablet Portrait', width: 820, height: 1180 },
  { name: 'Tablet Landscape', width: 1180, height: 820 },
  { name: 'Mac', width: 1512, height: 982 },
  { name: 'Full HD', width: 1920, height: 1080 },
  { name: '4K', width: 3840, height: 2160 },
];

export async function inspectLayout(page, device) {
  return page.evaluate(({ name }) => {
    const root = document.querySelector('.qa-live');

    if (!root) {
      return { device: name, status: 'NOT_IN_GAME' };
    }

    const panels = [
      '.qa-game-panel',
      '.qa-leaderboard',
      '.qa-final-actions',
      '.qa-round-result',
      '.qa-question-slot',
      '.qa-answer-slot',
      '.qa-ready-buzzer',
      '.qa-confirm',
      '.qa-live-header',
    ];

    const issues = [];

    for (const selector of panels) {
      for (const element of root.querySelectorAll(selector)) {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);

        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          !rect.width ||
          !rect.height
        ) continue;

        const overflowY = Math.max(
          0, element.scrollHeight - element.clientHeight
        );

        const overflowX = Math.max(
          0, element.scrollWidth - element.clientWidth
        );

        if (
          rect.bottom > innerHeight + 1 ||
          rect.right > innerWidth + 1 ||
          rect.top < -1 ||
          rect.left < -1 ||
          overflowY > 1 ||
          overflowX > 1
        ) {
          issues.push({
            selector,
            bottom: Math.round(rect.bottom),
            overflowY,
            overflowX,
            cssOverflowY: style.overflowY,
            cssOverflowX: style.overflowX,
            clientHeight: element.clientHeight,
            scrollHeight: element.scrollHeight,
          });
        }
      }
    }


    if (
      name === 'Tablet Landscape' &&
      root.dataset.mode === 'HYBRID' &&
      root.dataset.phase === 'ANSWERING' &&
      root.dataset.hasTurn === 'false'
    ) {
      const selectors = [
        '.qa-live-header',
        '.qa-game-panel',
        '.qa-round',
        '.qa-round-status',
        '.qa-active-player',
        '.qa-question-slot',
        '.qa-question-content',
        '.qa-ready-buzzer',
        '.qa-accepted-buzzer',
        '.qa-answer-slot',
        '.qa-answer-grid',
        '.qa-leaderboard',
      ];

      for (const selector of selectors) {
        const el = root.querySelector(selector);
        if (!el) continue;

        const r = el.getBoundingClientRect();
        const c = getComputedStyle(el);

        issues.push({
          diagnostic: selector,
          height: Math.round(r.height),
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          display: c.display,
          minHeight: c.minHeight,
          paddingTop: c.paddingTop,
          paddingBottom: c.paddingBottom,
          marginTop: c.marginTop,
          marginBottom: c.marginBottom,
          gap: c.gap,
          flexShrink: c.flexShrink,
        });
      }
    }

    const pageOverflowY = Math.max(
      0, document.documentElement.scrollHeight - innerHeight
    );

    const pageOverflowX = Math.max(
      0, document.documentElement.scrollWidth - innerWidth
    );

    return {
      device: name,
      mode: root.dataset.mode,
      phase: root.dataset.phase,
      broadcast: root.dataset.broadcast,
      immersive: root.dataset.immersive,
      pageOverflowY,
      pageOverflowX,
      issues,
      status:
        pageOverflowY > 1 ||
        pageOverflowX > 1 ||
        issues.length
          ? 'CHECK_REQUIRED'
          : 'PASS',
    };
  }, device);
}
