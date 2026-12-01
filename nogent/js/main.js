// Nogent-sur-Seine apartments demo: small vanilla JS, no libraries.

// Hosts from the poster: Hermann answers in French/English, Natalia in Russian/English
const HOSTS = {
  fr: '33674589693', // Hermann
  en: '33674589693', // Hermann
  ru: '33775726414'  // Natalia
};

// ---------- Language switch (FR / EN / RU) ----------
const langButtons = document.querySelectorAll('[data-lang]');

function setLang(lang) {
  document.documentElement.lang = lang;
  langButtons.forEach(b => b.classList.toggle('is-active', b.dataset.lang === lang));

  // <option> elements cannot hold spans: switch their text from data attributes
  document.querySelectorAll('option[data-fr]').forEach(opt => {
    opt.textContent = opt.dataset[lang];
  });

  updateNights();
  localStorage.setItem('lang', lang);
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

// ---------- Gallery lightbox ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');

document.querySelectorAll('#gallery img, .collage img').forEach(img => {
  img.style.cursor = 'zoom-in';
  img.addEventListener('click', () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
  });
});
lightbox.addEventListener('click', () => { lightbox.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') lightbox.hidden = true; });

// ---------- Availability form ----------
const form = document.getElementById('booking');
const nightsBox = document.getElementById('nights');
const today = new Date().toISOString().split('T')[0];
form.checkin.min = today;
form.checkout.min = today;

const NIGHT_WORDS = { fr: 'nuit(s)', en: 'night(s)', ru: 'ноч.' };

// Show the number of nights once both dates are set
function updateNights() {
  const a = new Date(form.checkin.value);
  const b = new Date(form.checkout.value);
  const nights = Math.round((b - a) / 86400000);
  const lang = document.documentElement.lang;

  if (nights > 0) {
    nightsBox.innerHTML = `<b>${nights}</b> ${NIGHT_WORDS[lang]}`;
    nightsBox.hidden = false;
  } else {
    nightsBox.hidden = true;
  }
}

form.checkin.addEventListener('change', () => {
  form.checkout.min = form.checkin.value; // no check-out before check-in
  updateNights();
});
form.checkout.addEventListener('change', updateNights);

// "Availability" links on apartment cards preselect the apartment
document.querySelectorAll('[data-unit]').forEach(link => {
  link.addEventListener('click', () => { form.unit.value = link.dataset.unit; });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const lang = document.documentElement.lang;
  const locale = { fr: 'fr-FR', en: 'en-GB', ru: 'ru-RU' }[lang];
  const date = v => new Date(v).toLocaleDateString(locale);
  const unit = form.unit.selectedOptions[0].textContent;
  const guests = form.guests.value;

  const texts = {
    fr: `Bonjour ! Le logement est-il disponible du ${date(form.checkin.value)} au ${date(form.checkout.value)} ? ${unit}, ${guests} voyageur(s).`,
    en: `Hello! Is the apartment available from ${date(form.checkin.value)} to ${date(form.checkout.value)}? ${unit}, ${guests} guest(s).`,
    ru: `Здравствуйте! Свободно ли жильё с ${date(form.checkin.value)} по ${date(form.checkout.value)}? ${unit}, гостей: ${guests}.`
  };

  window.open(`https://wa.me/${HOSTS[lang]}?text=${encodeURIComponent(texts[lang])}`, '_blank');
});

langButtons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(localStorage.getItem('lang') || 'fr');
