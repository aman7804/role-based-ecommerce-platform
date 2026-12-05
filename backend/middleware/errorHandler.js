const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(404).json({ message: "Resource not found" });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Duplicate resource conflict" });
  }
  console.error(err);
  return res.status(500).json({ message: "Server error" });
};

module.exports = { notFound, errorHandler };
