/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

const dialogStub = {
  props: ["modelValue"],
  template: `<div v-if="modelValue" class="v-dialog"><slot /></div>`,
};

async function mountDashboard() {
  const { wrapper } = await mountWithPlugins(Dashboard, {
    global: {
      stubs: {
        VDialog: dialogStub,
      },
    },
  });
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper, text) {
  return wrapper
    .findAll("button")
    .find((button) => button.text().includes(text));
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({ data: [] });
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const wrapper = await mountDashboard();
      listServices.createList.mockResolvedValue({
        data: {
          id: 1,
          name: "Groceries",
          userId: 42,
        },
      });

      await buttonByText(wrapper, "+ New List").trigger("click");
      await wrapper.find('input[name="listName"]').setValue("Groceries");
      await buttonByText(wrapper, "Create").trigger("click");
      await flushPromises();

      expect(listServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find(".v-dialog").exists()).toBe(false);
    });

    it("User creates a list with an empty name", async () => {
      const wrapper = await mountDashboard();

      await buttonByText(wrapper, "+ New List").trigger("click");
      await wrapper.find('input[name="listName"]').setValue("   ");
      await buttonByText(wrapper, "Create").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("List name is required.");
      expect(listServices.createList).not.toHaveBeenCalled();
    });

    it("User creates a list with a name that is too long", async () => {
      const wrapper = await mountDashboard();
      const name = "a".repeat(101);
      listServices.createList.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "List name must be 100 characters or fewer." },
        },
      });

      await buttonByText(wrapper, "+ New List").trigger("click");
      await wrapper.find('input[name="listName"]').setValue(name);
      await buttonByText(wrapper, "Create").trigger("click");
      await flushPromises();

      expect(listServices.createList).toHaveBeenCalledWith({ name });
      expect(wrapper.find(".v-alert").exists()).toBe(true);
      expect(wrapper.text()).toContain(
        "List name must be 100 characters or fewer."
      );
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });

      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.text()).toContain("Work");
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
    });

    it("User has no lists", async () => {
      const wrapper = await mountDashboard();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      const row = wrapper.findAll(".v-list-item").find((item) =>
        item.text().includes("Groceries")
      );

      expect(row.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(row.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      listServices.updateList.mockResolvedValue({
        data: { id: 1, name: "Shopping", userId: 1 },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="Edit list"]').trigger("click");
      await wrapper.find('input[name="editListName"]').setValue("Shopping");
      await buttonByText(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(listServices.updateList).toHaveBeenCalledWith(1, {
        name: "Shopping",
      });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      listServices.deleteList.mockResolvedValue({ data: { message: "List deleted." } });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="Delete list"]').trigger("click");
      await buttonByText(wrapper, "Delete").trigger("click");
      await flushPromises();

      expect(listServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.text()).not.toContain("Groceries");
      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });
});

function exactButton(wrapper, text) {
  return wrapper
    .findAll("button")
    .find((button) => button.text().trim() === text);
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({ data: [] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 42 }],
      });
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          userId: 42,
          createdAt: "2026-07-02T12:05:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await exactButton(wrapper, "+ Add Item").trigger("click");
      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await exactButton(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(wrapper.text()).toContain("Buy milk");
      expect(wrapper.find('input[name="todoTitle"]').exists()).toBe(false);
    });

    it("User adds a todo with an empty title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await exactButton(wrapper, "+ Add Item").trigger("click");
      await wrapper.find('input[name="todoTitle"]').setValue("   ");
      await exactButton(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Todo title is required.");
      expect(todoServices.createTodo).not.toHaveBeenCalled();
    });

    it("Add item is only available inside the items dialog", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      const wrapper = await mountDashboard();

      expect(wrapper.text()).not.toContain("+ Add Item");
      expect(exactButton(wrapper, "+ Add Item")).toBeUndefined();
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Personal", userId: 1 }],
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Personal"]').trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      listServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Work", userId: 1 },
          { id: 2, name: "Personal", userId: 1 },
        ],
      });
      todoServices.getTodos.mockImplementation((listId) => {
        if (listId === 2) {
          return Promise.resolve({
            data: [
              {
                id: 3,
                listId: 2,
                title: "Call mom",
                completed: false,
                createdAt: "2026-07-02T12:00:00.000Z",
              },
            ],
          });
        }
        return Promise.resolve({
          data: [
            {
              id: 1,
              listId: 1,
              title: "Email client",
              completed: false,
              createdAt: "2026-07-02T12:00:00.000Z",
            },
            {
              id: 2,
              listId: 1,
              title: "Write report",
              completed: false,
              createdAt: "2026-07-02T12:01:00.000Z",
            },
          ],
        });
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Personal"]').trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Call mom");
      expect(wrapper.text()).not.toContain("Email client");
      expect(wrapper.text()).not.toContain("Write report");

      await exactButton(wrapper, "Close").trigger("click");
      await wrapper.find('[aria-label="View items for Work"]').trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Email client");
      expect(wrapper.text()).toContain("Write report");
      expect(wrapper.text()).not.toContain("Call mom");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: true,
          createdAt: "2026-07-02T12:00:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await wrapper.find('input[type="checkbox"]').setValue(true);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(wrapper.find(".todo-title--complete").text()).toBe("Buy milk");
    });

    it("User marks a completed todo as incomplete", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: true,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          createdAt: "2026-07-02T12:00:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      expect(wrapper.find(".todo-title--complete").exists()).toBe(true);

      await wrapper.find('input[type="checkbox"]').setValue(false);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(wrapper.find(".todo-title--complete").exists()).toBe(false);
      expect(wrapper.text()).toContain("Buy milk");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy oat milk",
          completed: false,
          createdAt: "2026-07-02T12:00:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await wrapper.find('input[name="editTodoTitle"]').setValue("Buy oat milk");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy oat milk",
      });
      expect(wrapper.text()).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      listServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.deleteTodo.mockResolvedValue({ data: { message: "Todo deleted." } });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await wrapper.find('[aria-label="Delete todo"]').trigger("click");
      await exactButton(wrapper, "Delete").trigger("click");
      await flushPromises();

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(wrapper.text()).not.toContain("Buy milk");
      expect(wrapper.text()).toContain("No todos in this list yet.");
    });
  });
});

function localDateOffset(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-15",
          userId: 1,
          createdAt: "2026-07-02T12:05:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await exactButton(wrapper, "+ Add Item").trigger("click");
      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await wrapper.find('input[name="todoDueDate"]').setValue("2026-07-15");
      await exactButton(wrapper, "Add").trigger("click");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(wrapper.text()).toContain("Jul 15, 2026");
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: null,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-20",
          createdAt: "2026-07-02T12:00:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await wrapper.find('input[name="editTodoDueDate"]').setValue("2026-07-20");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(wrapper.text()).toContain("Jul 20, 2026");
    });

    it("User clears a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate: "2026-07-20",
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });
      todoServices.updateTodo.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: null,
          createdAt: "2026-07-02T12:00:00.000Z",
        },
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      expect(wrapper.text()).toContain("Jul 20, 2026");

      await wrapper.find('[aria-label="Edit todo"]').trigger("click");
      await wrapper.find('input[name="editTodoDueDate"]').setValue("");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(wrapper.text()).not.toContain("Jul 20, 2026");
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const dueDate = localDateOffset(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: false,
            dueDate,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      expect(wrapper.find(".todo-due--overdue").exists()).toBe(true);
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const dueDate = localDateOffset(-1);
      todoServices.getTodos.mockResolvedValue({
        data: [
          {
            id: 10,
            listId: 1,
            title: "Buy milk",
            completed: true,
            dueDate,
            createdAt: "2026-07-02T12:00:00.000Z",
          },
        ],
      });

      const wrapper = await mountDashboard();
      await wrapper.find('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Buy milk");
      expect(wrapper.find(".todo-due--overdue").exists()).toBe(false);
      expect(wrapper.find(".todo-title--complete").exists()).toBe(true);
    });
  });
});
