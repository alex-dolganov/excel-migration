import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getPromoBrand, translatePromoBrand } from '../app/utils/promo-branding.js'

test('only an explicit backend brand enables a regional offer', () => {
  assert.equal(getPromoBrand({ brand: 'bitrix24' }), 'bitrix24')
  assert.equal(getPromoBrand({ brand: 'alaio' }), 'alaio')
  for (const offer of [null, {}, { brand: 'unknown' }, { locale: 'ru' }]) {
    assert.equal(getPromoBrand(offer), null)
  }
})

const map = readFileSync(new URL('../i18n/i18n.map.ts', import.meta.url), 'utf8')
const files = [...map.matchAll(/file: '([^']+\.json)'/g)].map(match => match[1])
function strings(node, prefix = 'mpPromo') {
  return Object.entries(node).flatMap(([key, value]) => typeof value === 'string'
    ? [[`${prefix}.${key}`, value]] : strings(value, `${prefix}.${key}`))
}

test('RU branding removes Alaio from all supported languages while international copy stays intact', () => {
  assert.ok(files.length)
  for (const file of files) {
    const { mpPromo } = JSON.parse(readFileSync(new URL(`../i18n/locales/${file}`, import.meta.url), 'utf8'))
    const locale = file.replace('.json', '')
    for (const [key, text] of strings(mpPromo)) {
      const russian = translatePromoBrand(text, key, 'bitrix24', locale)
      assert.doesNotMatch(russian, /alaio/i, `${file}: ${key}`)
      assert.equal(translatePromoBrand(text, key, 'alaio', locale), text)
    }
  }
  assert.equal(translatePromoBrand('Alaio Vibecode', 'mpPromo.logoAlt', 'bitrix24', 'ru'), 'Битрикс24 Вайбкод')
  assert.equal(translatePromoBrand('Alaio Vibecode', 'mpPromo.logoAlt', 'bitrix24', 'en'), 'Bitrix24 Vibecode')
  assert.equal(translatePromoBrand('Alaio Vibecode', 'other.text', 'bitrix24', 'ru'), 'Alaio Vibecode')
  assert.equal(translatePromoBrand('Alaio Vibecode', undefined, 'bitrix24', 'ru'), 'Alaio Vibecode')
})
