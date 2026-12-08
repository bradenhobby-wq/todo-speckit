/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */

import request from "supertest";
import bcrypt from "bcryptjs";
import {
  app,
  db,
  syncTestDatabase,
  registerUser,
  authHeader,
  createUserRecord,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

const profileBody = {
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
};

describe("Feature 4 — User Profile Management", () => {
  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const { res: registered } = await registerUser();
      const before = await db.user.unscoped().findByPk(registered.body.userId);

      const res = await request(app)
        .put(`/todo/users/${registered.body.userId}`)
        .set(authHeader(registered.body.token))
        .send({
          fName: "  Janet  ",
          lName: "Doe",
          email: "janet@example.com",
          username: "  JDoe  ",
          role: "admin",
        });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: registered.body.userId,
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(res.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(registered.body.userId);
      expect(stored.fName).toBe("Janet");
      expect(stored.username).toBe("jdoe");
      expect(stored.role).toBe("worker");
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);
      expect(stored.password).toBe(before.password);
    });

    it("User fetches their own profile", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .get(`/todo/users/${registered.body.userId}`)
        .set(authHeader(registered.body.token));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: registered.body.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(res.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();

      const res = await request(app)
        .get(`/todo/users/${userB.id}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `User with id=${userB.id} not found.` });
    });

    it("User attempts to update another user's profile", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();

      const res = await request(app)
        .put(`/todo/users/${userB.id}`)
        .set(authHeader(userA.body.token))
        .send({
          fName: "Hacker",
          lName: "Smith",
          email: "hack@example.com",
          username: "hacker",
        });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `User with id=${userB.id} not found.` });

      const stored = await db.user.findByPk(userB.id);
      expect(stored.fName).toBe("Bob");
      expect(stored.username).toBe("bsmith");
    });

    it("Unauthenticated profile API request", async () => {
      const res = await request(app).get("/todo/users/1");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it("Profile update rejects a password that is too short", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .put(`/todo/users/${registered.body.userId}`)
        .set(authHeader(registered.body.token))
        .send({ password: "short" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("Profile update rejects missing required fields", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .put(`/todo/users/${registered.body.userId}`)
        .set(authHeader(registered.body.token))
        .send({
          lName: "Doe",
          email: "jdoe@example.com",
          username: "jdoe",
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(registered.body.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const { res: userA } = await registerUser();
      await createUserRecord({ username: "userb", email: "b@example.com" });

      const res = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(authHeader(userA.body.token))
        .send({ ...profileBody, username: "userb" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });

      const userB = await db.user.findOne({ where: { username: "userb" } });
      expect(userB.email).toBe("b@example.com");
    });

    it("Profile update rejects a duplicate email", async () => {
      const { res: userA } = await registerUser();
      await createUserRecord({ username: "userb", email: "b@example.com" });

      const res = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(authHeader(userA.body.token))
        .send({ ...profileBody, email: "b@example.com" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });

      const userB = await db.user.findOne({ where: { email: "b@example.com" } });
      expect(userB.username).toBe("userb");
    });

    it("Unauthenticated profile update API request", async () => {
      const res = await request(app).put("/todo/users/1").send(profileBody);

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
