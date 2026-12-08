const { storage } = require('./_lib/rooms.js');
module.exports = (req, res) => {
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ ok: true, time: new Date().toISOString(), storage: storage() }));
};
