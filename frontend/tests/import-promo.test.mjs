import test from 'node:test'
import assert from 'node:assert/strict'
import { getImportPromoSubject } from '../app/utils/import-promo.js'

test('promo is offered only for a completed import with successful rows', () => {
  const completed = { id: 'import-42', status: 'completed', successful_rows: 1 }
  assert.equal(getImportPromoSubject(completed), 'import-42')
  for (const status of ['draft', 'uploaded', 'validated', 'ready', 'running', 'failed', 'cancelled']) {
    assert.equal(getImportPromoSubject({ ...completed, status }), '')
  }
  for (const successful_rows of [0, -1, undefined, 'invalid']) {
    assert.equal(getImportPromoSubject({ ...completed, successful_rows }), '')
  }
  assert.equal(getImportPromoSubject({ ...completed, rollback_status: 'completed' }), '')
  assert.equal(getImportPromoSubject({ ...completed, rollback: { status: 'running' } }), '')
  assert.equal(getImportPromoSubject({ ...completed, id: '../../foreign' }), '')
  assert.equal(getImportPromoSubject(null), '')
})

test('synchronous import and retry reports use result counters and session_id', () => {
  const report = { session_id: 'import-42', status: 'completed', created_rows: 2, updated_rows: 0, results: [] }
  assert.equal(getImportPromoSubject(report), 'import-42')
  assert.equal(getImportPromoSubject({ ...report, created_rows: 0, updated_rows: 1 }), 'import-42')
  assert.equal(getImportPromoSubject({ ...report, created_rows: 0, updated_rows: 0, skipped_rows: 2 }), '')
  assert.equal(getImportPromoSubject({ ...report, created_rows: 'invalid' }), '')
})
