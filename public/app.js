const app = document.getElementById('app');

// ---------- festive effects ----------
function startSnow() {
  const container = document.createElement('div');
  container.className = 'snow-container';
  const snowChars = ['❄', '❅', '❆', '✦'];
  const heartChars = ['❤', '💗', '💕', '💖'];
  const heartColors = ['#ff4757', '#ffffff', '#ff8fa3'];
  const count = 48;
  for (let i = 0; i < count; i++) {
    const flake = document.createElement('span');
    flake.className = 'snowflake';
    const isHeart = Math.random() < 0.35;
    if (isHeart) {
      flake.textContent = heartChars[Math.floor(Math.random() * heartChars.length)];
      flake.style.color = heartColors[Math.floor(Math.random() * heartColors.length)];
      flake.style.textShadow = 'none';
    } else {
      flake.textContent = snowChars[Math.floor(Math.random() * snowChars.length)];
    }
    const size = 0.6 + Math.random() * 1.2;
    const duration = 9 + Math.random() * 12;
    const delay = Math.random() * duration;
    flake.style.left = `${Math.random() * 100}vw`;
    flake.style.fontSize = `${size}rem`;
    flake.style.opacity = `${0.3 + Math.random() * 0.6}`;
    flake.style.setProperty('--drift', `${(Math.random() - 0.5) * 120}px`);
    flake.style.animationDuration = `${duration}s`;
    flake.style.animationDelay = `-${delay}s`;
    container.appendChild(flake);
  }
  document.body.appendChild(container);
}

let countdownIntervalId = null;
function startNewYearCountdown(elementId, year) {
  clearInterval(countdownIntervalId);
  const target = new Date(year + 1, 0, 1, 0, 0, 0).getTime();
  const tick = () => {
    const el = document.getElementById(elementId);
    if (!el) {
      clearInterval(countdownIntervalId);
      return;
    }
    const diff = target - Date.now();
    if (diff <= 0) {
      el.textContent = `🎊 Happy New Year ${year + 1}! 🎊`;
      clearInterval(countdownIntervalId);
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    el.textContent = `🎆 ${d}d ${h}h ${m}m ${s}s until New Year ${year + 1}`;
  };
  tick();
  countdownIntervalId = setInterval(tick, 1000);
}

function scheduleAmbientFirework(container) {
  const delay = 3500 + Math.random() * 4500;
  setTimeout(() => {
    const x = 8 + Math.random() * 84;
    const y = 6 + Math.random() * 32;
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `position:fixed; left:${x}vw; top:${y}vh; z-index:1; pointer-events:none;`;
    container.appendChild(wrapper);
    spawnFireworks(wrapper);
    setTimeout(() => wrapper.remove(), 1000);
    scheduleAmbientFirework(container);
  }, delay);
}

function startAmbientFireworks() {
  const container = document.createElement('div');
  container.className = 'ambient-fireworks-root';
  document.body.appendChild(container);
  scheduleAmbientFirework(container);
}

function garlandHtml(count = 14) {
  let out = '<div class="garland">';
  for (let i = 0; i < count; i++) {
    out += `<span class="bulb" style="animation-delay:${(i % 5) * 0.2}s"></span>`;
  }
  out += '</div>';
  return out;
}

function spawnFireworks(parentEl) {
  const burst = document.createElement('div');
  burst.className = 'firework-burst';
  const sparks = ['✨', '🎉', '🎇', '⭐'];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement('span');
    spark.className = 'spark';
    spark.textContent = sparks[Math.floor(Math.random() * sparks.length)];
    const angle = (360 / count) * i + Math.random() * 20;
    const dist = 60 + Math.random() * 40;
    spark.style.setProperty('--angle', `${angle}deg`);
    spark.style.setProperty('--dist', `${dist}px`);
    burst.appendChild(spark);
  }
  parentEl.appendChild(burst);
  setTimeout(() => burst.remove(), 950);
}

startSnow();
startAmbientFireworks();

// ---------- storage helpers ----------
function storageKey(roomId) {
  return `nyac_room_${roomId}`;
}
function getStored(roomId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(roomId)));
  } catch {
    return null;
  }
}
function setStored(roomId, value) {
  localStorage.setItem(storageKey(roomId), JSON.stringify(value));
}
function clearStored(roomId) {
  localStorage.removeItem(storageKey(roomId));
}

// ---------- api helper ----------
async function api(method, url, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-Device-Token'] = token;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong.');
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------- routing ----------
function currentRoomIdFromHash() {
  const match = location.hash.match(/^#\/r\/([a-z0-9]+)/i);
  return match ? match[1] : null;
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', render);

function render() {
  const roomId = currentRoomIdFromHash();
  if (!roomId) {
    renderHome();
  } else {
    renderRoom(roomId);
  }
}

// ---------- home ----------
function renderHome(errorMessage) {
  const defaultYear = new Date().getFullYear();
  app.innerHTML = `
    <div class="wrap">
      ${garlandHtml()}
      <h1>🎆 Advent Calendar for Two 🎆</h1>
      <p class="subtitle">Write small wishes for your partner. They get unlocked one day at a time.</p>
      <div class="countdown-pill" id="countdown"></div>
      <div class="card-panel">
        <form id="create-form">
          <label for="create-name">Your name</label>
          <input id="create-name" type="text" maxlength="40" placeholder="e.g. Sarnai" required />
          <label for="create-year">Year</label>
          <input id="create-year" type="number" value="${defaultYear}" />
          <button class="btn block" type="submit">Create our calendar</button>
        </form>
        ${errorMessage ? `<div class="error-box">${escapeHtml(errorMessage)}</div>` : ''}
        <div class="divider">or</div>
        <form id="join-form">
          <label for="join-code">Have an invite link or code?</label>
          <input id="join-code" type="text" placeholder="Paste invite link or code" required />
          <button class="btn secondary block" type="submit">Continue</button>
        </form>
      </div>
      <p class="center-note">31 days, 31 little surprises. 🎆</p>
    </div>
  `;
  startNewYearCountdown('countdown', defaultYear);

  document.getElementById('create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('create-name').value.trim();
    const year = Number(document.getElementById('create-year').value) || defaultYear;
    try {
      const res = await api('POST', '/api/rooms', { body: { name, year } });
      setStored(res.roomId, { deviceToken: res.deviceToken, role: res.role });
      location.hash = `#/r/${res.roomId}`;
    } catch (err) {
      renderHome(err.message);
    }
  });

  document.getElementById('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = document.getElementById('join-code').value.trim();
    const match = raw.match(/([a-z0-9]{6,})\s*$/i);
    const code = match ? match[1] : raw;
    if (code) location.hash = `#/r/${code}`;
  });
}

// ---------- room ----------
async function renderRoom(roomId) {
  app.innerHTML = `<div class="wrap"><p class="center-note">Loading your calendar…</p></div>`;

  let info;
  try {
    info = await api('GET', `/api/rooms/${roomId}/info`);
  } catch (err) {
    renderRoomError(err.message);
    return;
  }

  const stored = getStored(roomId);
  if (stored && stored.deviceToken) {
    try {
      const state = await api('GET', `/api/rooms/${roomId}`, { token: stored.deviceToken });
      renderCalendar(roomId, state, stored.deviceToken);
      return;
    } catch (err) {
      if (err.status === 401) {
        clearStored(roomId);
      } else {
        renderRoomError(err.message);
        return;
      }
    }
  }

  renderJoin(roomId, info);
}

function renderRoomError(message) {
  app.innerHTML = `
    <div class="wrap">
      <h1>💞 Advent Calendar for Two</h1>
      <div class="card-panel">
        <div class="error-box">${escapeHtml(message)}</div>
        <button class="btn secondary block" id="go-home">Back home</button>
      </div>
    </div>
  `;
  document.getElementById('go-home').addEventListener('click', () => {
    location.hash = '';
  });
}

function renderJoin(roomId, info, errorMessage) {
  if (info.isFull) {
    app.innerHTML = `
      <div class="wrap">
        <h1>💞 Advent Calendar for Two</h1>
        <div class="card-panel">
          <p>This calendar for ${info.year} already belongs to two people.</p>
          <button class="btn secondary block" id="go-home">Create my own calendar</button>
        </div>
      </div>
    `;
    document.getElementById('go-home').addEventListener('click', () => {
      location.hash = '';
    });
    return;
  }

  app.innerHTML = `
    <div class="wrap">
      ${garlandHtml()}
      <h1>💞 Advent Calendar for Two</h1>
      <p class="subtitle">Join ${escapeHtml(info.aName)}'s ${info.year} calendar</p>
      <div class="card-panel">
        <form id="join-form-2">
          <label for="join-name">Your name</label>
          <input id="join-name" type="text" maxlength="40" placeholder="e.g. Bataa" required />
          <button class="btn block" type="submit">Join calendar</button>
        </form>
        ${errorMessage ? `<div class="error-box">${escapeHtml(errorMessage)}</div>` : ''}
      </div>
    </div>
  `;

  document.getElementById('join-form-2').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('join-name').value.trim();
    try {
      const res = await api('POST', `/api/rooms/${roomId}/join`, { body: { name } });
      setStored(roomId, { deviceToken: res.deviceToken, role: res.role });
      renderRoom(roomId);
    } catch (err) {
      renderJoin(roomId, info, err.message);
    }
  });
}

function renderCalendar(roomId, state, token) {
  const inviteUrl = `${location.origin}${location.pathname}#/r/${roomId}`;

  app.innerHTML = `
    <div class="wrap">
      ${garlandHtml()}
      <div class="header-row">
        <div>
          <h1 style="text-align:left;margin-bottom:2px;">🎄 ${state.year} 💞</h1>
          <div class="couple-line">${escapeHtml(state.myName)} &amp; ${state.partnerName ? escapeHtml(state.partnerName) : '…waiting for partner'}</div>
        </div>
        <button class="leave-link" id="leave-btn">switch calendar</button>
      </div>

      <div class="countdown-pill" id="countdown"></div>

      ${!state.partnerName ? `
        <div class="invite-banner">
          <strong>Invite your partner 💌</strong>
          <div class="link-row">
            <code id="invite-url">${inviteUrl}</code>
            <button class="btn secondary" id="copy-invite">Copy link</button>
          </div>
        </div>
      ` : ''}

      <div class="grid" id="grid"></div>
    </div>
  `;
  startNewYearCountdown('countdown', state.year);

  if (!state.partnerName) {
    document.getElementById('copy-invite').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(inviteUrl);
        const btn = document.getElementById('copy-invite');
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = 'Copy link'), 1500);
      } catch {
        prompt('Copy this link:', inviteUrl);
      }
    });
  }

  document.getElementById('leave-btn').addEventListener('click', () => {
    if (confirm('Switch to another calendar on this device? You can come back using this invite link.')) {
      clearStored(roomId);
      location.hash = '';
    }
  });

  const grid = document.getElementById('grid');
  state.days.forEach((day) => {
    grid.appendChild(buildDayCell(roomId, state, token, day));
  });
}

function buildDayCell(roomId, state, token, day) {
  const cell = document.createElement('div');
  cell.className = 'day-cell';

  let bodyHtml = '';
  if (!day.isUnlocked) {
    cell.classList.add('locked');
    bodyHtml = `🔒<br/>opens ${formatUnlockAt(day.unlockAt)}`;
  } else if (day.partnerWish.revealed) {
    cell.classList.add('revealed');
    bodyHtml = `💌 tap to reread`;
    cell.addEventListener('click', () => openRevealModal(state, day, false));
  } else if (day.partnerWish.written) {
    cell.classList.add('giftable');
    bodyHtml = `🎁 tap to open`;
    cell.addEventListener('click', async () => {
      try {
        const res = await api('POST', `/api/rooms/${roomId}/days/${day.day}/reveal`, { token });
        day.partnerWish.revealed = true;
        day.partnerWish.text = res.text;
        openRevealModal(state, day, true);
        renderCalendar(roomId, state, token);
      } catch (err) {
        alert(err.message);
      }
    });
  } else {
    cell.classList.add('empty');
    bodyHtml = `💤 nothing yet`;
  }

  cell.innerHTML = `
    <div class="day-num">${day.day}</div>
    <div class="body">${bodyHtml}</div>
  `;

  if (day.myWish.written && day.myWish.revealed) {
    const mark = document.createElement('div');
    mark.className = 'written-mark';
    mark.textContent = '🔒';
    mark.title = 'Your partner already opened this — it is locked';
    cell.appendChild(mark);
  } else {
    const pencil = document.createElement('button');
    pencil.className = 'pencil-btn';
    pencil.textContent = '✏️';
    pencil.title = day.myWish.written ? `Edit your wish for ${day.day}` : `Write a wish for ${day.day}`;
    pencil.addEventListener('click', (e) => {
      e.stopPropagation();
      openWriteModal(roomId, state, token, day);
    });
    cell.appendChild(pencil);
  }

  return cell;
}

// ---------- modals ----------
function closeOverlay() {
  const overlay = document.querySelector('.overlay');
  if (overlay) overlay.remove();
}

function openWriteModal(roomId, state, token, day) {
  const isEdit = day.myWish.written;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h3>${isEdit ? 'Edit' : 'Write'} your wish for day ${day.day}</h3>
      <p class="subtitle" style="margin:0 0 10px;text-align:left;">
        ${state.partnerName ? escapeHtml(state.partnerName) : 'Your partner'} will be able to open this on ${formatUnlockAt(day.unlockAt)}.
        ${isEdit ? ' You can keep editing until they open it.' : ''}
      </p>
      <textarea id="wish-text" maxlength="300" placeholder="A little wish, memory, or reason I love you…">${escapeHtml(day.myWish.text || '')}</textarea>
      <div class="char-count"><span id="char-count">${(day.myWish.text || '').length}</span>/300</div>
      <div class="modal-actions">
        <button class="btn secondary" id="cancel-wish">Cancel</button>
        <button class="btn" id="save-wish">${isEdit ? 'Save changes' : 'Save wish'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const textarea = document.getElementById('wish-text');
  textarea.focus();
  textarea.addEventListener('input', () => {
    document.getElementById('char-count').textContent = textarea.value.length;
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeOverlay();
  });
  document.getElementById('cancel-wish').addEventListener('click', closeOverlay);
  document.getElementById('save-wish').addEventListener('click', async () => {
    const text = textarea.value.trim();
    if (!text) return;
    try {
      await api('POST', `/api/rooms/${roomId}/days/${day.day}/wish`, { token, body: { text } });
      day.myWish.written = true;
      day.myWish.text = text;
      closeOverlay();
      renderCalendar(roomId, state, token);
    } catch (err) {
      alert(err.message);
      closeOverlay();
      if (err.status === 409) renderRoom(roomId);
    }
  });
}

function openRevealModal(state, day, justRevealed) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h3>${justRevealed ? '🎉 Day ' + day.day + ' revealed!' : 'Day ' + day.day}</h3>
      <div class="message-text">${escapeHtml(day.partnerWish.text || '')}</div>
      <p class="subtitle" style="margin:14px 0 0;text-align:left;">
        — from ${state.partnerName ? escapeHtml(state.partnerName) : 'your partner'}
      </p>
      <div class="modal-actions">
        <button class="btn" id="close-reveal">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeOverlay();
  });
  document.getElementById('close-reveal').addEventListener('click', closeOverlay);
  if (justRevealed) spawnFireworks(overlay.querySelector('.modal'));
}

// ---------- utils ----------
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatUnlockAt(isoDateTime) {
  const date = new Date(isoDateTime);
  const day = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}
