/* =========================================================
   Wize Funding Group · site scripts (shared by all pages)
   1. Header + mobile menu
   2. Hero: phrase slider + 3D emblem
   3. Broker market animation
   4. Calculators
   5. Apply form: one form, text changes with the button that opened it
   6. Programs page: scroll spy
   7. Reveal on scroll
   8. Floating Apply button
   9. Page transitions: curtain with the logo and a random hero phrase
   10. 404 page: the eye of the logo follows the cursor
   Before section 1: analytics (track() for Google Tag Manager) and where the visitor came from.
   Each block checks that its elements exist, so one file works on every page.
   ========================================================= */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const ICONS = 'img/icons.svg';

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="' + ICONS + '#i-' + name + '"/></svg>';
}

// Logo mark, the same paths as in the HTML
const MARK_SVG = '<svg class="mark" viewBox="0 0 120 124" aria-hidden="true">' +
  '<path class="mark__compass" d="M60 6 92.4 66 84.4 74.1 60 29 35.6 74.1 27.6 66ZM18.9 82.1 23.4 86.6 4.6 108.5ZM101.1 82.1 96.6 86.6 115.4 108.5Z"/>' +
  '<path class="mark__square" d="M5.6 65.6 23.9 65.6 60 101.7 96.1 65.6 114.4 65.6 60 120Z"/>' +
  '<path class="mark__eye" fill-rule="evenodd" d="M45.4 66.7Q60 51 74.6 66.7Q60 82.4 45.4 66.7ZM49 66.7Q60 55.8 71 66.7Q60 77.5 49 66.7ZM54.56 66.7a5.44 5.44 0 1 0 10.88 0a5.44 5.44 0 1 0 -10.88 0ZM57.8 66.7a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM44.3 62Q60 44.2 75.7 62Q60 48.4 44.3 62Z"/>' +
  '</svg>';

// Paint the filled part of a range slider
function paintRange(input) {
  const pct = (input.value - input.min) / (input.max - input.min) * 100;
  input.style.setProperty('--fill', pct + '%');
}

// File name of the current page, for analytics and the lead email
function pageName() {
  return location.pathname.split('/').pop() || 'index.html';
}

/* ---------- Analytics + lead source ---------- */
// Demo build (GitHub Pages) has <html data-demo>: the form is not sent, events are only shown in the console.
const DEMO = document.documentElement.hasAttribute('data-demo');

// Analytics events go to dataLayer: Google Tag Manager picks them up once its container is added.
// Only what happened and where, never names, phones or emails.
function track(event, params) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(Object.assign({ event: event }, params));
  if (DEMO) console.info('[track]', event, params || {});
}

// Where the visitor came from. Ad tags in the link (UTM, gclid, fbclid) are kept for 90 days
// and sent with the application, so Kirill sees which ad or page brought the lead.
const SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
const SOURCE_DAYS = 90;

function getLeadSource() {
  try {
    const source = JSON.parse(localStorage.getItem('wize-source'));
    if (source && Date.now() - source.saved_at < SOURCE_DAYS * 24 * 60 * 60 * 1000) return source;
  } catch (err) { /* storage blocked or broken */ }
  return {};
}

function saveLeadSource() {
  const params = new URLSearchParams(location.search);
  const fromAd = SOURCE_KEYS.some(key => params.get(key));
  // A new ad click replaces the saved source, a plain visit only fills an empty one
  if (!fromAd && getLeadSource().saved_at) return;
  const source = { landing_page: (location.pathname + location.search).slice(0, 300), referrer: document.referrer.slice(0, 300), saved_at: Date.now() };
  SOURCE_KEYS.forEach(key => { if (params.get(key)) source[key] = params.get(key).slice(0, 150); });
  try { localStorage.setItem('wize-source', JSON.stringify(source)); } catch (err) { /* storage blocked */ }
}

saveLeadSource();

// Phone clicks: which part of the page the call came from
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="tel:"]');
  if (!link) return;
  const place = link.closest('.header') ? 'header' : link.closest('.footer') ? 'footer' : link.closest('.cta-band') ? 'cta_band' : 'page';
  track('phone_click', { link_location: place, page: pageName() });
});

/* ---------- 1. Header + mobile menu ---------- */
const header = document.querySelector('.header');
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

window.addEventListener('scroll', () => {
  header.classList.toggle('is-stuck', window.scrollY > 40);
}, { passive: true });

burger.addEventListener('click', () => {
  // The menu starts right under the header, wherever the header is now
  nav.style.top = header.getBoundingClientRect().bottom + 'px';
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
  document.documentElement.style.overflow = open ? 'hidden' : '';
});

nav.querySelectorAll('a, button').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
  });
});

/* ---------- 2. Hero ---------- */
// Phrase slider. Each progress bar is a CSS animation: when it ends, the next slide starts.
// Hovering the bars pauses the animation, so the timing always stays in sync.
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dots button');
let activeSlide = 0;

function restartDot(dot) {
  dot.classList.remove('is-active');
  void dot.offsetWidth; // reflow, so the CSS animation starts again
  dot.classList.add('is-active');
}

function goToSlide(index) {
  if (index === activeSlide) return;
  const oldSlide = slides[activeSlide];
  const newSlide = slides[index];

  oldSlide.classList.remove('is-active');
  oldSlide.classList.add('is-leaving');
  oldSlide.setAttribute('aria-hidden', 'true');

  // After leaving upwards, put the old slide back below without animation
  setTimeout(() => {
    if (oldSlide.classList.contains('is-active')) return;
    oldSlide.classList.add('no-anim');
    oldSlide.classList.remove('is-leaving');
    void oldSlide.offsetWidth;
    oldSlide.classList.remove('no-anim');
  }, 1100);

  newSlide.classList.remove('is-leaving');
  newSlide.classList.add('is-active');
  newSlide.removeAttribute('aria-hidden');

  dots.forEach(dot => dot.classList.remove('is-active'));
  restartDot(dots[index]);
  activeSlide = index;
}

dots.forEach((dot, i) => {
  dot.addEventListener('click', () => goToSlide(i));
  dot.querySelector('i').addEventListener('animationend', () => goToSlide((i + 1) % slides.length));
});

// 3D emblem: a front and a back face of the logo mark, joined by thin walls along every edge.
// The walls make it look like one solid piece of metal, even when it turns sideways.
const emblem = document.getElementById('emblem');
if (emblem) {
  // Outlines of the mark parts (viewBox 0 0 120 124): compass top, its two tips, the square,
  // then the eye: lids, inner lid line, brow, iris, pupil
  const SHAPES = [
    { part: 'compass', points: [[60, 6], [92.4, 66], [84.4, 74.1], [60, 29], [35.6, 74.1], [27.6, 66]] },
    { part: 'compass', points: [[18.9, 82.1], [23.4, 86.6], [4.6, 108.5]] },
    { part: 'compass', points: [[101.1, 82.1], [96.6, 86.6], [115.4, 108.5]] },
    { part: 'square', points: [[5.6, 65.6], [23.9, 65.6], [60, 101.7], [96.1, 65.6], [114.4, 65.6], [60, 120]] },
    { part: 'eye', points: [[45.4, 66.7], [49, 63.2], [52.7, 60.8], [56.3, 59.3], [60, 58.8], [63.7, 59.3], [67.3, 60.8], [71, 63.2], [74.6, 66.7], [71, 70.1], [67.3, 72.6], [63.7, 74], [60, 74.5], [56.3, 74], [52.7, 72.6], [49, 70.1]] },
    { part: 'eye', points: [[49, 66.7], [52.7, 63.6], [56.3, 61.8], [60, 61.2], [63.7, 61.8], [67.3, 63.6], [71, 66.7], [67.3, 69.7], [63.7, 71.5], [60, 72.1], [56.3, 71.5], [52.7, 69.7]] },
    { part: 'eye', points: [[44.3, 62], [48.2, 58.1], [52.2, 55.3], [56.1, 53.6], [60, 53.1], [63.9, 53.6], [67.8, 55.3], [71.8, 58.1], [75.7, 62], [71.8, 59], [67.8, 56.9], [63.9, 55.6], [60, 55.2], [56.1, 55.6], [52.2, 56.9], [48.2, 59]] },
    { part: 'eye', points: [[65.4, 66.7], [64.9, 69], [63.4, 70.9], [61.2, 72], [58.8, 72], [56.6, 70.9], [55.1, 69], [54.6, 66.7], [55.1, 64.3], [56.6, 62.4], [58.8, 61.4], [61.2, 61.4], [63.4, 62.4], [64.9, 64.3]] },
    { part: 'eye', points: [[62.2, 66.7], [61.6, 68.2], [60, 68.9], [58.4, 68.2], [57.8, 66.7], [58.4, 65.1], [60, 64.5], [61.6, 65.1]] }
  ];
  const front = emblem.querySelector('svg');
  const back = front.cloneNode(true);
  front.classList.add('emblem__layer', 'is-face');
  back.classList.add('emblem__layer', 'is-face');
  emblem.appendChild(back);

  function buildEmblem() {
    emblem.querySelectorAll('.emblem__wall').forEach(wall => wall.remove());

    // Size of the mark inside the box (the SVG keeps its proportions and is centered)
    const w = emblem.offsetWidth;
    const h = emblem.offsetHeight;
    const scale = Math.min(w / 120, h / 124);
    const ox = (w - 120 * scale) / 2;
    const oy = (h - 124 * scale) / 2;
    const depth = Math.round(w * 0.06); // thickness of the metal

    front.style.transform = 'translateZ(' + depth / 2 + 'px)';
    back.style.transform = 'translateZ(' + -depth / 2 + 'px)';

    SHAPES.forEach(shape => {
      shape.points.forEach((p, i) => {
        const q = shape.points[(i + 1) % shape.points.length];
        const x1 = ox + p[0] * scale;
        const y1 = oy + p[1] * scale;
        const x2 = ox + q[0] * scale;
        const y2 = oy + q[1] * scale;
        const length = Math.hypot(x2 - x1, y2 - y1) + 1; // +1 px closes the seams at the corners
        const angle = Math.atan2(y2 - y1, x2 - x1);

        // A strip as long as the edge and as tall as the thickness,
        // centered on the edge, turned along it, then stood up into depth
        const wall = document.createElement('i');
        wall.className = 'emblem__wall emblem__wall--' + shape.part;
        wall.style.width = length + 'px';
        wall.style.height = depth + 'px';
        wall.style.transform =
          'translate(' + ((x1 + x2) / 2 - length / 2) + 'px, ' + ((y1 + y2) / 2 - depth / 2) + 'px) ' +
          'rotate(' + angle + 'rad) rotateX(90deg)';
        // Simple light: walls facing the top left are brighter
        wall.style.filter = 'brightness(' + (0.65 + 0.45 * Math.abs(Math.cos(angle - 0.7))).toFixed(2) + ')';
        emblem.appendChild(wall);
      });
    });
  }

  buildEmblem();
  window.addEventListener('resize', buildEmblem);
}

/* ---------- 3. Broker market animation ---------- */
// "Your file" on the left, lender types on the right. Every few seconds a new borrower story
// lights up the lender type that usually fits it.
const market = document.querySelector('.market__map');
if (market) {
  const file = market.querySelector('.market__file');
  const story = market.querySelector('.js-story');
  const lenders = [...market.querySelectorAll('.market__lenders li')];
  const lines = market.querySelector('.market__lines');

  const STORIES = [
    { text: 'W-2 buyer, good credit, 10% down', match: 2 },
    { text: 'Self-employed, big write-offs on the tax return', match: 3 },
    { text: 'Investor buying a fourth rental', match: 4 },
    { text: 'Works and files taxes with an ITIN, no SSN', match: 5 },
    { text: 'Fix and flip that has to close in ten days', match: 6 },
    { text: 'Owner buying a building for the business', match: 7 }
  ];
  let storyIndex = 0;
  let hot = STORIES[0].match;

  // Curved line from the file to each lender, recalculated on resize
  function drawLines() {
    const box = market.getBoundingClientRect();
    const f = file.getBoundingClientRect();
    const x1 = f.right - box.left;
    const y1 = f.top + f.height / 2 - box.top;

    lines.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    lines.innerHTML = lenders.map((li, i) => {
      const r = li.getBoundingClientRect();
      const x2 = r.left - box.left;
      const y2 = r.top + r.height / 2 - box.top;
      const mx = (x1 + x2) / 2;
      return '<path class="' + (i === hot ? 'is-hot' : '') + '" d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>';
    }).join('');
  }

  function showStory() {
    const current = STORIES[storyIndex];
    hot = current.match;
    story.style.opacity = 0;
    setTimeout(() => {
      story.textContent = current.text;
      story.style.opacity = 1;
    }, 250);
    lenders.forEach((li, i) => li.classList.toggle('is-hot', i === hot));
    lines.querySelectorAll('path').forEach((path, i) => path.classList.toggle('is-hot', i === hot));
    storyIndex = (storyIndex + 1) % STORIES.length;
  }

  drawLines();
  showStory();
  setInterval(showStory, 3200);
  window.addEventListener('resize', drawLines);
}

/* ---------- 4. Calculators ---------- */
const calcSection = document.getElementById('calculators');

function val(id) {
  return Number(document.getElementById(id).value);
}

// Show a value next to its slider label and paint the slider
function showValue(id, text) {
  document.getElementById(id + '-out').textContent = text;
  paintRange(document.getElementById(id));
}

// Pass the numbers to the Apply button under the result
function setApplyNumbers(panel, text, amount1, amount2) {
  const btn = document.querySelector('[data-panel="' + panel + '"] [data-apply]');
  btn.dataset.numbers = text;
  btn.dataset.amount1 = amount1;
  btn.dataset.amount2 = amount2;
}

function monthlyPayment(loan, yearlyRate, years) {
  const r = yearlyRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return loan / n;
  return loan * r / (1 - Math.pow(1 + r, -n));
}

if (calcSection) {
  // Tabs
  const tabs = calcSection.querySelectorAll('.tabs button');
  const panels = calcSection.querySelectorAll('.panel');

  function openTab(name) {
    tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name));
    panels.forEach(p => p.classList.toggle('is-active', p.dataset.panel === name));
  }
  tabs.forEach(tab => tab.addEventListener('click', () => openTab(tab.dataset.tab)));

  // Links like index.html#calc-dscr open the right tab (used on the programs page)
  if (location.hash.startsWith('#calc-')) {
    openTab(location.hash.slice(6));
    calcSection.scrollIntoView();
  }

  // Rough California estimates, for illustration only
  const TAX_RATE = 0.011;   // property tax per year, share of price
  const INS_RATE = 0.0025;  // homeowners insurance per year, share of price
  const PMI_RATE = 0.005;   // mortgage insurance per year, share of loan (down payment under 20%)
  const MAX_DTI = 0.43;     // debt-to-income limit used for affordability
  const MAX_CLTV = 0.85;    // HELOC: combined loan-to-value most lenders allow
  let term = 30;

  /* Monthly payment */
  function updatePayment() {
    const price = val('price');
    const downPct = val('down');
    const rate = val('rate');
    const loan = price * (1 - downPct / 100);

    const pi = monthlyPayment(loan, rate, term);
    const tax = price * TAX_RATE / 12;
    const ins = price * INS_RATE / 12;
    const pmi = downPct < 20 ? loan * PMI_RATE / 12 : 0;
    const total = pi + tax + ins + pmi;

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

    showValue('price', usd.format(price));
    showValue('down', downPct + '% · ' + usd.format(price * downPct / 100));
    showValue('rate', rate + '%');
    setApplyNumbers('payment',
      usd.format(price) + ' home · ' + downPct + '% down · about ' + usd.format(total) + '/mo',
      usd.format(price), usd.format(price * downPct / 100));
  }

  calcSection.querySelectorAll('.toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      calcSection.querySelectorAll('.toggle button').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      term = Number(btn.dataset.term);
      updatePayment();
    });
  });

  /* Affordability: the highest price where the full payment fits a 43% debt-to-income ratio */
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
    const rounded = Math.round(price / 1000) * 1000;

    document.getElementById('af-total').textContent = usd.format(rounded);
    document.getElementById('af-loan').textContent = usd.format(price - down);
    document.getElementById('af-down-v').textContent = usd.format(down);
    document.getElementById('af-pay').textContent = usd.format(maxPayment) + ' /mo';

    showValue('af-income', usd.format(income));
    showValue('af-debts', usd.format(debts) + ' /mo');
    showValue('af-down', usd.format(down));
    showValue('af-rate', rate + '%');
    setApplyNumbers('afford', 'Budget up to ' + usd.format(rounded) + ' · ' + usd.format(down) + ' down',
      usd.format(rounded), usd.format(down));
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

    showValue('rf-balance', usd.format(balance));
    showValue('rf-old-rate', oldRate + '%');
    showValue('rf-new-rate', newRate + '%');
    showValue('rf-years', years + ' years');
    showValue('rf-costs', usd.format(costs));
    setApplyNumbers('refi', usd.format(balance) + ' balance · ' + oldRate + '% to ' + newRate + '%',
      '', usd.format(balance));
  }

  /* HELOC: up to 85% of the home value, minus what is still owed */
  function updateHeloc() {
    const home = document.getElementById('home');
    const owed = document.getElementById('owed');
    owed.max = home.value; // the balance can never be higher than the home value
    const value = Number(home.value);
    const balance = Math.min(Number(owed.value), value);
    const available = Math.max(value * MAX_CLTV - balance, 0);
    const kept = value - balance - available;
    const rounded = Math.round(available / 1000) * 1000;

    document.getElementById('eq-value').textContent = usd.format(rounded);
    document.getElementById('eq-owed').style.width = balance / value * 100 + '%';
    document.getElementById('eq-open').style.width = available / value * 100 + '%';
    document.getElementById('eq-kept').style.width = kept / value * 100 + '%';

    showValue('home', usd.format(value));
    showValue('owed', usd.format(balance));
    setApplyNumbers('heloc', usd.format(value) + ' home · up to ' + usd.format(rounded) + ' available',
      usd.format(value), usd.format(balance));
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

    showValue('ds-rent', usd.format(rent));
    showValue('ds-loan', usd.format(loan));
    showValue('ds-rate', rate + '%');
    showValue('ds-exp', usd.format(expenses) + ' /mo');
    setApplyNumbers('dscr', 'Rent ' + usd.format(rent) + ' · loan ' + usd.format(loan) + ' · DSCR ' + dscr.toFixed(2),
      '', usd.format(rent));
  }

  const updaters = { payment: updatePayment, afford: updateAfford, refi: updateRefi, heloc: updateHeloc, dscr: updateDscr };
  Object.keys(updaters).forEach(name => {
    calcSection.querySelectorAll('[data-panel="' + name + '"] input').forEach(el => el.addEventListener('input', updaters[name]));
    updaters[name]();
  });
}

/* ---------- 5. Apply form ---------- */
// Every Apply button has data-apply="<context>". It opens the same form,
// but the title, text, selected goal and field labels follow that context.
const CONTEXTS = {
  general: { tag: 'Free consultation', title: 'Let\'s build your plan.', text: 'Three short steps, about two minutes. No documents at this stage. Kirill reads every application himself and calls you back.' },
  residential: { tag: 'Residential mortgage', title: 'Let\'s find the right home loan.', text: 'Conventional, FHA, VA, Jumbo, ITIN or bank statement. Tell us about your situation and we compare the options for you.', goal: 'buy' },
  investment: { tag: 'Investment property', title: 'Let\'s make the numbers work.', text: 'DSCR, hard money, bridge or fix and flip. Many programs qualify you on the property, not on your tax return.', goal: 'invest' },
  commercial: { tag: 'Commercial real estate', title: 'Let\'s finance your next building.', text: 'Multifamily, office, retail or ground-up construction. Share the basics and we look for the right lender.', goal: 'commercial' },
  business: { tag: 'Business financing', title: 'Let\'s fund your next move.', text: 'SBA, term loans, working capital or a line of credit. Tell us what the money is for.', goal: 'business' },
  equipment: { tag: 'Equipment & asset-based', title: 'Let\'s put your assets to work.', text: 'Equipment loans, leasing or invoice factoring. The asset itself often does most of the work.', goal: 'business' },
  practice: { tag: 'Professional practice', title: 'Let\'s grow your practice.', text: 'Buying, starting or expanding a practice. Financing built around how professionals actually earn.', goal: 'business' },
  heloc: { tag: 'HELOC · our main focus', title: 'Let\'s unlock your equity.', text: 'Keep your first mortgage and its rate. We check how much of your equity you could access.', goal: 'heloc' },
  payment: { tag: 'From the payment calculator', title: 'Let\'s turn this into a real quote.', text: 'We take your numbers and check them against live programs for your situation.', goal: 'buy' },
  afford: { tag: 'From the affordability calculator', title: 'Let\'s turn this budget into a pre-approval.', text: 'A pre-approval shows sellers you are serious. We start with the numbers you just entered.', goal: 'buy' },
  refi: { tag: 'From the refinance calculator', title: 'Let\'s check your refinance.', text: 'We compare a new loan, a cash-out refinance and a HELOC, and show you which one actually saves money.', goal: 'refi' },
  dscr: { tag: 'From the DSCR calculator', title: 'Let\'s price this rental.', text: 'DSCR programs qualify you on the rent. We match your numbers with lenders who fit them.', goal: 'invest' },
  contact: { tag: 'Contact', title: 'Send us a message.', text: '', goal: '' }
};

// Step 2 labels per goal: [first field, second field, first placeholder, second placeholder]
const GOAL_FIELDS = {
  buy: ['Home price', 'Down payment', '$850,000', '$170,000'],
  refi: ['Home value', 'Loan balance', '$900,000', '$520,000'],
  heloc: ['Home value', 'Mortgage balance', '$900,000', '$420,000'],
  invest: ['Purchase price', 'Expected monthly rent', '$650,000', '$4,500'],
  commercial: ['Property value', 'Loan amount needed', '$2,500,000', '$1,800,000'],
  business: ['Amount needed', 'Annual revenue', '$250,000', '$1,200,000']
};

// Shown next to the checkbox and saved with the lead (proof of consent for calls and texts, TCPA).
// Final wording to be checked by Kirill's compliance advisor or attorney.
const CONSENT_TEXT = 'I agree that Wize Funding Group may call and text me at the number above, including with automated technology, ' +
  'about my request. Consent is not a condition of any loan. Message and data rates may apply. Reply STOP to opt out.';

// send.php sits in the site root, one folder above this script (works from any page depth)
const FORM_URL = new URL('../send.php', document.currentScript.src).href;

const GOALS = [
  ['buy', 'Buy a home', 'home'],
  ['refi', 'Refinance', 'calc'],
  ['heloc', 'Cash from my equity', 'equity'],
  ['invest', 'Investment property', 'invest'],
  ['commercial', 'Commercial property', 'tower'],
  ['business', 'Business financing', 'case']
];

function formHTML() {
  const tiles = GOALS.map(g =>
    '<label class="tile"><input type="radio" name="goal" value="' + g[0] + '"><span>' + icon(g[2]) + g[1] + '</span></label>'
  ).join('');

  return '' +
    '<div class="form__progress" aria-hidden="true"><i class="js-progress"></i></div>' +
    '<p class="form__count js-count">Step 1 of 3</p>' +
    '<input type="hidden" name="source">' +
    // Honeypot: hidden from people, bots fill it in and send.php drops the lead
    '<label class="hp" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>' +

    '<fieldset class="step is-active" data-step="1">' +
      '<legend>What are you looking to do?</legend>' +
      '<div class="tiles">' + tiles + '</div>' +
      '<label class="input"><span>City</span><input type="text" name="city" placeholder="Los Angeles, CA" autocomplete="address-level2"></label>' +
    '</fieldset>' +

    '<fieldset class="step" data-step="2">' +
      '<legend>A few rough numbers</legend>' +
      '<div class="input-row">' +
        '<label class="input"><span class="js-label1">Home price</span><input type="text" name="amount1" inputmode="numeric"></label>' +
        '<label class="input"><span class="js-label2">Down payment</span><input type="text" name="amount2" inputmode="numeric"></label>' +
      '</div>' +
      '<p class="chips-label">Credit score, roughly</p>' +
      '<div class="chips">' +
        ['760+', '700 to 759', '640 to 699', 'Below 640', 'Not sure'].map(s =>
          '<label class="chip"><input type="radio" name="score" value="' + s + '"><span>' + s + '</span></label>').join('') +
      '</div>' +
    '</fieldset>' +

    '<fieldset class="step" data-step="3">' +
      '<legend>Where can Kirill reach you?</legend>' +
      '<label class="input"><span>Full name</span><input type="text" name="name" required autocomplete="name"></label>' +
      '<div class="input-row">' +
        '<label class="input"><span>Phone</span><input type="tel" name="phone" required autocomplete="tel"></label>' +
        '<label class="input"><span>Email</span><input type="email" name="email" required autocomplete="email"></label>' +
      '</div>' +
      '<p class="chips-label">Best time to call</p>' +
      '<div class="chips">' +
        ['Morning', 'Afternoon', 'Evening'].map(t =>
          '<label class="chip"><input type="radio" name="time" value="' + t + '"><span>' + t + '</span></label>').join('') +
      '</div>' +
      '<label class="consent"><input type="checkbox" name="consent" value="yes">' +
        '<span>' + CONSENT_TEXT + ' See our <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>' +
    '</fieldset>' +

    '<div class="done js-done" hidden>' +
      '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 13-15"/></svg>' +
      '<h3 class="js-done-title">Thank you. Kirill will call you.</h3>' +
      '<p>' + (DEMO
        ? 'Demo version: on the live site this application goes straight to Kirill\'s inbox, with the page and button it came from.'
        : 'Kirill reads every application himself and will call you back.') + '</p>' +
    '</div>' +

    '<p class="form__error js-error" role="alert"></p>' +
    '<div class="form__nav js-nav">' +
      '<button type="button" class="btn btn--ghost js-back" hidden>&larr; Back</button>' +
      '<button type="button" class="btn btn--gold js-next">Continue ' + icon('arrow') + '</button>' +
    '</div>';
}

// Wire up one form. Returns a function that resets it for a new context.
function initApplyForm(form) {
  form.innerHTML = formHTML();
  const steps = form.querySelectorAll('.step');
  const next = form.querySelector('.js-next');
  const back = form.querySelector('.js-back');
  const error = form.querySelector('.js-error');
  let current = 0;

  function showStep(index) {
    current = index;
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    form.querySelector('.js-progress').style.width = (index + 1) / steps.length * 100 + '%';
    form.querySelector('.js-count').textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
    back.hidden = index === 0;
    next.innerHTML = (index === steps.length - 1 ? 'Send my application ' : 'Continue ') + icon('arrow');
    error.textContent = '';
  }

  // Field labels follow the chosen goal
  function updateLabels() {
    const goal = form.querySelector('input[name="goal"]:checked');
    const fields = GOAL_FIELDS[goal ? goal.value : 'buy'];
    form.querySelector('.js-label1').textContent = fields[0];
    form.querySelector('.js-label2').textContent = fields[1];
    form.amount1.placeholder = fields[2];
    form.amount2.placeholder = fields[3];
  }

  function stepIsValid(step) {
    if (step.dataset.step === '1' && !form.querySelector('input[name="goal"]:checked')) {
      error.textContent = 'Please choose what you are looking to do.';
      return false;
    }
    let valid = true;
    step.querySelectorAll('input[required]').forEach(input => {
      const ok = input.checkValidity() && input.value.trim() !== '';
      input.classList.toggle('is-invalid', !ok);
      if (!ok) valid = false;
    });
    if (!valid) {
      error.textContent = 'Please fill in your name, phone and a valid email.';
      return false;
    }
    const consent = step.querySelector('input[name="consent"]');
    if (consent && !consent.checked) {
      consent.classList.add('is-invalid');
      error.textContent = 'Please check the box, so Kirill can call you back.';
      return false;
    }
    return true;
  }

  next.addEventListener('click', async () => {
    if (!stepIsValid(steps[current])) return;
    if (current < steps.length - 1) {
      showStep(current + 1);
      return;
    }
    next.disabled = true;
    const sent = await sendLead(form);
    next.disabled = false;
    if (!sent) {
      error.textContent = 'Sorry, the application did not go through. Please try again or call (818) 555-0142.';
      return;
    }
    const goal = form.querySelector('input[name="goal"]:checked');
    track('generate_lead', { form_context: form.dataset.context, goal: goal ? goal.value : '', page: pageName() });

    steps.forEach(step => step.classList.remove('is-active'));
    form.querySelector('.js-nav').hidden = true;
    form.querySelector('.js-count').hidden = true;
    form.querySelector('.js-progress').style.width = '100%';
    form.querySelector('.js-done-title').textContent = 'Thank you, ' + form.name.value.trim().split(' ')[0] + '. Kirill will call you.';
    form.querySelector('.js-done').hidden = false;
  });

  back.addEventListener('click', () => showStep(current - 1));
  form.addEventListener('input', e => e.target.classList.remove('is-invalid'));
  form.addEventListener('change', e => { if (e.target.name === 'goal') updateLabels(); });

  // Reset the form for a context: preselect the goal, prefill numbers from a calculator
  return function setContext(key, amount1, amount2) {
    form.reset();
    form.querySelector('.js-done').hidden = true;
    form.querySelector('.js-nav').hidden = false;
    form.querySelector('.js-count').hidden = false;
    form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
    const goal = CONTEXTS[key] && CONTEXTS[key].goal;
    if (goal) form.querySelector('input[name="goal"][value="' + goal + '"]').checked = true;
    form.source.value = key + ' · ' + pageName();
    form.dataset.context = key;
    form.dataset.started = Date.now(); // send.php ignores forms filled faster than a person can
    updateLabels();
    if (amount1) form.amount1.value = amount1;
    if (amount2) form.amount2.value = amount2;
    showStep(0);
  };
}

// Sends one application to send.php. Returns true when the server took it.
async function sendLead(form) {
  const data = new FormData(form);
  // Step 2 labels change with the goal: send them too, so the email reads "Home price: $850,000"
  data.append('amount1_label', form.querySelector('.js-label1').textContent);
  data.append('amount2_label', form.querySelector('.js-label2').textContent);
  const goal = form.querySelector('input[name="goal"]:checked');
  data.append('goal_label', goal ? goal.closest('.tile').textContent : '');
  data.append('consent_text', CONSENT_TEXT);
  data.append('page_url', location.href);
  data.append('elapsed', Date.now() - Number(form.dataset.started));
  const source = getLeadSource();
  Object.keys(source).forEach(key => { if (key !== 'saved_at') data.append(key, source[key]); });

  if (DEMO) {
    console.info('[demo] application not sent:', Object.fromEntries(data));
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  }
  try {
    const response = await fetch(FORM_URL, { method: 'POST', body: data });
    const result = await response.json();
    return result.ok === true;
  } catch (err) {
    return false;
  }
}

// Dialog markup, created once per page
function buildDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'apply-dialog';
  dialog.setAttribute('aria-labelledby', 'apply-title');
  dialog.innerHTML =
    '<button type="button" class="apply-dialog__close" aria-label="Close">&times;</button>' +
    '<aside class="apply-side">' +
      '<span class="label label--left js-ctx-tag"></span>' +
      '<h2 class="apply-side__title" id="apply-title"></h2>' +
      '<p class="apply-side__text js-ctx-text"></p>' +
      '<p class="apply-side__numbers js-ctx-numbers" hidden><b>Your numbers</b><span></span></p>' +
      '<ul class="apply-side__trust">' +
        '<li>' + icon('shield') + 'Licensed in California · NMLS #2851276</li>' +
        '<li>' + icon('doc') + 'No documents needed to start</li>' +
        '<li>' + icon('chat') + 'English · Русский · Українська</li>' +
      '</ul>' +
      MARK_SVG +
    '</aside>' +
    '<form class="apply-form" novalidate></form>';
  document.body.appendChild(dialog);
  return dialog;
}

const dialog = buildDialog();
const setDialogContext = initApplyForm(dialog.querySelector('form'));

function openApply(key, numbers, amount1, amount2) {
  const ctx = CONTEXTS[key] || CONTEXTS.general;
  dialog.querySelector('.js-ctx-tag').textContent = ctx.tag;
  dialog.querySelector('#apply-title').textContent = ctx.title;
  dialog.querySelector('.js-ctx-text').textContent = ctx.text;
  const box = dialog.querySelector('.js-ctx-numbers');
  box.hidden = !numbers;
  box.querySelector('span').textContent = numbers || '';
  setDialogContext(key, amount1, amount2);
  dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
}

dialog.querySelector('.apply-dialog__close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); }); // click on the backdrop
dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; });

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-apply]');
  if (!btn) return;
  e.preventDefault();
  if (btn.closest('#calculators')) track('calc_apply', { calculator: btn.dataset.apply, page: pageName() });
  openApply(btn.dataset.apply, btn.dataset.numbers, btn.dataset.amount1, btn.dataset.amount2);
});

// Inline form (contact page): same form, no dialog
document.querySelectorAll('.apply-form[data-inline]').forEach(form => {
  initApplyForm(form)(form.dataset.inline);
});

/* ---------- 6. Programs page: scroll spy ---------- */
const subnav = document.querySelector('.subnav__inner');
if (subnav) {
  const links = subnav.querySelectorAll('a');
  // A section counts as current when it crosses the middle of the screen
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => {
        const on = link.hash === '#' + entry.target.id;
        link.classList.toggle('is-current', on);
        if (on) subnav.scrollTo({ left: link.offsetLeft - 24, behavior: 'smooth' });
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('.program').forEach(section => spy.observe(section));
}

/* ---------- 7. Reveal on scroll ---------- */
const revealer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-in');
      revealer.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });

document.querySelectorAll('[data-reveal]').forEach(el => revealer.observe(el));

/* ---------- 8. Floating Apply button ---------- */
// Shown once the first screen is scrolled past, hidden while a form is on screen
const floatBtn = document.querySelector('.float-apply');
const firstScreen = document.querySelector('.hero, .page-hero');
if (floatBtn && firstScreen) {
  let pastHero = false;
  let formInView = false;
  const update = () => floatBtn.classList.toggle('is-visible', pastHero && !formInView);

  new IntersectionObserver(([entry]) => { pastHero = !entry.isIntersecting; update(); }).observe(firstScreen);

  const inlineForm = document.querySelector('.apply-form[data-inline]');
  if (inlineForm) {
    new IntersectionObserver(([entry]) => { formInView = entry.isIntersecting; update(); }, { threshold: 0.15 }).observe(inlineForm);
  }
}

/* ---------- 9. Page transitions ---------- */
// The effect of Barba.js, but with normal page loads: a curtain covers the screen with the logo
// and a random hero phrase, the next page opens under it and the curtain lifts.
// Links stay plain links, so nothing on the site has to be re-initialised after a page change.
const PHRASES = [
  ['The bank said no.', 'That\'s where we start.'],
  ['Think Wize.', 'Get Funded.'],
  ['Your home\'s equity.', 'Your next move.'],
  ['Not a typical file?', 'We speak your numbers.']
];

const curtain = document.createElement('div');
curtain.className = 'curtain';
curtain.setAttribute('aria-hidden', 'true');
curtain.innerHTML =
  '<div class="curtain__inner">' + MARK_SVG +
    '<p class="curtain__phrase"><span class="slide__line"><span></span></span><span class="slide__line"><span></span></span></p>' +
    '<i class="curtain__bar"></i>' +
  '</div>';
document.body.appendChild(curtain);

function setPhrase(index) {
  const lines = curtain.querySelectorAll('.slide__line > span');
  lines[0].textContent = PHRASES[index][0];
  lines[1].textContent = PHRASES[index][1];
}

// Put the curtain into a state at once, without animation
function setCurtain(classes) {
  curtain.className = 'curtain no-anim ' + classes;
  void curtain.offsetWidth; // reflow, so the next change animates again
  curtain.classList.remove('no-anim');
}

// index.html and the folder itself are the same page
function isSamePage(url) {
  const clean = path => path.replace(/index\.html$/, '');
  return clean(url.pathname) === clean(location.pathname);
}

// Arriving from another page: start covered with the same phrase, then lift the curtain
let savedPhrase = null;
try {
  savedPhrase = sessionStorage.getItem('wize-phrase');
  sessionStorage.removeItem('wize-phrase');
} catch (err) { /* storage blocked: no transition */ }

if (savedPhrase !== null) {
  setPhrase(Number(savedPhrase) || 0);
  setCurtain('is-covering is-shown');
  document.documentElement.classList.remove('is-entering');
  setTimeout(() => curtain.classList.add('is-lifting'), 100);
  setTimeout(() => setCurtain(''), 600);
}

// Leaving: cover the screen, show the phrase, then open the next page
document.addEventListener('click', e => {
  const link = e.target.closest('a[href]');
  if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (link.target === '_blank' || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  // Other sites, tel:, mailto: and anchors on this page work as usual
  if (url.origin !== location.origin || isSamePage(url)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  e.preventDefault();
  const index = Math.floor(Math.random() * PHRASES.length);
  setPhrase(index);
  try { sessionStorage.setItem('wize-phrase', index); } catch (err) { /* the next page just opens without the curtain */ }
  setCurtain('');
  curtain.classList.add('is-covering');
  setTimeout(() => curtain.classList.add('is-shown'), 100);
  setTimeout(() => { location.href = url.href; }, 450);
});

// Back button: the browser can restore this page from memory with the curtain still down
window.addEventListener('pageshow', e => {
  if (!e.persisted) return;
  setCurtain('');
  try { sessionStorage.removeItem('wize-phrase'); } catch (err) { /* nothing to clean */ }
});

/* ---------- 10. 404 page: the eye follows the cursor ---------- */
const iris = document.querySelector('.js-iris');
if (iris) {
  const eyeMark = iris.closest('svg');
  window.addEventListener('pointermove', e => {
    const box = eyeMark.getBoundingClientRect();
    // Center of the eye in the mark: 60, 66.7 of the 120 x 124 viewBox
    const cx = box.left + box.width * 60 / 120;
    const cy = box.top + box.height * 66.7 / 124;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const reach = Math.min(1, Math.hypot(e.clientX - cx, e.clientY - cy) / 300); // closer cursor, smaller move
    // The almond is wide and low: the iris moves up to 5 units sideways and 2.5 up or down
    iris.style.transform = 'translate(' + (Math.cos(angle) * 5 * reach).toFixed(2) + 'px, ' + (Math.sin(angle) * 2.5 * reach).toFixed(2) + 'px)';
    eyeMark.classList.remove('is-idle');
  });
}
