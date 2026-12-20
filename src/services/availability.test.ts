import test from 'node:test'
import assert from 'node:assert/strict'
import { brand } from '../data/brand.ts'
import { masterError, mastersOf, parse, parseAmount, serviceError, spanError } from './availability.ts'

test('bozuk veya kısmi kayıt varsayılana döner', () => {
  const empty = parse(null)
  assert.deepEqual(parse('{bozuk'), empty)
  assert.deepEqual(parse('{"interval":7,"week":[null,{"open":"21:00","close":"09:00"}],"special":{"x":null,"2026-12-25":{"open":"9"}},"services":[{"id":"a","name":" ","minutes":30,"price":5}],"masters":[{"id":"x","name":" ","years":3}],"offer":" ","shop":{"mode":"x"},"closedSlots":5}'), empty)
  assert.deepEqual(parse('{"closedSlots":{"2026-12-21":["10:00",3,"99:99"]}}').closedSlots, { '2026-12-21': ['10:00'] })
})

test('geçerli kayıt aynen okunur', () => {
  const a = { shop: { mode: 'closed', date: '2026-12-21' }, mastersOff: { mert: 'İzinli' }, week: [null, ...Array(6).fill({ open: '10:00', close: '20:00' })], special: { '2026-12-25': null, '2026-12-31': { open: '09:00', close: '15:00' } }, services: [{ ...brand.services[0], price: 500, active: false }], masters: [{ ...brand.masters[0], name: 'Işık Öz', initials: 'IÖ' }], offer: 'Paket {avantaj}', interval: 45, closedSlots: { '2026-12-21': ['10:45'] } }
  assert.deepEqual(parse(JSON.stringify(a)), a)
})

test('panel boş ad, hatalı tutar ve ters saat kabul etmez', () => {
  assert.deepEqual(['500', ' 1.850 ', '0'].map(parseAmount), [500, 1850, 0])
  assert.deepEqual(['', '-50', '450,50', '1.85', 'abc'].map(parseAmount), [null, null, null, null, null])
  const ok = { name: 'Kesim', minutes: 30, price: 500 }
  assert.equal(serviceError(ok), null)
  for (const bad of [{ name: '  ' }, { price: null }, { price: -1 }, { minutes: 0 }]) assert.ok(serviceError({ ...ok, ...bad }))
  assert.equal(spanError({ open: '09:00', close: '15:00' }), null)
  for (const bad of [{ open: '09:00', close: '09:00' }, { open: '21:00', close: '09:00' }, { open: '', close: '09:00' }]) assert.ok(spanError(bad))
})

test('usta listesi yoksa varsayılanlar, eksik alanlı usta boş bilgiyle gelir', () => {
  assert.equal(mastersOf(parse('{}')), brand.masters)
  assert.equal(mastersOf(parse('{"masters":[]}')), brand.masters)
  assert.deepEqual(mastersOf(parse('{"masters":[{"id":"u-1","name":"Can","years":0},{"id":"u-2"}]}')), [{ id: 'u-1', name: 'Can', role: '', years: 0, focus: [], note: '', days: '' }])
  assert.equal(masterError({ name: 'Can', years: 0 }), null)
  for (const bad of [{ name: ' ', years: 1 }, { name: 'Can', years: null }, { name: 'Can', years: 81 }]) assert.ok(masterError(bad))
})
