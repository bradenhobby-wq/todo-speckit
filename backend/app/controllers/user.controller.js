import bcrypt from "bcryptjs";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const User = db.user;
const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function parseUserId(raw) {
  const userId = parseInt(raw, 10);
  if (Number.isNaN(userId)) {
    return null;
  }
  return userId;
}

function profilePayload(user) {
  return {
    id: user.id,
    fName: user.fName,
    lName: user.lName,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function readProfile(body) {
  const fName = typeof body.fName === "string" ? body.fName.trim() : "";
  const lName = typeof body.lName === "string" ? body.lName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const username =
    typeof body.username === "string" ? body.username.trim().toLowerCase() : "";

  if (!fName) {
    return { error: "First name is required." };
  }
  if (!lName) {
    return { error: "Last name is required." };
  }
  if (!email) {
    return { error: "Email is required." };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (!username) {
    return { error: "Username is required." };
  }

  return { fName, lName, email, username };
}

exports.findOne = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (userId === null) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);
    if (!user) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }
    return res.send(profilePayload(user));
  } catch (err) {
    logger.error(`user.findOne failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve profile." });
  }
};

exports.update = async (req, res) => {
  const userId = parseUserId(req.params.id);
  if (userId === null) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  const rawPassword = req.body?.password;
  const passwordProvided = typeof rawPassword === "string" && rawPassword.length > 0;
  if (passwordProvided && rawPassword.length < 8) {
    return res
      .status(400)
      .send({ message: "Password must be at least 8 characters." });
  }

  const body = req.body ?? {};
  const profileKeys = ["fName", "lName", "email", "username"];
  const hasProfileField = profileKeys.some((key) =>
    Object.prototype.hasOwnProperty.call(body, key)
  );

  let profile;
  if (hasProfileField) {
    profile = readProfile(body);
    if (profile.error) {
      return res.status(400).send({ message: profile.error });
    }
  } else if (!passwordProvided) {
    return res.status(400).send({ message: "First name is required." });
  }

  try {
    const accessible = await getAccessibleUserOrNull(req, userId);
    if (!accessible) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }

    const user = await User.unscoped().findByPk(accessible.id);

    if (profile) {
      const duplicateUsername = await User.findOne({
        where: { username: profile.username },
      });
      if (duplicateUsername && duplicateUsername.id !== user.id) {
        return res.status(400).send({ message: "Username is already taken." });
      }

      const duplicateEmail = await User.findOne({
        where: { email: profile.email },
      });
      if (duplicateEmail && duplicateEmail.id !== user.id) {
        return res.status(400).send({ message: "Email is already registered." });
      }

      user.fName = profile.fName;
      user.lName = profile.lName;
      user.email = profile.email;
      user.username = profile.username;
    }

    if (passwordProvided) {
      user.password = await bcrypt.hash(rawPassword, SALT_ROUNDS);
    }

    await user.save();
    const fresh = await User.findByPk(user.id);
    return res.send(profilePayload(fresh));
  } catch (err) {
    logger.error(`user.update failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to update profile." });
  }
};

export default exports;
