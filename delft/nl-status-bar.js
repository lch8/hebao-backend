import { escapeHtml as esc } from './activity-view.js';

const CACHE_KEY = 'hebao_nl_status_v1';
const WX_CITY_KEY = 'hebao_weather_city';
const SKY_CLASSES = ['sky-sunny', 'sky-cloudy', 'sky-rain', 'sky-snow', 'sky-night'];

const CITIES = [
  { id: 'delft', label: 'Delft' },
  { id: 'den-haag', label: 'Den Haag' },
  { id: 'rotterdam', label: 'Rotterdam' },
  { id: 'amsterdam', label: 'Amsterdam' },
  { id: 'utrecht', label: 'Utrecht' },
  { id: 'eindhoven', label: 'Eindhoven' },
  { id: 'leiden', label: 'Leiden' },
  { id: 'groningen', label: 'Groningen' },
];

const VALID_CITY_IDS = new Set(CITIES.map(c => c.id));

function cleanCity(raw) {
  const c = String(raw || '').trim().toLowerCase();
  return VALID_CITY_IDS.has(c) ? c : 'delft';
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (raw && typeof raw === 'object' && raw.ts && Date.now() - raw.ts < 12 * 3600 * 1000) {
      return raw.data || null;
    }
  } catch {}
  return null;
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

function formatNum(n, digits = 2) {
  if (!Number.isFinite(n)) return '';
  return n.toFixed(digits).replace(/\.?0+$/, '');
}

/**
 * Mounts the live Netherlands topbar status:
 * - Weather-reactive atmospheric sky + Delft canal-house & windmill silhouette
 * - Compact '€1≈¥X.XX | ⛅ 9°' pill right beside '荷包'
 * - Tap-to-open EUR <-> CNY quick converter + Dutch city weather switcher popover
 */
export function mountNlStatusBar({
  topbarEl,
  pillEl,
  fxEl,
  wxEl,
  popoverEl,
  getPreferredCity = () => '',
} = {}) {
  if (!topbarEl || !pillEl || !fxEl || !wxEl || !popoverEl) {
    return { setCity() {}, refresh() {} };
  }

  let currentCity = cleanCity(
    (() => {
      try {
        return localStorage.getItem(WX_CITY_KEY) || getPreferredCity() || 'delft';
      } catch {
        return getPreferredCity() || 'delft';
      }
    })()
  );
  let statusData = null;
  let open = false;
  let eurAmount = '100';

  const SKY_THEME_COLORS = {
    sunny: '#e5f2ff',
    cloudy: '#e7eef8',
    rain: '#d8e5f5',
    snow: '#eaf3fc',
    night: '#0f2447',
  };

  function applySky(sky) {
    const key = SKY_THEME_COLORS[sky] ? sky : 'cloudy';
    topbarEl.classList.remove(...SKY_CLASSES);
    topbarEl.classList.add(`sky-${key}`);
    try {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', SKY_THEME_COLORS[key]);
    } catch {}
  }

  function renderPill() {
    const fx = statusData?.fx;
    const wx = statusData?.weather;
    if (fx && Number.isFinite(Number(fx.rate))) {
      const rateShort = Number(fx.rate).toFixed(2);
      const d = Number(fx.delta);
      let arrow = '';
      if (Number.isFinite(d) && Math.abs(d) >= 0.005) {
        arrow = d < 0
          ? '<i class="nl-fx-dir is-down" aria-label="较昨日略降">↓</i>'
          : '<i class="nl-fx-dir is-up" aria-label="较昨日略涨">↑</i>';
      }
      fxEl.innerHTML = `€1≈¥${rateShort}${arrow}`;
    } else {
      fxEl.textContent = '欧元汇率';
    }

    if (wx) {
      const cityLabel = wx.cityLabel || 'Delft';
      const tempText = wx.temp != null ? `${wx.temp}°` : wx.labelZh || '';
      wxEl.innerHTML = `<span class="nl-wx-city">${esc(cityLabel)}</span><span class="nl-wx-val">${esc(wx.icon || '☁')} ${esc(tempText)}</span>`;
      applySky(wx.sky || 'cloudy');
    } else {
      wxEl.innerHTML = `<span class="nl-wx-city">Delft</span><span class="nl-wx-val">☁</span>`;
    }
  }

  function renderPopover() {
    if (!open) {
      popoverEl.hidden = true;
      pillEl.setAttribute('aria-expanded', 'false');
      return;
    }
    pillEl.setAttribute('aria-expanded', 'true');
    popoverEl.hidden = false;

    const fx = statusData?.fx;
    const wx = statusData?.weather;
    const rate = fx && Number.isFinite(Number(fx.rate)) ? Number(fx.rate) : null;
    const eurVal = Number(eurAmount);
    const cnyVal = rate && Number.isFinite(eurVal) ? (eurVal * rate).toFixed(2) : '';

    let deltaBadge = '';
    if (fx && fx.delta != null && Number.isFinite(Number(fx.delta))) {
      const d = Number(fx.delta);
      const sign = d > 0 ? '+' : '';
      const cls = d < 0 ? 'is-good' : d > 0 ? 'is-up' : '';
      deltaBadge = `<span class="nl-pop-delta ${cls}">较前日 ${sign}${d.toFixed(2)}</span>`;
    }
    const dateStamp = fx?.date ? `欧洲央行 · ${fx.date.slice(5)}` : '欧洲央行参考汇率';

    const wxDetails = [];
    if (wx?.feelsLike != null) wxDetails.push(`体感 ${wx.feelsLike}°C`);
    if (wx?.rainProb != null) wxDetails.push(`降水 ${wx.rainProb}%`);
    if (wx?.windKmh != null) wxDetails.push(`风速 ${wx.windKmh} km/h`);

    popoverEl.innerHTML = `
      <div class="nl-pop-card" role="dialog" aria-label="欧元汇率换算与荷兰天气">
        <div class="nl-pop-sec">
          <div class="nl-pop-head">
            <div>
              <span class="nl-pop-kicker">今日欧元汇率</span>
              <strong class="nl-pop-rate">${rate ? `€1 = ¥${rate.toFixed(4)}` : '汇率加载中…'}</strong>
            </div>
            <div class="nl-pop-meta">
              ${deltaBadge}
              <small>${esc(dateStamp)}</small>
            </div>
          </div>
          <div class="nl-conv-row">
            <label class="nl-conv-box">
              <span>EUR €</span>
              <input type="number" inputmode="decimal" step="any" min="0" id="nlConvEur" value="${esc(eurAmount)}" placeholder="100" />
            </label>
            <span class="nl-conv-eq" aria-hidden="true">⇄</span>
            <label class="nl-conv-box">
              <span>CNY ¥</span>
              <input type="number" inputmode="decimal" step="any" min="0" id="nlConvCny" value="${esc(cnyVal)}" placeholder="—" ${rate ? '' : 'disabled'} />
            </label>
          </div>
          <div class="nl-presets">
            <button type="button" class="nl-preset-btn" data-nl-eur="50">€50</button>
            <button type="button" class="nl-preset-btn" data-nl-eur="200">€200</button>
            <button type="button" class="nl-preset-btn" data-nl-eur="800">€800 房租</button>
            <button type="button" class="nl-preset-btn" data-nl-eur="1000">€1000</button>
          </div>
        </div>
        <div class="nl-pop-sec is-wx">
          <div class="nl-wx-summary">
            <strong>${esc(wx?.icon || '☁')} ${esc(wx?.cityLabel || 'Delft')} · ${esc(wx?.labelZh || '多云')}${wx?.temp != null ? ` ${wx.temp}°C` : ''}</strong>
            ${wxDetails.length ? `<span>${esc(wxDetails.join(' · '))}</span>` : ''}
          </div>
          <div class="nl-city-pills" role="group" aria-label="切换荷兰天气城市">
            ${CITIES.map(c => `<button type="button" class="nl-city-pill ${c.id === currentCity ? 'active' : ''}" data-nl-city="${c.id}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  async function refresh(city = currentCity) {
    const target = cleanCity(city);
    currentCity = target;
    try {
      const res = await fetch(`/api/delft?action=nlStatus&city=${encodeURIComponent(target)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (target !== currentCity) return;
      statusData = data;
      writeCache(data);
      renderPill();
      if (open) renderPopover();
    } catch {}
  }

  function close() {
    if (!open) return;
    open = false;
    renderPopover();
  }

  pillEl.addEventListener('click', e => {
    e.stopPropagation();
    open = !open;
    renderPopover();
    if (open && !statusData?.fx) refresh(currentCity);
  });

  popoverEl.addEventListener('input', e => {
    const rate = Number(statusData?.fx?.rate);
    if (!Number.isFinite(rate) || rate <= 0) return;
    if (e.target.id === 'nlConvEur') {
      eurAmount = e.target.value;
      const num = Number(eurAmount);
      const cnyInput = popoverEl.querySelector('#nlConvCny');
      if (cnyInput) cnyInput.value = eurAmount === '' || !Number.isFinite(num) ? '' : (num * rate).toFixed(2);
    } else if (e.target.id === 'nlConvCny') {
      const num = Number(e.target.value);
      const eurInput = popoverEl.querySelector('#nlConvEur');
      if (eurInput) {
        const nextEur = e.target.value === '' || !Number.isFinite(num) ? '' : formatNum(num / rate, 2);
        eurAmount = nextEur;
        eurInput.value = nextEur;
      }
    }
  });

  popoverEl.addEventListener('click', e => {
    e.stopPropagation();
    const preset = e.target.closest('[data-nl-eur]');
    if (preset) {
      eurAmount = preset.dataset.nlEur;
      const rate = Number(statusData?.fx?.rate);
      const eurInput = popoverEl.querySelector('#nlConvEur');
      const cnyInput = popoverEl.querySelector('#nlConvCny');
      if (eurInput) eurInput.value = eurAmount;
      if (cnyInput && Number.isFinite(rate)) cnyInput.value = (Number(eurAmount) * rate).toFixed(2);
      return;
    }
    const cityBtn = e.target.closest('[data-nl-city]');
    if (cityBtn) {
      const next = cleanCity(cityBtn.dataset.nlCity);
      currentCity = next;
      try { localStorage.setItem(WX_CITY_KEY, next); } catch {}
      renderPopover();
      refresh(next);
    }
  });

  document.addEventListener('click', e => {
    if (!open) return;
    if (popoverEl.contains(e.target) || pillEl.contains(e.target)) return;
    close();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) close();
  });

  // Instant cached hydrate, then live fetch
  const cached = readCache();
  if (cached && cached.city?.id === currentCity) {
    statusData = cached;
  } else if (cached?.fx) {
    statusData = { ...cached, weather: null };
  }
  renderPill();
  refresh(currentCity);

  return {
    setCity(cityId) {
      const next = cleanCity(cityId);
      if (next !== currentCity) {
        try { localStorage.setItem(WX_CITY_KEY, next); } catch {}
        refresh(next);
      }
    },
    refresh: () => refresh(currentCity),
  };
}
