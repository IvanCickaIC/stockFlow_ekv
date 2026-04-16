const { config } = require("../config");

function resolveAdminRole(providedPassword) {
  if (!providedPassword) {
    return null;
  }

  if (providedPassword === config.admin.superPassword) {
    return "superadmin";
  }

  if (providedPassword === config.admin.password) {
    return "admin";
  }

  return null;
}

function requireAdminAuth(req, res, next) {
  const providedPassword = req.header("x-admin-password");
  const role = resolveAdminRole(providedPassword);

  if (!role) {
    res.status(401).json({ message: "Admin authorization failed" });
    return;
  }

  req.adminRole = role;
  next();
}

function requireSuperAdminAuth(req, res, next) {
  const providedPassword = req.header("x-admin-password");
  const role = resolveAdminRole(providedPassword);

  if (!role) {
    res.status(401).json({ message: "Admin authorization failed" });
    return;
  }

  if (role !== "superadmin") {
    res.status(403).json({ message: "Superadmin authorization required" });
    return;
  }

  req.adminRole = role;
  next();
}

module.exports = {
  requireAdminAuth,
  requireSuperAdminAuth
};
