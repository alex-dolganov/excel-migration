import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const map = readFileSync(new URL('../i18n/i18n.map.ts', import.meta.url), 'utf8')
const files = [...map.matchAll(/file: '([^']+\.json)'/g)].map(match => match[1])
assert.ok(files.length, 'No supported locales found in i18n.map.ts')
const copyKeys = ['line1', 'line2', 'body', 'cta']
const keys = [
  'logoAlt', 'kicker', 'later', 'privacyLink', 'privacyNotice', 'back',
  ...['a', 'b', 'c'].flatMap(variant => copyKeys.map(key => `${variant}.${key}`))
]

for (const file of files) {
  test(`promo copy is complete in supported locale ${file}`, () => {
    const { mpPromo } = JSON.parse(readFileSync(new URL(`../i18n/locales/${file}`, import.meta.url), 'utf8'))
    for (const key of keys) {
      const value = key.split('.').reduce((node, part) => node?.[part], mpPromo)
      assert.equal(typeof value, 'string', `${file}: missing mpPromo.${key}`)
      assert.ok(value.trim(), `${file}: empty mpPromo.${key}`)
    }
  })
}
