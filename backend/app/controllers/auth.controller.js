import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const User = db.user;
const Session = db.session;
const Op = db.Sequelize.Op;

const SALT_ROUNDS = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function sessionPayload(user, token) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token,
  };
}

async function issueOrReuseSession(user) {
  const existing = await Session.findOne({
    where: {
      userId: user.id,
      expirationDate: { [Op.gte]: new Date() },
    },
  });

  if (existing) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, {
    expiresIn: 86400,
  });

  await Session.create({
    token,
    email: user.email,
    userId: user.id,
    expirationDate: new Date(Date.now() + SESSION_TTL_MS),
  });

  return token;
}

exports.register = async (req, res) => {
  const fName = req.body.fName?.trim();
  const lName = req.body.lName?.trim();
  const email = req.body.email?.trim();
  const username = req.body.username?.trim()?.toLowerCase();
  const password = req.body.password;

  if (!fName || !lName || !email || !username || !password) {
    return res.status(400).send({ message: "All fields are required." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).send({ message: "Enter a valid email address." });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .send({ message: "Password must be at least 8 characters." });
  }

  try {
    const duplicateUsername = await User.findOne({ where: { username } });
    if (duplicateUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const duplicateEmail = await User.findOne({ where: { email } });
    if (duplicateEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      fName,
      lName,
      email,
      username,
      password: hashed,
      role: "worker",
    });

    const token = await issueOrReuseSession(user);
    logger.info(`User registered: ${user.username}`);
    return res.status(201).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`register failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to register user." });
  }
};

exports.login = async (req, res) => {
  const username = req.body.username?.trim()?.toLowerCase();
  const password = req.body.password;

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (!password) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await User.unscoped().findOne({ where: { username } });

    if (!user) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const token = await issueOrReuseSession(user);
    logger.info(`User logged in: ${user.username}`);
    return res.status(200).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`login failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to log in." });
  }
};

exports.logout = async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.split(" ")[1];

  try {
    if (token) {
      const session = await Session.findOne({ where: { token } });
      if (session) {
        session.token = "";
        await session.save();
      }
    }

    return res.status(200).send({ message: "Logged out successfully." });
  } catch (err) {
    logger.error(`logout failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to log out." });
  }
};

export default exports;
