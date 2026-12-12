/* ==========================================================
   Protection Ukrainians redesign demo: donate widget, modal,
   progress bars, reveal on scroll, mobile menu.
   Plain JS, no libraries.
   ========================================================== */

// ---------- Donate state ----------
const state = {
  amount: 500,
  monthly: false,
  purpose: 'Туди, де найпотрібніше'
};

const payBtn = document.getElementById('payBtn');
const freqHint = document.getElementById('freqHint');
const customInput = document.getElementById('customAmount');
const purposeSelect = document.getElementById('purpose');
const modal = document.getElementById('donateModal');
const toastBox = document.getElementById('toast');

// Format 1000 -> "1 000"
function money(n) {
  return Number(n).toLocaleString('uk-UA').replace(/ /g, ' ');
}

// Update the pay button and the hint under it
function renderDonate() {
  const sum = state.amount ? money(state.amount) + ' ₴' : '';
  payBtn.textContent = state.monthly
    ? `Допомагати ${sum} щомісяця`
    : `Допомогти ${sum}`;
  freqHint.textContent = state.monthly
    ? 'Списання раз на місяць, скасувати можна будь-коли'
    : '';
}

// Frequency toggle (once / monthly)
document.querySelectorAll('[data-freq]').forEach(btn => {
  btn.addEventListener('click', () => {
    state.monthly = btn.dataset.freq === 'monthly';
    document.querySelectorAll('[data-freq]').forEach(b => b.classList.toggle('is-on', b === btn));
    renderDonate();
  });
});

// Preset amounts and "other amount"
function selectAmount(value) {
  document.querySelectorAll('[data-amount]').forEach(b => {
    b.classList.toggle('is-on', b.dataset.amount === String(value));
  });
  if (value === 'custom') {
    customInput.hidden = false;
    customInput.focus();
    state.amount = Number(customInput.value) || 0;
  } else {
    customInput.hidden = true;
    state.amount = Number(value);
  }
  renderDonate();
}

document.querySelectorAll('[data-amount]').forEach(btn => {
  btn.addEventListener('click', () => selectAmount(btn.dataset.amount));
});

customInput.addEventListener('input', () => {
  state.amount = Number(customInput.value) || 0;
  renderDonate();
});

purposeSelect.addEventListener('change', () => {
  state.purpose = purposeSelect.value;
});

// ---------- Modal ----------
function setTab(name) {
  modal.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('is-on', b.dataset.tab === name));
  modal.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('is-on', p.dataset.pane === name));
}

function openModal(tab) {
  if (!state.amount) {
    showToast('Вкажіть суму');
    customInput.focus();
    return;
  }
  const freq = state.monthly ? ' щомісяця' : ' разово';
  document.getElementById('modalTitle').textContent = `Допомога ${money(state.amount)} ₴${freq}`;
  document.getElementById('modalPurpose').textContent = state.purpose;
  setTab(tab || 'card');
  modal.showModal();
}

// Submit of the widget opens the payment modal
document.getElementById('donate').addEventListener('submit', e => {
  e.preventDefault();
  openModal();
});

// Any "Допомогти" button on the page
document.querySelectorAll('[data-open-donate]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    // A direction or campaign card passes its own purpose
    if (el.dataset.purpose) {
      state.purpose = el.dataset.purpose;
      const option = [...purposeSelect.options].find(o => o.value === el.dataset.purpose);
      if (option) purposeSelect.value = option.value;
    }
    // The monthly band sets 200 UAH per month
    if (el.dataset.monthly) {
      state.monthly = true;
      document.querySelectorAll('[data-freq]').forEach(b => b.classList.toggle('is-on', b.dataset.freq === 'monthly'));
      selectAmount(el.dataset.monthly);
    }
    openModal(el.dataset.tab);
  });
});

modal.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
modal.querySelector('[data-close]').addEventListener('click', () => modal.close());
// Click on the dark backdrop closes the modal
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

// Payment buttons are disabled in the demo
document.querySelectorAll('[data-demo-pay]').forEach(b => {
  b.addEventListener('click', () => showToast('Демо: тут відкриється оплата WayForPay або LiqPay'));
});

// Copy IBAN to clipboard
document.querySelectorAll('[data-copy]').forEach(b => {
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      showToast('Скопійовано (у демо це заглушка)');
    } catch {
      showToast('Не вдалося скопіювати');
    }
  });
});

// ---------- Toast ----------
let toastTimer;
function showToast(text) {
  toastBox.textContent = text;
  toastBox.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('is-on'), 2600);
}

document.querySelectorAll('[data-toast]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showToast(el.dataset.toast);
  });
});

// ---------- Reveal on scroll + progress bars ----------
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    entry.target.querySelectorAll('[data-progress]').forEach(bar => {
      bar.style.width = bar.dataset.progress + '%';
    });
    observer.unobserve(entry.target);
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// ---------- Mobile menu ----------
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('is-open')));

renderDonate();
