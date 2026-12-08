/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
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

async function createTodo(userId, listId, title, completed = false) {
  return db.todo.create({ userId, listId, title, completed });
}

describe("Feature 3 — Todo List Item Management", () => {
  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token))
        .send({ title: "  Buy milk  " });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        listId: list.id,
        title: "Buy milk",
        completed: false,
        userId: registered.body.userId,
      });
    });

    it("User adds a todo with an empty title", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token))
        .send({ title: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Todo title is required." });

      const stored = await db.todo.findAll();
      expect(stored).toHaveLength(0);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const listA = await createListForUser(userA.body.userId, "Work");
      const listB = await createListForUser(userB.id, "Work");
      await createTodo(userA.body.userId, listA.id, "My task");
      await createTodo(userB.id, listB.id, "Their task");

      const res = await request(app)
        .get(`/todo/lists/${listA.id}/todos`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((todo) => todo.title)).toEqual(["My task"]);
      expect(res.body.every((todo) => todo.userId === userA.body.userId)).toBe(
        true
      );
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const milk = await createTodo(registered.body.userId, list.id, "Buy milk");
      await createTodo(registered.body.userId, list.id, "Buy eggs");

      const res = await request(app)
        .put(`/todo/todos/${milk.id}`)
        .set(authHeader(registered.body.token))
        .send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
      expect(res.body.title).toBe("Buy milk");

      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token));

      expect(listed.body.map((todo) => todo.title)).toEqual([
        "Buy eggs",
        "Buy milk",
      ]);
    });

    it("User marks a completed todo as incomplete", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const milk = await createTodo(
        registered.body.userId,
        list.id,
        "Buy milk",
        true
      );

      const res = await request(app)
        .put(`/todo/todos/${milk.id}`)
        .set(authHeader(registered.body.token))
        .send({ completed: false });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const milk = await createTodo(registered.body.userId, list.id, "Buy milk");

      const res = await request(app)
        .put(`/todo/todos/${milk.id}`)
        .set(authHeader(registered.body.token))
        .send({ title: "  Buy oat milk  " });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: milk.id,
        title: "Buy oat milk",
        listId: list.id,
        userId: registered.body.userId,
      });
    });

    it("User deletes a todo", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const milk = await createTodo(registered.body.userId, list.id, "Buy milk");

      const res = await request(app)
        .delete(`/todo/todos/${milk.id}`)
        .set(authHeader(registered.body.token));

      expect(res.status).toBe(200);
      expect(await db.todo.findByPk(milk.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret");
      await createTodo(userB.id, list.id, "Hidden task");

      const res = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${list.id} not found.` });
      expect(JSON.stringify(res.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(userA.body.token))
        .send({ title: "Intruder task" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${list.id} not found.` });

      const stored = await db.todo.findAll({ where: { listId: list.id } });
      expect(stored).toHaveLength(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret");
      const todo = await createTodo(userB.id, list.id, "Hidden task");

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(userA.body.token))
        .send({ title: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });

      const stored = await db.todo.findByPk(todo.id);
      expect(stored.title).toBe("Hidden task");
    });

    it("User attempts to delete another user's todo", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret");
      const todo = await createTodo(userB.id, list.id, "Hidden task");

      const res = await request(app)
        .delete(`/todo/todos/${todo.id}`)
        .set(authHeader(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      expect(await db.todo.findByPk(todo.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const { res: userA } = await registerUser();
      const list = await createListForUser(userA.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(userA.body.token))
        .send({ title: "Buy milk", userId: 999, listId: 999 });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.listId).toBe(list.id);

      const stored = await db.todo.findByPk(res.body.id);
      expect(stored.userId).toBe(userA.body.userId);
      expect(stored.listId).toBe(list.id);
    });

    it("Unauthenticated API request for todos", async () => {
      const res = await request(app).get("/todo/lists/1/todos");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      await createTodo(registered.body.userId, list.id, "Buy milk");
      await createTodo(registered.body.userId, list.id, "Buy eggs");

      const res = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(authHeader(registered.body.token));

      expect(res.status).toBe(200);
      expect(await db.todo.findAll()).toHaveLength(0);

      const remaining = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token));

      expect(remaining.status).toBe(404);
      expect(remaining.body).toEqual({
        message: `List with id=${list.id} not found.`,
      });
    });
  });
});

describe("Feature 5 — Todo Due Date", () => {
  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token))
        .send({ title: "Buy milk", dueDate: "2026-07-15" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBe("2026-07-15");
      expect(res.body.title).toBe("Buy milk");
    });

    it("User adds a todo without a due date", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token))
        .send({ title: "Buy milk" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");

      const res = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(authHeader(registered.body.token))
        .send({ title: "Task", dueDate: "not-a-date" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const todo = await createTodo(registered.body.userId, list.id, "Buy milk");

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(registered.body.token))
        .send({ dueDate: "2026-07-20" });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBe("2026-07-20");
      expect(res.body.title).toBe("Buy milk");
    });

    it("User clears a due date when editing a todo", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const todo = await createTodo(registered.body.userId, list.id, "Buy milk");
      todo.dueDate = "2026-07-20";
      await todo.save();

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(registered.body.token))
        .send({ dueDate: null });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const { res: registered } = await registerUser();
      const list = await createListForUser(registered.body.userId, "Groceries");
      const todo = await createTodo(registered.body.userId, list.id, "Buy milk");
      todo.dueDate = "2026-07-20";
      await todo.save();

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(registered.body.token))
        .send({ dueDate: "2026-99-99" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });

      const stored = await db.todo.findByPk(todo.id);
      expect(stored.dueDate).toBe("2026-07-20");
    });

    it("User cannot set due date on another user's todo", async () => {
      const { res: userA } = await registerUser();
      const userB = await createUserRecord();
      const list = await createListForUser(userB.id, "Secret");
      const todo = await createTodo(userB.id, list.id, "Buy milk");

      const res = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set(authHeader(userA.body.token))
        .send({ dueDate: "2026-07-15" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });

      const stored = await db.todo.findByPk(todo.id);
      expect(stored.dueDate).toBeNull();
    });
  });
});
