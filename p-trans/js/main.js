// P-trans redesign demo: small vanilla JS, no libraries.

// WhatsApp number of the company (international format, digits only)
const WHATSAPP = '48510521176';

// Prices from Warsaw, taken from the current site
const PRICES = {
  'Берлін': 130, 'Дортмунд': 150, 'Амстердам': 150, 'Брюссель': 150,
  'Париж': 200, 'Нант': 250, 'Ліон': 250, 'Тулуза': 270,
  'Барселона': 270, 'Сарагоса': 270, 'Мадрид': 300, 'Севілья': 280,
  'Малага': 300, 'Лісабон': 300, 'Порту': 300
};

// ---------- Mobile menu ----------
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

burger.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
});

// Close the menu after a click on a link
nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => nav.classList.remove('is-open'));
});

// ---------- Route tabs ----------
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.line');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => {
      t.classList.toggle('is-active', t === tab);
      t.setAttribute('aria-selected', t === tab);
    });
    panels.forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.route; });
  });
});

// Click on a city in the price list: prefill the booking form
document.querySelectorAll('.line li:not(.line__start)').forEach(item => {
  item.style.cursor = 'pointer';
  item.addEventListener('click', () => {
    form.from.value = 'Варшава';
    form.to.value = item.querySelector('span').textContent;
    showPrice();
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
});

// ---------- Booking form ----------
const form = document.getElementById('booking');
const priceBox = document.getElementById('price');
const datalist = document.getElementById('cities');

// Fill city suggestions from the price list
Object.keys(PRICES).forEach(city => {
  const option = document.createElement('option');
  option.value = city;
  datalist.appendChild(option);
});

// No booking in the past
form.date.min = new Date().toISOString().split('T')[0];

// Show the price when the route is from Warsaw to a known city
function showPrice() {
  const from = form.from.value.trim().toLowerCase();
  const to = form.to.value.trim();
  const price = PRICES[to];

  if (price && (from === '' || from === 'варшава')) {
    priceBox.innerHTML = `Варшава → ${to}: <b>${price} €</b> з особи`;
    priceBox.hidden = false;
  } else {
    priceBox.hidden = true;
  }
}

form.from.addEventListener('input', showPrice);
form.to.addEventListener('input', showPrice);

// Swap "from" and "to"
document.getElementById('swap').addEventListener('click', () => {
  [form.from.value, form.to.value] = [form.to.value, form.from.value];
  showPrice();
});

// "Order" links on service cards preselect the service
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    form.service.value = link.dataset.service;
  });
});

// Open WhatsApp with a ready message
function openWhatsApp(text) {
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank');
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const date = new Date(form.date.value).toLocaleDateString('uk-UA');
  openWhatsApp(
    `Добрий день! Хочу забронювати.\n` +
    `Послуга: ${form.service.value}\n` +
    `Маршрут: ${form.from.value} → ${form.to.value}\n` +
    `Дата: ${date}\n` +
    `Пасажирів: ${form.people.value}`
  );
});

// ---------- Callback form ----------
const callback = document.getElementById('callback');

callback.addEventListener('submit', e => {
  e.preventDefault();
  // elements.name: plain callback.name would return the form's own name attribute
  const { name, phone } = callback.elements;
  openWhatsApp(`Передзвоніть мені, будь ласка.\nІм'я: ${name.value}\nТелефон: ${phone.value}`);
  document.getElementById('callback-ok').hidden = false;
  callback.reset();
});
