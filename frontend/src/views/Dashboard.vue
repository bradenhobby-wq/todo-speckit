<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";
import todoServices from "../services/todoServices.js";

const lists = ref([]);
const loading = ref(true);
const errorMessage = ref("");

const createOpen = ref(false);
const createName = ref("");
const createError = ref("");
const createForm = ref(null);
const creating = ref(false);

const editOpen = ref(false);
const editName = ref("");
const editError = ref("");
const editForm = ref(null);
const editTarget = ref(null);
const saving = ref(false);

const deleteOpen = ref(false);
const deleteTarget = ref(null);
const deleteError = ref("");
const deleting = ref(false);

const nameRules = [(value) => !!value?.trim() || "List name is required."];
const titleRules = [(value) => !!value?.trim() || "Todo title is required."];
const dueDateRules = [
  (value) =>
    !value ||
    isCalendarDate(value) ||
    "Due date must be a valid date in YYYY-MM-DD format.",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const itemsOpen = ref(false);
const itemsList = ref(null);
const todos = ref([]);
const itemsLoading = ref(false);
const itemsError = ref("");

const addTodoOpen = ref(false);
const addTodoTitle = ref("");
const addTodoDue = ref("");
const addTodoError = ref("");
const addTodoForm = ref(null);
const addingTodo = ref(false);

const editTodoOpen = ref(false);
const editTodoTitle = ref("");
const editTodoDue = ref("");
const editTodoError = ref("");
const editTodoForm = ref(null);
const editTodoTarget = ref(null);
const savingTodo = ref(false);

const deleteTodoOpen = ref(false);
const deleteTodoTarget = ref(null);
const deleteTodoError = ref("");
const deletingTodo = ref(false);

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function formatDueDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function isOverdue(todo) {
  if (todo.completed || !todo.dueDate || !isCalendarDate(todo.dueDate)) {
    return false;
  }

  const [year, month, day] = todo.dueDate.split("-").map(Number);
  const due = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

function sortLists(rows) {
  return [...rows].sort((a, b) => a.name.localeCompare(b.name));
}

function sortTodos(rows) {
  return [...rows].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
}

function apiMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const response = await listServices.getLists();
    lists.value = response.data;
  } catch (error) {
    errorMessage.value = apiMessage(error, "Unable to load lists.");
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  createName.value = "";
  createError.value = "";
  createOpen.value = true;
}

async function confirmCreate() {
  createError.value = "";
  const { valid } = await createForm.value.validate();
  if (!valid) {
    return;
  }

  creating.value = true;
  try {
    const response = await listServices.createList({
      name: createName.value.trim(),
    });
    lists.value = sortLists([...lists.value, response.data]);
    createOpen.value = false;
  } catch (error) {
    createError.value = apiMessage(error, "Unable to create list.");
  } finally {
    creating.value = false;
  }
}

function openEdit(list) {
  editTarget.value = list;
  editName.value = list.name;
  editError.value = "";
  editOpen.value = true;
}

async function confirmEdit() {
  editError.value = "";
  const { valid } = await editForm.value.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const response = await listServices.updateList(editTarget.value.id, {
      name: editName.value.trim(),
    });
    lists.value = sortLists(
      lists.value.map((list) =>
        list.id === response.data.id ? response.data : list
      )
    );
    editOpen.value = false;
  } catch (error) {
    editError.value = apiMessage(error, "Unable to rename list.");
  } finally {
    saving.value = false;
  }
}

function openDelete(list) {
  deleteTarget.value = list;
  deleteError.value = "";
  deleteOpen.value = true;
}

async function confirmDelete() {
  deleteError.value = "";
  deleting.value = true;
  try {
    await listServices.deleteList(deleteTarget.value.id);
    lists.value = lists.value.filter((list) => list.id !== deleteTarget.value.id);
    deleteOpen.value = false;
  } catch (error) {
    deleteError.value = apiMessage(error, "Unable to delete list.");
  } finally {
    deleting.value = false;
  }
}

async function openItems(list) {
  itemsList.value = list;
  itemsOpen.value = true;
  todos.value = [];
  itemsError.value = "";
  itemsLoading.value = true;
  try {
    const response = await todoServices.getTodos(list.id);
    todos.value = response.data;
  } catch (error) {
    itemsError.value = apiMessage(error, "Unable to load todos.");
  } finally {
    itemsLoading.value = false;
  }
}

function closeItems() {
  itemsOpen.value = false;
  addTodoOpen.value = false;
  editTodoOpen.value = false;
  deleteTodoOpen.value = false;
}

function openAddTodo() {
  addTodoTitle.value = "";
  addTodoDue.value = "";
  addTodoError.value = "";
  addTodoOpen.value = true;
}

async function confirmAddTodo() {
  addTodoError.value = "";
  const { valid } = await addTodoForm.value.validate();
  if (!valid) {
    return;
  }

  addingTodo.value = true;
  try {
    const payload = { title: addTodoTitle.value.trim() };
    if (addTodoDue.value) {
      payload.dueDate = addTodoDue.value;
    }
    const response = await todoServices.createTodo(itemsList.value.id, payload);
    todos.value = sortTodos([...todos.value, response.data]);
    addTodoOpen.value = false;
  } catch (error) {
    addTodoError.value = apiMessage(error, "Unable to add todo.");
  } finally {
    addingTodo.value = false;
  }
}

async function setCompleted(todo, completed) {
  itemsError.value = "";
  try {
    const response = await todoServices.updateTodo(todo.id, { completed });
    todos.value = sortTodos(
      todos.value.map((row) => (row.id === response.data.id ? response.data : row))
    );
  } catch (error) {
    itemsError.value = apiMessage(error, "Unable to update todo.");
  }
}

function openEditTodo(todo) {
  editTodoTarget.value = todo;
  editTodoTitle.value = todo.title;
  editTodoDue.value = todo.dueDate || "";
  editTodoError.value = "";
  editTodoOpen.value = true;
}

async function confirmEditTodo() {
  editTodoError.value = "";
  const { valid } = await editTodoForm.value.validate();
  if (!valid) {
    return;
  }

  savingTodo.value = true;
  try {
    const payload = { title: editTodoTitle.value.trim() };
    const nextDue = editTodoDue.value || null;
    const previousDue = editTodoTarget.value.dueDate || null;
    if (nextDue !== previousDue) {
      payload.dueDate = nextDue;
    }
    const response = await todoServices.updateTodo(editTodoTarget.value.id, payload);
    todos.value = sortTodos(
      todos.value.map((row) => (row.id === response.data.id ? response.data : row))
    );
    editTodoOpen.value = false;
  } catch (error) {
    editTodoError.value = apiMessage(error, "Unable to update todo.");
  } finally {
    savingTodo.value = false;
  }
}

function openDeleteTodo(todo) {
  deleteTodoTarget.value = todo;
  deleteTodoError.value = "";
  deleteTodoOpen.value = true;
}

async function confirmDeleteTodo() {
  deleteTodoError.value = "";
  deletingTodo.value = true;
  try {
    await todoServices.deleteTodo(deleteTodoTarget.value.id);
    todos.value = todos.value.filter((row) => row.id !== deleteTodoTarget.value.id);
    deleteTodoOpen.value = false;
  } catch (error) {
    deleteTodoError.value = apiMessage(error, "Unable to delete todo.");
  } finally {
    deletingTodo.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container>
    <v-row>
      <v-col cols="12" md="8" offset-md="2">
        <v-card>
          <v-card-item>
            <v-card-title>My Lists</v-card-title>
            <template #append>
              <v-btn
                color="primary"
                variant="elevated"
                class="oc-cta"
                @click="openCreate"
              >
                + New List
              </v-btn>
            </template>
          </v-card-item>

          <v-card-text>
            <v-alert v-if="errorMessage" type="error" class="mb-4">
              {{ errorMessage }}
            </v-alert>

            <v-progress-linear v-if="loading" indeterminate />

            <p v-else-if="lists.length === 0">
              No lists yet. Create your first list.
            </p>

            <v-list v-else>
              <v-list-item
                v-for="list in lists"
                :key="list.id"
                :title="list.name"
              >
                <template #append>
                  <v-btn
                    icon="mdi-format-list-bulleted"
                    size="small"
                    :aria-label="`View items for ${list.name}`"
                    @click="openItems(list)"
                  />
                  <v-btn
                    icon="mdi-pencil"
                    size="small"
                    aria-label="Edit list"
                    @click="openEdit(list)"
                  />
                  <v-btn
                    icon="mdi-delete"
                    size="small"
                    aria-label="Delete list"
                    @click="openDelete(list)"
                  />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>

  <v-dialog v-model="createOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>New List</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="createError" type="error" class="mb-4">
          {{ createError }}
        </v-alert>
        <v-form ref="createForm" @submit.prevent="confirmCreate">
          <v-text-field
            v-model="createName"
            label="List name"
            name="listName"
            :rules="nameRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="createOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="creating"
          @click="confirmCreate"
        >
          Create
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="editOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Rename list</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="editError" type="error" class="mb-4">
          {{ editError }}
        </v-alert>
        <v-form ref="editForm" @submit.prevent="confirmEdit">
          <v-text-field
            v-model="editName"
            label="List name"
            name="editListName"
            :rules="nameRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="editOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="saving"
          @click="confirmEdit"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="deleteOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Delete list</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="deleteError" type="error" class="mb-4">
          {{ deleteError }}
        </v-alert>
        Delete {{ deleteTarget?.name }}?
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="deleteOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="deleting"
          @click="confirmDelete"
        >
          Delete
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="itemsOpen" max-width="640">
    <v-card>
      <v-card-item>
        <v-card-title>{{ itemsList?.name }} — Items</v-card-title>
        <template #append>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            @click="openAddTodo"
          >
            + Add Item
          </v-btn>
        </template>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="itemsError" type="error" class="mb-4">
          {{ itemsError }}
        </v-alert>
        <v-progress-linear v-if="itemsLoading" indeterminate />
        <p v-else-if="todos.length === 0">No todos in this list yet.</p>
        <v-list v-else>
          <v-list-item v-for="todo in todos" :key="todo.id">
            <template #prepend>
              <v-checkbox
                :model-value="todo.completed"
                density="compact"
                hide-details
                :aria-label="`Completed: ${todo.title}`"
                @update:model-value="(value) => setCompleted(todo, value)"
              />
            </template>
            <v-list-item-title>
              <span :class="{ 'todo-title--complete': todo.completed }">
                {{ todo.title }}
              </span>
            </v-list-item-title>
            <v-list-item-subtitle v-if="todo.dueDate">
              <span :class="{ 'todo-due--overdue': isOverdue(todo) }">
                {{ formatDueDate(todo.dueDate) }}
              </span>
            </v-list-item-subtitle>
            <template #append>
              <v-btn
                icon="mdi-pencil"
                size="small"
                aria-label="Edit todo"
                @click="openEditTodo(todo)"
              />
              <v-btn
                icon="mdi-delete"
                size="small"
                aria-label="Delete todo"
                @click="openDeleteTodo(todo)"
              />
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="closeItems">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="addTodoOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Add item</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="addTodoError" type="error" class="mb-4">
          {{ addTodoError }}
        </v-alert>
        <v-form ref="addTodoForm" @submit.prevent="confirmAddTodo">
          <v-text-field
            v-model="addTodoTitle"
            label="Todo title"
            name="todoTitle"
            :rules="titleRules"
          />
          <v-text-field
            v-model="addTodoDue"
            label="Due date"
            name="todoDueDate"
            type="date"
            :rules="dueDateRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="addTodoOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="addingTodo"
          @click="confirmAddTodo"
        >
          Add
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="editTodoOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Edit item</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="editTodoError" type="error" class="mb-4">
          {{ editTodoError }}
        </v-alert>
        <v-form ref="editTodoForm" @submit.prevent="confirmEditTodo">
          <v-text-field
            v-model="editTodoTitle"
            label="Todo title"
            name="editTodoTitle"
            :rules="titleRules"
          />
          <v-text-field
            v-model="editTodoDue"
            label="Due date"
            name="editTodoDueDate"
            type="date"
            :rules="dueDateRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="editTodoOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="savingTodo"
          @click="confirmEditTodo"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="deleteTodoOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Delete item</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="deleteTodoError" type="error" class="mb-4">
          {{ deleteTodoError }}
        </v-alert>
        Delete {{ deleteTodoTarget?.title }}?
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="deleteTodoOpen = false">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="deletingTodo"
          @click="confirmDeleteTodo"
        >
          Delete
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.todo-title--complete {
  text-decoration: line-through;
  opacity: 0.7;
}

.todo-due--overdue {
  color: rgb(var(--v-theme-error));
}
</style>
