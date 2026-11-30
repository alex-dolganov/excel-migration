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
    <MpPromoModal :subject="subject" :api="api" :portal="false" :b24ui="{ description: 'mt-3', footer: 'flex-wrap' }" />
  </div>
</template>

<style scoped>
.excel-promo-ru :deep([role="dialog"]) {
  --ui-color-base-1: #f5f8ff;
  --ui-color-base-2: #b9c5d9;
  --ui-color-base-3: #a4b4ce;
  --ui-color-base-5: #8195b2;
  max-width: 600px;
  background:
    radial-gradient(ellipse at 100% 0, #1c675b45, transparent 55%),
    radial-gradient(ellipse at 85% 35%, #253e8040, transparent 65%),
    #090f22;
  border: 1px solid #6bcdb52b;
  border-radius: 24px;
  box-shadow: 0 24px 80px #02071655;
}

.excel-promo-ru :deep([data-slot="contentWrapper"]) {
  overflow-y: auto;
}

.excel-promo-ru :deep([data-slot="body"]) {
  order: -1;
  flex: none;
  padding: 32px 36px 24px;
}

.excel-promo-ru :deep([data-promo] p) {
  color: #72e5be;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -.01em;
  text-transform: none;
  opacity: 1;
}

.excel-promo-ru :deep([data-slot="header"]) {
  padding: 0 36px;
}

.excel-promo-ru :deep([data-slot="header"] > button) {
  position: absolute;
  inset-block-start: 18px;
  inset-inline-end: 18px;
  width: 32px;
  height: 32px;
}

.excel-promo-ru :deep([data-slot="title"]) {
  max-width: 440px;
  font-size: 32px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -.03em;
}

.excel-promo-ru :deep([data-slot="description"]) {
  margin-top: 16px;
  color: #b9c5d9;
  font-size: 15px;
  line-height: 1.65;
}

.excel-promo-ru :deep([data-slot="footer"]) {
  justify-content: flex-start;
  padding: 28px 36px 32px;
}

.excel-promo-ru :deep([data-promo] img) {
  display: none;
}

.excel-promo-ru :deep([data-promo-try]) {
  --ui-btn-height: 44px;
  background: #72e5be;
  border-radius: 10px;
  color: #08271e;
  font-weight: 600;
}

.excel-promo-ru :deep([data-promo-try]:hover) {
  background: #92f1d2;
}

.excel-promo-ru :deep([data-promo-try]:focus-visible) {
  outline: 2px solid #b1ffe4;
  outline-offset: 3px;
}

.excel-promo-ru :deep([data-promo-later]) {
  --ui-btn-height: 44px;
  color: #c3cde0;
}

@media (max-width: 480px) {
  .excel-promo-ru :deep([data-slot="body"]) { padding: 28px 24px 22px; }
  .excel-promo-ru :deep([data-slot="header"]) { padding-inline: 24px; }
  .excel-promo-ru :deep([data-slot="title"]) { font-size: 28px; }
  .excel-promo-ru :deep([data-slot="footer"]) { padding: 24px; }
}
</style>
