const { config } = require("../config");

function requireAdminAuth(req, res, next) {
  const providedPassword = req.header("x-admin-password");

  if (!providedPassword || providedPassword !== config.admin.password) {
    res.status(401).json({ message: "Admin authorization failed" });
    return;
  }

  next();
}

module.exports = {
  requireAdminAuth
};
