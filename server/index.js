const path = require('path');
const express = require('express');
const store = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function getToken(req) {
  return req.get('x-device-token') || null;
}

app.post('/api/rooms', (req, res, next) => {
  try {
    const { name, year } = req.body || {};
    res.json(store.createRoom({ name, year: year ? Number(year) : undefined }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms/:id/info', (req, res, next) => {
  try {
    res.json(store.getRoomPublicInfo(req.params.id));
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:id/join', (req, res, next) => {
  try {
    const { name } = req.body || {};
    res.json(store.joinRoom(req.params.id, { name, deviceToken: getToken(req) }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms/:id', (req, res, next) => {
  try {
    res.json(store.getRoomState(req.params.id, getToken(req)));
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:id/days/:day/wish', (req, res, next) => {
  try {
    const { text } = req.body || {};
    res.json(store.addWish(req.params.id, getToken(req), req.params.day, text));
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:id/days/:day/reveal', (req, res, next) => {
  try {
    res.json(store.revealWish(req.params.id, getToken(req), req.params.day));
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode === 500) console.error(err);
  res.status(statusCode).json({ error: err.message || 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`💞 Advent calendar for two running at http://localhost:${PORT}`);
});
