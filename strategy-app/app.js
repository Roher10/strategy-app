(function () {
  const STORAGE_KEY = 'strategy-app-v1';

  const horizonEl = document.getElementById('horizon');
  const riskEl = document.getElementById('risk');
  const aggEl = document.getElementById('agg');
  const incEl = document.getElementById('include');
  const avoidEl = document.getElementById('avoid');
  const resetBtn = document.getElementById('resetBtn');
  const savedHint = document.getElementById('savedHint');

  const defaults = {
    horizon: '12',
    risk: '5',
    agg: '5',
    include: '',
    avoid: ''
  };

  const themeUniverse = {
    'AI infrastructure': ['NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSM', 'VRT', 'ETN', 'GEV'],
    'Defense': ['LMT', 'RTX', 'NOC', 'GD', 'RHM.DE', 'BAESY'],
    'Energy security': ['XOM', 'CVX', 'OKE', 'LNG', 'SHEL', 'TTE'],
    'Utilities & power': ['NEE', 'SO', 'VST', 'CEG', 'D', 'AEP'],
    'Financials': ['JPM', 'BAC', 'GS', 'BX', 'KKR', 'MS'],
    'EM AI leaders': ['TSM', '005930.KS', 'BABA', 'TCEHY', '9988.HK'],
    'Quality dividend': ['JNJ', 'PG', 'KO', 'COST', 'WMT', 'MCD'],
    'Gold & real assets': ['GLD', 'IAU', 'BCI', 'PAVE']
  };

  const colorMap = {
    'Equities': '#378ADD',
    'Bonds': '#1D9E75',
    'Alternatives': '#7F77DD',
    'Cash': '#888780',
    'AI infrastructure': '#7F77DD',
    'Defense': '#5F5E5A',
    'Energy security': '#D85A30',
    'Utilities & power': '#1D9E75',
    'Financials': '#378ADD',
    'EM AI leaders': '#D4537E',
    'Quality dividend': '#888780',
    'Gold & real assets': '#EF9F27'
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (s.horizon) horizonEl.value = s.horizon;
      if (s.risk) riskEl.value = s.risk;
      if (s.agg) aggEl.value = s.agg;
      if (typeof s.include === 'string') incEl.value = s.include;
      if (typeof s.avoid === 'string') avoidEl.value = s.avoid;
    } catch (e) {}
  }

  let saveTimer;
  function saveSettings() {
    const s = {
      horizon: horizonEl.value,
      risk: riskEl.value,
      agg: aggEl.value,
      include: incEl.value,
      avoid: avoidEl.value
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      savedHint.classList.add('show');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => savedHint.classList.remove('show'), 1200);
    } catch (e) {}
  }

  function avoidContains(arr, key) {
    return arr.some(s => s.includes(key));
  }

  function compute() {
    const h = parseInt(horizonEl.value);
    const r = parseInt(riskEl.value);
    const a = parseInt(aggEl.value);
    const inc = incEl.value.trim()
      ? incEl.value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
      : [];
    const avoid = avoidEl.value.trim()
      ? avoidEl.value.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
      : [];

    let equity = 30 + r * 5 + a * 3;
    if (h <= 6) equity -= 10;
    else if (h >= 60) equity += 8;
    equity = clamp(equity, 20, 92);

    let bonds = clamp(70 - r * 4 - a * 2 + (h <= 12 ? 6 : 0), 3, 60);
    let alts = clamp(8 + a * 1.2 + (h >= 36 ? 4 : 0), 4, 22);
    let cash = clamp(100 - equity - bonds - alts, 2, 25);

    const total = equity + bonds + alts + cash;
    equity = Math.round(equity * 100 / total);
    bonds = Math.round(bonds * 100 / total);
    alts = Math.round(alts * 100 / total);
    cash = 100 - equity - bonds - alts;

    const themes = {
      'AI infrastructure': 18 + a * 1.4 + (h >= 36 ? 4 : 0) - (avoidContains(avoid, 'AI') ? 12 : 0),
      'Defense': 10 + (a >= 6 ? 4 : 0) + (h >= 36 ? 2 : 0),
      'Energy security': 12 + (r >= 6 ? 2 : 0) - ((avoidContains(avoid, 'OIL') || avoidContains(avoid, 'ENERGY')) ? 10 : 0),
      'Utilities & power': 12 + (h >= 36 ? 4 : 0),
      'Financials': 10 + (r >= 5 ? 2 : 0),
      'EM AI leaders': 8 + (a >= 7 ? 5 : 0) + (h >= 60 ? 3 : 0),
      'Quality dividend': 18 - r * 0.8 + (h <= 12 ? 4 : 0),
      'Gold & real assets': 8 + (10 - r) * 0.5 + (h >= 60 ? 2 : 0)
    };
    Object.keys(themes).forEach(k => { themes[k] = Math.max(0, themes[k]); });
    const tsum = Object.values(themes).reduce((s, v) => s + v, 0);
    Object.keys(themes).forEach(k => { themes[k] = Math.round(themes[k] * 100 / tsum); });

    const expRet = (3.6 + (equity / 100) * 5.5 + (alts / 100) * 3 + (bonds / 100) * 1.2 + a * 0.25).toFixed(1);
    const vol = Math.round(4 + equity * 0.18 + alts * 0.15 + a * 0.4);
    const dd = -Math.round(6 + equity * 0.28 + a * 0.6);
    const sh = ((parseFloat(expRet) - 3.6) / Math.max(vol, 1)).toFixed(2);

    let regime = 'Balanced';
    if (r <= 3 && a <= 3) regime = 'Conservative';
    else if (r >= 7 && a >= 7) regime = 'High-conviction growth';
    else if (a >= 7) regime = 'Aggressive tilt';
    else if (r <= 3) regime = 'Capital preservation';

    return { h, r, a, inc, avoid, equity, bonds, alts, cash, themes, expRet, vol, dd, sh, regime };
  }

  function colorFor(name) {
    return colorMap[name] || '#888780';
  }

  function bar(label, pct, color) {
    const safe = String(label).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
    return '<div class="bar-row">' +
      '<div class="bar-head"><span>' + safe + '</span><span class="pct">' + pct + '%</span></div>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:' + color + ';"></div></div>' +
      '</div>';
  }

  function buildWatchlist(s) {
    const ranked = Object.entries(s.themes).sort((a, b) => b[1] - a[1]).slice(0, 4);
    let picks = [];
    ranked.forEach(([theme]) => {
      const universe = themeUniverse[theme] || [];
      universe.slice(0, 2).forEach(t => {
        if (!s.avoid.some(av => t.includes(av) || theme.toUpperCase().includes(av))) {
          picks.push({ t, theme });
        }
      });
    });
    s.inc.forEach(t => {
      if (!picks.find(p => p.t === t)) picks.unshift({ t, theme: 'User pick' });
    });
    picks = picks.slice(0, 12);
    return picks.map(p => '<div class="watch-item"><div class="watch-ticker">' + p.t + '</div><div class="watch-theme">' + p.theme + '</div></div>').join('');
  }

  function render() {
    const s = compute();
    document.getElementById('riskOut').textContent = s.r;
    document.getElementById('aggOut').textContent = s.a;
    document.getElementById('regimeBadge').textContent = s.regime;
    document.getElementById('retOut').textContent = s.expRet + '%';
    document.getElementById('retSub').textContent = 'annualized, ' + (s.h < 12 ? s.h + 'm' : (s.h / 12) + 'y');
    document.getElementById('volOut').textContent = s.vol + '%';
    document.getElementById('ddOut').textContent = s.dd + '%';
    document.getElementById('shOut').textContent = s.sh;

    document.getElementById('allocRows').innerHTML =
      bar('Equities', s.equity, colorFor('Equities')) +
      bar('Bonds &amp; credit', s.bonds, colorFor('Bonds')) +
      bar('Alternatives (gold, infra, private)', s.alts, colorFor('Alternatives')) +
      bar('Cash &amp; T-bills', s.cash, colorFor('Cash'));

    document.getElementById('themeRows').innerHTML =
      Object.entries(s.themes).sort((a, b) => b[1] - a[1])
        .map(([k, v]) => bar(k, v, colorFor(k))).join('');

    document.getElementById('watchGrid').innerHTML = buildWatchlist(s);
  }

  function onChange() {
    saveSettings();
    render();
  }

  loadSettings();
  render();

  [horizonEl, riskEl, aggEl, incEl, avoidEl].forEach(el => {
    el.addEventListener('input', onChange);
    el.addEventListener('change', onChange);
  });

  resetBtn.addEventListener('click', () => {
    horizonEl.value = defaults.horizon;
    riskEl.value = defaults.risk;
    aggEl.value = defaults.agg;
    incEl.value = defaults.include;
    avoidEl.value = defaults.avoid;
    onChange();
  });
})();
