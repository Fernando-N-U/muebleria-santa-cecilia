function wrap(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function badRequest(res, message) {
  res.status(400).json({ error: message });
  return false;
}

module.exports = { wrap, badRequest };
