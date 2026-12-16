'use strict';

/* ==========================================================================
   Pantau Gempa Indonesia - Interactive Seismic Dashboard (USGS API + Chart.js)
   Apple / iOS Minimalist Edition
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

function classifyMagnitude(mag) {
  if (mag >= 6.0) return { label: 'Kuat · M >= 6.0', level: 'strong' };
  if (mag >= 5.0) return { label: 'Signifikan · M 5.0 - 5.9', level: 'significant' };
  return { label: 'Ringan / Sedang', level: 'light' };
}

function formatWibDateTime(ms) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(ms)) + ' WIB';
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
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

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animateNumber(element, key, targetValue, formatter) {
  const startValue = kpiCurrentValues[key] || 0;
  kpiCurrentValues[key] = targetValue;

  if (prefersReducedMotion()) {
    element.textContent = formatter(targetValue);
    return;
  }

  const duration = 520;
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
  return {
    isDark,
    textPrimary: styles.getPropertyValue('--text-primary').trim(),
    textSecondary: styles.getPropertyValue('--text-secondary').trim(),
    surface: styles.getPropertyValue('--bg-surface').trim(),
    gridColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(29, 29, 31, 0.07)',
    axisBorder: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(29, 29, 31, 0.12)',
    accent: isDark ? '#4DA3FF' : '#0071E3',
    accentAlpha: isDark ? 'rgba(77, 163, 255, 0.78)' : 'rgba(0, 113, 227, 0.76)',
    barSecondary: styles.getPropertyValue('--color-bar-secondary').trim(),
    amber: styles.getPropertyValue('--color-amber').trim(),
    red: styles.getPropertyValue('--color-red').trim(),
    tooltipBg: isDark ? '#2C2C2E' : '#1D1D1F',
    tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.08)',
    tooltipText: '#F5F5F7',
    fontSans: styles.getPropertyValue('--font-sans').trim()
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
  applyTheme(saved === 'dark' ? 'dark' : 'light', false);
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
    endtime: formatIsoDateUtc(new Date(end.getTime() + 86400000)),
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

function syncPeriodButtons(days) {
  dom.periodButtons.forEach((btn) => {
    const active = Number(btn.dataset.days) === days;
    btn.setAttribute('aria-pressed', String(active));
  });
}

async function loadPeriodData(days, forceRefresh = false) {
  const queryUrl = buildUsgsUrl(days);
  state.activeQueryUrl = queryUrl;
  dom.activeQueryUrl.textContent = queryUrl;
  syncPeriodButtons(days);

  if (!forceRefresh && rawCache.has(days)) {
    const cached = rawCache.get(days);
    state.rawEvents = cached.events;
    state.isFallback = cached.isFallback;
    state.lastUpdated = cached.fetchedAt;
    if (state.isFallback) {
      setConnectionStatus('fallback', 'Snapshot USGS');
      showStateBanner(
        'warning',
        'Koneksi live USGS tidak tersedia',
        `Menampilkan data cadangan nyata dari arsip USGS (${USGS_SNAPSHOT_DATE_LABEL}). Klik tombol di samping untuk mencoba muat ulang data live.`,
        true
      );
    } else {
      setConnectionStatus('live', 'Live USGS');
      hideStateBanner();
    }
    applyFiltersAndRender();
    return;
  }

  dom.btnRefreshLive.disabled = true;
  setConnectionStatus('loading', 'Memuat USGS...');
  showStateBanner(
    'info',
    'Mengambil data gempa terbaru',
    `Menghubungi USGS Earthquake API untuk wilayah Indonesia (${days} hari terakhir, M >= 4.0)...`,
    false
  );

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(queryUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    const events = normalizeGeoJsonFeatures(payload.features || []);
    const fetchedAt = payload.metadata && payload.metadata.generated ? payload.metadata.generated : Date.now();

    rawCache.set(days, { events, isFallback: false, fetchedAt });
    state.rawEvents = events;
    state.isFallback = false;
    state.lastUpdated = fetchedAt;

    setConnectionStatus('live', 'Live USGS');
    hideStateBanner();
  } catch (err) {
    const fallbackEvents = getFallbackEvents(days);
    const snapshotTs = USGS_FALLBACK_SNAPSHOT[0][5];
    rawCache.set(days, { events: fallbackEvents, isFallback: true, fetchedAt: snapshotTs });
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
  } finally {
    clearTimeout(timeoutId);
    dom.btnRefreshLive.disabled = false;
    applyFiltersAndRender();
  }
}

/* ==========================================================================
   Filtering, KPIs, Spotlight, Magnitude Breakdown, and Catalog
   ========================================================================== */

function applyFiltersAndRender() {
  if (state.lastUpdated) {
    dom.lastUpdated.textContent = state.isFallback
      ? `${formatWibDateTime(state.lastUpdated)} (Snapshot)`
      : formatWibDateTime(state.lastUpdated);
    dom.lastUpdated.setAttribute('datetime', new Date(state.lastUpdated).toISOString());
  }

  const filtered = state.rawEvents.filter((ev) => {
    if (ev.mag < state.minMag) return false;
    if (state.zone !== 'all' && ev.zone !== state.zone) return false;
    if (state.depth !== 'all' && ev.depthCategory !== state.depth) return false;
    return true;
  });

  state.filteredEvents = filtered;
  state.visibleRows = 15;

  renderSummaryAndSpotlight(filtered);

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

  renderMagnitudeBreakdown(filtered);
  if (typeof Chart !== 'undefined') {
    renderCharts(filtered);
  }
  renderCatalogTable();
}

function renderSummaryAndSpotlight(events) {
  const total = events.length;
  const sigCount = events.filter((e) => e.mag >= 5.0).length;
  const avgDepth = total > 0
    ? events.reduce((sum, e) => sum + e.depth, 0) / total
    : 0;

  animateNumber(dom.kpiTotal, 'total', total, (v) => Math.round(v).toLocaleString('id-ID'));
  animateNumber(dom.kpiSignificant, 'significant', sigCount, (v) => Math.round(v).toLocaleString('id-ID'));
  animateNumber(dom.kpiDepth, 'depth', avgDepth, (v) => `${v.toFixed(1)} km`);

  const zoneText = state.zone === 'all' ? 'seluruh Indonesia' : state.zone;
  dom.kpiTotalNote.textContent = `${state.days} hari terakhir di ${zoneText}`;

  const sigPct = total > 0 ? ((sigCount / total) * 100).toFixed(1) : '0.0';
  dom.kpiSignificantNote.textContent = `${sigPct}% dari total kejadian terpilih`;

  if (total === 0) {
    dom.kpiDepthNote.textContent = 'Belum ada kejadian yang cocok';
    dom.focalSeverity.textContent = 'Kosong';
    dom.focalSeverity.removeAttribute('data-level');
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
  dom.focalSeverity.textContent = cls.label;
  dom.focalSeverity.setAttribute('data-level', cls.level);
  dom.focalMag.textContent = `M ${strongest.mag.toFixed(1)}`;
  dom.focalDepth.textContent = `Kedalaman ${strongest.depth.toFixed(1)} km (${strongest.depthCategory})`;
  dom.focalPlace.textContent = strongest.place;
  dom.focalTime.textContent = formatWibDateTime(strongest.time);
  dom.focalZone.textContent = strongest.zone;
  dom.focalLink.href = strongest.url;
}

function renderMagnitudeBreakdown(events) {
  const buckets = { m40: 0, m45: 0, m50: 0, m60: 0 };
  for (const ev of events) {
    if (ev.mag >= 6.0) buckets.m60++;
    else if (ev.mag >= 5.0) buckets.m50++;
    else if (ev.mag >= 4.5) buckets.m45++;
    else buckets.m40++;
  }

  const total = events.length || 1;
  const setBar = (countEl, fillEl, value) => {
    const pct = (value / total) * 100;
    countEl.textContent = `${value.toLocaleString('id-ID')} (${pct.toFixed(1)}%)`;
    fillEl.style.width = `${Math.max(value > 0 ? 3 : 0, pct).toFixed(1)}%`;
  };

  setBar(dom.magCount40, dom.magFill40, buckets.m40);
  setBar(dom.magCount45, dom.magFill45, buckets.m45);
  setBar(dom.magCount50, dom.magFill50, buckets.m50);
  setBar(dom.magCount60, dom.magFill60, buckets.m60);
}

/* ==========================================================================
   Chart.js Visualizations (Apple Minimalist Styling - 4 Chart Types)
   ========================================================================== */

function getAnimationConfig() {
  if (prefersReducedMotion()) {
    return false;
  }
  return { duration: 600, easing: 'easeOutQuart' };
}

function destroyChartIfExists(key) {
  if (charts[key]) {
    charts[key].destroy();
    charts[key] = null;
  }
}

function renderCharts(events) {
  const theme = getChartTheme();
  renderTimelineChart(events, theme);
  renderZoneBarChart(events, theme);
  renderDepthDoughnutChart(events, theme);
  renderScatterChart(events, theme);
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
      bucketMap.set(key, { key, label, total: 0, significant: 0 });
    }
    const bucket = bucketMap.get(key);
    bucket.total += 1;
    if (ev.mag >= 5.0) bucket.significant += 1;
  }

  return [...bucketMap.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function buildAppleAreaGradient(ctx, chartArea, isDark) {
  if (!chartArea) {
    return isDark ? 'rgba(77, 163, 255, 0.16)' : 'rgba(0, 113, 227, 0.12)';
  }
  const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  if (isDark) {
    grad.addColorStop(0, 'rgba(77, 163, 255, 0.28)');
    grad.addColorStop(1, 'rgba(77, 163, 255, 0.0)');
  } else {
    grad.addColorStop(0, 'rgba(0, 113, 227, 0.18)');
    grad.addColorStop(1, 'rgba(0, 113, 227, 0.0)');
  }
  return grad;
}

function renderTimelineChart(events, theme) {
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
            return buildAppleAreaGradient(ctx, chartArea, theme.isDark);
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
          borderColor: theme.red,
          backgroundColor: 'transparent',
          fill: false,
          borderWidth: 2,
          borderDash: [5, 4],
          tension: 0.36,
          pointRadius: buckets.length > 22 ? 2.5 : 3.5,
          pointHoverRadius: 6,
          pointBackgroundColor: theme.red,
          pointBorderColor: theme.surface,
          pointBorderWidth: 1.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: getAnimationConfig(),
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
          bodyFont: { family: theme.fontSans, size: 12, weight: '500' },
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
            font: { family: theme.fontSans, size: 11, weight: '500' },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 9
          },
          border: { color: theme.axisBorder }
        },
        y: {
          beginAtZero: true,
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontSans, size: 11, weight: '500' },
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

function renderZoneBarChart(events, theme) {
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
    data: {
      labels: sorted.map(([zone]) => zone),
      datasets: [
        {
          label: 'Jumlah Gempa',
          data: sorted.map(([, count]) => count),
          backgroundColor: sorted.map(([, count], idx) => (idx === 0 && count > 0 ? theme.accent : theme.barSecondary)),
          borderRadius: 8,
          borderSkipped: false,
          barPercentage: 0.66
        }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: getAnimationConfig(),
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
          bodyFont: { family: theme.fontSans, size: 12, weight: '500' },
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
            font: { family: theme.fontSans, size: 11, weight: '500' },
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

function renderDepthDoughnutChart(events, theme) {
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
          backgroundColor: [theme.red, theme.amber, theme.accent],
          borderColor: theme.surface,
          borderWidth: 4,
          borderRadius: 6,
          hoverOffset: 5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      animation: getAnimationConfig(),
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
          bodyFont: { family: theme.fontSans, size: 12, weight: '500' },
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

function renderScatterChart(events, theme) {
  destroyChartIfExists('scatter');
  const canvas = document.getElementById('chart-scatter');

  const lightPts = [];
  const sigPts = [];
  const strongPts = [];

  for (const ev of events) {
    const pt = { x: ev.depth, y: ev.mag, meta: ev };
    if (ev.mag >= 6.0) strongPts.push(pt);
    else if (ev.mag >= 5.0) sigPts.push(pt);
    else lightPts.push(pt);
  }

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
      datasets: [
        {
          label: 'M 4.0 - 4.9',
          data: lightPts,
          backgroundColor: theme.accentAlpha,
          borderColor: theme.surface,
          borderWidth: 0.9,
          pointRadius: 3.8,
          pointHoverRadius: 6.5
        },
        {
          label: 'M 5.0 - 5.9',
          data: sigPts,
          backgroundColor: theme.amber,
          borderColor: theme.surface,
          borderWidth: 1.1,
          pointRadius: 5,
          pointHoverRadius: 7.5
        },
        {
          label: 'M >= 6.0',
          data: strongPts,
          backgroundColor: theme.red,
          borderColor: theme.surface,
          borderWidth: 1.5,
          pointRadius: 7,
          pointHoverRadius: 9.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: getAnimationConfig(),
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
            padding: 16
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
          titleFont: { family: theme.fontSans, size: 12, weight: '600' },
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
            font: { family: theme.fontSans, size: 11, weight: '500' }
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
          grid: { color: theme.gridColor },
          ticks: {
            color: theme.textSecondary,
            font: { family: theme.fontSans, size: 11, weight: '500' },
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

function renderCatalogTable() {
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
  for (const ev of visible) {
    const tr = document.createElement('tr');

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
  }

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
    loadPeriodData(state.days, true);
  });

  dom.stateBannerAction.addEventListener('click', () => {
    loadPeriodData(state.days, true);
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
    state.visibleRows += 15;
    renderCatalogTable();
  });
}

/* ==========================================================================
   Initialization
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  cacheDom();
  initTheme();
  bindEvents();
  loadPeriodData(state.days);
});
