<script setup lang="ts">
import * as locales from '@bitrix24/b24ui-nuxt/locale'

// region Init ////
const { locale, defaultLocale } = useI18n()
const lang = computed(() => locales[locale.value]?.code || defaultLocale)
const dir = computed(() => locales[locale.value]?.dir || 'ltr')
const apiStore = useApiStore()
const promoApi = { get: apiStore.getPromo, post: apiStore.postPromoEvent }

useHead({
  htmlAttrs: { lang, dir }
})
// endregion ////
</script>

<template>
  <B24App :locale="locales[locale]">
    <NuxtLoadingIndicator color="var(--ui-color-design-filled-warning-bg)" :height="3" />
    <B24DashboardGroup>
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </B24DashboardGroup>
    <div class="dark">
      <MpPromoModal
        v-if="apiStore.promoSubject"
        :key="apiStore.promoSubject"
        :subject="apiStore.promoSubject"
        :api="promoApi"
        :portal="false"
        :b24ui="{ footer: 'flex-wrap' }"
      />
    </div>
  </B24App>
</template>
