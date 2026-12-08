<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const menuOpen = ref(false);
const loggingOut = ref(false);

const editOpen = ref(false);
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const saving = ref(false);
const errorMessage = ref("");

const fullName = computed(() => {
  const current = user.value;
  if (!current) {
    return "";
  }
  return [current.fName, current.lName].filter(Boolean).join(" ");
});

const nameRules = (label) => [
  (value) => !!value?.trim() || `${label} is required.`,
];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => !value || value.length >= 8 || "Password must be at least 8 characters.",
];
const confirmRules = [
  (value) => (value || "") === (password.value || "") || "Passwords do not match.",
];

function refreshUser() {
  user.value = Utils.getStore("user");
}

function apiMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});

async function openEdit() {
  menuOpen.value = false;
  errorMessage.value = "";
  password.value = "";
  confirmPassword.value = "";
  const session = user.value;
  fName.value = session?.fName || "";
  lName.value = session?.lName || "";
  email.value = session?.email || "";
  username.value = session?.username || "";
  editOpen.value = true;

  if (!session?.userId) {
    return;
  }

  try {
    const response = await userServices.getUser(session.userId);
    fName.value = response.data.fName;
    lName.value = response.data.lName;
    email.value = response.data.email;
    username.value = response.data.username;
  } catch (error) {
    errorMessage.value = apiMessage(error, "Unable to load profile.");
  }
}

function cancelEdit() {
  editOpen.value = false;
}

async function saveProfile() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();
  if (!valid) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };
  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const response = await userServices.updateUser(user.value.userId, payload);
    const current = Utils.getStore("user") || {};
    Utils.setStore("user", {
      ...current,
      userId: response.data.id,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role,
    });
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    editOpen.value = false;
  } catch (error) {
    errorMessage.value = apiMessage(error, "Unable to update profile.");
  } finally {
    saving.value = false;
  }
}

async function logOut() {
  loggingOut.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared either way so a shared device cannot stay signed in.
  }
  Utils.removeItem("user");
  window.dispatchEvent(new CustomEvent("user-logged-in"));
  loggingOut.value = false;
  menuOpen.value = false;
  await router.push({ name: "login" });
}
</script>

<template>
  <v-app-bar>
    <v-spacer />
    <v-menu v-model="menuOpen" location="bottom end">
      <template #activator="{ props }">
        <v-btn
          icon="mdi-account-circle"
          aria-label="User account"
          v-bind="props"
        />
      </template>
      <v-list>
        <v-list-item>
          <v-list-item-title>{{ fullName }}</v-list-item-title>
          <v-list-item-subtitle>{{ user?.username }}</v-list-item-subtitle>
          <v-list-item-subtitle>{{ user?.email }}</v-list-item-subtitle>
        </v-list-item>
        <v-list-item>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            @click="openEdit"
          >
            Edit Profile
          </v-btn>
        </v-list-item>
        <v-list-item>
          <v-btn variant="text" :loading="loggingOut" @click="logOut">
            Log out
          </v-btn>
        </v-list-item>
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-dialog v-model="editOpen" max-width="480">
    <v-card>
      <v-card-item>
        <v-card-title>Edit Profile</v-card-title>
      </v-card-item>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-form ref="form" @submit.prevent="saveProfile">
          <v-text-field
            v-model="fName"
            label="First name"
            name="fName"
            :rules="nameRules('First name')"
          />
          <v-text-field
            v-model="lName"
            label="Last name"
            name="lName"
            :rules="nameRules('Last name')"
          />
          <v-text-field
            v-model="email"
            label="Email"
            name="email"
            :rules="emailRules"
          />
          <v-text-field
            v-model="username"
            label="Username"
            name="username"
            :rules="usernameRules"
          />
          <v-text-field
            v-model="password"
            label="New password"
            name="password"
            type="password"
            :rules="passwordRules"
          />
          <v-text-field
            v-model="confirmPassword"
            label="Confirm password"
            name="confirmPassword"
            type="password"
            :rules="confirmRules"
          />
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="secondary" variant="text" @click="cancelEdit">
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="saving"
          @click="saveProfile"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
