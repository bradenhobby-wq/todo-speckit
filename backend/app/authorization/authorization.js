import db from "../models/index.js";
import logger from "../config/logger.js";

const Session = db.session;
const User = db.user;
const Op = db.Sequelize.Op;

/**
 * Validates Authorization: Bearer <token> against the sessions table.
 * Sets req.user = { id, role } from the joined user row.
 */
export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (!token || scheme?.toLowerCase() !== "bearer") {
    return res.status(401).send({
      message: "Unauthorized! No token provided.",
    });
  }

  try {
    const session = await Session.findOne({
      where: {
        token,
        expirationDate: { [Op.gte]: new Date() },
      },
      include: [{ model: User, as: "user" }],
    });

    if (!session || !session.user) {
      return res.status(401).send({
        message: "Unauthorized! Invalid or expired token.",
      });
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
    };

    return next();
  } catch (err) {
    logger.error(`authenticate failed: ${err.message}`);
    return res.status(401).send({
      message: "Unauthorized! Invalid or expired token.",
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({ message: "Require Admin Role!" });
};

export const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role === "superadmin") {
    return next();
  }
  return res.status(403).send({ message: "Require Super Admin Role!" });
};
