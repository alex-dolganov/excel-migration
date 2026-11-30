<script setup lang="ts">
import { formatImporterFieldLabel } from '~/utils/importer-ui'
import { useApiStore } from '~/stores/api'

type RollbackState = { available?: boolean, status?: string, reason?: string, report?: { results?: Array<Record<string, any>> } }
const props = defineProps<{ sessionId: string, sessionStatus: string, rollback?: RollbackState }>()
const emit = defineEmits<{ changed: [] }>()
const api = useApiStore()
const { t } = useI18n()
const snapshot = ref<RollbackState | null>(null)
const state = computed(() => snapshot.value || props.rollback || {})
const confirming = ref(false)
const busy = ref(false)
const error = ref('')
const showReport = ref(false)
const reportLimit = ref(20)
const visibleReportRows = computed(() => (state.value.report?.results || []).slice(0, reportLimit.value))
let poll: ReturnType<typeof setTimeout> | undefined

async function refresh() {
  clearTimeout(poll)
  try {
    const response = await api.importRollback(props.sessionId)
    snapshot.value = response.item
    if (state.value.status === 'running') poll = setTimeout(refresh, 2500)
    else emit('changed')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('importer.rollback.error')
  }
}

async function rollbackImport() {
  busy.value = true
  error.value = ''
  confirming.value = false
  try {
    const response = await api.importRollback(props.sessionId, true)
    snapshot.value = response.item
    showReport.value = true
    if (state.value.status === 'running') poll = setTimeout(refresh, 2500)
    emit('changed')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('importer.rollback.error')
  } finally {
    busy.value = false
  }
}

function fieldNames(fields: string[] = [], titles: Record<string, string> = {}) {
  return fields.map(field => formatImporterFieldLabel(field,
    titles[field] || (/^(UF_|ufCrm)/i.test(field) ? t('importer.rollback.custom_field') : ''), t)).join(', ') || '—'
}

function downloadReport() {
  const cell = (value: unknown) => {
    let text = String(value ?? '')
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replaceAll('"', '""')}"`
  }
  const rows = [[t('importer.rollback.row'), t('importer.rollback.record'), t('importer.rollback.action'),
    t('importer.rollback.restored'), t('importer.rollback.preserved'), t('importer.rollback.error')],
  ...(state.value.report?.results || []).map(row => [row.row_number, row.record_id,
    t(`importer.rollback.actions.${row.action}`), fieldNames(row.restored_fields, row.field_titles), fieldNames(row.preserved_fields, row.field_titles), row.error || ''])]
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `rollback-${props.sessionId}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

onMounted(() => { if (state.value.status === 'running') void refresh() })
onUnmounted(() => clearTimeout(poll))
</script>

<template>
  <section v-if="sessionStatus === 'completed' || state.status" class="mt-3 border-t border-[#e5ebf2] pt-3 text-[12px] text-[#60768a]">
    <p v-if="error" role="alert" class="mb-2 text-red-700">{{ error }}</p>
    <div v-if="confirming" class="space-y-2">
      <p>{{ t('importer.rollback.confirm') }}</p>
      <div class="flex gap-2">
        <B24Button :label="t('importer.rollback.confirm_yes')" color="air-primary" size="sm" @click="rollbackImport" />
        <B24Button :label="t('importer.rollback.cancel')" color="air-tertiary" size="sm" @click="confirming = false" />
      </div>
    </div>
    <div v-else class="flex flex-wrap items-center gap-3">
      <B24Button v-if="state.available" :label="t(state.status === 'failed' ? 'importer.rollback.retry' : 'importer.rollback.start')"
        color="air-tertiary" size="sm" :loading="busy" :disabled="busy" @click="confirming = true" />
      <span v-if="state.status" role="status">{{ t(`importer.rollback.states.${state.status}`) }}</span>
      <span v-else-if="!state.available">{{ t('importer.rollback.unavailable') }}</span>
      <button v-if="state.status && state.status !== 'running'" type="button" class="underline" @click="showReport = !showReport; showReport && refresh()">
        {{ t('importer.rollback.report') }}
      </button>
    </div>
    <div v-if="showReport && state.report?.results?.length" class="mt-3 space-y-2">
      <button type="button" class="underline" @click="downloadReport">{{ t('importer.rollback.download') }}</button>
      <ul class="max-h-64 space-y-2 overflow-auto">
        <li v-for="(row, index) in visibleReportRows" :key="index" class="rounded-lg bg-[#f7f9fb] p-2">
          <p>{{ t('importer.rollback.row') }} {{ row.row_number }} · {{ t('importer.rollback.record') }} {{ row.record_id }} · {{ t(`importer.rollback.actions.${row.action}`) }}</p>
          <p v-if="row.restored_fields?.length">{{ t('importer.rollback.restored') }}: {{ fieldNames(row.restored_fields, row.field_titles) }}</p>
          <p v-if="row.preserved_fields?.length">{{ t('importer.rollback.preserved') }}: {{ fieldNames(row.preserved_fields, row.field_titles) }}</p>
          <p v-if="row.error" class="text-red-700">{{ row.error }}</p>
        </li>
      </ul>
      <button v-if="state.report.results.length > reportLimit" type="button" class="underline" @click="reportLimit += 20">
        {{ t('importer.rollback.more') }}
      </button>
    </div>
  </section>
</template>
