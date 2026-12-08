/* =========================================================
   Wize Funding Group · demo scripts
   1. Header + mobile menu
   2. Hero: rotating audience line, coin edge
   3. Calculators: payment, affordability, refinance, DSCR + tabs
   4. HELOC equity estimate
   5. Reveal on scroll
   6. Multi-step application form
   7. Floating Apply button
   ========================================================= */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

// Paint the filled part of a range slider
function paintRange(input) {
  const pct = (input.value - input.min) / (input.max - input.min) * 100;
  input.style.setProperty('--fill', pct + '%');
}

/* ---------- 1. Header + mobile menu ---------- */
const header = document.querySelector('.header');
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

window.addEventListener('scroll', () => {
  header.classList.toggle('is-stuck', window.scrollY > 40);
}, { passive: true });

burger.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
});

nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  });
});

/* ---------- 2. Hero ---------- */
// Audience line: every 2.4 s the current word slides up and the next one comes in
const words = document.querySelectorAll('#rotator span');
let wordIndex = 0;

setInterval(() => {
  const current = words[wordIndex];
  wordIndex = (wordIndex + 1) % words.length;
  current.classList.remove('is-active');
  current.classList.add('is-out');
  words[wordIndex].classList.remove('is-out');
  words[wordIndex].classList.add('is-active');
  // Reset the old word below, ready for its next turn
  setTimeout(() => current.classList.remove('is-out'), 500);
}, 2400);

// Coin thickness: thin gold discs stacked between the two faces
const coin = document.getElementById('coin');
for (let z = -8; z <= 8; z += 1) {
  const edge = document.createElement('div');
  edge.className = 'coin__edge';
  edge.style.transform = 'translateZ(' + z + 'px)';
  coin.prepend(edge);
}

/* ---------- 3. Calculators ---------- */
// Show a value next to its slider label and paint the slider
function showValue(input, text) {
  document.getElementById(input.id + '-out').textContent = text;
  paintRange(input);
}

function val(id) {
  return Number(document.getElementById(id).value);
}

// Tabs
document.querySelectorAll('.tabs button').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(t => t.setAttribute('aria-selected', 'false'));
    tab.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.panel').forEach(panel => {
      panel.classList.toggle('is-active', panel.dataset.panel === tab.dataset.tab);
    });
  });
});

/* Monthly payment */
// Rough California estimates, for illustration only
const TAX_RATE = 0.011;   // property tax per year, share of price
const INS_RATE = 0.0025;  // homeowners insurance per year, share of price
const PMI_RATE = 0.005;   // mortgage insurance per year, share of loan (down payment under 20%)

const calc = {
  price: document.getElementById('price'),
  down: document.getElementById('down'),
  rate: document.getElementById('rate'),
  term: 30
};

function monthlyPayment(loan, yearlyRate, years) {
  const r = yearlyRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return loan / n;
  return loan * r / (1 - Math.pow(1 + r, -n));
}

function updateCalculator() {
  const price = Number(calc.price.value);
  const downPct = Number(calc.down.value);
  const rate = Number(calc.rate.value);
  const loan = price * (1 - downPct / 100);

  const pi = monthlyPayment(loan, rate, calc.term);
  const tax = price * TAX_RATE / 12;
  const ins = price * INS_RATE / 12;
  const pmi = downPct < 20 ? loan * PMI_RATE / 12 : 0;
  const total = pi + tax + ins + pmi;

  document.getElementById('price-out').textContent = usd.format(price);
  document.getElementById('down-out').textContent = downPct + '% · ' + usd.format(price * downPct / 100);
  document.getElementById('calc-total').innerHTML = usd.format(total) + '<small> /mo</small>';
  document.getElementById('calc-pi').textContent = usd.format(pi);
  document.getElementById('calc-tax').textContent = usd.format(tax);
  document.getElementById('calc-ins').textContent = usd.format(ins);
  document.getElementById('calc-pmi').textContent = usd.format(pmi);
  document.getElementById('pmi-row').hidden = pmi === 0;

  // Bar segments grow in proportion to each part of the payment
  const split = document.getElementById('calc-split').children;
  [pi, tax, ins, pmi].forEach((part, i) => {
    split[i].style.flexGrow = part;
    split[i].style.display = part > 0 ? 'block' : 'none';
  });

  paintRange(calc.price);
  paintRange(calc.down);
  showValue(calc.rate, rate + '%');
}

[calc.price, calc.down, calc.rate].forEach(el => el.addEventListener('input', updateCalculator));

document.querySelectorAll('.toggle button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toggle button').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    calc.term = Number(btn.dataset.term);
    updateCalculator();
  });
});

updateCalculator();

/* Affordability: the highest price where the full payment fits a 43% debt-to-income ratio */
const MAX_DTI = 0.43;

function updateAfford() {
  const income = val('af-income');
  const debts = val('af-debts');
  const down = val('af-down');
  const rate = val('af-rate');

  const maxPayment = Math.max(income / 12 * MAX_DTI - debts, 0);
  // Payment per dollar of loan, and tax + insurance per dollar of price
  const k = monthlyPayment(1, rate, 30);
  const t = (TAX_RATE + INS_RATE) / 12;
  // maxPayment = (price - down) * k + price * t  ->  solve for price
  const price = Math.max((maxPayment + down * k) / (k + t), down);

  document.getElementById('af-total').textContent = usd.format(Math.round(price / 1000) * 1000);
  document.getElementById('af-loan').textContent = usd.format(price - down);
  document.getElementById('af-down-v').textContent = usd.format(down);
  document.getElementById('af-pay').textContent = usd.format(maxPayment) + ' /mo';

  showValue(document.getElementById('af-income'), usd.format(income));
  showValue(document.getElementById('af-debts'), usd.format(debts) + ' /mo');
  showValue(document.getElementById('af-down'), usd.format(down));
  showValue(document.getElementById('af-rate'), rate + '%');
}

/* Refinance: same remaining term, new rate */
function updateRefi() {
  const balance = val('rf-balance');
  const oldRate = val('rf-old-rate');
  const newRate = val('rf-new-rate');
  const years = val('rf-years');
  const costs = val('rf-costs');

  const oldPay = monthlyPayment(balance, oldRate, years);
  const newPay = monthlyPayment(balance, newRate, years);
  const savings = oldPay - newPay;

  document.getElementById('rf-total').innerHTML = usd.format(Math.max(savings, 0)) + '<small> /mo</small>';
  document.getElementById('rf-old').textContent = usd.format(oldPay);
  document.getElementById('rf-new').textContent = usd.format(newPay);
  document.getElementById('rf-break').textContent = savings > 0 ? Math.ceil(costs / savings) + ' months' : 'n/a';
  document.getElementById('rf-hint').textContent = savings > 0
    ? ''
    : 'At these rates a refinance would not lower your payment. A HELOC may fit better.';

  showValue(document.getElementById('rf-balance'), usd.format(balance));
  showValue(document.getElementById('rf-old-rate'), oldRate + '%');
  showValue(document.getElementById('rf-new-rate'), newRate + '%');
  showValue(document.getElementById('rf-years'), years + ' years');
  showValue(document.getElementById('rf-costs'), usd.format(costs));
}

/* DSCR: rent divided by the full monthly housing cost */
function updateDscr() {
  const rent = val('ds-rent');
  const loan = val('ds-loan');
  const rate = val('ds-rate');
  const expenses = val('ds-exp');

  const pi = monthlyPayment(loan, rate, 30);
  const dscr = rent / (pi + expenses);
  const verdict = document.getElementById('ds-verdict');

  document.getElementById('ds-total').textContent = dscr.toFixed(2);
  document.getElementById('ds-rent-v').textContent = usd.format(rent);
  document.getElementById('ds-pi').textContent = usd.format(pi);
  document.getElementById('ds-exp-v').textContent = usd.format(expenses);

  if (dscr >= 1.25) {
    verdict.textContent = 'Strong: the rent covers the property with room to spare';
    verdict.className = 'verdict verdict--good';
  } else if (dscr >= 1) {
    verdict.textContent = 'Typical range for most DSCR programs';
    verdict.className = 'verdict verdict--ok';
  } else {
    verdict.textContent = 'Below 1.0: some programs still work, let\'s talk';
    verdict.className = 'verdict verdict--low';
  }

  showValue(document.getElementById('ds-rent'), usd.format(rent));
  showValue(document.getElementById('ds-loan'), usd.format(loan));
  showValue(document.getElementById('ds-rate'), rate + '%');
  showValue(document.getElementById('ds-exp'), usd.format(expenses) + ' /mo');
}

document.querySelectorAll('[data-panel="afford"] input').forEach(el => el.addEventListener('input', updateAfford));
document.querySelectorAll('[data-panel="refi"] input').forEach(el => el.addEventListener('input', updateRefi));
document.querySelectorAll('[data-panel="dscr"] input').forEach(el => el.addEventListener('input', updateDscr));
updateAfford();
updateRefi();
updateDscr();

/* ---------- 4. HELOC equity estimate ---------- */
const MAX_CLTV = 0.85; // lenders usually allow up to 85% combined loan-to-value

const home = document.getElementById('home');
const owed = document.getElementById('owed');

function updateEquity() {
  // The balance can never be higher than the home value
  owed.max = home.value;
  const value = Number(home.value);
  const balance = Math.min(Number(owed.value), value);
  const available = Math.max(value * MAX_CLTV - balance, 0);
  const kept = value - balance - available;

  document.getElementById('home-out').textContent = usd.format(value);
  document.getElementById('owed-out').textContent = usd.format(balance);
  document.getElementById('eq-value').textContent = usd.format(Math.round(available / 1000) * 1000);

  document.getElementById('eq-owed').style.width = balance / value * 100 + '%';
  document.getElementById('eq-open').style.width = available / value * 100 + '%';
  document.getElementById('eq-kept').style.width = kept / value * 100 + '%';

  paintRange(home);
  paintRange(owed);
}

[home, owed].forEach(el => el.addEventListener('input', updateEquity));
updateEquity();

/* ---------- 5. Reveal on scroll ---------- */
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.35 });

document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));

/* ---------- 6. Multi-step application form ---------- */
const form = document.getElementById('form');
const steps = form.querySelectorAll('.step');
const nextBtn = document.getElementById('next');
const backBtn = document.getElementById('back');
const errorBox = document.getElementById('form-error');
let current = 0;

function showStep(index) {
  steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
  document.getElementById('progress').style.width = (index + 1) / steps.length * 100 + '%';
  document.getElementById('step-count').textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
  backBtn.hidden = index === 0;
  nextBtn.innerHTML = index === steps.length - 1
    ? 'Send my application <span aria-hidden="true">→</span>'
    : 'Continue <span aria-hidden="true">→</span>';
  errorBox.textContent = '';
}

// Check the required fields of the current step only
function stepIsValid(step) {
  let valid = true;

  if (step.dataset.step === '1' && !form.querySelector('input[name="goal"]:checked')) {
    errorBox.textContent = 'Please choose what you are looking to do.';
    return false;
  }

  step.querySelectorAll('input[required]:not([type="radio"])').forEach(input => {
    const ok = input.checkValidity() && input.value.trim() !== '';
    input.classList.toggle('is-invalid', !ok);
    if (!ok) valid = false;
  });

  if (!valid) errorBox.textContent = 'Please fill in your name, phone and a valid email.';
  return valid;
}

nextBtn.addEventListener('click', () => {
  if (!stepIsValid(steps[current])) return;

  if (current < steps.length - 1) {
    current++;
    showStep(current);
    return;
  }

  // Demo: no sending, just show the success state
  steps.forEach(step => step.classList.remove('is-active'));
  document.getElementById('form-nav').hidden = true;
  document.getElementById('step-count').hidden = true;
  document.getElementById('progress').style.width = '100%';
  errorBox.textContent = '';
  document.getElementById('done').hidden = false;
});

backBtn.addEventListener('click', () => {
  if (current > 0) {
    current--;
    showStep(current);
  }
});

form.addEventListener('input', e => e.target.classList.remove('is-invalid'));

/* ---------- 7. Floating Apply button ---------- */
// Visible once the first screen is scrolled past, hidden while the form is on screen
const floatBtn = document.getElementById('float-apply');
let pastHero = false;
let formInView = false;

function updateFloat() {
  floatBtn.classList.toggle('is-visible', pastHero && !formInView);
}

new IntersectionObserver(([entry]) => {
  pastHero = !entry.isIntersecting;
  updateFloat();
}).observe(document.querySelector('.hero'));

new IntersectionObserver(([entry]) => {
  formInView = entry.isIntersecting;
  updateFloat();
}, { threshold: 0.15 }).observe(document.getElementById('apply'));
