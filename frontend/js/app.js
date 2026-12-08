// SafariAI Frontend App
const API_BASE = 'http://localhost:5000';

const safaris = [
  { id: 1, name: 'Serengeti Great Migration', region: 'Northern', days: 5, price: 1850, emoji: '🦒', desc: 'Witness the world-famous wildebeest migration across the endless Serengeti plains.' },
  { id: 2, name: 'Ngorongoro Crater Safari', region: 'Northern', days: 3, price: 950, emoji: '🦏', desc: 'Descend into the world’s largest intact volcanic caldera teeming with wildlife.' },
  { id: 3, name: 'Mount Kilimanjaro Trek', region: 'Northern', days: 7, price: 2400, emoji: '⛰️', desc: 'Conquer Africa’s highest peak via the scenic Machame route.' },
  { id: 4, name: 'Zanzibar Beach & Spice Tour', region: 'Coastal', days: 4, price: 1100, emoji: '🏝️', desc: 'White-sand beaches, spice farms and Stone Town history.' },
  { id: 5, name: 'Tarangire Elephant Safari', region: 'Northern', days: 2, price: 620, emoji: '🐘', desc: 'Massive elephant herds and ancient baobab trees in Tarangire.' },
  { id: 6, name: 'Lake Manyara Flamingos', region: 'Northern', days: 2, price: 480, emoji: '🦩', desc: 'Tree-climbing lions and pink flamingo flocks on the lake shore.' },
  { id: 7, name: 'Selous (Nyerere) Boat Safari', region: 'Southern', days: 4, price: 1350, emoji: '🦛', desc: 'Boat safaris and walking tours in Africa’s largest protected area.' },
  { id: 8, name: 'Ruaha Wilderness Expedition', region: 'Southern', days: 5, price: 1600, emoji: '🦁', desc: 'Remote, untouched wilderness with huge lion prides.' }
];

// Navigation
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-link');
function showView(name) {
  views.forEach(v => v.classList.toggle('active', v.id === name));
  navLinks.forEach(l => l.classList.toggle('active', l.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
navLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); showView(l.dataset.view); }));
document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showView(b.dataset.goto)));
document.getElementById('menuBtn').addEventListener('click', () => document.querySelector('.nav').classList.toggle('open'));

// Render safaris
const safariList = document.getElementById('safariList');
const safariSelect = document.getElementById('safariSelect');
function renderSafaris(filter = 'all', query = '') {
  const q = query.toLowerCase();
  const filtered = safaris.filter(s =>
    (filter === 'all' || s.region === filter) &&
    (s.name.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q))
  );
  safariList.innerHTML = filtered.map(s => `
    <div class="safari-card">
      <div class="safari-img">${s.emoji}</div>
      <div class="safari-body">
        <h3>${s.name}</h3>
        <div class="safari-meta"><span>📍 ${s.region}</span><span>🗓️ ${s.days} days</span></div>
        <p>${s.desc}</p>
        <div class="safari-price">$${s.price} / person</div>
        <div class="safari-actions">
          <button class="btn btn-outline" onclick="showView('book'); document.querySelector('[name=safari]').value='${s.id}'">Book</button>
          <button class="btn btn-primary" onclick="showView('book'); document.querySelector('[name=safari]').value='${s.id}'">Details</button>
        </div>
      </div>
    </div>
  `).join('') || '<p style="color:var(--muted)">No safaris found.</p>';

  safariSelect.innerHTML = safaris.map(s => `<option value="${s.id}">${s.name} — $${s.price}</option>`).join('');
}
renderSafaris();
document.getElementById('search').addEventListener('input', e => renderSafaris(document.getElementById('filter').value, e.target.value));
document.getElementById('filter').addEventListener('change', e => renderSafaris(e.target.value, document.getElementById('search').value));

// Booking form
const form = document.getElementById('bookingForm');
const statusEl = document.getElementById('bookingStatus');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const safari = safaris.find(s => s.id == data.safari);
  statusEl.className = 'status info';
  statusEl.textContent = 'Processing booking...';

  const booking = {
    name: data.name,
    phone: data.phone,
    safariId: data.safari,
    safariName: safari ? safari.name : '',
    startDate: data.startDate,
    participants: data.participants,
    notes: data.notes,
    createdAt: new Date().toISOString()
  };

  // Save locally (offline support)
  const queue = JSON.parse(localStorage.getItem('bookingQueue') || '[]');
  queue.push(booking);
  localStorage.setItem('bookingQueue', JSON.stringify(queue));

  // Try to send SMS via backend if online
  if (navigator.onLine) {
    try {
      const res = await fetch(`${API_BASE}/api/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
      const json = await res.json();
      if (res.ok) {
        statusEl.className = 'status success';
        statusEl.textContent = `✅ Booking confirmed! SMS sent to ${data.phone}.`;
        form.reset();
        localStorage.setItem('bookingQueue', JSON.stringify(queue.filter(b => b !== booking)));
      } else {
        statusEl.className = 'status error';
        statusEl.textContent = `⚠️ Booking saved offline. SMS will be sent when online. (${json.error || 'server error'})`;
      }
    } catch (err) {
      statusEl.className = 'status error';
      statusEl.textContent = '⚠️ Saved offline. Will sync & SMS when online.';
    }
  } else {
    statusEl.className = 'status info';
    statusEl.textContent = '📴 Offline: booking saved. SMS will be sent when connection returns.';
  }
});

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch(err => console.warn('SW registration failed', err));
}

// Sync queued bookings when back online
window.addEventListener('online', async () => {
  const queue = JSON.parse(localStorage.getItem('bookingQueue') || '[]');
  if (!queue.length) return;
  for (const b of queue) {
    try {
      await fetch(`${API_BASE}/api/book`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    } catch (e) { /* keep queued */ }
  }
  localStorage.setItem('bookingQueue', '[]');
});