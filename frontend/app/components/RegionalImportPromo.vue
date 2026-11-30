<script setup lang="ts">
import type { PromoApi } from '../../vendor/mp-kernel/ts/packages/promo/types'
import { getPromoBrand, translatePromoBrand } from '~/utils/promo-branding'

const props = defineProps<{ subject: string, api: PromoApi }>()
const brand = ref<'bitrix24' | 'alaio' | null>(null)
const { locale, getPostTranslationHandler, setPostTranslationHandler } = useI18n({ useScope: 'global' })
const previousHandler = getPostTranslationHandler()
const translationHandler: NonNullable<ReturnType<typeof getPostTranslationHandler>> = (message, key) => {
  const translated = previousHandler ? previousHandler(message, key) : message
  return translatePromoBrand(translated, key, brand.value, locale.value)
}
setPostTranslationHandler(translationHandler)
onBeforeUnmount(() => {
  if (getPostTranslationHandler() === translationHandler) setPostTranslationHandler(previousHandler)
})

const api: PromoApi = {
  get: async (subject) => {
    const offer = await props.api.get(subject)
    const selected = getPromoBrand(offer)
    // An old or unrecognised backend response must not show the wrong regional brand.
    if (!selected) return null
    brand.value = selected
    return offer
  },
  post: event => props.api.post(event)
}
</script>

<template>
  <div class="dark" :class="{ 'excel-promo-ru': brand === 'bitrix24' }">
    <MpPromoModal :subject="subject" :api="api" :portal="false" :b24ui="{ footer: 'flex-wrap' }" />
  </div>
</template>

<style scoped>
.excel-promo-ru :deep([role="dialog"]) {
  --ui-color-base-1: #f2fff8;
  --ui-color-base-2: #c4ded2;
  --ui-color-base-3: #adc9bb;
  --ui-color-base-5: #8daf9e;
  background: linear-gradient(135deg, #0b3b30, #06261f) #06261f;
  border: 1px solid #28604c;
}

.excel-promo-ru :deep([data-promo] img) {
  display: none;
}

.excel-promo-ru :deep([data-promo-try]) {
  background: #34e8bb;
  color: #06261f;
}

.excel-promo-ru :deep([data-promo-try]:hover) {
  background: #65f0cc;
}

.excel-promo-ru :deep([data-promo-try]:focus-visible) {
  outline: 2px solid #a2ffe4;
  outline-offset: 3px;
}
</style>
