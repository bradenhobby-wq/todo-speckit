<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const firstName = computed(() => Utils.getStore("user")?.fName || "");

async function signOut() {
  loading.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared either way so a shared device cannot stay signed in.
  }
  Utils.removeItem("user");
  window.dispatchEvent(new CustomEvent("user-logged-in"));
  loading.value = false;
  await router.push({ name: "login" });
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="6">
        <h1 class="text-h4 mb-6">Welcome, {{ firstName }}</h1>
        <v-btn
          color="primary"
          variant="elevated"
          class="oc-cta"
          :loading="loading"
          @click="signOut"
        >
          Sign out
        </v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>
