// Provozka redesign demo: small vanilla JS, no libraries.

// Company WhatsApp number (from the contacts on the current site)
const WHATSAPP = '79898411357';

function openWhatsApp(text) {
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank');
}

// ---------- Mobile menu ----------
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

burger.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => nav.classList.remove('is-open'));
});

// ---------- Quick estimate (hero) ----------
const quick = document.getElementById('quick');
const qtyLabel = document.getElementById('qty-label');

// The number field means people for a trip, places for the rest
quick.querySelectorAll('[name="what"]').forEach(radio => {
  radio.addEventListener('change', () => {
    qtyLabel.textContent = quick.elements.what.value === 'Пассажирская поездка' ? 'Пассажиров' : 'Мест / коробок';
  });
});

document.getElementById('swap').addEventListener('click', () => {
  const f = quick.elements;
  [f.from.value, f.to.value] = [f.to.value, f.from.value];
});

quick.date.min = new Date().toISOString().split('T')[0];

quick.addEventListener('submit', e => {
  e.preventDefault();
  const f = quick.elements;
  const date = f.date.value ? new Date(f.date.value).toLocaleDateString('ru-RU') : 'гибко';
  openWhatsApp(
    `Здравствуйте! Хочу рассчитать перевозку.\n` +
    `Что: ${f.what.value}\n` +
    `Маршрут: ${f.from.value} → ${f.to.value}\n` +
    `Дата: ${date}\n` +
    `${qtyLabel.textContent}: ${f.qty.value}`
  );
});

// ---------- Full calc form ----------
const form = document.getElementById('form');

// Service tiles preselect the type of transport in the form
document.querySelectorAll('[data-what]').forEach(link => {
  link.addEventListener('click', () => {
    form.elements.what.value = link.dataset.what;
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const f = form.elements;
  openWhatsApp(
    `Здравствуйте! Меня зовут ${f.name.value}.\n` +
    `Нужно перевезти: ${f.what.value}\n` +
    `Откуда: ${f.from.value}\n` +
    `Куда: ${f.to.value}\n` +
    (f.details.value ? `Подробности: ${f.details.value}` : '')
  );
});
