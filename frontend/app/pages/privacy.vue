<script setup lang="ts">
const { t } = useI18n()
useHead({ title: t('mpPromo.privacyLink') })
</script>

<template>
  <main class="mx-auto max-w-2xl p-6">
    <h1 class="mb-4 text-xl font-bold">{{ t('mpPromo.privacyLink') }}</h1>
    <p>{{ t('mpPromo.privacyNotice') }}</p>
    <NuxtLink to="/" class="mt-4 inline-block underline">{{ t('mpPromo.back') }}</NuxtLink>
  </main>
</template>
