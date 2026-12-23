import { computeYield, WASTE_PROFILES, normalizeTons } from './biogasMath.js';
import { openQuoteModal } from './quoteModal.js';
import { t, activeLang } from './dictText.js';

/* Birimler ve sayı biçimi sayfanın dilinden gelir (home.calc.unit_*).
   `turkish` ise sözlüğe bakılmaz: ekibe giden Türkçe özet için. */
function formatResult(result, turkish = false) {
  const lang = turkish ? 'tr' : activeLang();
  const unit = (key, fallback) => (turkish ? fallback : t(`home.calc.${key}`, fallback));
  const num = (value, digits = 0) => value.toLocaleString(lang, { maximumFractionDigits: digits });
  const kwe = result.installedElectricalKWe;
  return {
    power: kwe >= 1000 ? `${num(kwe / 1000, 2)} ${unit('unit_mwe', 'MWe')}` : `${num(kwe)} ${unit('unit_kwe', 'kWe')}`,
    thermal: `${num(result.installedThermalKWth)} ${unit('unit_kwth', 'kWth')}`,
    electricity: `${num(result.annualElectricityMWh)} ${unit('unit_mwh_year', 'MWh/yıl')}`,
    co2: `${num(result.annualCO2AvoidedTon)} ${unit('unit_ton_year', 'Ton/yıl')}`
  };
}

const TON_MIN = 10;
const TON_MAX = 500;
const RING_CIRCUMFERENCE = 2 * Math.PI * 34;

function fillPercent(tonsPerDay) {
  return ((tonsPerDay - TON_MIN) / (TON_MAX - TON_MIN)) * 100;
}

export function initBiogasCalculator() {
  const section = document.getElementById('biogaz-hesaplayici');
  if (!section) return;

  const pillsContainer = document.getElementById('biogaz-atik-pills');
  const slider = document.getElementById('biogaz-ton-slider');
  const numberInput = document.getElementById('biogaz-ton-input');
  const tonValueLabel = document.getElementById('biogaz-ton-value');
  const outPower = document.getElementById('biogaz-out-power');
  const outElectricity = document.getElementById('biogaz-out-electricity');
  const outThermal = document.getElementById('biogaz-out-thermal');
  const outCo2 = document.getElementById('biogaz-out-co2');
  const powerRing = document.getElementById('biogaz-out-power-ring');
  const electricityBar = document.getElementById('biogaz-out-electricity-bar');
  const thermalBar = document.getElementById('biogaz-out-thermal-bar');
  const co2Bar = document.getElementById('biogaz-out-co2-bar');
  const ctaButton = document.getElementById('biogaz-cta');
  if (!pillsContainer || !slider || !numberInput || !ctaButton) return;

  let wasteKey = 'cattle';
  let tonsPerDay = Number(slider.value) || 50;

  function recalculate() {
    const profile = WASTE_PROFILES[wasteKey];
    const result = computeYield(tonsPerDay, profile);
    const text = formatResult(result);
    outPower.textContent = text.power;
    outThermal.textContent = text.thermal;
    outElectricity.textContent = text.electricity;
    outCo2.textContent = text.co2;

    slider.setAttribute('aria-valuetext', `${tonsPerDay} ${t('home.calc.amount_unit', 'Ton/Gün')}`);
    const pct = fillPercent(tonsPerDay);
    slider.style.setProperty('--iona-slider-fill', `${pct}%`);
    if (powerRing) {
      powerRing.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));
    }
    [electricityBar, thermalBar, co2Bar].forEach((bar) => {
      if (bar) bar.style.setProperty('--iona-fill', `${pct}%`);
    });
  }

  function setTons(value) {
    const clamped = normalizeTons(value, tonsPerDay);
    tonsPerDay = clamped;
    slider.value = String(clamped);
    numberInput.value = String(clamped);
    tonValueLabel.textContent = String(clamped);
    recalculate();
  }

  pillsContainer.querySelectorAll('.biogaz-atik-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      if (!Object.hasOwn(WASTE_PROFILES, pill.dataset.waste)) return;
      wasteKey = pill.dataset.waste;
      pillsContainer.querySelectorAll('.biogaz-atik-pill').forEach((p) => {
        p.setAttribute('aria-pressed', String(p === pill));
      });
      recalculate();
    });
  });

  slider.addEventListener('input', () => setTons(slider.value));
  // Keep the draft intact while typing; do not turn '1' into '10' mid-entry.
  numberInput.addEventListener('input', () => {
    const draft = numberInput.valueAsNumber;
    if (numberInput.value !== '' && numberInput.validity.valid && Number.isFinite(draft)) {
      tonsPerDay = draft;
      slider.value = String(draft);
      tonValueLabel.textContent = String(draft);
      recalculate();
    }
  });
  numberInput.addEventListener('change', () => setTons(numberInput.value));
  numberInput.addEventListener('blur', () => setTons(numberInput.value));
  numberInput.addEventListener('keydown', event => { if (event.key === 'Enter') setTons(numberInput.value); });

  ctaButton.addEventListener('click', () => {
    const profile = WASTE_PROFILES[wasteKey];
    const result = computeYield(tonsPerDay, profile);
    const local = formatResult(result);
    const team = formatResult(result, true);
    const waste = pillsContainer.querySelector('[aria-pressed="true"]')?.textContent.trim() || profile.label;
    openQuoteModal({
      project: `${waste}, ${tonsPerDay} ${t('home.calc.amount_unit', 'Ton/Gün')} (≈ ${local.power})`,
      notes: [
        `${t('home.calc.out_power', 'Tahmini Kurulu Güç')}: ${local.power}`,
        `${t('home.calc.out_electricity', 'Yıllık Elektrik Üretimi')}: ${local.electricity}`,
        `${t('home.calc.out_thermal', 'Geri Kazanılan Termal Isı')}: ${local.thermal}`,
        `${t('home.calc.out_co2', 'Yıllık CO₂ Azaltımı')}: ${local.co2}`
      ].join('\n'),
      teamNote: `${profile.label}, ${tonsPerDay} Ton/Gün — ${team.power}, ${team.electricity}, ${team.thermal} termal, ${team.co2} CO₂ azaltımı`
    });
  });

  // Admin önizlemesi dili sayfayı yenilemeden değiştirir.
  document.addEventListener('i18nchange', recalculate);
  recalculate();
}
