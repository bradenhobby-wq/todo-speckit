/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */

import request from "supertest";
import {
  app,
  db,
  syncTestDatabase,
  registerUser,
  authHeader,
  createUserRecord,
  createListForUser,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(registered.body.token))
        .send({ name: "  Groceries  " });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        name: "Groceries",
        userId: registered.body.userId,
      });
      expect(res.body.createdAt).toEqual(expect.any(String));
      expect(res.body.updatedAt).toEqual(expect.any(String));
    });

    it("User creates a list with an empty name", async () => {
      const { res: registered } = await registerUser();

      const empty = await request(app)
        .post("/todo/lists")
        .set(authHeader(registered.body.token))
        .send({ name: "   " });

      expect(empty.status).toBe(400);
      expect(empty.body).toEqual({ message: "List name is required." });

      const missing = await request(app)
        .post("/todo/lists")
        .set(authHeader(registered.body.token))
        .send({});

      expect(missing.status).toBe(400);
      expect(missing.body).toEqual({ message: "List name is required." });

      const stored = await db.list.findAll();
      expect(stored).toHaveLength(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const { res: registered } = await registerUser();
      const name = "a".repeat(101);

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(registered.body.token))
        .send({ name });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const { res: registered } = await registerUser();
      await createListForUser(registered.body.userId, "Work");
      await createListForUser(registered.body.userId, "Personal");

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(registered.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
      expect(res.body.every((list) => list.userId === registered.body.userId)).toBe(
        true
      );
    });

    it("User cannot see another user's lists", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      await createListForUser(userA.body.userId, "Personal");
      await createListForUser(userB.id, "Secret Project");

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["Personal"]);
      expect(res.body.every((list) => list.userId === userA.body.userId)).toBe(
        true
      );
      expect(res.body.some((list) => list.name === "Secret Project")).toBe(false);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .put(`/todo/lists/${list.id}`)
        .set(authHeader(registered.body.token))
        .send({ name: "  Shopping  " });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: list.id,
        name: "Shopping",
        userId: registered.body.userId,
      });

      const stored = await db.list.findByPk(list.id);
      expect(stored.name).toBe("Shopping");
      expect(stored.userId).toBe(registered.body.userId);
    });

    it("User deletes a list", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(authHeader(registered.body.token));

      expect(res.status).toBe(200);

      const stored = await db.list.findByPk(list.id);
      expect(stored).toBeNull();

      const remaining = await request(app)
        .get("/todo/lists")
        .set(authHeader(registered.body.token));

      expect(remaining.body).toEqual([]);
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret Project");

      const res = await request(app)
        .put(`/todo/lists/${list.id}`)
        .set(authHeader(userA.body.token))
        .send({ name: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${list.id} not found.`,
      });

      const stored = await db.list.findByPk(list.id);
      expect(stored.name).toBe("Secret Project");
      expect(stored.userId).toBe(userB.id);
    });

    it("User attempts to delete another user's list", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret Project");

      const res = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${list.id} not found.`,
      });

      const stored = await db.list.findByPk(list.id);
      expect(stored).not.toBeNull();
      expect(stored.name).toBe("Secret Project");
    });

    it("Client cannot assign a list to another user on create", async () => {
      const { res: userA } = await registerUser();

      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(userA.body.token))
        .send({ name: "Groceries", userId: 999 });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.userId).not.toBe(999);

      const stored = await db.list.findByPk(res.body.id);
      expect(stored.userId).toBe(userA.body.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const res = await request(app).get("/todo/lists");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
