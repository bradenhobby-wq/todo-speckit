/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */

import request from "supertest";
import bcrypt from "bcryptjs";
import {
  app,
  db,
  syncTestDatabase,
  registerUser,
  loginUser,
  authHeader,
  defaultUser,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const { res } = await registerUser();

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: expect.any(Number),
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
        token: expect.any(String),
      });
      expect(res.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(res.body.userId);
      expect(stored).not.toBeNull();
      expect(stored.password).not.toBe(defaultUser.password);
      expect(await bcrypt.compare(defaultUser.password, stored.password)).toBe(
        true
      );
    });

    it("User submits registration with missing email", async () => {
      const { res } = await registerUser({ email: "   " });

      expect(res.status).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    it("User submits registration with password too short", async () => {
      const { res } = await registerUser({ password: "short" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("User registers with a duplicate username", async () => {
      await registerUser();
      const { res } = await registerUser({
        email: "other@example.com",
        username: "jdoe",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await registerUser({
        email: "jane@example.com",
        username: "jane1",
      });

      const { res } = await registerUser({
        email: "jane@example.com",
        username: "jane2",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      await registerUser();
      const { res } = await loginUser();

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        userId: expect.any(Number),
        username: "jdoe",
        token: expect.any(String),
        role: "worker",
      });

      const sessions = await db.session.findAll({
        where: { userId: res.body.userId },
      });
      expect(sessions.length).toBeGreaterThanOrEqual(1);
      expect(sessions.some((s) => s.token === res.body.token)).toBe(true);
    });

    it("User signs in with invalid password", async () => {
      await registerUser();
      const { res } = await loginUser({ password: "wrong-password" });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const res = await request(app)
        .post("/todo/login")
        .send({ password: "password123" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const res = await request(app)
        .post("/todo/login")
        .send({ username: "jdoe" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const { res: reg } = await registerUser();
      const token = reg.body.token;

      const res = await request(app)
        .post("/todo/logout")
        .set(authHeader(token));

      expect(res.status).toBe(200);

      const session = await db.session.findOne({
        where: { userId: reg.body.userId },
      });
      expect(session.token).toBe("");

      const blocked = await request(app)
        .get("/todo/lists")
        .set(authHeader(token));
      expect(blocked.status).toBe(401);
    });
  });
});
