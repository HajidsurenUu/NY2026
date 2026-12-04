const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { NotFound, Conflict, Forbidden, Unauthorized, BadRequest } = require('./errors');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');
const DAYS_IN_CALENDAR = 31;
const MAX_WISH_LENGTH = 300;
const UNLOCK_HOUR = 10; // each day's wish unlocks at 10:00 local time

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({ rooms: {} }, null, 2));
}

function load() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function generateRoomId(data) {
  let id;
  do {
    id = crypto.randomBytes(4).toString('hex');
  } while (data.rooms[id]);
  return id;
}

function dayDateStr(year, day) {
  return `${year}-12-${String(day).padStart(2, '0')}`;
}

function dayUnlockTime(year, day) {
  return new Date(year, 11, day, UNLOCK_HOUR, 0, 0, 0);
}

function isDayUnlocked(year, day) {
  return Date.now() >= dayUnlockTime(year, day).getTime();
}

function otherRole(role) {
  return role === 'A' ? 'B' : 'A';
}

function findRole(room, deviceToken) {
  if (room.partners.A && room.partners.A.token === deviceToken) return 'A';
  if (room.partners.B && room.partners.B.token === deviceToken) return 'B';
  return null;
}

function createRoom({ name, year }) {
  if (!name || !name.trim()) throw BadRequest('Your name is required.');
  const data = load();
  const id = generateRoomId(data);
  const token = crypto.randomUUID();
  const room = {
    id,
    year: year || new Date().getFullYear(),
    createdAt: new Date().toISOString(),
    partners: {
      A: { name: name.trim(), token },
      B: null,
    },
    wishes: {},
  };
  data.rooms[id] = room;
  save(data);
  return { roomId: id, deviceToken: token, role: 'A', year: room.year };
}

function getRoomPublicInfo(roomId) {
  const data = load();
  const room = data.rooms[roomId];
  if (!room) throw NotFound('Calendar not found. Double-check the invite link.');
  return {
    year: room.year,
    aName: room.partners.A ? room.partners.A.name : null,
    bName: room.partners.B ? room.partners.B.name : null,
    isFull: !!(room.partners.A && room.partners.B),
  };
}

function joinRoom(roomId, { name, deviceToken }) {
  if (!name || !name.trim()) throw BadRequest('Your name is required.');
  const data = load();
  const room = data.rooms[roomId];
  if (!room) throw NotFound('Calendar not found. Double-check the invite link.');

  const existingRole = deviceToken ? findRole(room, deviceToken) : null;
  if (existingRole) return { deviceToken, role: existingRole };

  if (room.partners.A && room.partners.B) {
    throw Conflict('This calendar already belongs to two people.');
  }

  const slot = room.partners.A ? 'B' : 'A';
  const token = crypto.randomUUID();
  room.partners[slot] = { name: name.trim(), token };
  save(data);
  return { deviceToken: token, role: slot };
}

function getRoomState(roomId, deviceToken) {
  const data = load();
  const room = data.rooms[roomId];
  if (!room) throw NotFound('Calendar not found. Double-check the invite link.');
  const myRole = findRole(room, deviceToken);
  if (!myRole) throw Unauthorized('You are not part of this calendar on this device.');
  const partnerRole = otherRole(myRole);

  const days = [];
  for (let day = 1; day <= DAYS_IN_CALENDAR; day++) {
    const date = dayDateStr(room.year, day);
    const isUnlocked = isDayUnlocked(room.year, day);
    const slot = room.wishes[day] || {};
    const mine = slot[myRole];
    const theirs = slot[partnerRole];
    const revealed = !!(theirs && theirs.revealedAt);
    days.push({
      day,
      date,
      unlockAt: dayUnlockTime(room.year, day).toISOString(),
      isUnlocked,
      myWish: {
        written: !!mine,
        revealed: !!(mine && mine.revealedAt),
        text: mine ? mine.text : undefined,
      },
      partnerWish: {
        written: !!theirs,
        revealed,
        text: revealed ? theirs.text : undefined,
      },
    });
  }

  return {
    year: room.year,
    myRole,
    myName: room.partners[myRole].name,
    partnerName: room.partners[partnerRole] ? room.partners[partnerRole].name : null,
    days,
  };
}

function addWish(roomId, deviceToken, day, text) {
  day = Number(day);
  if (!Number.isInteger(day) || day < 1 || day > DAYS_IN_CALENDAR) throw BadRequest('Invalid day.');
  if (!text || !text.trim()) throw BadRequest('Wish text cannot be empty.');
  if (text.length > MAX_WISH_LENGTH) throw BadRequest(`Wish is too long (max ${MAX_WISH_LENGTH} characters).`);

  const data = load();
  const room = data.rooms[roomId];
  if (!room) throw NotFound('Calendar not found.');
  const myRole = findRole(room, deviceToken);
  if (!myRole) throw Unauthorized('You are not part of this calendar on this device.');

  room.wishes[day] = room.wishes[day] || {};
  const existing = room.wishes[day][myRole];
  if (existing && existing.revealedAt) {
    throw Conflict('Your partner already opened this wish — it can no longer be edited.');
  }

  room.wishes[day][myRole] = {
    text: text.trim(),
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    revealedAt: null,
  };
  save(data);
  return { ok: true };
}

function revealWish(roomId, deviceToken, day) {
  day = Number(day);
  if (!Number.isInteger(day) || day < 1 || day > DAYS_IN_CALENDAR) throw BadRequest('Invalid day.');

  const data = load();
  const room = data.rooms[roomId];
  if (!room) throw NotFound('Calendar not found.');
  const myRole = findRole(room, deviceToken);
  if (!myRole) throw Unauthorized('You are not part of this calendar on this device.');

  if (!isDayUnlocked(room.year, day)) throw Forbidden('This day is still locked.');

  const partnerRole = otherRole(myRole);
  const wish = room.wishes[day] && room.wishes[day][partnerRole];
  if (!wish) throw NotFound('Your partner has not written a wish for this day yet.');

  if (!wish.revealedAt) {
    wish.revealedAt = new Date().toISOString();
    save(data);
  }
  return { text: wish.text, revealedAt: wish.revealedAt };
}

module.exports = {
  DAYS_IN_CALENDAR,
  createRoom,
  getRoomPublicInfo,
  joinRoom,
  getRoomState,
  addWish,
  revealWish,
};
