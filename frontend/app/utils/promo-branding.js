// Region is supplied by the authenticated backend, never inferred from UI language.
export function getPromoBrand(offer) {
  if (offer?.brand === 'bitrix24') return 'bitrix24'
  if (offer?.brand === 'alaio') return 'alaio'
  return null
}

export function translatePromoBrand(message, key, brand, locale) {
  if (typeof message !== 'string' || typeof key !== 'string' || !key.startsWith('mpPromo.') || brand !== 'bitrix24') return message
  const name = locale === 'ru' ? 'Битрикс24 Вайбкод' : 'Bitrix24 Vibecode'
  if (key === 'mpPromo.kicker') return name
  return message.replaceAll('Alaio Vibecode', name)
}
