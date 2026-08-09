/**
 * Inline SVG icons for HUD fabs (currentColor).
 * @param {string} paths inner SVG markup
 * @param {string} [label] accessible title
 */
function svg(paths, label = "") {
  const title = label ? `<title>${label}</title>` : "";
  return `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">${title}${paths}</svg>`;
}

const stroke = `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"`;

export const ICO = {
  play: () =>
    svg(`<polygon points="8,5 19,12 8,19" fill="currentColor" stroke="none"/>`, "開戰"),
  pause: () =>
    svg(
      `<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>`,
      "暫停",
    ),
  resume: () =>
    svg(`<polygon points="8,5 19,12 8,19" fill="currentColor" stroke="none"/>`, "繼續"),
  replay: () =>
    svg(
      `<path ${stroke} d="M4 12a8 8 0 1 0 2.2-5.5"/><polyline ${stroke} points="4 4 4 9 9 9"/>`,
      "再來",
    ),
  pad: () =>
    svg(
      `<rect x="4" y="4" width="16" height="16" rx="1.5" ${stroke}/><path ${stroke} d="M4 12h16M12 4v16"/><path ${stroke} d="M8 8h2M14 14h2"/>`,
      "地板",
    ),
  host: () =>
    svg(
      `<rect x="4" y="8" width="16" height="10" rx="2" ${stroke}/><circle cx="9" cy="13" r="1.2" fill="currentColor"/><circle cx="15" cy="13" r="1.2" fill="currentColor"/><path ${stroke} d="M9 18v2M15 18v2M8 8V6a4 4 0 0 1 8 0v2"/>`,
      "託管",
    ),
  hostOff: () =>
    svg(
      `<rect x="4" y="8" width="16" height="10" rx="2" ${stroke}/><path ${stroke} d="M9 13h6M4 4l16 16"/>`,
      "取消託管",
    ),
  soundOn: () =>
    svg(
      `<polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="currentColor" stroke="none"/><path ${stroke} d="M17 9a4 4 0 0 1 0 6M19.5 7a7 7 0 0 1 0 10"/>`,
      "音效開",
    ),
  soundOff: () =>
    svg(
      `<polygon points="3,9 8,9 13,5 13,19 8,15 3,15" fill="currentColor" stroke="none"/><line x1="16" y1="8" x2="22" y2="16" ${stroke}/><line x1="22" y1="8" x2="16" y2="16" ${stroke}/>`,
      "音效關",
    ),
  more: () =>
    svg(
      `<circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/>`,
      "顯示操控",
    ),
  turret: () =>
    svg(
      `<rect x="6" y="12" width="12" height="7" rx="1" ${stroke}/><circle cx="12" cy="12" r="3.5" ${stroke}/><line x1="12" y1="8.5" x2="12" y2="4" ${stroke}/>`,
      "防禦塔",
    ),
  silo: () =>
    svg(
      `<rect x="7" y="10" width="10" height="9" rx="1" ${stroke}/><rect x="10" y="3" width="4" height="9" rx="1" fill="currentColor"/><path ${stroke} d="M6 8h12"/>`,
      "飛彈塔",
    ),
  extractor: () =>
    svg(
      `<circle cx="12" cy="14" r="5" ${stroke}/><rect x="10.5" y="4" width="3" height="8" rx="0.5" fill="currentColor"/><path ${stroke} d="M8 14h8"/>`,
      "採收站",
    ),
  barracks: () =>
    svg(
      `<path ${stroke} d="M4 18V10l8-5 8 5v8"/><rect x="9" y="12" width="6" height="6" ${stroke}/><line x1="12" y1="12" x2="12" y2="18" ${stroke}/>`,
      "兵營",
    ),
  assault: () =>
    svg(
      `<path ${stroke} d="M5 19l9-9M14 5l5 5-9 9H5v-5z"/><path ${stroke} d="M16 4l4 4"/>`,
      "襲營",
    ),
  intercept: () =>
    svg(
      `<path ${stroke} d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path ${stroke} d="M9 12l2 2 4-4"/>`,
      "攔截",
    ),
  scout: () =>
    svg(
      `<circle cx="10" cy="11" r="3.5" ${stroke}/><path ${stroke} d="M13 14l5 5M6.5 7.5A6 6 0 0 1 16 14"/>`,
      "偵查",
    ),
  air: () =>
    svg(
      `<path ${stroke} d="M12 4l3 6h5l-4 3 2 6-6-3.5L6 19l2-6-4-3h5z" fill="currentColor" fill-opacity="0.2"/>`,
      "空襲",
    ),
  raid: () =>
    svg(
      `<path ${stroke} d="M5 17l7-12 7 12H5z"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/>`,
      "出擊",
    ),
  home: () =>
    svg(
      `<path ${stroke} d="M4 11l8-7 8 7"/><path ${stroke} d="M7 10v9h10v-9"/><rect x="10" y="13" width="4" height="6" ${stroke}/>`,
      "回營",
    ),
  locate: () =>
    svg(
      `<circle cx="12" cy="12" r="3" ${stroke}/><path ${stroke} d="M12 3v2M12 19v2M3 12h2M19 12h2"/><circle cx="12" cy="12" r="7" ${stroke}/>`,
      "鏡頭偵查",
    ),
  explore: () =>
    svg(
      `<circle cx="10" cy="11" r="3.5" ${stroke}/><path ${stroke} d="M13 14l5 5M4 4l3 1M4 8l2-.5"/><path ${stroke} d="M17 6h3v3"/>`,
      "探索",
    ),
  attack: () =>
    svg(
      `<path ${stroke} d="M5 19l9-9M14 5l5 5-9 9H5v-5z"/><path ${stroke} d="M16 4l4 4"/><path ${stroke} d="M4 12h3M8 8v3"/>`,
      "攻擊",
    ),
  defend: () =>
    svg(
      `<path ${stroke} d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path ${stroke} d="M8 12h8M12 9v6"/>`,
      "防守",
    ),
  players: (n) =>
    svg(
      `<text x="12" y="16.5" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor" font-family="system-ui,sans-serif">${n}</text>`,
      `${n} 方`,
    ),
};

/**
 * @param {string} iconHtml
 * @param {string|number} [cost]
 */
export function iconWithCost(iconHtml, cost) {
  if (cost == null || cost === "") return iconHtml;
  return `${iconHtml}<span class="cost">${cost}</span>`;
}
