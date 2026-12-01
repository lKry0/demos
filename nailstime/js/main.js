// Nailstime demo: small vanilla JS, no libraries.

// Put the client's WhatsApp number here (digits only, e.g. '33612345678').
// While it is empty, the booking form shows a demo notice instead.
const WHATSAPP = '';

// ---------- Language switch (RO / RU) ----------
const langButtons = document.querySelectorAll('[data-lang]');

function setLang(lang) {
  document.documentElement.lang = lang;
  langButtons.forEach(b => b.classList.toggle('is-active', b.dataset.lang === lang));

  // <option> elements cannot hold spans: switch their text from data attributes
  document.querySelectorAll('option[data-ro]').forEach(opt => {
    opt.textContent = opt.dataset[lang];
  });

  localStorage.setItem('lang', lang);
}

langButtons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(localStorage.getItem('lang') || 'ro');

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

// ---------- Gallery lightbox ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');

document.querySelectorAll('#gallery img').forEach(img => {
  img.addEventListener('click', () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
  });
});
lightbox.addEventListener('click', () => { lightbox.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') lightbox.hidden = true; });

// ---------- Booking form ----------
const form = document.getElementById('form');
form.date.min = new Date().toISOString().split('T')[0];

// "Book" links on service cards preselect the service
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => { form.service.value = link.dataset.service; });
});

form.addEventListener('submit', e => {
  e.preventDefault();

  if (!WHATSAPP) {
    document.getElementById('notice').hidden = false;
    return;
  }

  const f = form.elements;
  const ro = document.documentElement.lang === 'ro';
  const service = f.service.selectedOptions[0].textContent;
  const time = f.time.selectedOptions[0].textContent;
  const date = new Date(f.date.value).toLocaleDateString(ro ? 'ro-RO' : 'ru-RU');

  const text = ro
    ? `Bună ziua! Mă numesc ${f.name.value}. Aș dori o programare: ${service}, ${date}, ${time}.`
    : `Здравствуйте! Меня зовут ${f.name.value}. Хочу записаться: ${service}, ${date}, ${time}.`;

  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank');
});
