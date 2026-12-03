/* =========================================================
   Wize Funding Group · demo scripts
   1. Header + mobile menu
   2. Payment calculator
   3. HELOC equity estimate
   4. Reveal on scroll
   5. Multi-step application form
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

/* ---------- 2. Payment calculator ---------- */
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
  const rate = Math.min(Math.max(Number(calc.rate.value) || 0, 0), 20);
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

/* ---------- 3. HELOC equity estimate ---------- */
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

/* ---------- 4. Reveal on scroll ---------- */
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.35 });

document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));

/* ---------- 5. Multi-step application form ---------- */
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
