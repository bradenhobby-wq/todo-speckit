<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";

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

function sortLists(rows) {
  return [...rows].sort((a, b) => a.name.localeCompare(b.name));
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
</template>
