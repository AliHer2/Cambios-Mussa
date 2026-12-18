/* ==========================================================
   CAMBIOS MUSSA v2.0 — script.js
   Módulos: Calculadora (ganancia dual), Historial (CRUD +
   filtro de fechas), Config (localStorage), Generador de
   imagen publicitaria (Canvas 2D, tema oscuro).
   ========================================================== */

// ─────────────────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────────────────
let config = { usdCop: 4200, usdVes: 1000, margin: 5 };
let history = [];
let convFrom = 'COP';
let vesRate  = 'usdVes';

/** Holds results of the most recent calculation (for registering) */
let lastCalc = { amountIn: 0 };

const STORAGE_SUFFIX = location.pathname.includes('/develop/') ? '_develop' : '';
const CONFIG_KEY     = 'casaCambioConfig_v2'  + STORAGE_SUFFIX;
const HISTORY_KEY    = 'casaCambioHistory_v2' + STORAGE_SUFFIX;

const CURRENCIES = ['USD', 'COP', 'VES'];
const STRENGTH  = { COP: 0, VES: 1, USD: 2 };
const CUR_LABEL = { COP: 'COP', VES: 'Bs.', USD: 'USD' };
const CUR_FLAG  = { COP: '🇨🇴', VES: '🇻🇪', USD: '🇺🇸' };
const CUR_SYM   = { COP: '$', VES: 'Bs.', USD: 'US$' };

// ─────────────────────────────────────────────────────────
//  DOM REFERENCES
// ─────────────────────────────────────────────────────────
const tabBtns    = document.querySelectorAll('.tab-btn');
const tabPanels  = document.querySelectorAll('.tab-content');

// Calculator
const appliedRateEl = document.getElementById('applied-rate');
const baseRateEl    = document.getElementById('base-rate');
const profitVesEl   = document.getElementById('profit-ves');
const profitCopEl   = document.getElementById('profit-cop');
const profitUsdEl   = document.getElementById('profit-usd');
const btnRegister   = document.getElementById('btn-register');
const btnGoPublicity= document.getElementById('btn-go-publicity');
const convInputs    = document.querySelectorAll('.multi-converter input');
const multiRatesEl  = document.getElementById('multi-rates');
const vesBcvSwitch  = document.getElementById('ves-bcv');
const btnClearCalc  = document.getElementById('btn-clear-calc');

// History
const filterFromEl        = document.getElementById('filter-from');
const filterToEl          = document.getElementById('filter-to');
const btnFilter           = document.getElementById('btn-filter');
const btnClearAll         = document.getElementById('btn-clear-all');
const historyListEl       = document.getElementById('history-list');
const summaryCountEl      = document.getElementById('summary-count');
const summaryProfitVesEl  = document.getElementById('summary-profit-ves');
const summaryProfitCopEl  = document.getElementById('summary-profit-cop');
const summaryProfitUsdEl  = document.getElementById('summary-profit-usd');
const btnReport           = document.getElementById('btn-report');
const reportRangeEl       = document.getElementById('report-range');
const reportGeneratedEl   = document.getElementById('report-generated');
const reportRowsEl        = document.getElementById('report-rows');
const reportCountEl       = document.getElementById('report-count');
const reportVesEl         = document.getElementById('report-ves');
const reportCopEl         = document.getElementById('report-cop');
const reportUsdEl         = document.getElementById('report-usd');
const reportNoteEl        = document.getElementById('report-note');

// Config
const inputUsdCop   = document.getElementById('usd-cop');
const inputUsdVes   = document.getElementById('usd-ves');
const inputUsdBcv   = document.getElementById('usd-bcv');
const inputMargin   = document.getElementById('margin-profit');
const btnSaveConfig = document.getElementById('btn-save-config');
const previewBase   = document.getElementById('preview-base');
const previewApplied= document.getElementById('preview-applied');

// Publicity
const pubPhoneEl     = document.getElementById('pub-phone');
const pubAmountsEl   = document.getElementById('pub-amounts');
const pubPreviewRate = document.getElementById('pub-preview-rate');
const btnGenerateImg = document.getElementById('btn-generate-img');
const canvasWrapper  = document.getElementById('canvas-wrapper');
const pubCanvas      = document.getElementById('pub-canvas');
const btnDownloadImg = document.getElementById('btn-download-img');
const logoImg        = new Image();
logoImg.src          = 'assets/logo-mussa.png';

// Misc
const todayDateEl = document.getElementById('today-date');
const toastEl     = document.getElementById('toast');

// ─────────────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────────────
function init() {
    loadData();
    setTodayDate();
    setDefaultFilterDates();
    setupEventListeners();
    updateMultiRates();
    convert();
    renderHistory();
    updatePublicityRatePreview();
}

function setTodayDate() {
    todayDateEl.textContent = new Date().toLocaleDateString('es-VE', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

function setDefaultFilterDates() {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    filterFromEl.value = toDateInputValue(first);
    filterToEl.value   = toDateInputValue(today);
}

function toDateInputValue(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ─────────────────────────────────────────────────────────
//  PERSISTENCE
// ─────────────────────────────────────────────────────────
function loadData() {
    try {
        const cfg = localStorage.getItem(CONFIG_KEY);
        if (cfg) config = JSON.parse(cfg);

        const hist = localStorage.getItem(HISTORY_KEY);
        if (hist) history = JSON.parse(hist);
    } catch(e) { console.warn('loadData error:', e); }

    // Populate config form
    inputUsdCop.value = config.usdCop;
    inputUsdVes.value = config.usdVes;
    inputUsdBcv.value = config.usdBcv ?? '';
    inputMargin.value = config.margin;
}

function saveData() {
    localStorage.setItem(CONFIG_KEY,  JSON.stringify(config));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

// ─────────────────────────────────────────────────────────
//  EVENT LISTENERS
// ─────────────────────────────────────────────────────────
function setupEventListeners() {
    // Tab navigation
    tabBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

    // Calculator
    convInputs.forEach(el => el.addEventListener('input', () => convertFrom(el)));
    vesBcvSwitch.addEventListener('click', () => selectVesRate(vesRate === 'usdBcv' ? 'usdVes' : 'usdBcv'));
    btnClearCalc.addEventListener('click', clearCalculator);
    btnRegister.addEventListener('click', registerTransaction);
    btnGoPublicity.addEventListener('click', () => switchTab('publicity'));

    // History
    btnFilter.addEventListener('click', renderHistory);
    btnReport.addEventListener('click', generateReport);
    btnClearAll.addEventListener('click', clearAllHistory);

    // Config
    [inputUsdCop, inputUsdVes, inputMargin].forEach(el =>
        el.addEventListener('input', updateRatePreview)
    );
    btnSaveConfig.addEventListener('click', saveConfig);

    // Publicity
    btnGenerateImg.addEventListener('click', generateImage);
    btnDownloadImg.addEventListener('click', downloadImage);
}

// ─────────────────────────────────────────────────────────
//  TAB NAVIGATION
// ─────────────────────────────────────────────────────────
function switchTab(tabId) {
    tabBtns.forEach(btn => {
        const active = btn.dataset.tab === tabId;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active);
    });
    tabPanels.forEach(panel => {
        panel.classList.toggle('active', panel.id === `tab-content-${tabId}`);
    });

    // Side effects
    if (tabId === 'history')   renderHistory();
    if (tabId === 'config')    updateRatePreview();
    if (tabId === 'publicity') updatePublicityRatePreview();
}

// ─────────────────────────────────────────────────────────
//  CALCULATOR
// ─────────────────────────────────────────────────────────
function profitShare(currency) {
    const marginRatio = vesRate === 'usdBcv' ? 0 : config.margin / 100;
    return currency === 'COP' ? marginRatio / (1 + marginRatio) : marginRatio;
}

function exchange(from, to, amount) {
    const rates       = { USD: 1, COP: config.usdCop, VES: config[vesRate] };
    const keep        = 1 - profitShare(from);
    const givesWeak   = STRENGTH[from] < STRENGTH[to];
    const weak        = givesWeak ? from : to;
    const strong      = givesWeak ? to : from;
    const baseRate    = rates[weak] / rates[strong];
    const appliedRate = vesRate === 'usdBcv' ? baseRate : round2(givesWeak ? baseRate / keep : baseRate * keep);
    const amountOut   = round2(givesWeak ? amount / appliedRate : amount * appliedRate);
    const fairOut     = round2(givesWeak ? amount / baseRate : amount * baseRate);

    return {
        baseRate, appliedRate, amountOut,
        profit: round2(fairOut - amountOut),
        unit:   `${CUR_LABEL[weak]}/${CUR_LABEL[strong]}`
    };
}

function convertFrom(sourceEl) {
    convFrom = sourceEl.dataset.currency;
    convert();
}

function selectVesRate(rate) {
    if (!config[rate]) {
        showToast('⚠️ Configura la tasa BCV en Config');
        return;
    }
    vesRate = rate;
    vesBcvSwitch.setAttribute('aria-checked', rate === 'usdBcv');
    updateMultiRates();
    convert();
}

function clearCalculator() {
    convInputs.forEach(el => { el.value = ''; });
    convert();
}

function convert() {
    const sourceEl = [...convInputs].find(el => el.dataset.currency === convFrom);
    const amount   = round2(parseFloat(sourceEl.value));
    const valid    = amount > 0;
    const targets  = CURRENCIES.filter(c => c !== convFrom);
    const ops      = {};
    const profits  = { [convFrom]: valid ? round2(amount * profitShare(convFrom)) : 0 };

    targets.forEach(c => {
        ops[c]     = exchange(convFrom, c, valid ? amount : 0);
        profits[c] = ops[c].profit;
    });

    convInputs.forEach(el => {
        const currency = el.dataset.currency;
        el.closest('.input-group').classList.toggle('is-source', currency === convFrom);
        if (currency !== convFrom) el.value = valid ? ops[currency].amountOut.toFixed(2) : '';
    });

    appliedRateEl.textContent = targets.map(c => `${ops[c].appliedRate.toFixed(2)} ${ops[c].unit}`).join('\n');
    baseRateEl.textContent    = targets.map(c => `${ops[c].baseRate.toFixed(4)} ${ops[c].unit}`).join('\n');
    profitVesEl.textContent   = 'Bs. ' + fmt(profits.VES);
    profitCopEl.textContent   = '$ '   + fmt(profits.COP);
    profitUsdEl.textContent   = 'US$ ' + fmt(profits.USD);

    lastCalc = !valid ? { amountIn: 0 } : {
        from:         convFrom,
        amountIn:     amount,
        amountsOut:   Object.fromEntries(targets.map(c => [c, ops[c].amountOut])),
        appliedRates: Object.fromEntries(targets.map(c => [c, ops[c].appliedRate])),
        baseRates:    Object.fromEntries(targets.map(c => [c, ops[c].baseRate])),
        profits
    };
}

function updateMultiRates() {
    multiRatesEl.textContent = `1 USD = ${fmt(config.usdCop)} COP = ${fmt(config[vesRate])} Bs.${vesRate === 'usdBcv' ? ' (BCV)' : ''}`;
}

// ─────────────────────────────────────────────────────────
//  REGISTER TRANSACTION
// ─────────────────────────────────────────────────────────
function registerTransaction() {
    if (lastCalc.amountIn <= 0) {
        showToast('⚠️ Ingresa un monto primero');
        return;
    }

    const record = {
        id:           Date.now(),
        timestamp:    new Date().toISOString(),
        mode:         `${lastCalc.from}_IN`,
        amountIn:     lastCalc.amountIn,
        amountsOut:   lastCalc.amountsOut,
        appliedRates: lastCalc.appliedRates,
        baseRates:    lastCalc.baseRates,
        profitVes:    lastCalc.profits.VES,
        profitCop:    lastCalc.profits.COP,
        profitUsd:    lastCalc.profits.USD,
        symbolIn:     lastCalc.from
    };

    history.unshift(record);
    saveData();
    showToast('✓ Cambio registrado');

    // Reset calculator
    convInputs.forEach(el => { el.value = ''; });
    convert();
}

// ─────────────────────────────────────────────────────────
//  HISTORY
// ─────────────────────────────────────────────────────────
function filteredHistory() {
    const from = filterFromEl.value ? new Date(filterFromEl.value + 'T00:00:00') : null;
    const to   = filterToEl.value   ? new Date(filterToEl.value   + 'T23:59:59') : null;

    return history.filter(item => {
        const d = new Date(item.timestamp);
        if (from && d < from) return false;
        if (to   && d > to)   return false;
        return true;
    });
}

function profitTotals(items) {
    const totals = { ves: 0, cop: 0, usd: 0 };
    items.forEach(item => {
        totals.ves += round2(item.profitVes);
        totals.cop += round2(item.profitCop);
        totals.usd += round2(item.profitUsd || 0);
    });
    return totals;
}

function receivedText(item) {
    return `${CUR_SYM[item.symbolIn]} ${fmt(item.amountIn)} ${item.symbolIn}`;
}

function deliveredText(item, separator) {
    return item.amountsOut
        ? Object.entries(item.amountsOut).map(([c, v]) => `${CUR_SYM[c]} ${fmt(v)} ${c}`).join(separator)
        : `${CUR_SYM[item.symbolOut]} ${fmt(item.amountOut)} ${item.symbolOut}`;
}

function renderHistory() {
    const filtered = filteredHistory();
    const totals   = profitTotals(filtered);

    summaryCountEl.textContent     = filtered.length;
    summaryProfitVesEl.textContent = fmt(totals.ves) + ' Bs';
    summaryProfitCopEl.textContent = '$ ' + fmt(totals.cop);
    summaryProfitUsdEl.textContent = 'US$ ' + fmt(totals.usd);

    if (filtered.length === 0) {
        historyListEl.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                <p>No hay registros en este período.<br>Ajusta las fechas o registra un cambio.</p>
            </div>`;
        return;
    }

    historyListEl.innerHTML = filtered.map(item => {
        const d    = new Date(item.timestamp);
        const date = d.toLocaleDateString('es-VE', { day:'numeric', month:'short', year:'numeric' });
        const time = d.toLocaleTimeString('es-VE', { hour:'2-digit', minute:'2-digit' });
        const modeLabel = item.symbolOut
            ? `${CUR_FLAG[item.symbolIn]} → ${CUR_FLAG[item.symbolOut]} ${item.symbolIn}→${item.symbolOut}`
            : `${CUR_FLAG[item.symbolIn]} Recibido en ${item.symbolIn}`;

        return `
        <div class="history-item" data-id="${item.id}">
            <div class="history-item-header">
                <span class="history-item-mode">${modeLabel}</span>
                <span class="history-item-date">${date} ${time}</span>
            </div>
            <div class="history-item-amounts">
                <span>${receivedText(item)}</span>
                <span class="arrow">→</span>
                <span>${deliveredText(item, ' o ')}</span>
            </div>
            <div class="history-item-profits">
                <span class="history-profit-pill pill-ves">Bs. ${fmt(item.profitVes)}</span>
                <span class="history-profit-pill pill-cop">$ ${fmt(item.profitCop)} COP</span>
                ${item.profitUsd != null ? `<span class="history-profit-pill pill-usd">US$ ${fmt(item.profitUsd)}</span>` : ''}
            </div>
            <button class="history-item-delete" onclick="deleteRecord(${item.id})" title="Eliminar registro" aria-label="Eliminar registro">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        </div>`;
    }).join('');
}

function deleteRecord(id) {
    history = history.filter(item => item.id !== id);
    saveData();
    renderHistory();
    showToast('Registro eliminado');
}

function clearAllHistory() {
    if (!confirm('¿Eliminar todos los registros del historial?')) return;
    history = [];
    saveData();
    renderHistory();
    showToast('Historial limpiado');
}

function generateReport() {
    renderHistory();
    const items = filteredHistory();
    if (items.length === 0) {
        showToast('⚠️ No hay registros en este período');
        return;
    }

    const totals     = profitTotals(items);
    const withoutUsd = items.filter(item => item.profitUsd == null).length;
    const fromText   = filterFromEl.value ? `del ${fmtInputDate(filterFromEl.value)}` : 'desde el primer registro';
    const toText     = filterToEl.value   ? `al ${fmtInputDate(filterToEl.value)}`   : 'hasta hoy';

    reportRangeEl.textContent     = `Período: ${fromText} ${toText}`;
    reportGeneratedEl.textContent = 'Generado el ' + new Date().toLocaleString('es-VE', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    reportRowsEl.replaceChildren(...[...items]
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(reportRow));
    reportCountEl.textContent = `Total (${items.length} ${items.length === 1 ? 'cambio' : 'cambios'})`;
    reportVesEl.textContent   = 'Bs. ' + fmt(totals.ves);
    reportCopEl.textContent   = '$ '   + fmt(totals.cop);
    reportUsdEl.textContent   = 'US$ ' + fmt(totals.usd);
    reportNoteEl.textContent  = withoutUsd === 0 ? ''
        : withoutUsd === 1
            ? '1 cambio registrado antes de que existiera la ganancia en dólares no suma a ese total.'
            : `${withoutUsd} cambios registrados antes de que existiera la ganancia en dólares no suman a ese total.`;

    const pageTitle = document.title;
    document.title = `Reporte Cambios Mussa ${filterFromEl.value || 'inicio'} a ${filterToEl.value || 'hoy'}`;
    window.addEventListener('afterprint', () => { document.title = pageTitle; }, { once: true });
    window.print();
}

function reportRow(item) {
    const d   = new Date(item.timestamp);
    const row = document.createElement('tr');
    [
        d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + '\n' +
            d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' }),
        receivedText(item),
        deliveredText(item, '\no '),
        'Bs. ' + fmt(item.profitVes),
        '$ '   + fmt(item.profitCop),
        item.profitUsd != null ? 'US$ ' + fmt(item.profitUsd) : '—'
    ].forEach(text => {
        const cell = document.createElement('td');
        cell.textContent = text;
        row.appendChild(cell);
    });
    return row;
}

// ─────────────────────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────────────────────
function updateRatePreview() {
    const cop = parseFloat(inputUsdCop.value);
    const ves = parseFloat(inputUsdVes.value);
    const m   = parseFloat(inputMargin.value);

    if (!cop || !ves || cop <= 0 || ves <= 0) {
        previewBase.textContent    = '—';
        previewApplied.textContent = '—';
        return;
    }

    const base   = cop / ves;
    const margin = isNaN(m) ? 0 : m / 100;
    previewBase.textContent    = base.toFixed(4) + ' COP/VES';
    previewApplied.textContent = round2(base * (1 + margin)).toFixed(2) + ' COP/VES';
}

function saveConfig() {
    const cop = parseFloat(inputUsdCop.value);
    const ves = parseFloat(inputUsdVes.value);
    const bcv = parseFloat(inputUsdBcv.value);
    const m   = parseFloat(inputMargin.value);

    if (!cop || !ves || !bcv || isNaN(m) || cop <= 0 || ves <= 0 || bcv <= 0) {
        showToast('⚠️ Valores inválidos, verifica los datos');
        return;
    }

    config = { usdCop: cop, usdVes: ves, usdBcv: bcv, margin: m };
    saveData();
    showToast('✓ Configuración guardada');
    updatePublicityRatePreview();
    updateMultiRates();
    convert();
}

// ─────────────────────────────────────────────────────────
//  PUBLICITY — Image Generator
// ─────────────────────────────────────────────────────────
function updatePublicityRatePreview() {
    if (!config.usdVes) return;
    const baseRate    = config.usdCop / config.usdVes;
    const marginRatio = config.margin / 100;
    const applied     = round2(baseRate * (1 + marginRatio));
    pubPreviewRate.textContent = applied.toFixed(2) + ' COP/Bs';
}

function generateImage() {
    const baseRate    = config.usdCop / config.usdVes;
    const marginRatio = config.margin / 100;
    // Tasa aplicada COP/VES (cuántos COP vale 1 VES, con ganancia)
    const appliedRate = round2(baseRate * (1 + marginRatio));

    const phone      = pubPhoneEl.value.trim()  || '314 3329002';
    const amountsRaw = pubAmountsEl.value.trim() || '10000,30000,50000,70000,100000,150000';
    const amounts    = amountsRaw.split(',')
        .map(s => parseFloat(s.trim()))
        .filter(n => !isNaN(n) && n > 0);

    if (amounts.length === 0) { showToast('⚠️ Ingresa al menos un monto'); return; }

    if (!logoImg.complete) {
        logoImg.addEventListener('load', generateImage, { once: true });
        return;
    }

    // Canvas size — portrait 9:16 style
    const W   = 600;
    const ROW = 54;
    const H   = 530 + amounts.length * ROW + 60;

    pubCanvas.width  = W;
    pubCanvas.height = H;

    const ctx = pubCanvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // ──── BACKGROUND ────────────────────────────────────
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0,   '#22337a');
    bgGrad.addColorStop(0.45,'#18245a');
    bgGrad.addColorStop(1,   '#0f1530');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Ambient glow — top right
    const glowTR = ctx.createRadialGradient(W * 0.95, 0, 0, W * 0.95, 0, W * 0.7);
    glowTR.addColorStop(0, 'rgba(110,86,207,0.30)');
    glowTR.addColorStop(1, 'transparent');
    ctx.fillStyle = glowTR;
    ctx.fillRect(0, 0, W, H);

    // Ambient glow — bottom left
    const glowBL = ctx.createRadialGradient(0, H, 0, 0, H, W * 0.65);
    glowBL.addColorStop(0, 'rgba(74,122,209,0.16)');
    glowBL.addColorStop(1, 'transparent');
    ctx.fillStyle = glowBL;
    ctx.fillRect(0, 0, W, H);

    // Decorative dot grid — top area
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let dx = 18; dx < W * 0.3; dx += 18) {
        for (let dy = 18; dy < 140; dy += 18) {
            ctx.beginPath();
            ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    // Dot grid — bottom right
    for (let dx = W - 10; dx > W * 0.7; dx -= 18) {
        for (let dy = H - 130; dy < H - 10; dy += 18) {
            ctx.beginPath();
            ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // ──── TOP STRIPE ────────────────────────────────────
    ctx.fillStyle = 'rgba(233,196,106,0.06)';
    ctx.fillRect(0, 0, W, 5);

    // ──── LOGO ──────────────────────────────────────────
    if (logoImg.naturalWidth) {
        const logoW = 320;
        const logoH = logoW * logoImg.naturalHeight / logoImg.naturalWidth;
        const logoX = (W - logoW) / 2, logoY = 18;

        ctx.save();
        ctx.shadowColor   = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur    = 24;
        ctx.shadowOffsetY = 6;
        roundRectPath(ctx, logoX, logoY, logoW, logoH, 18);
        ctx.fillStyle = '#0f1530';
        ctx.fill();
        ctx.restore();

        ctx.save();
        roundRectPath(ctx, logoX, logoY, logoW, logoH, 18);
        ctx.clip();
        ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
        ctx.restore();
    }

    ctx.textAlign     = 'center';
    ctx.textBaseline  = 'alphabetic';
    ctx.letterSpacing = '1px';

    // ──── TASA DEL DÍA ──────────────────────────────────
    ctx.fillStyle = '#ffffff';
    ctx.font      = '900 46px Inter, Arial, sans-serif';
    ctx.fillText('TASA DEL DÍA', W / 2, 268);

    // Date subtitle
    const today = new Date();
    const dateStr = today.toLocaleDateString('es-VE', { day: 'numeric', month: 'long', year: 'numeric' });
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font      = '500 16px Inter, Arial, sans-serif';
    ctx.fillText(dateStr, W / 2, 292);

    // ──── COLOMBIA – VENEZUELA BANNER ───────────────────
    const bX = 40, bY = 310, bW = W - 80, bH = 46;
    ctx.save();
    roundRectPath(ctx, bX, bY, bW, bH, 23);
    const bannerG = ctx.createLinearGradient(bX, bY, bX + bW, bY);
    bannerG.addColorStop(0,   '#d4ae52');
    bannerG.addColorStop(0.5, '#e9c46a');
    bannerG.addColorStop(1,   '#d4ae52');
    ctx.fillStyle = bannerG;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle    = '#141b3d';
    ctx.font         = '800 20px Inter, Arial, sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLOMBIA  ─  VENEZUELA', W / 2, bY + bH / 2);
    ctx.textBaseline = 'alphabetic';

    // ──── FLAGS + RATE ───────────────────────────────────
    const rateY = 418;

    // Flags
    ctx.font      = '48px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🇨🇴', W / 2 - 140, rateY - 4);
    ctx.fillText('🇻🇪', W / 2 + 140, rateY - 4);

    // Rate number — large and highlighted
    const rateStr = appliedRate.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    ctx.fillStyle    = '#e9c46a';
    ctx.font         = '900 72px Inter, Arial, sans-serif';
    ctx.textAlign    = 'center';

    // Subtle glow behind rate
    ctx.shadowColor  = 'rgba(233,196,106,0.5)';
    ctx.shadowBlur   = 20;
    ctx.fillText(rateStr, W / 2, rateY);
    ctx.shadowBlur   = 0;

    // Caption under rate
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font      = '500 14px Inter, Arial, sans-serif';
    ctx.fillText('COP por cada Bolívar (Bs)', W / 2, rateY + 24);

    // ──── TABLE ──────────────────────────────────────────
    const tX   = 30;
    const tY   = rateY + 55;
    const tW   = W - 60;
    const midX = tX + tW / 2;
    const colL = tX + tW / 4;
    const colR = tX + (tW * 3) / 4;

    // Table header row
    ctx.fillStyle = 'rgba(233,196,106,0.12)';
    roundRectPath(ctx, tX, tY, tW, 40, [8, 8, 0, 0]);
    ctx.fill();

    ctx.strokeStyle = 'rgba(233,196,106,0.2)';
    ctx.lineWidth   = 1;
    roundRectPath(ctx, tX, tY, tW, 40, [8, 8, 0, 0]);
    ctx.stroke();

    ctx.fillStyle    = 'rgba(255,255,255,0.55)';
    ctx.font         = '700 13px Inter, Arial, sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💰 PESOS (COP)', colL, tY + 20);
    ctx.fillText('🏦 BOLÍVARES (VES)', colR, tY + 20);

    // Center divider line
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(midX, tY);
    ctx.lineTo(midX, tY + 40 + amounts.length * ROW);
    ctx.stroke();

    // Table rows
    amounts.forEach((copAmt, i) => {
        const vesAmt  = round2(copAmt / appliedRate);
        const rowY    = tY + 40 + i * ROW;
        const isEven  = i % 2 === 0;

        // Row background
        ctx.fillStyle = isEven ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.015)';
        const isLast  = i === amounts.length - 1;
        roundRectPath(ctx, tX, rowY, tW, ROW,
            isLast ? [0, 0, 8, 8] : [0, 0, 0, 0]);
        ctx.fill();

        // COP amount
        const copStr = '$ ' + copAmt.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        ctx.fillStyle    = '#ffffff';
        ctx.font         = '700 21px Inter, Arial, sans-serif';
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(copStr, colL, rowY + ROW / 2);

        // VES amount
        const vesStr = vesAmt.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        ctx.fillStyle = '#e9c46a';
        ctx.font      = '800 21px Inter, Arial, sans-serif';
        ctx.fillText(vesStr, colR, rowY + ROW / 2);

        // Row separator (not on last)
        if (!isLast) {
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth   = 1;
            ctx.beginPath();
            ctx.moveTo(tX, rowY + ROW);
            ctx.lineTo(tX + tW, rowY + ROW);
            ctx.stroke();
        }
    });

    // Table outer border
    const tHTotal = 40 + amounts.length * ROW;
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth   = 1;
    roundRectPath(ctx, tX, tY, tW, tHTotal, 8);
    ctx.stroke();

    // ──── FOOTER ─────────────────────────────────────────
    const footY = tY + tHTotal + 26;

    // Phone pill
    const pillW = 280, pillH = 44;
    const pillX = (W - pillW) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRectPath(ctx, pillX, footY, pillW, pillH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth   = 1;
    ctx.stroke();

    ctx.fillStyle    = '#ffffff';
    ctx.font         = '700 20px Inter, Arial, sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📞 ' + phone, W / 2, footY + pillH / 2);

    // Tagline
    ctx.fillStyle    = 'rgba(255,255,255,0.22)';
    ctx.font         = '600 13px Inter, Arial, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Cambios Mussa • Casa de Cambio Confiable', W / 2, footY + pillH + 26);

    // Bottom accent line
    ctx.fillStyle = 'rgba(233,196,106,0.06)';
    ctx.fillRect(0, H - 4, W, 4);

    // Show canvas
    canvasWrapper.style.display = 'flex';
    setTimeout(() => canvasWrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
    showToast('✓ Imagen generada');
}

/** Helper: draw rounded-rectangle path */
function roundRectPath(ctx, x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r]; // [tl, tr, br, bl]
    ctx.beginPath();
    ctx.moveTo(x + r[0], y);
    ctx.lineTo(x + w - r[1], y);
    ctx.quadraticCurveTo(x + w, y,     x + w, y + r[1]);
    ctx.lineTo(x + w, y + h - r[2]);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r[2], y + h);
    ctx.lineTo(x + r[3], y + h);
    ctx.quadraticCurveTo(x, y + h,     x, y + h - r[3]);
    ctx.lineTo(x, y + r[0]);
    ctx.quadraticCurveTo(x, y,         x + r[0], y);
    ctx.closePath();
}

function downloadImage() {
    const dateStr = new Date().toISOString().split('T')[0];
    const link    = document.createElement('a');
    link.download = `cambios-mussa-tasa-${dateStr}.png`;
    link.href     = pubCanvas.toDataURL('image/png');
    link.click();
    showToast('📥 Descargando imagen…');
}

// ─────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────
function fmtInputDate(value) {
    const [y, m, d] = value.split('-');
    return `${d}/${m}/${y}`;
}

function fmt(n) {
    return n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

// ─────────────────────────────────────────────────────────
//  BOOT
// ─────────────────────────────────────────────────────────
init();
