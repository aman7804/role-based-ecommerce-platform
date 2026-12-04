const mongoose = require("mongoose");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const assertValidId = (id, notFoundMessage = "Resource not found") => {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(404, notFoundMessage);
  }
};

module.exports = { HttpError, assertValidId };
