import db from "../models/index.js";
import logger from "../config/logger.js";

const Session = db.session;
const User = db.user;
const List = db.list;
const Todo = db.todo;
const Op = db.Sequelize.Op;

/**
 * Load a list only when it belongs to the authenticated user.
 * Missing and unowned ids both return null so callers can respond 404.
 */
export const getAccessibleListOrNull = async (req, listId) => {
  const row = await List.findOne({
    where: { id: listId, userId: req.user.id },
  });
  return row ?? null;
};

/**
 * Load a todo only when it belongs to the authenticated user.
 * Missing and unowned ids both return null so callers can respond 404.
 */
export const getAccessibleTodoOrNull = async (req, todoId) => {
  const row = await Todo.findOne({
    where: { id: todoId, userId: req.user.id },
  });
  return row ?? null;
};

/**
 * Load a user only when the id is the authenticated user.
 * Any other id returns null so callers can respond 404.
 */
export const getAccessibleUserOrNull = async (req, userId) => {
  if (Number(userId) !== Number(req.user.id)) {
    return null;
  }
  const row = await User.findByPk(req.user.id);
  return row ?? null;
};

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
