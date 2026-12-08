import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";

export const syncTestDatabase = async () => {
  // The test database may already hold tables from later features.
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  const [rows] = await db.sequelize.query("SHOW TABLES");
  for (const row of rows) {
    const table = Object.values(row)[0];
    await db.sequelize.query(`DROP TABLE IF EXISTS \`${table}\``);
  }
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
  await db.sequelize.sync();
};

export const defaultUser = {
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  password: "password123",
};

export const registerUser = async (overrides = {}) => {
  const body = { ...defaultUser, ...overrides };
  const res = await request(app).post("/todo/register").send(body);
  return { res, body };
};

export const loginUser = async (credentials = {}) => {
  const body = {
    username: credentials.username ?? defaultUser.username,
    password: credentials.password ?? defaultUser.password,
  };
  const res = await request(app).post("/todo/login").send(body);
  return { res, body };
};

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

/** Insert a user directly (for fixtures that need a second account without login). */
export const createUserRecord = async (overrides = {}) => {
  const data = {
    fName: "Bob",
    lName: "Smith",
    email: "bsmith@example.com",
    username: "bsmith",
    password: await bcrypt.hash("password123", 10),
    role: "worker",
    ...overrides,
  };

  if (overrides.password && !overrides.password.startsWith("$2")) {
    data.password = await bcrypt.hash(overrides.password, 10);
  }

  return db.user.create(data);
};

export const createListForUser = async (userId, name = "My List") => {
  return db.list.create({ name, userId });
};

export { app, db };
