'use strict';

/* ==========================================================================
   Pantau Gempa Indonesia - Operational Seismic Monitoring Web App
   Live USGS FDSN API + Auto-Polling + Split-Pane Leaflet Map + Chart.js
   ========================================================================== */

const USGS_BASE_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const BBOX = {
  minlatitude: -11,
  maxlatitude: 6,
  minlongitude: 95,
  maxlongitude: 141
};
const INDONESIA_BOUNDS = [[-11, 95], [6, 141]];
const INDONESIA_PLACE_RE = /Indonesia|Banda Sea|Molucca Sea|Ceram Sea|Seram|Halmahera|Sumatra|Java|Sulawesi|Sunda|Flores|Savu|Bali Sea|Minahasa|Talaud|Kepulauan|Arafura|Timor Sea|Papua|Irian/i;

const ZONE_ORDER = [
  'Bali & Nusa Tenggara',
  'Maluku & Laut Banda',
  'Sumatera',
  'Papua',
  'Sulawesi',
  'Jawa & Selat Sunda',
  'Kalimantan'
];

const ZONE_COLORS = {
  'Bali & Nusa Tenggara': '#338ced',
  'Maluku & Laut Banda': '#e76624',
  'Sumatera': '#00a888',
  'Papua': '#d28e05',
  'Sulawesi': '#e24d8b',
  'Jawa & Selat Sunda': '#0aac23',
  'Kalimantan': '#9887ef'
};

// Verified real USGS snapshot (captured 15 Dec 2026 UTC) used ONLY if live USGS fetch fails.
const USGS_SNAPSHOT_DATE_LABEL = '15 Des 2026';
const USGS_FALLBACK_SNAPSHOT = [
  ['us7000u6bu', 4.9, 10, -6.289, 102.296, 1797343526654, '271 km SSW of Pagar Alam, Indonesia'],
  ['us7000u69t', 4.7, 39.5, 1.299, 126.378, 1797311706871, '125 km WNW of Ternate, Indonesia'],
  ['us7000u642', 4.6, 10, -8.21, 118.591, 1797246405530, '31 km NNW of Bima, Indonesia'],
  ['us7000u62h', 4.3, 180.1, -8.403, 122.619, 1797210272452, '50 km ENE of Maumere, Indonesia'],
  ['us7000u5yi', 4.5, 115.3, -4.064, 129.147, 1797141998071, '83 km SSE of Amahai, Indonesia'],
  ['us7000u5wd', 4.5, 10, -1.166, 138.684, 1797104327454, '268 km NW of Abepura, Indonesia'],
  ['us7000u5ua', 5.4, 51.3, 2.803, 126.569, 1797074440920, '199 km NW of Tobelo, Indonesia'],
  ['us7000u5tm', 4.6, 46.6, 2.708, 126.719, 1797063456287, '179 km NW of Tobelo, Indonesia'],
  ['us7000u5sj', 4.6, 10, -9.706, 107.961, 1797045935187, '247 km SSW of Cilacap, Indonesia'],
  ['us7000u5s0', 5.0, 35, 2.74, 126.757, 1797038431651, '178 km NW of Tobelo, Indonesia'],
  ['us6000uhhj', 5.1, 10, -7.956, 130.29, 1796919733584, 'Pulau Pulau Tanimbar, Indonesia'],
  ['us6000uheb', 4.5, 10, 5.105, 95.693, 1796871407734, '42 km SW of Sigli, Indonesia'],
  ['us6000uhb3', 5.0, 64.4, -8.591, 111.498, 1796839283179, '61 km SSW of Trenggalek, Indonesia'],
  ['us6000uh7f', 4.5, 38.1, -6.379, 104.523, 1796817792739, '133 km SW of Bandar Lampung, Indonesia'],
  ['us6000uh70', 4.6, 35, -6.071, 131.425, 1796810095331, '154 km WSW of Tual, Indonesia'],
  ['us6000uh1e', 4.6, 159.5, 0.063, 123.637, 1796760609559, '82 km SE of Gorontalo, Indonesia'],
  ['us6000ugww', 5.0, 10, -8.338, 116.715, 1796691825602, '18 km NNE of Labuan Lombok, Indonesia'],
  ['us6000ug8f', 4.6, 127.8, -0.104, 123.104, 1796627425624, '71 km S of Gorontalo, Indonesia'],
  ['us7000u64t', 4.2, 35, -1.039, 134.56, 1796604547546, '58 km ESE of Manokwari, Indonesia'],
  ['us6000ug4r', 5.2, 55.6, -10.331, 122.715, 1796578437347, '57 km NW of Baa, Indonesia'],
  ['us6000ug1q', 5.6, 574.4, -6.085, 113.077, 1796536998401, '112 km NNE of Bangkalan, Indonesia'],
  ['us6000ug08', 4.5, 123.1, -0.018, 123.754, 1796509426613, '92 km SW of Modisi, Indonesia'],
  ['us6000ufsb', 4.5, 67.3, -6.564, 106.06, 1796420270242, '28 km S of Pandeglang, Indonesia'],
  ['us6000ufaj', 5.3, 10, -8.313, 121.42, 1796297528646, '64 km NNW of Ende, Indonesia'],
  ['us6000uh9n', 4.4, 20.4, -0.218, 98.219, 1796274892816, '98 km SSE of Teluk Dalam, Indonesia'],
  ['us6000uf62', 5.4, 10, 2.981, 126.811, 1796242030219, '192 km NW of Tobelo, Indonesia'],
  ['us6000uf3p', 5.2, 35, 2.91, 127.016, 1796227177071, '171 km NW of Tobelo, Indonesia'],
  ['us6000uf1n', 5.0, 89.6, -0.602, 99.921, 1796217465778, '22 km W of Pariaman, Indonesia'],
  ['us6000uf0z', 4.5, 91.5, 1.249, 126.795, 1796207602970, '82 km NW of Ternate, Indonesia'],
  ['us6000uetj', 4.8, 186.3, 0.2, 121.489, 1796127097376, '179 km WSW of Gorontalo, Indonesia'],
  ['us6000ugr9', 4.7, 49.1, 2.728, 126.658, 1796006981783, '186 km NW of Tobelo, Indonesia'],
  ['us6000ufpd', 4.2, 10, -3.187, 135.052, 1795965919227, '53 km WNW of Nabire, Indonesia'],
  ['us6000uebr', 4.5, 139.1, 0.195, 123.991, 1795965539952, '57 km WSW of Modisi, Indonesia'],
  ['us6000ue9f', 4.9, 35, 2.813, 126.774, 1795928064382, '182 km NW of Tobelo, Indonesia'],
  ['us6000ufp0', 4.1, 97.4, -3.301, 139.792, 1795916466544, '121 km SW of Abepura, Indonesia'],
  ['us6000ue8i', 5.4, 35, 2.784, 126.737, 1795915850489, '183 km NW of Tobelo, Indonesia'],
  ['us6000ue8e', 4.5, 35, 2.651, 126.989, 1795914261332, '152 km NW of Tobelo, Indonesia'],
  ['us6000ue77', 5.2, 27.1, 2.847, 126.781, 1795900464287, '184 km NW of Tobelo, Indonesia'],
  ['us6000ue76', 5.1, 22.9, 2.878, 126.93, 1795900365058, '174 km NW of Tobelo, Indonesia'],
  ['us6000ue72', 5.2, 35, 2.923, 126.945, 1795899807046, '177 km NW of Tobelo, Indonesia'],
  ['us6000ue6v', 4.5, 90.6, -3.677, 128.273, 1795897234457, '10 km ENE of Ambon, Indonesia'],
  ['us6000ue3f', 4.7, 154.6, 1.339, 127.943, 1795864041214, '43 km S of Tobelo, Indonesia'],
  ['us6000ue1d', 4.6, 80.2, 2.289, 126.036, 1795829808989, '137 km NE of Bitung, Indonesia'],
  ['us6000ue0r', 4.0, 305.4, 0.294, 122.733, 1795822912718, '45 km SW of Gorontalo, Indonesia'],
  ['us6000udwp', 4.3, 64.3, -6.156, 130.938, 1795786805874, '209 km WSW of Tual, Indonesia'],
  ['us7000tyxi', 5.8, 10, -8.239, 120.541, 1794976891922, '42 km NNE of Ruteng, Indonesia'],
  ['us7000tymu', 6.6, 68, -6.032, 131.464, 1794863480491, '149 km WSW of Tual, Indonesia'],
  ['us7000ttua', 5.7, 142, -6.36, 130.414, 1793225205772, '271 km WSW of Tual, Indonesia'],
  ['us6000tzer', 5.7, 17, -9.539, 118.926, 1791068152174, '36 km WSW of Tambolaka, Indonesia'],
  ['us7000thcs', 5.6, 163.1, 2.423, 128.19, 1789383483188, '79 km NNE of Tobelo, Indonesia'],
  ['us7000tgrk', 6.5, 372, -5.031, 106.889, 1789161835838, '121 km NNE of Teluknaga, Indonesia'],
  ['us6000tmlu', 5.7, 9, -7.558, 104.564, 1787334104198, '191 km SW of Labuan, Indonesia'],
  ['us6000tm1j', 5.6, 10, -8.233, 120.531, 1787194018986, '42 km N of Ruteng, Indonesia'],
  ['us6000tm0u', 5.7, 10, -8.342, 120.544, 1787179517290, '31 km NNE of Ruteng, Indonesia'],
  ['us6000tlkt', 5.6, 10, -0.561, 98.43, 1787032940624, '143 km SSE of Teluk Dalam, Indonesia'],
  ['us6000tl1s', 5.8, 65, 0.172, 120.268, 1786811117438, '127 km NNE of Palu, Indonesia'],
  ['us6000tkyk', 6.9, 175, 2.986, 98.985, 1786791291798, '9 km WNW of Pematangsiantar, Indonesia'],
  ['us6000tkuc', 6.1, 10, -8.29, 121.563, 1786746517743, '62 km N of Ende, Indonesia'],
  ['us6000tku7', 5.6, 10, -8.444, 121.457, 1786745887362, '49 km NNW of Ende, Indonesia'],
  ['us6000tkta', 5.9, 10, -8.239, 120.149, 1786745630837, '40 km NE of Labuan Bajo, Indonesia'],
  ['us6000tlwi', 5.8, 10, -8.229, 121.308, 1786745189750, '78 km NNW of Ende, Indonesia'],
  ['us6000tkt2', 7.8, 10, -8.336, 121.345, 1786744701561, '66 km NNW of Ende, Indonesia'],
  ['us6000ti49', 5.7, 43, 1.551, 126.571, 1785874597930, '123 km NW of Ternate, Indonesia'],
  ['us7000t2w3', 5.7, 42.5, 0.597, 126.221, 1784847515914, '131 km W of Ternate, Indonesia'],
  ['us6000t9r5', 6.2, 107, 1.783, 127.46, 1783045887674, '61 km W of Tobelo, Indonesia']
];

const AUTO_POLL_INTERVAL_MS = 60000;
const RELATIVE_TIME_INTERVAL_MS = 30000;
const CACHE_TTL_MS = 60000;

const state = {
  activeTab: 'map',
  days: 180,
  minMag: 4.0,
  zone: 'all',
  depth: 'all',
  search: '',
  sort: 'recent',
  feedLimit: 40,
  catalogLimit: 25,
  selectedId: null,
  isFallback: false,
  lastUpdated: null,
  activeQueryUrl: '',
  rawEvents: [],
  filteredEvents: [],
  strongestEvent: null
};

const rawCache = new Map();
const charts = {
  timeline: null,
  zones: null,
  depth: null,
  scatter: null
};
let chartsDirty = true;

const mapState = {
  map: null,
  tiles: null,
  dotLayer: null,
  highlightLayer: null,
  markersById: new Map(),
  replayFrame: null
};

let activeFetchController = null;
let isFetchingLive = false;
let lastSuccessfulFetchMs = 0;

const dom = {};

function cacheDom() {
  dom.html = document.documentElement;
  dom.brandHome = document.getElementById('brand-home');
  dom.connectionStatus = document.getElementById('connection-status');
  dom.connectionStatusText = document.getElementById('connection-status-text');
  dom.lastUpdated = document.getElementById('last-updated');
  dom.btnRefreshLive = document.getElementById('btn-refresh-live');
  dom.btnRefreshLabel = document.getElementById('btn-refresh-label');
  dom.themeToggle = document.getElementById('theme-toggle');
  dom.themeToggleLabel = document.getElementById('theme-toggle-label');

  dom.tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  dom.panels = {
    map: document.getElementById('panel-map'),
    stats: document.getElementById('panel-stats'),
    catalog: document.getElementById('panel-catalog')
  };

  // Synced controls across tabs
  dom.periodButtons = Array.from(document.querySelectorAll('.seg-btn[data-days]'));
  dom.sortButtons = Array.from(document.querySelectorAll('.sort-pill[data-sort]'));
  dom.magSelects = Array.from(document.querySelectorAll('select[data-filter="minMag"]'));
  dom.zoneSelects = Array.from(document.querySelectorAll('select[data-filter="zone"]'));
  dom.depthSelects = Array.from(document.querySelectorAll('select[data-filter="depth"]'));

  // Sidebar & Map HUD
  dom.sidebarSearch = document.getElementById('sidebar-search');
  dom.btnResetSidebar = document.getElementById('btn-reset-sidebar');
  dom.stateBanner = document.getElementById('state-banner');
  dom.stateBannerTitle = document.getElementById('state-banner-title');
  dom.stateBannerMessage = document.getElementById('state-banner-message');
  dom.stateBannerAction = document.getElementById('state-banner-action');
  dom.feedCount = document.getElementById('feed-count');
  dom.feedScroll = document.getElementById('feed-scroll');
  dom.feedList = document.getElementById('feed-list');
  dom.feedEmpty = document.getElementById('feed-empty');
  dom.feedEmptyReason = document.getElementById('feed-empty-reason');
  dom.btnFeedReset = document.getElementById('btn-feed-reset');
  dom.btnFeedMore = document.getElementById('btn-feed-more');

  dom.mapEl = document.getElementById('quake-map');
  dom.hudTotal = document.getElementById('hud-total');
  dom.hudSignificant = document.getElementById('hud-significant');
  dom.hudStrongest = document.getElementById('hud-strongest');
  dom.hudStrongestBtn = document.getElementById('hud-strongest-btn');
  dom.mapClock = document.getElementById('map-clock');
  dom.btnMapResetView = document.getElementById('btn-map-reset-view');
  dom.btnMapReplay = document.getElementById('btn-map-replay');
  dom.btnMapReplayLabel = document.getElementById('btn-map-replay-label');

  // Stats tab
  dom.statsScopeSummary = document.getElementById('stats-scope-summary');
  dom.btnResetStats = document.getElementById('btn-reset-stats');
  dom.statsEmpty = document.getElementById('stats-empty');
  dom.statsEmptyReason = document.getElementById('stats-empty-reason');
  dom.btnStatsEmptyReset = document.getElementById('btn-stats-empty-reset');
  dom.statsContent = document.getElementById('stats-content');

  dom.kpiTotal = document.getElementById('kpi-total');
  dom.kpiTotalNote = document.getElementById('kpi-total-note');
  dom.kpiSignificant = document.getElementById('kpi-significant');
  dom.kpiSignificantNote = document.getElementById('kpi-significant-note');
  dom.kpiDepth = document.getElementById('kpi-depth');
  dom.kpiDepthNote = document.getElementById('kpi-depth-note');
  dom.sparkTotal = document.getElementById('spark-total');
  dom.sparkSignificant = document.getElementById('spark-significant');
  dom.sparkDepth = document.getElementById('spark-depth');
  dom.kpiStrongBadge = document.getElementById('kpi-strong-badge');
  dom.kpiStrongPlace = document.getElementById('kpi-strong-place');
  dom.kpiStrongMeta = document.getElementById('kpi-strong-meta');
  dom.btnFocusStrongest = document.getElementById('btn-focus-strongest');
  dom.kpiStrongLink = document.getElementById('kpi-strong-link');

  dom.magCount40 = document.getElementById('mag-count-40');
  dom.magCount45 = document.getElementById('mag-count-45');
  dom.magCount50 = document.getElementById('mag-count-50');
  dom.magCount60 = document.getElementById('mag-count-60');
  dom.magFill40 = document.getElementById('mag-fill-40');
  dom.magFill45 = document.getElementById('mag-fill-45');
  dom.magFill50 = document.getElementById('mag-fill-50');
  dom.magFill60 = document.getElementById('mag-fill-60');

  dom.insightTimeline = document.getElementById('insight-timeline');
  dom.insightZones = document.getElementById('insight-zones');
  dom.insightDepth = document.getElementById('insight-depth');
  dom.insightScatter = document.getElementById('insight-scatter');
  dom.depthStatDangkal = document.getElementById('depth-stat-dangkal');
  dom.depthStatMenengah = document.getElementById('depth-stat-menengah');
  dom.depthStatDalam = document.getElementById('depth-stat-dalam');
  dom.strongTimeline = document.getElementById('strong-timeline');
  dom.activeQueryUrl = document.getElementById('active-query-url');

  // Catalog tab
  dom.searchPlace = document.getElementById('search-place');
  dom.btnResetCatalog = document.getElementById('btn-reset-catalog');
  dom.catalogCount = document.getElementById('catalog-count');
  dom.catalogTbody = document.getElementById('catalog-tbody');
  dom.btnLoadMore = document.getElementById('btn-load-more');
}

/* ==========================================================================
   Classification & Formatting Utilities
   ========================================================================== */

function classifyZone(lat, lon) {
  if (lon < 105.2) return 'Sumatera';
  if (lon < 114.6 && lat < -4.5) return 'Jawa & Selat Sunda';
  if (lon < 119.0 && lat >= -4.5) return 'Kalimantan';
  if (lon >= 114.6 && lon < 125.0 && lat < -6.5) return 'Bali & Nusa Tenggara';
  if (lon >= 118.5 && lon < 125.8 && lat >= -6.5) return 'Sulawesi';
  if (lon >= 125.0 && lon < 131.5) return 'Maluku & Laut Banda';
  return 'Papua';
}

function classifyDepth(depthKm) {
  if (depthKm < 70) return 'Dangkal';
  if (depthKm <= 300) return 'Menengah';
  return 'Dalam';
}

function magLevel(mag) {
  if (mag >= 6.0) return 4;
  if (mag >= 5.0) return 3;
  if (mag >= 4.5) return 2;
  return 1;
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function formatRelativeTime(ms) {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return `${Math.round(diffHour / 24)} hari lalu`;
}

function formatWibDateTime(ms, includeSeconds = false) {
  try {
    const opts = {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    if (includeSeconds) opts.second = '2-digit';
    return new Intl.DateTimeFormat('id-ID', opts).format(new Date(ms)) + ' WIB';
  } catch {
    return new Date(ms).toISOString().slice(0, includeSeconds ? 19 : 16).replace('T', ' ') + ' UTC';
  }
}

function formatShortWib(ms) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(ms)) + ' WIB';
  } catch {
    return new Date(ms).toISOString().slice(5, 16).replace('T', ' ');
  }
}

function formatShortDate(ms) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short'
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(5, 10);
  }
}

function formatCoords(lat, lon) {
  const ns = lat < 0 ? 'LS' : 'LU';
  const ew = lon < 0 ? 'BB' : 'BT';
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lon).toFixed(2)}° ${ew}`;
}

function formatIsoDateUtc(dateObj) {
  return dateObj.toISOString().slice(0, 10);
}

function formatIsoDateTimeUtc(dateObj) {
  return dateObj.toISOString().slice(0, 19);
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ==========================================================================
   Theme Management (Dark Default + Light Mode)
   ========================================================================== */

function getChartTheme() {
  const styles = getComputedStyle(document.documentElement);
  const isDark = dom.html.getAttribute('data-theme') === 'dark';
  const cssVar = (name) => styles.getPropertyValue(name).trim();
  return {
    isDark,
    textPrimary: cssVar('--text-primary'),
    textSecondary: cssVar('--text-secondary'),
    surface: cssVar('--bg-surface'),
    gridColor: isDark ? 'rgba(243, 243, 243, 0.08)' : 'rgba(19, 19, 19, 0.08)',
    axisBorder: isDark ? 'rgba(243, 243, 243, 0.18)' : 'rgba(19, 19, 19, 0.16)',
    accent: isDark ? '#F3F3F3' : '#131313',
    mag: [cssVar('--mag-1'), cssVar('--mag-2'), cssVar('--mag-3'), cssVar('--mag-4')],
    depth: [cssVar('--depth-1'), cssVar('--depth-2'), cssVar('--depth-3')],
    tooltipBg: '#131313',
    tooltipBorder: isDark ? 'rgba(243, 243, 243, 0.28)' : 'rgba(19, 19, 19, 0.20)',
    tooltipText: '#F3F3F3',
    fontSans: cssVar('--font-sans'),
    fontMono: cssVar('--font-mono')
  };
}

function applyTheme(theme, persist = true) {
  const next = theme === 'light' ? 'light' : 'dark';
  dom.html.classList.add('theme-switching');
  dom.html.setAttribute('data-theme', next);
  dom.themeToggle.setAttribute('aria-pressed', String(next === 'dark'));
  dom.themeToggle.setAttribute('aria-label', next === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap');
  dom.themeToggleLabel.textContent = next === 'dark' ? 'Terang' : 'Gelap';
  void dom.html.offsetWidth;
  requestAnimationFrame(() => {
    dom.html.classList.remove('theme-switching');
  });

  if (persist) {
    try {
      localStorage.setItem('pantau-gempa-theme', next);
    } catch {
      // Ignore storage errors
    }
  }

  setMapTiles();
  if (state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
    if (state.activeTab === 'stats') {
      renderCharts(state.filteredEvents, { silent: true });
      chartsDirty = false;
    } else {
      chartsDirty = true;
    }
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('pantau-gempa-theme');
  } catch {
    saved = null;
  }
  applyTheme(saved === 'light' ? 'light' : 'dark', false);
}

/* ==========================================================================
   Tab Navigation (Peta Live | Statistik & Tren | Katalog)
   ========================================================================== */

const TAB_HASH_MAP = {
  '#peta': 'map',
  '#statistik': 'stats',
  '#katalog': 'catalog'
};
const TAB_TO_HASH = {
  map: '#peta',
  stats: '#statistik',
  catalog: '#katalog'
};

function switchTab(tabKey, updateHash = true) {
  if (!dom.panels[tabKey]) return;
  state.activeTab = tabKey;

  dom.tabButtons.forEach((btn) => {
    const active = btn.dataset.tab === tabKey;
    btn.setAttribute('aria-selected', String(active));
    btn.tabIndex = active ? 0 : -1;
  });

  Object.entries(dom.panels).forEach(([key, panel]) => {
    panel.hidden = key !== tabKey;
  });

  if (updateHash && window.location.hash !== TAB_TO_HASH[tabKey]) {
    try {
      history.replaceState(null, '', TAB_TO_HASH[tabKey]);
    } catch {
      // Ignore history restriction on file://
    }
  }

  if (updateHash) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  if (tabKey === 'map' && mapState.map) {
    requestAnimationFrame(() => {
      mapState.map.invalidateSize();
    });
  } else if (tabKey === 'stats' && chartsDirty && state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
    requestAnimationFrame(() => {
      renderCharts(state.filteredEvents, { silent: false });
      chartsDirty = false;
    });
  }
}

/* ==========================================================================
   Live USGS Data Fetching (No-Store Cache Control + 60s Auto-Polling)
   ========================================================================== */

function buildUsgsUrl(days) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400000);
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: formatIsoDateUtc(start),
    endtime: formatIsoDateTimeUtc(end),
    minlatitude: String(BBOX.minlatitude),
    maxlatitude: String(BBOX.maxlatitude),
    minlongitude: String(BBOX.minlongitude),
    maxlongitude: String(BBOX.maxlongitude),
    minmagnitude: '4.0',
    orderby: 'time',
    limit: '2000'
  });
  return `${USGS_BASE_URL}?${params.toString()}`;
}

function normalizeGeoJsonFeatures(features) {
  const normalized = [];
  for (const feat of features) {
    if (!feat || !feat.properties || !feat.geometry || !Array.isArray(feat.geometry.coordinates)) {
      continue;
    }
    const place = String(feat.properties.place || '').trim();
    const mag = Number(feat.properties.mag);
    const [lon, lat, depthRaw] = feat.geometry.coordinates;
    const depth = Number(depthRaw);
    const time = Number(feat.properties.time);

    if (!place || !INDONESIA_PLACE_RE.test(place)) continue;
    if (!Number.isFinite(mag) || !Number.isFinite(depth) || !Number.isFinite(time)) continue;

    normalized.push({
      id: String(feat.id || `${time}-${mag}`),
      mag: Number(mag.toFixed(1)),
      depth: Number(Math.max(0, depth).toFixed(1)),
      lat: Number(lat),
      lon: Number(lon),
      time,
      place,
      zone: classifyZone(lat, lon),
      depthCategory: classifyDepth(depth),
      url: String(feat.properties.url || `https://earthquake.usgs.gov/earthquakes/eventpage/${feat.id}`)
    });
  }
  return normalized.sort((a, b) => b.time - a.time);
}

function getFallbackEvents(days) {
  const latestSnapshotTime = USGS_FALLBACK_SNAPSHOT[0][5];
  const cutoff = latestSnapshotTime - days * 86400000;
  return USGS_FALLBACK_SNAPSHOT
    .filter((row) => row[5] >= cutoff)
    .map(([id, mag, depth, lat, lon, time, place]) => ({
      id,
      mag,
      depth,
      lat,
      lon,
      time,
      place,
      zone: classifyZone(lat, lon),
      depthCategory: classifyDepth(depth),
      url: `https://earthquake.usgs.gov/earthquakes/eventpage/${id}`
    }))
    .sort((a, b) => b.time - a.time);
}

function setConnectionStatus(mode, text) {
  dom.connectionStatus.setAttribute('data-state', mode);
  dom.connectionStatusText.textContent = text;
}

function showStateBanner(tone, title, message, showRetry = false) {
  dom.stateBanner.setAttribute('data-tone', tone);
  dom.stateBannerTitle.textContent = title;
  dom.stateBannerMessage.textContent = message;
  dom.stateBannerAction.hidden = !showRetry;
  dom.stateBanner.hidden = false;
}

function hideStateBanner() {
  dom.stateBanner.hidden = true;
}

function setQueryUrlText(url) {
  dom.activeQueryUrl.textContent = '';
  url.split(/(?<=[?&])/).forEach((part, i) => {
    if (i > 0) dom.activeQueryUrl.appendChild(document.createElement('wbr'));
    dom.activeQueryUrl.appendChild(document.createTextNode(part));
  });
}

function syncAllFilterControls() {
  dom.periodButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.days) === state.days));
  });
  dom.sortButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.sort === state.sort));
  });
  dom.magSelects.forEach((sel) => { sel.value = state.minMag.toFixed(1); });
  dom.zoneSelects.forEach((sel) => { sel.value = state.zone; });
  dom.depthSelects.forEach((sel) => { sel.value = state.depth; });

  if (dom.sidebarSearch.value !== state.search) dom.sidebarSearch.value = state.search;
  if (dom.searchPlace.value !== state.search) dom.searchPlace.value = state.search;

  const isDirty = state.days !== 180 || state.minMag !== 4.0 || state.zone !== 'all' || state.depth !== 'all' || state.search.trim() !== '';
  dom.btnResetSidebar.hidden = !isDirty;
}

async function loadPeriodData(days, options = {}) {
  const forceRefresh = Boolean(options.forceRefresh);
  const silent = Boolean(options.silent);

  if (silent && isFetchingLive) return;

  const queryUrl = buildUsgsUrl(days);
  const cached = rawCache.get(days);
  const isCacheFresh = cached && !cached.isFallback && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS;

  if (!forceRefresh && isCacheFresh) {
    state.activeQueryUrl = cached.queryUrl || queryUrl;
    setQueryUrlText(state.activeQueryUrl);
    state.rawEvents = cached.events;
    state.isFallback = false;
    state.lastUpdated = cached.fetchedAt;
    setConnectionStatus('live', 'Live USGS');
    hideStateBanner();
    applyFiltersAndRender({ preserveView: false });
    return;
  }

  if (activeFetchController) {
    activeFetchController.abort();
  }
  const controller = new AbortController();
  activeFetchController = controller;
  isFetchingLive = true;

  if (!silent) {
    state.activeQueryUrl = queryUrl;
    setQueryUrlText(queryUrl);
    dom.btnRefreshLive.disabled = true;
    dom.btnRefreshLive.setAttribute('aria-busy', 'true');
    dom.btnRefreshLabel.textContent = 'Memuat...';
    setConnectionStatus('loading', 'Memuat USGS...');
    showStateBanner(
      'info',
      'Mengambil data live USGS',
      `Menghubungi USGS FDSN API (${days} hari terakhir, M >= 4.0)...`,
      false
    );
  }

  const startedAt = performance.now();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  let abortedByNewer = false;

  try {
    const response = await fetch(queryUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (controller !== activeFetchController) {
      abortedByNewer = true;
      return;
    }

    if (!silent) {
      const elapsed = performance.now() - startedAt;
      if (elapsed < 240) {
        await new Promise((resolve) => setTimeout(resolve, 240 - elapsed));
      }
    }

    const events = normalizeGeoJsonFeatures(payload.features || []);
    const fetchedAt = Date.now();

    rawCache.set(days, { events, isFallback: false, fetchedAt, queryUrl });
    lastSuccessfulFetchMs = fetchedAt;
    state.activeQueryUrl = queryUrl;
    setQueryUrlText(queryUrl);
    state.rawEvents = events;
    state.isFallback = false;
    state.lastUpdated = fetchedAt;

    setConnectionStatus('live', 'Live USGS');
    hideStateBanner();
    applyFiltersAndRender({ preserveView: silent });
  } catch {
    if (controller !== activeFetchController) {
      abortedByNewer = true;
      return;
    }

    if (silent && !state.isFallback && state.rawEvents.length > 0) {
      refreshRelativeTimes();
      return;
    }

    const fallbackEvents = getFallbackEvents(days);
    const snapshotTs = USGS_FALLBACK_SNAPSHOT[0][5];
    rawCache.set(days, { events: fallbackEvents, isFallback: true, fetchedAt: snapshotTs, queryUrl });
    state.rawEvents = fallbackEvents;
    state.isFallback = true;
    state.lastUpdated = snapshotTs;

    setConnectionStatus('fallback', 'Snapshot USGS');
    showStateBanner(
      'warning',
      'Koneksi live USGS gagal',
      `Menampilkan ${fallbackEvents.length} data arsip USGS (${USGS_SNAPSHOT_DATE_LABEL}).`,
      true
    );
    applyFiltersAndRender({ preserveView: silent });
  } finally {
    clearTimeout(timeoutId);
    if (!abortedByNewer && controller === activeFetchController) {
      activeFetchController = null;
      isFetchingLive = false;
      if (!silent) {
        dom.btnRefreshLive.disabled = false;
        dom.btnRefreshLive.removeAttribute('aria-busy');
        dom.btnRefreshLabel.textContent = 'Refresh Live';
      }
    }
  }
}

/* ==========================================================================
   Unified Filtering, Sorting & Cross-Tab Synchronization
   ========================================================================== */

function getSortedFilteredEvents() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.rawEvents.filter((ev) => {
    if (ev.mag < state.minMag) return false;
    if (state.zone !== 'all' && ev.zone !== state.zone) return false;
    if (state.depth !== 'all' && ev.depthCategory !== state.depth) return false;
    if (q && !ev.place.toLowerCase().includes(q) && !ev.zone.toLowerCase().includes(q)) return false;
    return true;
  });

  if (state.sort === 'strongest') {
    filtered.sort((a, b) => (b.mag - a.mag) || (b.time - a.time));
  } else {
    filtered.sort((a, b) => b.time - a.time);
  }
  return filtered;
}

function applyFiltersAndRender(options = {}) {
  const preserveView = Boolean(options.preserveView);
  syncAllFilterControls();

  if (state.lastUpdated) {
    dom.lastUpdated.textContent = state.isFallback
      ? `${formatWibDateTime(state.lastUpdated, true)} (Snapshot)`
      : formatWibDateTime(state.lastUpdated, true);
    dom.lastUpdated.setAttribute('datetime', new Date(state.lastUpdated).toISOString());
  }

  const events = getSortedFilteredEvents();
  state.filteredEvents = events;
  state.strongestEvent = events.length > 0
    ? events.reduce((best, cur) => ((cur.mag > best.mag || (cur.mag === best.mag && cur.time > best.time)) ? cur : best), events[0])
    : null;

  if (!preserveView) {
    state.feedLimit = 40;
    state.catalogLimit = 25;
  }

  renderMapHud(events);
  renderSidebarFeed(events);
  renderMap(events, { animate: false, silent: preserveView });
  renderStatsSummary(events);
  renderCatalogTable(events);

  if (events.length === 0) {
    dom.statsEmpty.hidden = false;
    dom.statsContent.hidden = true;
    const parts = [
      `Periode ${state.days} hari`,
      `M >= ${state.minMag.toFixed(1)}`,
      state.zone === 'all' ? 'semua zona' : state.zone,
      state.depth === 'all' ? 'semua kedalaman' : state.depth
    ];
    if (state.search.trim()) parts.push(`pencarian "${state.search.trim()}"`);
    const msg = `Tidak ditemukan kejadian gempa untuk filter: ${parts.join(', ')}.`;
    dom.statsEmptyReason.textContent = msg;
    dom.feedEmptyReason.textContent = msg;
    chartsDirty = true;
    return;
  }

  dom.statsEmpty.hidden = true;
  dom.statsContent.hidden = false;

  if (state.activeTab === 'stats' && typeof Chart !== 'undefined') {
    renderCharts(events, { silent: preserveView });
    chartsDirty = false;
  } else {
    chartsDirty = true;
  }
}

/* ==========================================================================
   Tab 1: Sidebar Live Feed & Map HUD
   ========================================================================== */

function renderMapHud(events) {
  const total = events.length;
  const sigCount = events.filter((ev) => ev.mag >= 5.0).length;

  dom.hudTotal.textContent = total.toLocaleString('id-ID');
  dom.hudSignificant.textContent = sigCount.toLocaleString('id-ID');

  if (state.strongestEvent) {
    const s = state.strongestEvent;
    const shortZone = s.zone.split('&')[0].trim();
    dom.hudStrongest.textContent = `M ${s.mag.toFixed(1)} · ${shortZone}`;
    dom.hudStrongestBtn.disabled = false;
  } else {
    dom.hudStrongest.textContent = 'M --';
    dom.hudStrongestBtn.disabled = true;
  }
}

function renderSidebarFeed(events) {
  dom.feedCount.textContent = `${events.length.toLocaleString('id-ID')} gempa`;
  dom.feedList.textContent = '';

  if (events.length === 0) {
    dom.feedEmpty.hidden = false;
    dom.btnFeedMore.hidden = true;
    return;
  }
  dom.feedEmpty.hidden = true;

  const visible = events.slice(0, state.feedLimit);
  const frag = document.createDocumentFragment();

  for (const ev of visible) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = ev.id === state.selectedId ? 'feed-item is-selected' : 'feed-item';
    btn.setAttribute('role', 'listitem');
    btn.dataset.id = ev.id;
    btn.dataset.time = String(ev.time);
    btn.setAttribute('data-mag', String(magLevel(ev.mag)));
    if (ev.id === state.selectedId) btn.setAttribute('aria-current', 'true');

    const magBox = document.createElement('span');
    magBox.className = 'feed-mag';
    magBox.textContent = `M ${ev.mag.toFixed(1)}`;

    const info = document.createElement('div');
    info.className = 'feed-info';

    const place = document.createElement('span');
    place.className = 'feed-place';
    place.textContent = ev.place;

    const sub = document.createElement('div');
    sub.className = 'feed-sub';

    const ago = document.createElement('span');
    ago.className = 'feed-ago';
    ago.textContent = formatRelativeTime(ev.time);

    const wib = document.createElement('span');
    wib.textContent = `· ${formatShortWib(ev.time)}`;

    const depth = document.createElement('span');
    depth.textContent = `· ${ev.depth.toFixed(0)} km`;

    sub.append(ago, wib, depth);

    const zone = document.createElement('span');
    zone.className = 'feed-zone';
    zone.textContent = `${ev.zone} · ${ev.depthCategory}`;

    info.append(place, sub, zone);
    btn.append(magBox, info);

    btn.addEventListener('click', () => {
      focusQuakeOnMap(ev, { fromSidebar: true });
    });

    frag.appendChild(btn);
  }

  dom.feedList.appendChild(frag);

  const remaining = events.length - visible.length;
  if (remaining > 0) {
    dom.btnFeedMore.hidden = false;
    dom.btnFeedMore.textContent = `Tampilkan ${Math.min(40, remaining)} Kejadian Berikutnya (Sisa ${remaining})`;
  } else {
    dom.btnFeedMore.hidden = true;
  }
}

function refreshRelativeTimes() {
  dom.feedList.querySelectorAll('.feed-item').forEach((item) => {
    const t = Number(item.dataset.time);
    const agoEl = item.querySelector('.feed-ago');
    if (t && agoEl) agoEl.textContent = formatRelativeTime(t);
  });
}

/* ==========================================================================
   Leaflet Interactive Map (Esri Gray Canvas + Labels, FlyTo & Popups)
   ========================================================================== */

let pendingFocusCleanup = null;

function clearPendingFocus() {
  if (pendingFocusCleanup) {
    pendingFocusCleanup();
    pendingFocusCleanup = null;
  }
}

function markerRadius(mag) {
  return 4 + Math.pow(Math.max(mag - 4, 0), 1.45) * 2.8;
}

function fitIndonesiaBounds() {
  if (!mapState.map) return;
  mapState.map.invalidateSize({ animate: false });
  const size = mapState.map.getSize();
  if (size.x > 0 && size.y > 0) {
    mapState.map.fitBounds(INDONESIA_BOUNDS, {
      paddingTopLeft: [24, 74],
      paddingBottomRight: [24, 72]
    });
  } else {
    mapState.map.setView([-2.2, 118], 4);
  }
}

function setMapTiles() {
  if (!mapState.map) return;
  const isDark = dom.html.getAttribute('data-theme') === 'dark';
  const baseName = isDark ? 'World_Dark_Gray_Base' : 'World_Light_Gray_Base';
  const refName = isDark ? 'World_Dark_Gray_Reference' : 'World_Light_Gray_Reference';

  if (mapState.tiles) mapState.map.removeLayer(mapState.tiles);

  const baseLayer = L.tileLayer(
    `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${baseName}/MapServer/tile/{z}/{y}/{x}`,
    {
      attribution: 'Tiles &copy; Esri, HERE, Garmin, OpenStreetMap',
      maxZoom: 13
    }
  );
  const refLayer = L.tileLayer(
    `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${refName}/MapServer/tile/{z}/{y}/{x}`,
    {
      attribution: '',
      maxZoom: 13,
      opacity: isDark ? 0.78 : 0.82
    }
  );

  mapState.tiles = L.layerGroup([baseLayer, refLayer]).addTo(mapState.map);

  if (state.filteredEvents.length > 0) {
    renderMap(state.filteredEvents, { animate: false, silent: true });
  }
}

function initMap() {
  if (mapState.map || typeof L === 'undefined') return;
  mapState.map = L.map(dom.mapEl, {
    preferCanvas: true,
    zoomControl: true,
    minZoom: 3,
    maxBounds: [[-25, 80], [20, 156]]
  });
  fitIndonesiaBounds();
  mapState.dotLayer = L.layerGroup().addTo(mapState.map);
  mapState.highlightLayer = L.layerGroup().addTo(mapState.map);
  setMapTiles();

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!mapState.map || state.activeTab !== 'map') return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      mapState.map.invalidateSize({ animate: false });
    }, 120);
  });
}

function buildPopupHtml(ev) {
  const level = magLevel(ev.mag);
  return `
    <div class="popup-head">
      <span class="popup-mag" data-mag="${level}">M ${ev.mag.toFixed(1)}</span>
      <span class="popup-zone">${escapeHtml(ev.zone)}</span>
    </div>
    <p class="popup-place">${escapeHtml(ev.place)}</p>
    <dl class="popup-grid">
      <dt>Waktu</dt><dd>${escapeHtml(formatWibDateTime(ev.time))}</dd>
      <dt>Relatif</dt><dd>${escapeHtml(formatRelativeTime(ev.time))}</dd>
      <dt>Kedalaman</dt><dd>${ev.depth.toFixed(1)} km (${ev.depthCategory})</dd>
      <dt>Koordinat</dt><dd>${formatCoords(ev.lat, ev.lon)}</dd>
    </dl>
    <a class="popup-link" href="${escapeHtml(ev.url)}" target="_blank" rel="noopener noreferrer">Buka halaman USGS ↗</a>
  `;
}

function buildQuakeMarker(ev, colors) {
  const level = magLevel(ev.mag);
  const color = colors[level - 1];
  const marker = L.circleMarker([ev.lat, ev.lon], {
    radius: markerRadius(ev.mag),
    color,
    weight: 1.2,
    fillColor: color,
    fillOpacity: 0.62,
    opacity: 0.95
  });
  marker.bindTooltip(
    `<strong>M ${ev.mag.toFixed(1)}</strong> · ${escapeHtml(ev.place)}<span class="tt-sub">${ev.depth.toFixed(1)} km · ${escapeHtml(formatRelativeTime(ev.time))}</span>`,
    { className: 'quake-tooltip', direction: 'top', offset: [0, -5] }
  );
  marker.bindPopup(() => buildPopupHtml(ev), {
    maxWidth: 290,
    autoPan: true,
    autoPanPaddingTopLeft: L.point(24, 96),
    autoPanPaddingBottomRight: L.point(24, 84)
  });
  marker.on('click', () => {
    selectEvent(ev, { scrollSidebar: true });
  });
  return marker;
}

function setHighlightRing(ev) {
  if (!mapState.highlightLayer) return;
  mapState.highlightLayer.clearLayers();
  if (!ev) return;
  const size = Math.round(markerRadius(ev.mag) * 2 + 14);
  const icon = L.divIcon({
    className: '',
    html: `<div class="quake-ring" data-mag="${magLevel(ev.mag)}" style="width:${size}px;height:${size}px"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
  L.marker([ev.lat, ev.lon], { icon, interactive: false, keyboard: false }).addTo(mapState.highlightLayer);
}

function selectEvent(ev, { scrollSidebar = false } = {}) {
  state.selectedId = ev ? ev.id : null;
  setHighlightRing(ev);

  dom.feedList.querySelectorAll('.feed-item').forEach((item) => {
    const active = ev && item.dataset.id === ev.id;
    item.classList.toggle('is-selected', Boolean(active));
    if (active) {
      item.setAttribute('aria-current', 'true');
      if (scrollSidebar) {
        item.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      }
    } else {
      item.removeAttribute('aria-current');
    }
  });
}

function focusQuakeOnMap(ev, { fromSidebar = false } = {}) {
  if (!ev) return;
  clearPendingFocus();

  const switchedTab = state.activeTab !== 'map';
  if (switchedTab) {
    switchTab('map');
  }
  selectEvent(ev, { scrollSidebar: !fromSidebar });

  if (window.matchMedia('(max-width: 900px)').matches) {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  if (!mapState.map) return;
  mapState.map.stop();
  mapState.map.invalidateSize({ animate: false });

  const targetZoom = Math.max(mapState.map.getZoom(), 7);
  const openTargetPopup = () => {
    clearPendingFocus();
    const marker = mapState.markersById.get(ev.id);
    if (marker) {
      marker.openPopup();
    }
  };

  if (prefersReducedMotion() || switchedTab) {
    mapState.map.setView([ev.lat, ev.lon], targetZoom, { animate: false });
    openTargetPopup();
    return;
  }

  let opened = false;
  const onMoveEnd = () => {
    if (opened) return;
    opened = true;
    openTargetPopup();
  };
  const fallbackTimer = setTimeout(onMoveEnd, 720);
  pendingFocusCleanup = () => {
    clearTimeout(fallbackTimer);
    mapState.map.off('moveend', onMoveEnd);
  };

  mapState.map.once('moveend', onMoveEnd);
  mapState.map.flyTo([ev.lat, ev.lon], targetZoom, { duration: 0.55 });
}

function stopReplay() {
  if (mapState.replayFrame) cancelAnimationFrame(mapState.replayFrame);
  mapState.replayFrame = null;
  dom.mapClock.hidden = true;
  dom.btnMapReplay.setAttribute('aria-pressed', 'false');
  dom.btnMapReplayLabel.textContent = 'Kronologi';
}

function renderMap(events, { animate = false, silent = false } = {}) {
  if (!mapState.map) return;
  if (silent && mapState.replayFrame) return;

  stopReplay();
  mapState.dotLayer.clearLayers();
  mapState.highlightLayer.clearLayers();
  mapState.markersById.clear();

  const colors = getChartTheme().mag;
  const ordered = [...events].sort((a, b) => a.time - b.time);

  if (!animate || prefersReducedMotion() || ordered.length === 0) {
    for (const ev of ordered) {
      const marker = buildQuakeMarker(ev, colors);
      marker.addTo(mapState.dotLayer);
      mapState.markersById.set(ev.id, marker);
    }
    if (state.selectedId) {
      const stillPresent = ordered.find((e) => e.id === state.selectedId);
      if (stillPresent) setHighlightRing(stillPresent);
    } else if (ordered.length > 0) {
      setHighlightRing(ordered[ordered.length - 1]);
    }
    return;
  }

  // Replay mode (chronological animation)
  const duration = 5000;
  const startTime = ordered[0].time;
  const span = Math.max(ordered[ordered.length - 1].time - startTime, 1);
  let nextIndex = 0;
  const t0 = performance.now();

  dom.mapClock.hidden = false;
  dom.btnMapReplay.setAttribute('aria-pressed', 'true');
  dom.btnMapReplayLabel.textContent = 'Hentikan';

  function frame(now) {
    const progress = Math.min((now - t0) / duration, 1);
    const simTime = startTime + span * progress;

    while (nextIndex < ordered.length && ordered[nextIndex].time <= simTime) {
      const ev = ordered[nextIndex];
      const marker = buildQuakeMarker(ev, colors);
      marker.addTo(mapState.dotLayer);
      mapState.markersById.set(ev.id, marker);
      nextIndex += 1;
    }

    dom.mapClock.textContent = formatWibDateTime(simTime);

    if (progress < 1) {
      mapState.replayFrame = requestAnimationFrame(frame);
    } else {
      stopReplay();
      if (ordered.length > 0) setHighlightRing(ordered[ordered.length - 1]);
    }
  }

  mapState.replayFrame = requestAnimationFrame(frame);
}

/* ==========================================================================
   Tab 2: Statistik & Tren (KPIs, Sparklines, 4 Charts, Kronologi)
   ========================================================================== */

function buildTimeBuckets(events, days) {
  const useDaily = days <= 30;
  const bucketMap = new Map();

  for (const ev of events) {
    const d = new Date(ev.time + 7 * 3600000);
    let key;
    let label;
    if (useDaily) {
      key = d.toISOString().slice(0, 10);
      label = formatShortDate(ev.time);
    } else {
      const dayOfWeek = (d.getUTCDay() + 6) % 7;
      const weekStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dayOfWeek));
      key = weekStart.toISOString().slice(0, 10);
      label = `${weekStart.getUTCDate()} ${weekStart.toLocaleString('id-ID', { month: 'short', timeZone: 'UTC' })}`;
    }

    if (!bucketMap.has(key)) {
      bucketMap.set(key, { key, label, total: 0, significant: 0, depthSum: 0 });
    }
    const bucket = bucketMap.get(key);
    bucket.total += 1;
    bucket.depthSum += ev.depth;
    if (ev.mag >= 5.0) bucket.significant += 1;
  }

  return [...bucketMap.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function drawSparkline(svg, values) {
  svg.textContent = '';
  if (values.length < 2) return;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const stepX = 120 / (values.length - 1);
  const pts = values.map((v, i) => [i * stepX, 26 - ((v - min) / range) * 23]);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

  const ns = 'http://www.w3.org/2000/svg';
  const area = document.createElementNS(ns, 'path');
  area.setAttribute('class', 'spark-area');
  area.setAttribute('d', `${line} L120 28 L0 28 Z`);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('class', 'spark-line');
  path.setAttribute('d', line);
  svg.append(area, path);
}

function renderStatsSummary(events) {
  const total = events.length;
  const sigCount = events.filter((e) => e.mag >= 5.0).length;
  const avgDepth = total > 0 ? events.reduce((sum, e) => sum + e.depth, 0) / total : 0;

  const zoneLabel = state.zone === 'all' ? 'seluruh Indonesia' : state.zone;
  const depthLabel = state.depth === 'all' ? 'semua kedalaman' : `kedalaman ${state.depth}`;
  dom.statsScopeSummary.textContent = `${total.toLocaleString('id-ID')} kejadian · ${state.days} hari terakhir · ${zoneLabel} · M >= ${state.minMag.toFixed(1)} · ${depthLabel}`;

  dom.kpiTotal.textContent = total.toLocaleString('id-ID');
  dom.kpiTotalNote.textContent = `${state.days} hari di ${zoneLabel}`;
  dom.kpiSignificant.textContent = sigCount.toLocaleString('id-ID');
  const sigPct = total > 0 ? ((sigCount / total) * 100).toFixed(1) : '0.0';
  dom.kpiSignificantNote.textContent = `${sigPct}% dari total kejadian`;
  dom.kpiDepth.textContent = `${avgDepth.toFixed(1)} km`;

  if (total === 0) {
    dom.kpiDepthNote.textContent = 'Belum ada kejadian';
    return;
  }

  const depthCounts = { Dangkal: 0, Menengah: 0, Dalam: 0 };
  for (const ev of events) depthCounts[ev.depthCategory]++;
  const dominant = Object.entries(depthCounts).sort((a, b) => b[1] - a[1])[0];
  dom.kpiDepthNote.textContent = `Dominan ${dominant[0]} (${((dominant[1] / total) * 100).toFixed(0)}%)`;

  const buckets = buildTimeBuckets(events, state.days);
  drawSparkline(dom.sparkTotal, buckets.map((b) => b.total));
  drawSparkline(dom.sparkSignificant, buckets.map((b) => b.significant));
  drawSparkline(dom.sparkDepth, buckets.map((b) => (b.total ? b.depthSum / b.total : 0)));

  const s = state.strongestEvent;
  if (s) {
    dom.kpiStrongBadge.textContent = `M ${s.mag.toFixed(1)}`;
    dom.kpiStrongBadge.setAttribute('data-mag', String(magLevel(s.mag)));
    dom.kpiStrongPlace.textContent = s.place;
    dom.kpiStrongMeta.textContent = `${s.depth.toFixed(1)} km (${s.depthCategory}) · ${formatWibDateTime(s.time)}`;
    dom.kpiStrongLink.href = s.url;
  }

  // Magnitude distribution bars
  const magCounts = { m40: 0, m45: 0, m50: 0, m60: 0 };
  for (const ev of events) {
    if (ev.mag >= 6.0) magCounts.m60++;
    else if (ev.mag >= 5.0) magCounts.m50++;
    else if (ev.mag >= 4.5) magCounts.m45++;
    else magCounts.m40++;
  }
  const setBar = (elCount, elFill, val) => {
    const pct = (val / total) * 100;
    elCount.textContent = `${val.toLocaleString('id-ID')} (${pct.toFixed(1)}%)`;
    elFill.style.width = `${Math.max(val > 0 ? 3 : 0, pct).toFixed(1)}%`;
  };
  setBar(dom.magCount40, dom.magFill40, magCounts.m40);
  setBar(dom.magCount45, dom.magFill45, magCounts.m45);
  setBar(dom.magCount50, dom.magFill50, magCounts.m50);
  setBar(dom.magCount60, dom.magFill60, magCounts.m60);

  // Kronologi 4 gempa terkuat
  const top4 = [...events]
    .sort((a, b) => (b.mag - a.mag) || (b.time - a.time))
    .slice(0, 4)
    .sort((a, b) => a.time - b.time);

  dom.strongTimeline.textContent = '';
  for (const ev of top4) {
    const li = document.createElement('li');
    li.className = 'kron-item';

    const head = document.createElement('div');
    head.className = 'kron-head';

    const badge = document.createElement('span');
    badge.className = 'mag-badge mono';
    badge.setAttribute('data-mag', String(magLevel(ev.mag)));
    badge.textContent = `M ${ev.mag.toFixed(1)}`;

    const date = document.createElement('time');
    date.className = 'kron-date mono';
    date.dateTime = new Date(ev.time).toISOString();
    date.textContent = formatShortWib(ev.time);
    head.append(badge, date);

    const place = document.createElement('p');
    place.className = 'kron-place';
    place.textContent = ev.place;

    const meta = document.createElement('p');
    meta.className = 'kron-meta mono';
    meta.textContent = `${ev.zone} · ${ev.depth.toFixed(1)} km (${ev.depthCategory})`;

    const actions = document.createElement('div');
    actions.className = 'kron-actions';

    const mapBtn = document.createElement('button');
    mapBtn.type = 'button';
    mapBtn.className = 'btn-inline-action';
    mapBtn.textContent = 'Zoom Peta';
    mapBtn.addEventListener('click', () => focusQuakeOnMap(ev));

    const usgsLink = document.createElement('a');
    usgsLink.className = 'link-inline-action';
    usgsLink.href = ev.url;
    usgsLink.target = '_blank';
    usgsLink.rel = 'noopener noreferrer';
    usgsLink.textContent = 'USGS';

    actions.append(mapBtn, usgsLink);
    li.append(head, place, meta, actions);
    dom.strongTimeline.appendChild(li);
  }
}

/* ==========================================================================
   Chart.js Visualizations (4 Chart Types)
   ========================================================================== */

function destroyChartIfExists(key) {
  if (charts[key]) {
    charts[key].destroy();
    charts[key] = null;
  }
}

function renderCharts(events, options = {}) {
  const theme = getChartTheme();
  const silent = Boolean(options.silent);
  renderTimelineChart(events, theme, silent);
  renderZoneBarChart(events, theme, silent);
  renderDepthDoughnutChart(events, theme, silent);
  renderScatterChart(events, theme, silent);
}

function renderTimelineChart(events, theme, silent) {
  destroyChartIfExists('timeline');
  const canvas = document.getElementById('chart-timeline');
  const buckets = buildTimeBuckets(events, state.days);
  const unitName = state.days <= 30 ? 'hari' : 'pekan';

  const peak = buckets.reduce((max, cur) => (cur.total > max.total ? cur : max), buckets[0]);
  dom.insightTimeline.textContent = `Puncak aktivitas tercatat pada ${unitName} ${peak.label} dengan ${peak.total.toLocaleString('id-ID')} kejadian (${peak.significant.toLocaleString('id-ID')} di antaranya M >= 5.0).`;

  charts.timeline = new Chart(canvas, {
    type: 'line',
    data: {
      labels: buckets.map((b) => b.label),
      datasets: [
        {
          label: 'Total Kejadian',
          data: buckets.map((b) => b.total),
          borderColor: theme.accent,
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            if (!chartArea) return hexToRgba(theme.accent, 0.14);
            const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, hexToRgba(theme.accent, 0.22));
            grad.addColorStop(1, hexToRgba(theme.accent, 0));
            return grad;
          },
          fill: true,
          borderWidth: 2.2,
          tension: 0.3,
          pointRadius: buckets.length > 24 ? 2 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: theme.accent
        },
        {
          label: 'Signifikan (M >= 5.0)',
          data: buckets.map((b) => b.significant),
          borderColor: theme.mag[2],
          backgroundColor: 'transparent',
          fill: false,
          borderWidth: 2,
          borderDash: [5, 4],
          tension: 0.3,
          pointRadius: buckets.length > 24 ? 2 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: theme.mag[2]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 8 } },
      animation: silent || prefersReducedMotion() ? false : { duration: 450 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            color: theme.textPrimary,
            font: { family: theme.fontSans, size: 12, weight: '600' },
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 7,
            boxHeight: 7,
            padding: 16
          }
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5 },
          callbacks: {
            title(items) {
              return `${state.days <= 30 ? 'Tanggal' : 'Pekan mulai'} ${items[0].label}`;
            },
            label(ctx) {
              return ` ${ctx.dataset.label}: ${ctx.parsed.y} gempa`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontMono, size: 11 },
            maxRotation: 0,
            autoSkip: true,
            autoSkipPadding: 14,
            maxTicksLimit: window.innerWidth <= 680 ? 5 : 9
          },
          border: { color: theme.axisBorder }
        },
        y: {
          beginAtZero: true,
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontMono, size: 11 },
            precision: 0
          },
          border: { display: false }
        }
      }
    }
  });
}

// Slightly thicken the hovered bar without changing its value along the x-axis.
const zoneBarHoverPlugin = {
  id: 'zoneBarHover',
  afterDatasetDraw(chart, { meta }) {
    if (prefersReducedMotion()) return;
    const ctx = chart.ctx;
    for (const bar of meta.data) {
      const border = Number(bar.options.borderWidth) || 0;
      if (border <= 0 || !bar.width) continue;
      ctx.save();
      ctx.translate(0, bar.y);
      ctx.scale(1, 1 + Math.min(border, 2) * 0.06);
      ctx.translate(0, -bar.y);
      bar.draw(ctx);
      ctx.restore();
    }
  }
};

function renderZoneBarChart(events, theme, silent) {
  destroyChartIfExists('zones');
  const canvas = document.getElementById('chart-zones');
  const counts = Object.fromEntries(ZONE_ORDER.map((z) => [z, 0]));
  for (const ev of events) {
    counts[ev.zone] = (counts[ev.zone] || 0) + 1;
  }

  const sorted = Object.entries(counts)
    .filter(([, count]) => count > 0 || state.zone === 'all')
    .sort((a, b) => b[1] - a[1]);

  const topZone = sorted[0];
  const topPct = ((topZone[1] / events.length) * 100).toFixed(1);
  dom.insightZones.textContent = `${topZone[0]} mencatat aktivitas tertinggi sebanyak ${topZone[1].toLocaleString('id-ID')} gempa (${topPct}% dari seluruh kejadian terpilih).`;

  charts.zones = new Chart(canvas, {
    type: 'bar',
    plugins: [zoneBarHoverPlugin],
    data: {
      labels: sorted.map(([zone]) => zone),
      datasets: [
        {
          label: 'Jumlah Gempa',
          data: sorted.map(([, count]) => count),
          backgroundColor: sorted.map(([zone]) => ZONE_COLORS[zone] || theme.accent),
          hoverBackgroundColor: sorted.map(([zone]) => ZONE_COLORS[zone] || theme.accent),
          borderRadius: 6,
          borderSkipped: false,
          borderWidth: 0,
          borderColor: theme.textPrimary,
          hoverBorderColor: theme.textPrimary,
          hoverBorderWidth: 2,
          barPercentage: 0.66
        }
      ]
    },
    options: {
      indexAxis: 'y',
      transitions: { active: { animation: { duration: prefersReducedMotion() ? 0 : 180, easing: 'easeOutQuart' } } },
      responsive: true,
      maintainAspectRatio: false,
      animation: silent || prefersReducedMotion() ? false : { duration: 450 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5 },
          callbacks: {
            label(ctx) {
              const val = ctx.parsed.x;
              const pct = ((val / events.length) * 100).toFixed(1);
              return ` ${val.toLocaleString('id-ID')} gempa (${pct}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontMono, size: 11 },
            precision: 0
          },
          border: { display: false }
        },
        y: {
          grid: { display: false },
          ticks: {
            color: theme.textPrimary,
            font: { family: theme.fontSans, size: 12, weight: '500' }
          },
          border: { display: false }
        }
      }
    }
  });
}

function renderDepthDoughnutChart(events, theme, silent) {
  destroyChartIfExists('depth');
  const canvas = document.getElementById('chart-depth');

  let dangkal = 0;
  let menengah = 0;
  let dalam = 0;
  for (const ev of events) {
    if (ev.depthCategory === 'Dangkal') dangkal++;
    else if (ev.depthCategory === 'Menengah') menengah++;
    else dalam++;
  }

  const total = events.length || 1;
  const pct = (n) => ((n / total) * 100).toFixed(1);

  dom.depthStatDangkal.textContent = `${dangkal.toLocaleString('id-ID')} (${pct(dangkal)}%)`;
  dom.depthStatMenengah.textContent = `${menengah.toLocaleString('id-ID')} (${pct(menengah)}%)`;
  dom.depthStatDalam.textContent = `${dalam.toLocaleString('id-ID')} (${pct(dalam)}%)`;
  dom.insightDepth.textContent = `Sebanyak ${pct(dangkal)}% gempa berpusat dangkal (< 70 km), diikuti menengah (${pct(menengah)}%) dan dalam (${pct(dalam)}%).`;

  charts.depth = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Dangkal (< 70 km)', 'Menengah (70 - 300 km)', 'Dalam (> 300 km)'],
      datasets: [
        {
          data: [dangkal, menengah, dalam],
          backgroundColor: theme.depth,
          borderColor: theme.surface,
          borderWidth: 3,
          borderRadius: 5,
          hoverOffset: prefersReducedMotion() ? 0 : 14
        }
      ]
    },
    options: {
      transitions: { active: { animation: { duration: prefersReducedMotion() ? 0 : 180, easing: 'easeOutQuart' } } },
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      animation: silent || prefersReducedMotion() ? false : { duration: 500 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5 },
          callbacks: {
            label(ctx) {
              const val = ctx.parsed;
              return ` ${val.toLocaleString('id-ID')} kejadian (${pct(val)}%)`;
            }
          }
        }
      }
    }
  });
}

function renderScatterChart(events, theme, silent) {
  destroyChartIfExists('scatter');
  const canvas = document.getElementById('chart-scatter');

  const groups = [[], [], [], []];
  for (const ev of events) {
    groups[magLevel(ev.mag) - 1].push({ x: ev.depth, y: ev.mag, meta: ev });
  }

  const strongPts = groups[3];
  const deepest = events.reduce((max, cur) => (cur.depth > max.depth ? cur : max), events[0]);
  const strongShallow = strongPts.filter((p) => p.x < 70).length;
  dom.insightScatter.textContent = strongPts.length > 0
    ? `Dari ${strongPts.length} gempa kuat (M >= 6.0), sebanyak ${strongShallow} berpusat dangkal (< 70 km). Episenter terdalam: ${deepest.depth.toFixed(1)} km (M ${deepest.mag.toFixed(1)}).`
    : `Tidak ada gempa M >= 6.0 pada filter aktif. Episenter terdalam: ${deepest.depth.toFixed(1)} km (M ${deepest.mag.toFixed(1)}).`;

  charts.scatter = new Chart(canvas, {
    type: 'scatter',
    data: {
      datasets: ['M 4.0 - 4.4', 'M 4.5 - 4.9', 'M 5.0 - 5.9', 'M >= 6.0'].map((label, i) => ({
        label,
        data: groups[i],
        backgroundColor: hexToRgba(theme.mag[i], i === 0 ? 0.72 : 0.88),
        borderColor: theme.surface,
        borderWidth: 0.9,
        pointRadius: 3.4 + i * 1.3,
        pointHoverRadius: 6 + i * 1.3
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 8 } },
      animation: silent || prefersReducedMotion() ? false : { duration: 450 },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            color: theme.textPrimary,
            font: { family: theme.fontSans, size: 12, weight: '600' },
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 7,
            boxHeight: 7,
            padding: 14
          }
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: theme.fontMono, size: 12, weight: '600' },
          bodyFont: { family: theme.fontSans, size: 11.5 },
          callbacks: {
            title(items) {
              const ev = items[0].raw.meta;
              return `M ${ev.mag.toFixed(1)} · ${ev.zone}`;
            },
            label(ctx) {
              const ev = ctx.raw.meta;
              return [
                `Lokasi: ${ev.place}`,
                `Kedalaman: ${ev.depth.toFixed(1)} km (${ev.depthCategory})`,
                `Waktu: ${formatWibDateTime(ev.time)}`
              ];
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontMono, size: 11 }
          },
          title: {
            display: true,
            text: 'Kedalaman Episenter (km)',
            color: theme.textSecondary,
            font: { family: theme.fontSans, size: 12, weight: '600' }
          },
          border: { color: theme.axisBorder }
        },
        y: {
          suggestedMin: 3.8,
          suggestedMax: 8.4,
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontMono, size: 11 },
            callback(val) {
              return `M ${Number(val).toFixed(1)}`;
            }
          },
          title: {
            display: true,
            text: 'Magnitudo',
            color: theme.textSecondary,
            font: { family: theme.fontSans, size: 12, weight: '600' }
          },
          border: { display: false }
        }
      }
    }
  });
}

/* ==========================================================================
   Tab 3: Katalog Table (Full Operational Table + Focus Map Action)
   ========================================================================== */

function renderCatalogTable(events) {
  const visible = events.slice(0, state.catalogLimit);
  dom.catalogCount.textContent = `Menampilkan ${visible.length.toLocaleString('id-ID')} dari ${events.length.toLocaleString('id-ID')} kejadian`;
  dom.catalogTbody.textContent = '';

  if (events.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.className = 'table-placeholder';
    td.textContent = state.search.trim()
      ? `Tidak ada kejadian yang cocok dengan pencarian "${state.search.trim()}".`
      : 'Tidak ada kejadian gempa yang cocok dengan filter aktif.';
    tr.appendChild(td);
    dom.catalogTbody.appendChild(tr);
    dom.btnLoadMore.hidden = true;
    return;
  }

  const frag = document.createDocumentFragment();
  for (const ev of visible) {
    const tr = document.createElement('tr');

    const tdTime = document.createElement('td');
    tdTime.setAttribute('data-label', 'Waktu (WIB)');
    tdTime.className = 'mono';
    tdTime.textContent = formatWibDateTime(ev.time);

    const tdMag = document.createElement('td');
    tdMag.setAttribute('data-label', 'Magnitudo');
    const magBadge = document.createElement('span');
    magBadge.className = 'mag-badge mono';
    magBadge.setAttribute('data-mag', String(magLevel(ev.mag)));
    magBadge.textContent = `M ${ev.mag.toFixed(1)}`;
    tdMag.appendChild(magBadge);

    const tdDepth = document.createElement('td');
    tdDepth.setAttribute('data-label', 'Kedalaman');
    tdDepth.className = 'mono';
    tdDepth.textContent = `${ev.depth.toFixed(1)} km (${ev.depthCategory})`;

    const tdCoords = document.createElement('td');
    tdCoords.setAttribute('data-label', 'Koordinat');
    tdCoords.className = 'mono';
    tdCoords.textContent = formatCoords(ev.lat, ev.lon);

    const tdPlace = document.createElement('td');
    tdPlace.setAttribute('data-label', 'Lokasi & Zona');
    const stack = document.createElement('div');
    stack.className = 'place-stack';
    const pMain = document.createElement('span');
    pMain.className = 'place-main';
    pMain.textContent = ev.place;
    const pZone = document.createElement('span');
    pZone.className = 'zone-sub';
    pZone.textContent = ev.zone;
    stack.append(pMain, pZone);
    tdPlace.appendChild(stack);

    const tdAction = document.createElement('td');
    tdAction.setAttribute('data-label', 'Aksi');
    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const btnMap = document.createElement('button');
    btnMap.type = 'button';
    btnMap.className = 'btn-inline-action';
    btnMap.textContent = 'Peta';
    btnMap.addEventListener('click', () => focusQuakeOnMap(ev));

    const link = document.createElement('a');
    link.className = 'link-inline-action';
    link.href = ev.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'USGS';

    actions.append(btnMap, link);
    tdAction.appendChild(actions);

    tr.append(tdTime, tdMag, tdDepth, tdCoords, tdPlace, tdAction);
    frag.appendChild(tr);
  }

  dom.catalogTbody.appendChild(frag);

  const remaining = events.length - visible.length;
  if (remaining > 0) {
    dom.btnLoadMore.hidden = false;
    dom.btnLoadMore.textContent = `Tampilkan ${Math.min(25, remaining)} Kejadian Berikutnya (Sisa ${remaining})`;
  } else {
    dom.btnLoadMore.hidden = true;
  }
}

/* ==========================================================================
   Event Wiring & Auto-Polling Lifecycle
   ========================================================================== */

function resetAllFilters() {
  const daysChanged = state.days !== 180;
  state.days = 180;
  state.minMag = 4.0;
  state.zone = 'all';
  state.depth = 'all';
  state.search = '';
  state.sort = 'recent';
  state.selectedId = null;

  if (daysChanged) {
    loadPeriodData(180, { forceRefresh: false, silent: false });
  } else {
    applyFiltersAndRender({ preserveView: false });
  }
}

function bindEvents() {
  dom.brandHome.addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('map');
  });

  // Accessible tab click & arrow-key navigation
  dom.tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % dom.tabButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + dom.tabButtons.length) % dom.tabButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = dom.tabButtons.length - 1;
      dom.tabButtons[nextIdx].focus();
      switchTab(dom.tabButtons[nextIdx].dataset.tab);
    });
  });

  dom.themeToggle.addEventListener('click', () => {
    const current = dom.html.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  dom.btnRefreshLive.addEventListener('click', () => {
    rawCache.delete(state.days);
    loadPeriodData(state.days, { forceRefresh: true, silent: false });
  });

  dom.stateBannerAction.addEventListener('click', () => {
    rawCache.delete(state.days);
    loadPeriodData(state.days, { forceRefresh: true, silent: false });
  });

  // Unified period buttons across all tabs
  dom.periodButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextDays = Number(btn.dataset.days);
      if (nextDays === state.days) return;
      state.days = nextDays;
      syncAllFilterControls();
      loadPeriodData(state.days, { forceRefresh: false, silent: false });
    });
  });

  // Unified sort buttons across Map Feed & Katalog
  dom.sortButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSort = btn.dataset.sort;
      if (nextSort === state.sort) return;
      state.sort = nextSort;
      applyFiltersAndRender({ preserveView: false });
    });
  });

  // Unified dropdown filters across all tabs
  dom.magSelects.forEach((sel) => {
    sel.addEventListener('change', (e) => {
      state.minMag = Number(e.target.value);
      applyFiltersAndRender({ preserveView: false });
    });
  });

  dom.zoneSelects.forEach((sel) => {
    sel.addEventListener('change', (e) => {
      state.zone = e.target.value;
      applyFiltersAndRender({ preserveView: false });
    });
  });

  dom.depthSelects.forEach((sel) => {
    sel.addEventListener('change', (e) => {
      state.depth = e.target.value;
      applyFiltersAndRender({ preserveView: false });
    });
  });

  // Unified search across Sidebar & Katalog
  const onSearch = (e) => {
    state.search = e.target.value;
    applyFiltersAndRender({ preserveView: false });
  };
  dom.sidebarSearch.addEventListener('input', onSearch);
  dom.searchPlace.addEventListener('input', onSearch);

  // Reset buttons
  [dom.btnResetSidebar, dom.btnFeedReset, dom.btnResetStats, dom.btnStatsEmptyReset, dom.btnResetCatalog].forEach((btn) => {
    if (btn) btn.addEventListener('click', resetAllFilters);
  });

  // Pagination
  dom.btnFeedMore.addEventListener('click', () => {
    state.feedLimit += 40;
    renderSidebarFeed(state.filteredEvents);
  });

  dom.btnLoadMore.addEventListener('click', () => {
    state.catalogLimit += 25;
    renderCatalogTable(state.filteredEvents);
  });

  // Map actions & strongest focus
  dom.hudStrongestBtn.addEventListener('click', () => {
    if (state.strongestEvent) focusQuakeOnMap(state.strongestEvent);
  });

  dom.btnFocusStrongest.addEventListener('click', () => {
    if (state.strongestEvent) focusQuakeOnMap(state.strongestEvent);
  });

  dom.btnMapResetView.addEventListener('click', () => {
    if (!mapState.map) return;
    clearPendingFocus();
    stopReplay();
    mapState.map.stop();
    mapState.map.closePopup();
    selectEvent(null);
    fitIndonesiaBounds();
  });

  dom.btnMapReplay.addEventListener('click', () => {
    if (!mapState.map || state.filteredEvents.length === 0) return;
    if (mapState.replayFrame) {
      stopReplay();
      renderMap(state.filteredEvents, { animate: false, silent: false });
      return;
    }
    clearPendingFocus();
    mapState.map.closePopup();
    renderMap(state.filteredEvents, { animate: true, silent: false });
  });

  // Close open Leaflet popup on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mapState.map) {
      clearPendingFocus();
      mapState.map.closePopup();
    }
  });
}

function startLiveAutoPolling() {
  setInterval(() => {
    if (document.hidden || isFetchingLive) return;
    loadPeriodData(state.days, { forceRefresh: true, silent: true });
  }, AUTO_POLL_INTERVAL_MS);

  setInterval(refreshRelativeTimes, RELATIVE_TIME_INTERVAL_MS);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    refreshRelativeTimes();
    if (!isFetchingLive && Date.now() - lastSuccessfulFetchMs >= AUTO_POLL_INTERVAL_MS) {
      loadPeriodData(state.days, { forceRefresh: true, silent: true });
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  cacheDom();
  initTheme();
  initMap();
  bindEvents();

  const initialTab = TAB_HASH_MAP[window.location.hash] || 'map';
  switchTab(initialTab, false);

  loadPeriodData(state.days, { forceRefresh: true, silent: false });
  startLiveAutoPolling();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state.activeTab === 'stats' && state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
        renderCharts(state.filteredEvents, { silent: true });
        chartsDirty = false;
      }
    });
  }
});
