// École Antochka redesign demo: small vanilla JS, no libraries.

const EMAIL = 'russophone@mac.com';
// Start of the main Christmas show (Paris time, UTC+1 in December)
const SHOW_DATE = new Date('2026-12-13T11:00:00+01:00');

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

// ---------- Countdown to the show ----------
const countdown = document.getElementById('countdown');
const daysLeft = Math.ceil((SHOW_DATE - new Date()) / 86400000);

if (daysLeft > 0) {
  countdown.textContent = daysLeft;
} else {
  // Show is over: hide the badge
  countdown.parentElement.hidden = true;
}

// ---------- Open the visitor's e-mail app with a ready message ----------
function openMail(subject, body) {
  window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Ticket booking buttons
document.querySelectorAll('.js-book').forEach(button => {
  button.addEventListener('click', e => {
    e.preventDefault();
    const eventName = button.dataset.event;
    openMail(
      `Réservation : ${eventName}`,
      `Bonjour,\n\nJe souhaite réserver des billets pour : ${eventName}.\n` +
      `Séance : \nNombre d'adultes : \nNombre d'enfants : \nÉlève de l'École Antochka : oui / non\n\nMerci !`
    );
  });
});

// ---------- Pre-registration form ----------
const form = document.getElementById('form');
const ageField = document.getElementById('age-field');

// Hide the "child age" field for adults
form.querySelectorAll('[name="who"]').forEach(radio => {
  radio.addEventListener('change', () => {
    ageField.hidden = form.elements.who.value === 'Adulte';
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const f = form.elements;
  const isChild = f.who.value === 'Enfant';

  openMail(
    `Cours d'essai gratuit (${f.who.value})`,
    `Bonjour,\n\nJe souhaite réserver un cours d'essai gratuit.\n\n` +
    `Nom : ${f.fullname.value}\n` +
    (isChild ? `Âge de l'enfant : ${f.age.value}\n` : '') +
    `Téléphone : ${f.phone.value}\n` +
    `Russe à la maison : ${f.level.value}\n\nMerci !`
  );
});
