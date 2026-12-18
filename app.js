'use strict';

/* ==========================================================================
   Pantau Gempa Indonesia - Interactive Seismic Dashboard (USGS API + Chart.js + Leaflet)
   Wave Layout Edition (dark / light bands)
   ========================================================================== */

const USGS_BASE_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const BBOX = {
  minlatitude: -11,
  maxlatitude: 6,
  minlongitude: 95,
  maxlongitude: 141
};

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

// Warna tetap per zona, jadi tidak berubah walaupun urutan batang atau datanya berubah
const ZONE_COLORS = {
  'Bali & Nusa Tenggara': '#338ced', // biru
  'Maluku & Laut Banda': '#e76624', // oranye
  'Sumatera': '#00a888', // toska
  'Papua': '#d28e05', // kuning
  'Sulawesi': '#e24d8b', // merah muda
  'Jawa & Selat Sunda': '#0aac23', // hijau
  'Kalimantan': '#9887ef' // ungu
};

// Verified real USGS snapshot (captured 15 Dec 2026 UTC) used ONLY if live USGS fetch fails.
// Format: [id, mag, depthKm, lat, lon, timeMsUtc, place]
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

const state = {
  days: 180,
  minMag: 4.0,
  zone: 'all',
  depth: 'all',
  search: '',
  sort: 'recent',
  visibleRows: 15,
  isFallback: false,
  lastUpdated: null,
  activeQueryUrl: '',
  rawEvents: [],
  filteredEvents: []
};

const rawCache = new Map();
const AUTO_POLL_INTERVAL_MS = 60000;
const RELATIVE_TIME_INTERVAL_MS = 30000;
const CACHE_TTL_MS = 60000;

let activeFetchController = null;
let isFetchingLive = false;
let lastSuccessfulFetchMs = 0;
let activeRadarEvent = null;
let lastSeismoMeta = null;

const charts = {
  timeline: null,
  zones: null,
  depth: null,
  scatter: null
};
const kpiCurrentValues = {
  total: 0,
  significant: 0,
  depth: 0
};

const dom = {};

// Leaflet map state (map is created lazily the first time its panel scrolls into view)
const mapState = {
  map: null,
  tiles: null,
  dotLayer: null,
  rippleLayer: null,
  seen: false,
  replayFrame: null
};

// Significant-quake carousel state
const carousel = {
  items: [],
  index: 0,
  timer: null,
  paused: false
};

// Charts are drawn the first time their panel becomes visible so the entrance animation is seen
const chartSeen = new Set();
let lazyObserverActive = false;

function cacheDom() {
  dom.html = document.documentElement;
  dom.connectionStatus = document.getElementById('connection-status');
  dom.connectionStatusText = document.getElementById('connection-status-text');
  dom.themeToggle = document.getElementById('theme-toggle');
  dom.themeToggleLabel = document.getElementById('theme-toggle-label');
  dom.navToggle = document.getElementById('nav-toggle');
  dom.mobileNavDrawer = document.getElementById('mobile-nav-drawer');

  dom.lastUpdated = document.getElementById('last-updated');
  dom.focalSeverity = document.getElementById('focal-severity');
  dom.focalMag = document.getElementById('focal-mag');
  dom.focalDepth = document.getElementById('focal-depth');
  dom.focalPlace = document.getElementById('focal-place');
  dom.focalTime = document.getElementById('focal-time');
  dom.focalZone = document.getElementById('focal-zone');
  dom.focalLink = document.getElementById('focal-link');

  dom.kpiTotal = document.getElementById('kpi-total');
  dom.kpiTotalNote = document.getElementById('kpi-total-note');
  dom.kpiSignificant = document.getElementById('kpi-significant');
  dom.kpiSignificantNote = document.getElementById('kpi-significant-note');
  dom.kpiDepth = document.getElementById('kpi-depth');
  dom.kpiDepthNote = document.getElementById('kpi-depth-note');

  dom.periodButtons = Array.from(document.querySelectorAll('#period-group .seg-btn'));
  dom.filterMinMag = document.getElementById('filter-min-mag');
  dom.filterZone = document.getElementById('filter-zone');
  dom.filterDepth = document.getElementById('filter-depth');
  dom.btnResetFilters = document.getElementById('btn-reset-filters');
  dom.btnRefreshLive = document.getElementById('btn-refresh-live');

  dom.stateBanner = document.getElementById('state-banner');
  dom.stateBannerTitle = document.getElementById('state-banner-title');
  dom.stateBannerMessage = document.getElementById('state-banner-message');
  dom.stateBannerAction = document.getElementById('state-banner-action');

  dom.emptyState = document.getElementById('empty-state');
  dom.emptyStateReason = document.getElementById('empty-state-reason');
  dom.btnEmptyReset = document.getElementById('btn-empty-reset');
  dom.dashboardVisuals = document.getElementById('dashboard-visuals');

  dom.insightTimeline = document.getElementById('insight-timeline');
  dom.insightZones = document.getElementById('insight-zones');
  dom.insightDepth = document.getElementById('insight-depth');
  dom.insightScatter = document.getElementById('insight-scatter');

  dom.depthStatDangkal = document.getElementById('depth-stat-dangkal');
  dom.depthStatMenengah = document.getElementById('depth-stat-menengah');
  dom.depthStatDalam = document.getElementById('depth-stat-dalam');

  dom.magCount40 = document.getElementById('mag-count-40');
  dom.magCount45 = document.getElementById('mag-count-45');
  dom.magCount50 = document.getElementById('mag-count-50');
  dom.magCount60 = document.getElementById('mag-count-60');
  dom.magFill40 = document.getElementById('mag-fill-40');
  dom.magFill45 = document.getElementById('mag-fill-45');
  dom.magFill50 = document.getElementById('mag-fill-50');
  dom.magFill60 = document.getElementById('mag-fill-60');

  dom.searchPlace = document.getElementById('search-place');
  dom.sortRecent = document.getElementById('sort-recent');
  dom.sortStrongest = document.getElementById('sort-strongest');
  dom.catalogCount = document.getElementById('catalog-count');
  dom.catalogTbody = document.getElementById('catalog-tbody');
  dom.btnLoadMore = document.getElementById('btn-load-more');
  dom.activeQueryUrl = document.getElementById('active-query-url');

  dom.focalEvent = document.getElementById('focal-event');
  dom.latestQuake = document.getElementById('latest-quake');
  dom.latestMag = document.getElementById('latest-mag');
  dom.latestAgo = document.getElementById('latest-ago');
  dom.latestPlace = document.getElementById('latest-place');
  dom.seismoPath = document.getElementById('seismo-path');
  dom.seismoNote = document.getElementById('seismo-note');
  dom.sparkTotal = document.getElementById('spark-total');
  dom.sparkSignificant = document.getElementById('spark-significant');
  dom.sparkDepth = document.getElementById('spark-depth');

  dom.mapEl = document.getElementById('quake-map');
  dom.mapClock = document.getElementById('map-clock');
  dom.insightMap = document.getElementById('insight-map');
  dom.btnMapReplay = document.getElementById('btn-map-replay');
  dom.btnMapReplayLabel = document.getElementById('btn-map-replay-label');

  dom.siteHeader = document.getElementById('site-header');
  dom.heroChipText = document.getElementById('hero-chip-text');
  dom.radar = document.getElementById('radar');
  dom.radarDots = document.getElementById('radar-dots');
  dom.radarTooltip = document.getElementById('radar-tooltip');
  dom.radarLabelCount = document.getElementById('radar-label-count');
  dom.radarLabelSub = document.getElementById('radar-label-sub');
  dom.strongTimeline = document.getElementById('strong-timeline');
  dom.carousel = document.getElementById('quake-carousel');
  dom.carouselTrack = document.getElementById('carousel-track');
  dom.carouselDots = document.getElementById('carousel-dots');
  dom.carouselPrev = document.getElementById('carousel-prev');
  dom.carouselNext = document.getElementById('carousel-next');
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

// Shared magnitude scale: 1 = M4.0-4.4, 2 = M4.5-4.9, 3 = M5.0-5.9, 4 = M>=6.0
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
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return `${Math.round(diffHour / 24)} hari lalu`;
}

function classifyMagnitude(mag) {
  if (mag >= 6.0) return { label: 'Kuat · M >= 6.0', level: 'strong' };
  if (mag >= 5.0) return { label: 'Signifikan · M 5.0 - 5.9', level: 'significant' };
  return { label: 'Ringan / Sedang', level: 'light' };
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

function formatIsoDateUtc(dateObj) {
  return dateObj.toISOString().slice(0, 10);
}

function formatIsoDateTimeUtc(dateObj) {
  return dateObj.toISOString().slice(0, 19);
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animateNumber(element, key, targetValue, formatter, instant = false) {
  const startValue = kpiCurrentValues[key] || 0;
  kpiCurrentValues[key] = targetValue;

  if (instant || prefersReducedMotion() || startValue === targetValue) {
    element.textContent = formatter(targetValue);
    return;
  }

  const duration = 1100;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startValue + (targetValue - startValue) * eased;
    element.textContent = formatter(current);
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      element.textContent = formatter(targetValue);
    }
  }

  requestAnimationFrame(tick);
}

/* ==========================================================================
   Theme Management (iOS Light & System Dark)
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
    gridColor: isDark ? 'rgba(181, 181, 181, 0.12)' : 'rgba(19, 19, 19, 0.08)',
    axisBorder: isDark ? 'rgba(181, 181, 181, 0.24)' : 'rgba(19, 19, 19, 0.16)',
    accent: cssVar('--color-accent'),
    barSecondary: cssVar('--color-bar-secondary'),
    mag: [cssVar('--mag-1'), cssVar('--mag-2'), cssVar('--mag-3'), cssVar('--mag-4')],
    depth: [cssVar('--depth-1'), cssVar('--depth-2'), cssVar('--depth-3')],
    tooltipBg: '#131313',
    tooltipBorder: isDark ? 'rgba(181, 181, 181, 0.45)' : 'rgba(243, 243, 243, 0.20)',
    tooltipText: '#F3F3F3',
    fontSans: cssVar('--font-sans'),
    fontMono: cssVar('--font-mono')
  };
}

function applyTheme(theme, persist = true) {
  const next = theme === 'dark' ? 'dark' : 'light';
  dom.html.setAttribute('data-theme', next);
  dom.themeToggle.setAttribute('aria-pressed', String(next === 'dark'));
  dom.themeToggle.setAttribute('aria-label', next === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap');
  dom.themeToggleLabel.textContent = next === 'dark' ? 'Terang' : 'Gelap';

  if (persist) {
    try {
      localStorage.setItem('pantau-gempa-theme', next);
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }

  setMapTiles();
  if (state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
    renderCharts(state.filteredEvents);
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('pantau-gempa-theme');
  } catch {
    saved = null;
  }
  // Control-room dark theme is the default; light is opt-in
  applyTheme(saved === 'light' ? 'light' : 'dark', false);
}

/* ==========================================================================
   Data Fetching (Live USGS GeoJSON + Verified Snapshot Fallback)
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

const HERO_CHIP_TEXT = {
  loading: 'Menghubungkan ke USGS FDSN',
  live: 'Terhubung live ke USGS FDSN',
  fallback: 'Menampilkan snapshot arsip USGS',
  error: 'Koneksi USGS gagal'
};

function setConnectionStatus(mode, text) {
  dom.connectionStatus.setAttribute('data-state', mode);
  dom.connectionStatusText.textContent = text;
  dom.heroChipText.textContent = HERO_CHIP_TEXT[mode] || text;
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

function syncPeriodButtons(days) {
  dom.periodButtons.forEach((btn) => {
    const active = Number(btn.dataset.days) === days;
    btn.setAttribute('aria-pressed', String(active));
  });
}

// Shows the query URL with optional line breaks after ? and & only, so it wraps
// between parameters instead of mid-word (copying the text still gives the exact URL)
function setQueryUrlText(url) {
  dom.activeQueryUrl.textContent = '';
  url.split(/(?<=[?&])/).forEach((part, i) => {
    if (i > 0) dom.activeQueryUrl.appendChild(document.createElement('wbr'));
    dom.activeQueryUrl.appendChild(document.createTextNode(part));
  });
}

async function loadPeriodData(days, options = {}) {
  const opts = typeof options === 'boolean' ? { forceRefresh: options, silent: false } : options;
  const forceRefresh = Boolean(opts.forceRefresh);
  const silent = Boolean(opts.silent);

  if (silent && isFetchingLive) return;

  const queryUrl = buildUsgsUrl(days);
  const cached = rawCache.get(days);
  const isCacheFresh = cached && !cached.isFallback && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS;

  if (!forceRefresh && isCacheFresh) {
    state.activeQueryUrl = cached.queryUrl || queryUrl;
    setQueryUrlText(state.activeQueryUrl);
    syncPeriodButtons(days);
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
    syncPeriodButtons(days);
    dom.btnRefreshLive.disabled = true;
    dom.btnRefreshLive.setAttribute('aria-busy', 'true');
    dom.btnRefreshLive.textContent = 'Memuat...';
    setConnectionStatus('loading', 'Memuat USGS...');
    showStateBanner(
      'info',
      'Mengambil data gempa terbaru',
      `Menghubungi USGS Earthquake API untuk wilayah Indonesia (${days} hari terakhir, M >= 4.0)...`,
      false
    );
  }

  const startedAt = performance.now();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  let wasAbortedByNewer = false;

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
      wasAbortedByNewer = true;
      return;
    }

    if (!silent) {
      const elapsed = performance.now() - startedAt;
      if (elapsed < 260) {
        await new Promise((resolve) => setTimeout(resolve, 260 - elapsed));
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
  } catch (err) {
    if (controller !== activeFetchController) {
      wasAbortedByNewer = true;
      return;
    }

    // Keep live data intact if a silent background poll fails transiently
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
      'Koneksi live USGS gagal dimuat',
      `Menampilkan ${fallbackEvents.length} data nyata cadangan dari USGS (${USGS_SNAPSHOT_DATE_LABEL}) agar analisis tetap berjalan. Periksa jaringan lalu coba muat ulang.`,
      true
    );
    applyFiltersAndRender({ preserveView: silent });
  } finally {
    clearTimeout(timeoutId);
    if (!wasAbortedByNewer && controller === activeFetchController) {
      activeFetchController = null;
      isFetchingLive = false;
      if (!silent) {
        dom.btnRefreshLive.disabled = false;
        dom.btnRefreshLive.removeAttribute('aria-busy');
        dom.btnRefreshLive.textContent = 'Muat Ulang Live';
      }
    }
  }
}

/* ==========================================================================
   Filtering, KPIs, Spotlight, Magnitude Breakdown, and Catalog
   ========================================================================== */

function applyFiltersAndRender(options = {}) {
  const preserveView = Boolean(options.preserveView);

  if (state.lastUpdated) {
    dom.lastUpdated.textContent = state.isFallback
      ? `${formatWibDateTime(state.lastUpdated, true)} (Snapshot)`
      : formatWibDateTime(state.lastUpdated, true);
    dom.lastUpdated.setAttribute('datetime', new Date(state.lastUpdated).toISOString());
  }

  const filtered = state.rawEvents.filter((ev) => {
    if (ev.mag < state.minMag) return false;
    if (state.zone !== 'all' && ev.zone !== state.zone) return false;
    if (state.depth !== 'all' && ev.depthCategory !== state.depth) return false;
    return true;
  });

  state.filteredEvents = filtered;
  if (!preserveView) {
    state.visibleRows = 15;
  }

  renderLatestQuake();
  renderSeismograph(filtered);
  renderRadar(filtered);
  renderSummaryAndSpotlight(filtered, { instant: preserveView });
  renderSparklines(filtered);
  renderMagnitudeBreakdown(filtered);

  if (filtered.length === 0) {
    dom.dashboardVisuals.hidden = true;
    dom.emptyState.hidden = false;
    const activeParts = [
      `Periode ${state.days} hari`,
      `M >= ${state.minMag.toFixed(1)}`,
      state.zone === 'all' ? 'semua zona' : `zona ${state.zone}`,
      state.depth === 'all' ? 'semua kedalaman' : `kedalaman ${state.depth}`
    ];
    dom.emptyStateReason.textContent = `Tidak ditemukan kejadian gempa untuk filter: ${activeParts.join(', ')}. Reset filter untuk melihat kembali seluruh data Indonesia.`;
    return;
  }

  dom.emptyState.hidden = true;
  dom.dashboardVisuals.hidden = false;
  if (mapState.map) mapState.map.invalidateSize();

  if (typeof Chart !== 'undefined') {
    renderCharts(filtered, { silent: preserveView });
  }
  renderMap(filtered, { animate: false, silent: preserveView });
  renderStrongTimeline(filtered);
  renderCarousel(filtered, { preserveIndex: preserveView });
  renderCatalogTable(preserveView ? Infinity : 0);
}

/* ==========================================================================
   Layout Widgets: Radar, Strongest-Quake Timeline, Significant Carousel
   ========================================================================== */

function formatRadarTooltipText(ev) {
  return `M ${ev.mag.toFixed(1)} · ${ev.place} (${ev.depth.toFixed(1)} km, ${formatRelativeTime(ev.time)})`;
}

function showRadarTooltip(ev) {
  if (!dom.radarTooltip || !ev) return;
  activeRadarEvent = ev;
  dom.radarTooltip.innerHTML =
    `<strong>M ${ev.mag.toFixed(1)}</strong> · ${escapeHtml(ev.place)}` +
    `<span class="radar-tt-sub">${ev.depth.toFixed(1)} km (${ev.depthCategory}) · ${escapeHtml(formatRelativeTime(ev.time))}</span>`;
  dom.radarTooltip.hidden = false;
}

function hideRadarTooltip() {
  activeRadarEvent = null;
  if (dom.radarTooltip) dom.radarTooltip.hidden = true;
}

// Radar: up to 40 most recent quakes in the active filtered/live dataset placed inside the 4:3 screen
function renderRadar(events) {
  dom.radarDots.textContent = '';
  hideRadarTooltip();

  const recent = events.slice(0, 40);
  const scopeParts = [`${state.days} hari`];
  if (state.zone !== 'all') scopeParts.push(state.zone);
  else scopeParts.push('Indonesia');
  if (state.minMag > 4.0) scopeParts.push(`M >= ${state.minMag.toFixed(1)}`);
  if (state.depth !== 'all') scopeParts.push(state.depth);
  const scopeLabel = scopeParts.join(' · ');

  if (dom.radarLabelCount) {
    dom.radarLabelCount.textContent = recent.length > 0
      ? `${recent.length} gempa terakhir`
      : '0 gempa tercatat';
  }
  if (dom.radarLabelSub) {
    dom.radarLabelSub.textContent = recent.length > 0
      ? `posisi relatif · ${scopeLabel}`
      : `tidak ada kejadian · ${scopeLabel}`;
  }
  if (dom.radar) {
    dom.radar.setAttribute(
      'aria-label',
      `Radar posisi ${recent.length} gempa terakhir (${scopeLabel})`
    );
  }

  recent.forEach((ev, i) => {
    const x = (ev.lon - BBOX.minlongitude) / (BBOX.maxlongitude - BBOX.minlongitude);
    const y = (BBOX.maxlatitude - ev.lat) / (BBOX.maxlatitude - BBOX.minlatitude);
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'radar-dot';
    dot.setAttribute('data-mag', String(magLevel(ev.mag)));
    dot.dataset.time = String(ev.time);
    dot.dataset.magVal = ev.mag.toFixed(1);
    dot.dataset.place = ev.place;
    dot.dataset.depth = ev.depth.toFixed(1);
    dot.title = formatRadarTooltipText(ev);
    dot.setAttribute('aria-label', formatRadarTooltipText(ev));
    dot.style.left = `${(8 + x * 84).toFixed(1)}%`;
    dot.style.top = `${(22 + y * 41).toFixed(1)}%`;
    dot.style.setProperty('--size', `${(5 + (ev.mag - 4) * 4).toFixed(1)}px`);
    dot.style.setProperty('--delay', `${(i * 0.09).toFixed(2)}s`);
    dot.addEventListener('mouseenter', () => showRadarTooltip(ev));
    dot.addEventListener('focus', () => showRadarTooltip(ev));
    dot.addEventListener('mouseleave', hideRadarTooltip);
    dot.addEventListener('blur', hideRadarTooltip);
    dom.radarDots.appendChild(dot);
  });
}

// Timeline: the 4 strongest quakes in the current filter, shown in time order
function renderStrongTimeline(events) {
  const top = [...events]
    .sort((a, b) => (b.mag - a.mag) || (b.time - a.time))
    .slice(0, 4)
    .sort((a, b) => a.time - b.time);
  const peak = top.reduce((a, b) => (b.mag > a.mag ? b : a), top[0]);

  dom.strongTimeline.textContent = '';
  top.forEach((ev, i) => {
    const li = document.createElement('li');
    li.className = ev.id === peak.id ? 'tl-item is-peak' : 'tl-item';
    li.setAttribute('data-mag', String(magLevel(ev.mag)));
    li.style.setProperty('--i', String(i));

    const node = document.createElement('span');
    node.className = 'tl-node';
    node.textContent = `M${ev.mag.toFixed(1)}`;

    const date = document.createElement('time');
    date.className = 'tl-date';
    date.dateTime = new Date(ev.time).toISOString();
    date.textContent = formatWibDateTime(ev.time);

    const title = document.createElement('h3');
    title.className = 'tl-title';
    title.textContent = `M ${ev.mag.toFixed(1)} · ${ev.zone}`;

    const place = document.createElement('p');
    place.className = 'tl-place';
    place.textContent = ev.place;

    const desc = document.createElement('p');
    desc.className = 'tl-desc';
    desc.textContent = `Kedalaman ${ev.depth.toFixed(1)} km (${ev.depthCategory})`;

    const link = document.createElement('a');
    link.className = 'tl-link';
    link.href = ev.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Detail USGS';

    li.append(node, date, title, place, desc, link);
    dom.strongTimeline.appendChild(li);
  });
}

function buildQuakeCard(ev) {
  const level = magLevel(ev.mag);
  const card = document.createElement('article');
  card.className = 'q-card';
  card.setAttribute('data-mag', String(level));

  const mag = document.createElement('div');
  mag.className = 'q-card-mag num';
  mag.textContent = `M ${ev.mag.toFixed(1)}`;

  const place = document.createElement('p');
  place.className = 'q-card-place';
  place.textContent = ev.place;

  const foot = document.createElement('div');
  foot.className = 'q-card-foot';

  const who = document.createElement('div');
  who.className = 'q-card-who';
  const avatar = document.createElement('span');
  avatar.className = 'q-card-avatar';
  avatar.textContent = ev.zone.split(/[\s&]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const meta = document.createElement('div');
  meta.className = 'q-card-meta';
  const metaTitle = document.createElement('strong');
  metaTitle.textContent = ev.zone;
  const metaTime = document.createElement('span');
  metaTime.textContent = `${formatWibDateTime(ev.time)} · ${ev.depth.toFixed(0)} km`;
  meta.append(metaTitle, metaTime);
  who.append(avatar, meta);

  // Intensity dots: one filled dot per step on the shared magnitude scale
  const levelDots = document.createElement('div');
  levelDots.className = 'q-card-level';
  levelDots.setAttribute('aria-label', `Tingkat magnitudo ${level} dari 4`);
  for (let i = 1; i <= 4; i += 1) {
    const d = document.createElement('span');
    if (i <= level) d.className = 'on';
    levelDots.appendChild(d);
  }

  foot.append(who, levelDots);
  card.append(mag, place, foot);
  return card;
}

function renderCarousel(events, options = {}) {
  const preserveIndex = Boolean(options.preserveIndex);
  const prevId = preserveIndex && carousel.items[carousel.index] ? carousel.items[carousel.index].id : null;

  carousel.items = events
    .filter((ev) => ev.mag >= 5.0)
    .sort((a, b) => b.time - a.time)
    .slice(0, 7);

  if (prevId) {
    const found = carousel.items.findIndex((item) => item.id === prevId);
    carousel.index = found >= 0 ? found : Math.min(carousel.index, Math.max(0, carousel.items.length - 1));
  } else {
    carousel.index = 0;
  }

  dom.carouselTrack.textContent = '';
  dom.carouselDots.textContent = '';

  const hasItems = carousel.items.length > 0;
  dom.carouselPrev.disabled = carousel.items.length < 2;
  dom.carouselNext.disabled = carousel.items.length < 2;

  if (!hasItems) {
    const empty = document.createElement('p');
    empty.className = 'carousel-empty';
    empty.textContent = 'Tidak ada gempa M 5.0 ke atas pada filter ini.';
    dom.carouselTrack.appendChild(empty);
    stopCarouselTimer();
    return;
  }

  carousel.items.forEach((ev, i) => {
    const card = buildQuakeCard(ev);
    card.addEventListener('click', () => {
      if (i !== carousel.index) goToCarousel(i);
    });
    dom.carouselTrack.appendChild(card);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', `Tampilkan gempa ${i + 1}`);
    dot.addEventListener('click', () => goToCarousel(i));
    dom.carouselDots.appendChild(dot);
  });

  updateCarousel();
  startCarouselTimer();
}

function updateCarousel() {
  const n = carousel.items.length;
  const cards = dom.carouselTrack.querySelectorAll('.q-card');
  cards.forEach((card, i) => {
    const rel = (i - carousel.index + n) % n;
    card.classList.remove('is-active', 'is-prev', 'is-next');
    if (rel === 0) card.classList.add('is-active');
    else if (rel === 1) card.classList.add('is-next');
    else if (rel === n - 1) card.classList.add('is-prev');
    card.setAttribute('aria-hidden', String(rel !== 0));
  });
  dom.carouselDots.querySelectorAll('.carousel-dot').forEach((dot, i) => {
    dot.setAttribute('aria-current', String(i === carousel.index));
  });
}

function goToCarousel(index) {
  const n = carousel.items.length;
  if (n === 0) return;
  carousel.index = (index + n) % n;
  updateCarousel();
}

function stopCarouselTimer() {
  if (carousel.timer) clearInterval(carousel.timer);
  carousel.timer = null;
}

function startCarouselTimer() {
  stopCarouselTimer();
  if (prefersReducedMotion() || carousel.items.length < 2) return;
  carousel.timer = setInterval(() => {
    if (!carousel.paused && !document.hidden) goToCarousel(carousel.index + 1);
  }, 6000);
}

/* ==========================================================================
   Decorative flowing light lines in dark bands
   ========================================================================== */

function decorateFlowBands() {
  const ns = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('[data-flow]').forEach((band, b) => {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'flow-lines');
    svg.setAttribute('viewBox', '0 0 1440 700');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const gradId = `flow-grad-${b}`;
    svg.innerHTML = `<defs><linearGradient id="${gradId}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" style="stop-color: var(--color-accent); stop-opacity: 0"/>
      <stop offset="0.42" style="stop-color: var(--color-accent); stop-opacity: 0"/>
      <stop offset="0.7" style="stop-color: var(--color-accent); stop-opacity: 0.9"/>
      <stop offset="1" style="stop-color: var(--color-teal); stop-opacity: 0.1"/>
    </linearGradient></defs>`;

    const baseY = b % 2 === 0 ? 470 : 300;
    for (let i = 0; i < 6; i += 1) {
      const y = baseY + i * 22;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', `M-60 ${y} C 300 ${y - 220 + i * 18}, 700 ${y + 200 - i * 12}, 1500 ${y - 120 + i * 10}`);
      path.setAttribute('class', i === 2 ? 'flow-path is-thick' : 'flow-path');
      path.setAttribute('stroke', `url(#${gradId})`);
      path.style.setProperty('--dur', `${14 + i * 3}s`);
      svg.appendChild(path);
    }
    band.prepend(svg);
  });
}

function bindHeaderScroll() {
  const update = () => dom.siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ==========================================================================
   Live Hero Widgets: Latest Quake Ticker, Seismograph Trace, KPI Sparklines
   ========================================================================== */

function renderLatestQuake() {
  const latest = state.rawEvents[0];
  if (!latest) {
    dom.latestQuake.hidden = true;
    return;
  }
  dom.latestQuake.hidden = false;
  dom.latestQuake.dataset.time = String(latest.time);
  dom.latestMag.textContent = `M ${latest.mag.toFixed(1)}`;
  dom.latestMag.setAttribute('data-mag', String(magLevel(latest.mag)));
  dom.latestAgo.textContent = formatRelativeTime(latest.time);
  dom.latestPlace.textContent = latest.place;
}

function formatSeismoNote(meta) {
  if (!meta || meta.count === 0) {
    return '0 gempa pada filter aktif · tinggi lonjakan sebanding magnitudo';
  }
  return `Jejak ${meta.count} gempa terakhir (${meta.days} hari) · puncak M ${meta.strongestMag.toFixed(1)} · terbaru ${formatRelativeTime(meta.newestTime)}`;
}

function refreshRelativeTimes() {
  const t = Number(dom.latestQuake.dataset.time);
  if (t) dom.latestAgo.textContent = formatRelativeTime(t);

  if (lastSeismoMeta) {
    dom.seismoNote.textContent = formatSeismoNote(lastSeismoMeta);
  }

  if (dom.radarDots) {
    dom.radarDots.querySelectorAll('.radar-dot').forEach((dot) => {
      const dt = Number(dot.dataset.time);
      if (!dt) return;
      const text = `M ${dot.dataset.magVal} · ${dot.dataset.place} (${dot.dataset.depth} km, ${formatRelativeTime(dt)})`;
      dot.title = text;
      dot.setAttribute('aria-label', text);
    });
  }

  if (activeRadarEvent && dom.radarTooltip && !dom.radarTooltip.hidden) {
    showRadarTooltip(activeRadarEvent);
  }
}

// Seeded pseudo-random so the trace is stable between renders
function seededNoise(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Draws a seismograph-style trace: one damped oscillation per real quake,
// amplitude proportional to its magnitude. The path is drawn twice side by
// side so the CSS scroll animation loops seamlessly.
function renderSeismograph(events) {
  const newestSlice = events.slice(0, 40);
  if (newestSlice.length === 0) {
    lastSeismoMeta = { count: 0, days: state.days, strongestMag: 0, newestTime: 0 };
    dom.seismoPath.setAttribute('d', 'M0 50 H2400');
    dom.seismoNote.textContent = formatSeismoNote(lastSeismoMeta);
    return;
  }

  const recent = [...newestSlice].reverse();
  const halfWidth = 1200;
  const mid = 50;
  const spacing = halfWidth / recent.length;
  const spikes = recent.map((ev, i) => ({
    x: i * spacing + spacing * (0.3 + seededNoise(i + 1) * 0.4),
    amp: Math.min(46, 6 + Math.pow(ev.mag - 3.6, 1.6) * 11)
  }));

  const points = [];
  for (let x = 0; x <= halfWidth; x += 2) {
    let y = (seededNoise(x * 0.37) - 0.5) * 3;
    for (const sp of spikes) {
      const dx = x - sp.x;
      if (dx >= 0 && dx < 60) {
        y += sp.amp * Math.exp(-dx / 14) * Math.sin(dx * 0.9);
      }
    }
    points.push([x, mid - y]);
  }

  const segment = (offset) => points.map(([x, y]) => `${(x + offset).toFixed(0)} ${y.toFixed(1)}`).join(' L');
  dom.seismoPath.setAttribute('d', `M${segment(0)} L${segment(halfWidth)}`);

  const strongest = newestSlice.reduce((a, b) => (b.mag > a.mag ? b : a), newestSlice[0]);
  lastSeismoMeta = {
    count: newestSlice.length,
    days: state.days,
    strongestMag: strongest.mag,
    newestTime: newestSlice[0].time
  };
  dom.seismoNote.textContent = formatSeismoNote(lastSeismoMeta);
}

function drawSparkline(svg, values) {
  svg.textContent = '';
  if (values.length < 2) return;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const stepX = 120 / (values.length - 1);
  const pts = values.map((v, i) => [i * stepX, 30 - ((v - min) / range) * 27]);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

  const ns = 'http://www.w3.org/2000/svg';
  const area = document.createElementNS(ns, 'path');
  area.setAttribute('class', 'spark-area');
  area.setAttribute('d', `${line} L120 32 L0 32 Z`);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('class', 'spark-line');
  path.setAttribute('pathLength', '1');
  path.setAttribute('d', line);
  svg.append(area, path);
}

function renderSparklines(events) {
  const buckets = buildTimeBuckets(events, state.days);
  drawSparkline(dom.sparkTotal, buckets.map((b) => b.total));
  drawSparkline(dom.sparkSignificant, buckets.map((b) => b.significant));
  drawSparkline(dom.sparkDepth, buckets.map((b) => (b.total ? b.depthSum / b.total : 0)));
}

function renderSummaryAndSpotlight(events, options = {}) {
  const instant = Boolean(options.instant);
  const total = events.length;
  const sigCount = events.filter((e) => e.mag >= 5.0).length;
  const avgDepth = total > 0
    ? events.reduce((sum, e) => sum + e.depth, 0) / total
    : 0;

  animateNumber(dom.kpiTotal, 'total', total, (v) => Math.round(v).toLocaleString('id-ID'), instant);
  animateNumber(dom.kpiSignificant, 'significant', sigCount, (v) => Math.round(v).toLocaleString('id-ID'), instant);
  animateNumber(dom.kpiDepth, 'depth', avgDepth, (v) => `${v.toFixed(1)} km`, instant);

  const zoneText = state.zone === 'all' ? 'seluruh Indonesia' : state.zone;
  dom.kpiTotalNote.textContent = `${state.days} hari terakhir di ${zoneText}`;

  const sigPct = total > 0 ? ((sigCount / total) * 100).toFixed(1) : '0.0';
  dom.kpiSignificantNote.textContent = `${sigPct}% dari total kejadian terpilih`;

  if (total === 0) {
    dom.kpiDepthNote.textContent = 'Belum ada kejadian yang cocok';
    dom.focalSeverity.textContent = 'Kosong';
    dom.focalSeverity.removeAttribute('data-level');
    dom.focalSeverity.removeAttribute('data-mag');
    dom.focalEvent.removeAttribute('data-mag');
    dom.focalMag.textContent = 'M --';
    dom.focalDepth.textContent = '-- km';
    dom.focalPlace.textContent = 'Tidak ada kejadian untuk filter saat ini.';
    dom.focalTime.textContent = '--';
    dom.focalZone.textContent = '--';
    dom.focalLink.href = 'https://earthquake.usgs.gov/earthquakes/map/';
    return;
  }

  const depthCounts = { Dangkal: 0, Menengah: 0, Dalam: 0 };
  for (const ev of events) depthCounts[ev.depthCategory]++;
  const dominantDepth = Object.entries(depthCounts).sort((a, b) => b[1] - a[1])[0];
  const dominantPct = ((dominantDepth[1] / total) * 100).toFixed(0);
  dom.kpiDepthNote.textContent = `Dominan ${dominantDepth[0]} (${dominantPct}%)`;

  const strongest = events.reduce((best, cur) => {
    if (cur.mag > best.mag) return cur;
    if (cur.mag === best.mag && cur.time > best.time) return cur;
    return best;
  }, events[0]);

  const cls = classifyMagnitude(strongest.mag);
  const level = String(magLevel(strongest.mag));
  dom.focalSeverity.textContent = cls.label;
  dom.focalSeverity.setAttribute('data-level', cls.level);
  dom.focalSeverity.setAttribute('data-mag', level);
  dom.focalEvent.setAttribute('data-mag', level);
  dom.focalMag.textContent = `M ${strongest.mag.toFixed(1)}`;
  dom.focalDepth.textContent = `Kedalaman ${strongest.depth.toFixed(1)} km (${strongest.depthCategory})`;
  dom.focalPlace.textContent = strongest.place;
  dom.focalTime.textContent = formatWibDateTime(strongest.time);
  dom.focalZone.textContent = strongest.zone;
  dom.focalLink.href = strongest.url;
}

function renderMagnitudeBreakdown(events) {
  const buckets = { m40: [], m45: [], m50: [], m60: [] };
  for (const ev of events) {
    if (ev.mag >= 6.0) buckets.m60.push(ev);
    else if (ev.mag >= 5.0) buckets.m50.push(ev);
    else if (ev.mag >= 4.5) buckets.m45.push(ev);
    else buckets.m40.push(ev);
  }

  const total = events.length || 1;
  const setBar = (countEl, fillEl, group) => {
    const value = group.length;
    const pct = (value / total) * 100;
    countEl.textContent = `${value.toLocaleString('id-ID')} (${pct.toFixed(1)}%)`;
    fillEl.style.width = `${Math.max(value > 0 ? 3 : 0, pct).toFixed(1)}%`;
    const tile = countEl.closest('.mag-tile');
    tile.querySelector('.tile-description-summary').textContent = `${value.toLocaleString('id-ID')} dari total ${events.length.toLocaleString('id-ID')} gempa (${pct.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%).`;
  };

  setBar(dom.magCount40, dom.magFill40, buckets.m40);
  setBar(dom.magCount45, dom.magFill45, buckets.m45);
  setBar(dom.magCount50, dom.magFill50, buckets.m50);
  setBar(dom.magCount60, dom.magFill60, buckets.m60);
}

/* ==========================================================================
   Chart.js Visualizations (Apple Minimalist Styling - 4 Chart Types)
   ========================================================================== */

function getAnimationConfig(extra = {}) {
  if (prefersReducedMotion()) {
    return false;
  }
  return { duration: 900, easing: 'easeOutQuart', ...extra };
}

// Line is drawn point by point from left to right (Chart.js progressive line pattern)
function getProgressiveLineAnimation(pointCount) {
  if (prefersReducedMotion()) return false;
  const totalDuration = 1400;
  const delayBetween = totalDuration / Math.max(pointCount, 1);
  const previousY = (ctx) => (ctx.index === 0
    ? ctx.chart.scales.y.getPixelForValue(0)
    : ctx.chart.getDatasetMeta(ctx.datasetIndex).data[ctx.index - 1].getProps(['y'], true).y);
  return {
    x: {
      type: 'number',
      easing: 'linear',
      duration: delayBetween,
      from: NaN,
      delay(ctx) {
        if (ctx.type !== 'data' || ctx.xStarted) return 0;
        ctx.xStarted = true;
        return ctx.index * delayBetween + ctx.datasetIndex * 250;
      }
    },
    y: {
      type: 'number',
      easing: 'linear',
      duration: delayBetween,
      from: previousY,
      delay(ctx) {
        if (ctx.type !== 'data' || ctx.yStarted) return 0;
        ctx.yStarted = true;
        return ctx.index * delayBetween + ctx.datasetIndex * 250;
      }
    }
  };
}

// Staggered entrance: each bar / point starts slightly after the previous one
function getStaggerAnimation(stepMs, maxDelayMs = 1200) {
  if (prefersReducedMotion()) return false;
  return {
    duration: 800,
    easing: 'easeOutBack',
    delay(ctx) {
      if (ctx.type !== 'data' || ctx.mode !== 'default') return 0;
      return Math.min(ctx.dataIndex * stepMs + ctx.datasetIndex * 120, maxDelayMs);
    }
  };
}

function destroyChartIfExists(key) {
  if (charts[key]) {
    charts[key].destroy();
    charts[key] = null;
  }
}

const CHART_RENDERERS = {
  timeline: (events, theme, opts) => renderTimelineChart(events, theme, opts),
  zones: (events, theme, opts) => renderZoneBarChart(events, theme, opts),
  depth: (events, theme, opts) => renderDepthDoughnutChart(events, theme, opts),
  scatter: (events, theme, opts) => renderScatterChart(events, theme, opts)
};

function renderCharts(events, options = {}) {
  const theme = getChartTheme();
  for (const [key, render] of Object.entries(CHART_RENDERERS)) {
    // Until a chart's panel is on screen we wait, so its entrance animation is actually seen
    if (!lazyObserverActive || chartSeen.has(key)) {
      render(events, theme, options);
    }
  }
}

function buildTimeBuckets(events, days) {
  const useDaily = days <= 30;
  const bucketMap = new Map();

  for (const ev of events) {
    const d = new Date(ev.time + 7 * 3600000); // shift to WIB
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

function buildAreaGradient(ctx, chartArea, color) {
  if (!chartArea) {
    return hexToRgba(color, 0.16);
  }
  const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  grad.addColorStop(0, hexToRgba(color, 0.32));
  grad.addColorStop(1, hexToRgba(color, 0));
  return grad;
}

function renderTimelineChart(events, theme, options = {}) {
  const silent = Boolean(options.silent);
  destroyChartIfExists('timeline');
  const canvas = document.getElementById('chart-timeline');
  const buckets = buildTimeBuckets(events, state.days);
  const unitName = state.days <= 30 ? 'hari' : 'pekan';

  const peak = buckets.reduce((max, cur) => (cur.total > max.total ? cur : max), buckets[0]);
  dom.insightTimeline.textContent = `Puncak aktivitas tercatat pada ${unitName} ${peak.label} dengan ${peak.total.toLocaleString('id-ID')} kejadian (${peak.significant.toLocaleString('id-ID')} di antaranya M >= 5.0).`;
  canvas.setAttribute(
    'aria-label',
    `Grafik garis tren gempa Indonesia per ${unitName}. Puncak tertinggi pada ${peak.label} sebanyak ${peak.total} kejadian.`
  );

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
            return buildAreaGradient(ctx, chartArea, theme.accent);
          },
          fill: true,
          borderWidth: 2.5,
          tension: 0.36,
          pointRadius: buckets.length > 22 ? 2.5 : 3.5,
          pointHoverRadius: 6,
          pointBackgroundColor: theme.accent,
          pointBorderColor: theme.surface,
          pointBorderWidth: 1.5
        },
        {
          label: 'Signifikan (M >= 5.0)',
          data: buckets.map((b) => b.significant),
          borderColor: theme.mag[2],
          backgroundColor: 'transparent',
          fill: false,
          borderWidth: 2,
          borderDash: [5, 4],
          tension: 0.36,
          pointRadius: buckets.length > 22 ? 2.5 : 3.5,
          pointHoverRadius: 6,
          pointBackgroundColor: theme.mag[2],
          pointBorderColor: theme.surface,
          pointBorderWidth: 1.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: silent ? false : getProgressiveLineAnimation(buckets.length),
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
            boxWidth: 8,
            boxHeight: 8,
            padding: 18
          }
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 12,
          cornerRadius: 12,
          displayColors: true,
          boxPadding: 5,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5, weight: '500' },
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
            font: { family: theme.fontMono, size: 11, weight: '500' },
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
            font: { family: theme.fontMono, size: 11, weight: '500' },
            precision: 0
          },
          title: {
            display: true,
            text: 'Jumlah Kejadian',
            color: theme.textSecondary,
            font: { family: theme.fontSans, size: 12, weight: '600' }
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

function renderZoneBarChart(events, theme, options = {}) {
  const silent = Boolean(options.silent);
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
  canvas.setAttribute(
    'aria-label',
    `Grafik batang jumlah gempa per zona. Zona tertinggi adalah ${topZone[0]} dengan ${topZone[1]} kejadian (${topPct}%).`
  );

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
          borderRadius: 8,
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
      animation: silent ? false : getStaggerAnimation(110),
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 12,
          cornerRadius: 12,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5, weight: '500' },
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
            font: { family: theme.fontMono, size: 11, weight: '500' },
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

function renderDepthDoughnutChart(events, theme, options = {}) {
  const silent = Boolean(options.silent);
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

  dom.insightDepth.textContent = `Sebanyak ${pct(dangkal)}% gempa berpusat dangkal (< 70 km) yang getarannya lebih mudah dirasakan di permukaan dibanding gempa menengah (${pct(menengah)}%) dan dalam (${pct(dalam)}%).`;
  canvas.setAttribute(
    'aria-label',
    `Grafik donat kedalaman gempa: Dangkal ${pct(dangkal)}%, Menengah ${pct(menengah)}%, Dalam ${pct(dalam)}%.`
  );

  charts.depth = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Dangkal (< 70 km)', 'Menengah (70 - 300 km)', 'Dalam (> 300 km)'],
      datasets: [
        {
          data: [dangkal, menengah, dalam],
          backgroundColor: theme.depth,
          borderColor: theme.surface,
          borderWidth: 4,
          borderRadius: 6,
          hoverOffset: prefersReducedMotion() ? 0 : 14
        }
      ]
    },
    options: {
      transitions: { active: { animation: { duration: prefersReducedMotion() ? 0 : 180, easing: 'easeOutQuart' } } },
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      animation: silent ? false : getAnimationConfig({ duration: 1300, animateRotate: true, animateScale: true }),
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 12,
          cornerRadius: 12,
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
          bodyFont: { family: theme.fontMono, size: 11.5, weight: '500' },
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

function renderScatterChart(events, theme, options = {}) {
  const silent = Boolean(options.silent);
  destroyChartIfExists('scatter');
  const canvas = document.getElementById('chart-scatter');

  // Points grouped by the shared magnitude scale (same colours as map and badges)
  const groups = [[], [], [], []];
  const chronological = [...events].sort((a, b) => a.time - b.time);
  for (const ev of chronological) {
    groups[magLevel(ev.mag) - 1].push({ x: ev.depth, y: ev.mag, meta: ev });
  }
  const strongPts = groups[3];

  const deepest = events.reduce((max, cur) => (cur.depth > max.depth ? cur : max), events[0]);
  const strongShallow = strongPts.filter((p) => p.x < 70).length;
  if (strongPts.length > 0) {
    dom.insightScatter.textContent = `Dari ${strongPts.length} gempa kuat (M >= 6.0), sebanyak ${strongShallow} kejadian berpusat dangkal (< 70 km). Episenter terdalam tercatat pada ${deepest.depth.toFixed(1)} km (M ${deepest.mag.toFixed(1)}).`;
  } else {
    dom.insightScatter.textContent = `Tidak ada gempa M >= 6.0 pada filter aktif. Episenter terdalam tercatat pada kedalaman ${deepest.depth.toFixed(1)} km dengan magnitudo M ${deepest.mag.toFixed(1)}.`;
  }

  canvas.setAttribute(
    'aria-label',
    `Grafik sebar hubungan kedalaman dan magnitudo untuk ${events.length} kejadian gempa Indonesia.`
  );

  charts.scatter = new Chart(canvas, {
    type: 'scatter',
    data: {
      datasets: ['M 4.0 - 4.4', 'M 4.5 - 4.9', 'M 5.0 - 5.9', 'M >= 6.0'].map((label, i) => ({
        label,
        data: groups[i],
        backgroundColor: hexToRgba(theme.mag[i], i === 0 ? 0.7 : 0.85),
        borderColor: theme.surface,
        borderWidth: 0.8 + i * 0.3,
        pointRadius: 3.4 + i * 1.3,
        pointHoverRadius: 6.5 + i * 1.3
      }))
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 8 } },
      animation: silent ? false : getStaggerAnimation(Math.max(0.6, 1000 / Math.max(events.length, 1)), 1100),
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
            padding: window.innerWidth <= 680 ? 10 : 16
          }
        },
        tooltip: {
          backgroundColor: theme.tooltipBg,
          borderColor: theme.tooltipBorder,
          borderWidth: 1,
          titleColor: theme.tooltipText,
          bodyColor: theme.tooltipText,
          padding: 12,
          cornerRadius: 12,
          titleFont: { family: theme.fontMono, size: 12, weight: '600' },
          bodyFont: { family: theme.fontSans, size: 12, weight: '500' },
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
            font: { family: theme.fontMono, size: 11, weight: '500' }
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
            font: { family: theme.fontMono, size: 11, weight: '500' },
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
   Catalog Table (Search, Sort, Pagination)
   ========================================================================== */

function getCatalogEvents() {
  const q = state.search.trim().toLowerCase();
  let list = state.filteredEvents;
  if (q) {
    list = list.filter(
      (ev) => ev.place.toLowerCase().includes(q) || ev.zone.toLowerCase().includes(q)
    );
  }
  const sorted = [...list];
  if (state.sort === 'strongest') {
    sorted.sort((a, b) => (b.mag - a.mag) || (b.time - a.time));
  } else {
    sorted.sort((a, b) => b.time - a.time);
  }
  return sorted;
}

function renderCatalogTable(animateFrom = 0) {
  const list = getCatalogEvents();
  const visible = list.slice(0, state.visibleRows);

  dom.catalogCount.textContent = `Menampilkan ${visible.length.toLocaleString('id-ID')} dari ${list.length.toLocaleString('id-ID')} kejadian`;
  dom.catalogTbody.textContent = '';

  if (list.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'table-placeholder';
    td.textContent = `Tidak ada lokasi yang cocok dengan pencarian "${state.search}".`;
    tr.appendChild(td);
    dom.catalogTbody.appendChild(tr);
    dom.btnLoadMore.hidden = true;
    return;
  }

  const fragment = document.createDocumentFragment();
  visible.forEach((ev, idx) => {
    const tr = document.createElement('tr');
    if (idx >= animateFrom) {
      tr.className = 'row-enter';
      tr.style.setProperty('--i', String(idx - animateFrom));
    }

    const tdTime = document.createElement('td');
    tdTime.setAttribute('data-label', 'Waktu (WIB)');
    tdTime.className = 'num';
    tdTime.textContent = formatWibDateTime(ev.time);

    const tdMag = document.createElement('td');
    tdMag.setAttribute('data-label', 'Magnitudo');
    const magBadge = document.createElement('span');
    const cls = classifyMagnitude(ev.mag);
    magBadge.className = 'mag-tag num';
    magBadge.setAttribute('data-level', cls.level);
    magBadge.setAttribute('data-mag', String(magLevel(ev.mag)));
    magBadge.textContent = `M ${ev.mag.toFixed(1)}`;
    tdMag.appendChild(magBadge);

    const tdDepth = document.createElement('td');
    tdDepth.setAttribute('data-label', 'Kedalaman');
    tdDepth.className = 'num';
    tdDepth.textContent = `${ev.depth.toFixed(1)} km (${ev.depthCategory})`;

    const tdPlace = document.createElement('td');
    tdPlace.setAttribute('data-label', 'Lokasi & Zona');
    const placeStack = document.createElement('div');
    placeStack.className = 'place-stack';
    const placeMain = document.createElement('span');
    placeMain.className = 'place-main';
    placeMain.textContent = ev.place;
    const zoneSpan = document.createElement('span');
    zoneSpan.className = 'zone-sub';
    zoneSpan.textContent = ev.zone;
    placeStack.append(placeMain, zoneSpan);
    tdPlace.appendChild(placeStack);

    const tdLink = document.createElement('td');
    tdLink.setAttribute('data-label', 'Detail USGS');
    const anchor = document.createElement('a');
    anchor.className = 'table-link';
    anchor.href = ev.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = 'Lihat USGS';
    tdLink.appendChild(anchor);

    tr.append(tdTime, tdMag, tdDepth, tdPlace, tdLink);
    fragment.appendChild(tr);
  });

  dom.catalogTbody.appendChild(fragment);

  const remaining = list.length - visible.length;
  if (remaining > 0) {
    dom.btnLoadMore.hidden = false;
    dom.btnLoadMore.textContent = `Tampilkan ${Math.min(15, remaining)} Kejadian Berikutnya (Sisa ${remaining})`;
  } else {
    dom.btnLoadMore.hidden = true;
  }
}

/* ==========================================================================
   Epicenter Map (Leaflet + Esri Gray Canvas basemap, no API key needed)
   ========================================================================== */

const INDONESIA_BOUNDS = [[-11, 95], [6, 141]];

function markerRadius(mag) {
  return 3 + Math.pow(Math.max(mag - 4, 0), 1.5) * 2.6;
}

function setMapTiles() {
  if (!mapState.map) return;
  const isDark = dom.html.getAttribute('data-theme') === 'dark';
  const style = isDark ? 'World_Dark_Gray_Base' : 'World_Light_Gray_Base';
  if (mapState.tiles) mapState.map.removeLayer(mapState.tiles);
  mapState.tiles = L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${style}/MapServer/tile/{z}/{y}/{x}`, {
    attribution: 'Peta dasar &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; OpenStreetMap',
    maxZoom: 10
  }).addTo(mapState.map);
  if (state.filteredEvents.length > 0 && mapState.seen) {
    renderMap(state.filteredEvents, { animate: false });
  }
}

function initMap() {
  if (mapState.map || typeof L === 'undefined') return;
  mapState.map = L.map(dom.mapEl, {
    preferCanvas: true,
    scrollWheelZoom: false,
    minZoom: 3,
    maxBounds: [[-25, 80], [20, 156]]
  });
  mapState.map.fitBounds(INDONESIA_BOUNDS);
  mapState.dotLayer = L.layerGroup().addTo(mapState.map);
  mapState.rippleLayer = L.layerGroup().addTo(mapState.map);
  setMapTiles();
}

function buildQuakeMarker(ev, colors) {
  const color = colors[magLevel(ev.mag) - 1];
  const marker = L.circleMarker([ev.lat, ev.lon], {
    radius: markerRadius(ev.mag),
    color,
    weight: 1,
    fillColor: color,
    fillOpacity: 0.55,
    opacity: 0.9
  });
  marker.bindTooltip(
    `<strong>M ${ev.mag.toFixed(1)}</strong> · ${escapeHtml(ev.zone)}<br>${escapeHtml(ev.place)}` +
    `<span class="tt-sub">Kedalaman ${ev.depth.toFixed(1)} km (${ev.depthCategory}) · ${escapeHtml(formatWibDateTime(ev.time))}</span>`,
    { className: 'quake-tooltip', direction: 'top', offset: [0, -4] }
  );
  return marker;
}

function addRippleMarker(ev) {
  const size = Math.round(markerRadius(ev.mag) * 2 + 10);
  const icon = L.divIcon({
    className: '',
    html: `<div class="quake-ripple" data-mag="${magLevel(ev.mag)}" style="width:${size}px;height:${size}px"><span></span><span></span><span></span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
  L.marker([ev.lat, ev.lon], { icon, interactive: false, keyboard: false }).addTo(mapState.rippleLayer);
}

// Pulsing rings mark the most recent and the strongest quake in the current filter
function addRipples(events) {
  if (events.length === 0) return;
  const latest = events.reduce((a, b) => (b.time > a.time ? b : a), events[0]);
  const strongest = events.reduce((a, b) => (b.mag > a.mag ? b : a), events[0]);
  addRippleMarker(latest);
  if (strongest.id !== latest.id) addRippleMarker(strongest);
}

function stopReplay() {
  if (mapState.replayFrame) cancelAnimationFrame(mapState.replayFrame);
  mapState.replayFrame = null;
  dom.mapClock.hidden = true;
  dom.btnMapReplay.disabled = false;
  dom.btnMapReplay.removeAttribute('data-playing');
  dom.btnMapReplayLabel.textContent = 'Putar Ulang Kronologi';
}

function updateMapInsight(events) {
  if (events.length === 0) return;
  const east = events.filter((ev) => ev.lon >= 120).length;
  const eastPct = ((east / events.length) * 100).toFixed(0);
  const strongest = events.reduce((a, b) => (b.mag > a.mag ? b : a), events[0]);
  dom.insightMap.textContent = `${events.length.toLocaleString('id-ID')} episenter ditampilkan, ${eastPct}% di antaranya berada di timur 120° BT (Sulawesi, Maluku, Nusa Tenggara Timur, Papua). Gempa terkuat: M ${strongest.mag.toFixed(1)} di ${strongest.place}. Lingkaran berdenyut menandai gempa terbaru dan terkuat.`;
}

// animate = true replays every quake in time order (about 6 seconds);
// each dot pops in at 3x size and settles to its normal radius.
function renderMap(events, { animate, silent = false }) {
  updateMapInsight(events);
  if (!mapState.map || !mapState.seen) return;
  if (silent && mapState.replayFrame) return;

  stopReplay();
  mapState.dotLayer.clearLayers();
  mapState.rippleLayer.clearLayers();

  const colors = getChartTheme().mag;
  const ordered = [...events].sort((a, b) => a.time - b.time);

  if (!animate || prefersReducedMotion() || ordered.length === 0) {
    ordered.forEach((ev) => buildQuakeMarker(ev, colors).addTo(mapState.dotLayer));
    addRipples(ordered);
    return;
  }

  const duration = 6000;
  const popMs = 450;
  const startTime = ordered[0].time;
  const span = Math.max(ordered[ordered.length - 1].time - startTime, 1);
  const popping = [];
  let nextIndex = 0;
  const t0 = performance.now();

  dom.mapClock.hidden = false;
  dom.btnMapReplay.disabled = true;
  dom.btnMapReplay.setAttribute('data-playing', 'true');
  dom.btnMapReplayLabel.textContent = 'Memutar kronologi...';

  function frame(now) {
    const progress = Math.min((now - t0) / duration, 1);
    const simTime = startTime + span * progress;

    while (nextIndex < ordered.length && ordered[nextIndex].time <= simTime) {
      const ev = ordered[nextIndex];
      const marker = buildQuakeMarker(ev, colors);
      const base = markerRadius(ev.mag);
      marker.setRadius(base * 3);
      marker.setStyle({ fillOpacity: 0.9 });
      marker.addTo(mapState.dotLayer);
      popping.push({ marker, base, born: now });
      nextIndex += 1;
    }

    for (let i = popping.length - 1; i >= 0; i -= 1) {
      const p = popping[i];
      const k = Math.min((now - p.born) / popMs, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      p.marker.setRadius(p.base * (3 - 2 * eased));
      p.marker.setStyle({ fillOpacity: 0.9 - 0.35 * eased });
      if (k >= 1) popping.splice(i, 1);
    }

    dom.mapClock.textContent = formatWibDateTime(simTime);

    if (progress < 1 || popping.length > 0) {
      mapState.replayFrame = requestAnimationFrame(frame);
    } else {
      stopReplay();
      addRipples(ordered);
    }
  }

  mapState.replayFrame = requestAnimationFrame(frame);
}

/* ==========================================================================
   Scroll-Driven Entrances (IntersectionObserver)
   ========================================================================== */

function initScrollEffects() {
  if (!('IntersectionObserver' in window)) {
    initMap();
    mapState.seen = true;
    return;
  }

  // 1) Panels fade and slide in as they enter the viewport
  if (!prefersReducedMotion()) {
    dom.html.classList.add('reveal-on');
    const targets = document.querySelectorAll('.kpi-card, .filter-bar, .viz-panel, .catalog-panel, .source-card, .mag-tiles, .section-head, .radar, .quake-carousel');
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((el) => {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

  // 2) Each chart is first drawn when visible, so its entrance animation plays on screen
  lazyObserverActive = true;
  const canvasKeys = {
    'chart-timeline': 'timeline',
    'chart-zones': 'zones',
    'chart-depth': 'depth',
    'chart-scatter': 'scatter'
  };
  const chartObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const key = canvasKeys[entry.target.id];
      chartSeen.add(key);
      chartObserver.unobserve(entry.target);
      if (state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
        CHART_RENDERERS[key](state.filteredEvents, getChartTheme());
      }
    });
  }, { threshold: 0.3 });
  Object.keys(canvasKeys).forEach((id) => chartObserver.observe(document.getElementById(id)));

  // 3) Map is created on first view and plays the chronological replay once
  const mapObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    mapObserver.disconnect();
    initMap();
    if (!mapState.map) return;
    mapState.seen = true;
    mapState.map.invalidateSize();
    mapState.map.fitBounds(INDONESIA_BOUNDS);
    renderMap(state.filteredEvents, { animate: true });
  }, { threshold: 0.35 });
  mapObserver.observe(dom.mapEl);
}

/* ==========================================================================
   Event Wiring (Segmented Period, Filters, Reset, Search, Sort, Theme, Nav)
   ========================================================================== */

function resetAllFilters() {
  const daysChanged = state.days !== 180;
  state.days = 180;
  state.minMag = 4.0;
  state.zone = 'all';
  state.depth = 'all';
  state.search = '';
  state.sort = 'recent';
  state.visibleRows = 15;

  syncPeriodButtons(180);
  dom.filterMinMag.value = '4.0';
  dom.filterZone.value = 'all';
  dom.filterDepth.value = 'all';
  dom.searchPlace.value = '';
  dom.sortRecent.setAttribute('aria-pressed', 'true');
  dom.sortStrongest.setAttribute('aria-pressed', 'false');

  if (daysChanged) {
    loadPeriodData(180);
  } else {
    applyFiltersAndRender();
  }
}

function setMobileNavOpen(open) {
  dom.mobileNavDrawer.hidden = !open;
  dom.navToggle.setAttribute('aria-expanded', String(open));
}

function bindEvents() {
  document.querySelectorAll('.mag-tile').forEach((tile) => {
    tile.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') tile.focus({ preventScroll: true });
    });
    tile.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') tile.blur();
    });
  });

  dom.themeToggle.addEventListener('click', () => {
    const current = dom.html.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  dom.navToggle.addEventListener('click', () => {
    const isOpen = dom.navToggle.getAttribute('aria-expanded') === 'true';
    setMobileNavOpen(!isOpen);
  });

  dom.mobileNavDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMobileNavOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dom.navToggle.getAttribute('aria-expanded') === 'true') {
      setMobileNavOpen(false);
      dom.navToggle.focus();
    }
  });

  dom.periodButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextDays = Number(btn.dataset.days);
      if (nextDays === state.days) return;
      state.days = nextDays;
      loadPeriodData(state.days);
    });
  });

  dom.filterMinMag.addEventListener('change', (e) => {
    state.minMag = Number(e.target.value);
    applyFiltersAndRender();
  });

  dom.filterZone.addEventListener('change', (e) => {
    state.zone = e.target.value;
    applyFiltersAndRender();
  });

  dom.filterDepth.addEventListener('change', (e) => {
    state.depth = e.target.value;
    applyFiltersAndRender();
  });

  dom.btnResetFilters.addEventListener('click', resetAllFilters);
  dom.btnEmptyReset.addEventListener('click', resetAllFilters);

  dom.btnRefreshLive.addEventListener('click', () => {
    rawCache.delete(state.days);
    loadPeriodData(state.days, { forceRefresh: true, silent: false });
  });

  dom.stateBannerAction.addEventListener('click', () => {
    rawCache.delete(state.days);
    loadPeriodData(state.days, { forceRefresh: true, silent: false });
  });

  dom.searchPlace.addEventListener('input', (e) => {
    state.search = e.target.value;
    state.visibleRows = 15;
    renderCatalogTable();
  });

  dom.sortRecent.addEventListener('click', () => {
    state.sort = 'recent';
    dom.sortRecent.setAttribute('aria-pressed', 'true');
    dom.sortStrongest.setAttribute('aria-pressed', 'false');
    renderCatalogTable();
  });

  dom.sortStrongest.addEventListener('click', () => {
    state.sort = 'strongest';
    dom.sortRecent.setAttribute('aria-pressed', 'false');
    dom.sortStrongest.setAttribute('aria-pressed', 'true');
    renderCatalogTable();
  });

  dom.btnLoadMore.addEventListener('click', () => {
    const previous = state.visibleRows;
    state.visibleRows += 15;
    renderCatalogTable(previous);
  });

  dom.carouselPrev.addEventListener('click', () => goToCarousel(carousel.index - 1));
  dom.carouselNext.addEventListener('click', () => goToCarousel(carousel.index + 1));
  dom.carousel.addEventListener('mouseenter', () => { carousel.paused = true; });
  dom.carousel.addEventListener('mouseleave', () => { carousel.paused = false; });
  dom.carousel.addEventListener('focusin', () => { carousel.paused = true; });
  dom.carousel.addEventListener('focusout', () => { carousel.paused = false; });

  dom.btnMapReplay.addEventListener('click', () => {
    if (!mapState.map) return;
    renderMap(state.filteredEvents, { animate: true });
  });
}

/* ==========================================================================
   Initialization
   ========================================================================== */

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
  decorateFlowBands();
  bindHeaderScroll();
  bindEvents();
  initScrollEffects();
  loadPeriodData(state.days, { forceRefresh: true, silent: false });
  startLiveAutoPolling();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state.filteredEvents.length > 0 && typeof Chart !== 'undefined') {
        renderCharts(state.filteredEvents, { silent: true });
      }
    });
  }
});
