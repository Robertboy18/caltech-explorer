import { expect, test, vi, afterEach } from 'vitest'
import { menu, describeItem, validBasket, packing } from '../src/shared/contracts/marketMenu'
import { cafe } from '../src/gameplay/cafe'
import { atRegister } from '../src/gameplay/roomRules'
import { frameFits } from '../src/together/protocol'
import { useRoomObjects } from '../src/interiors/roomObjects'

afterEach(() => {
  vi.unstubAllGlobals()
  useRoomObjects(undefined)
})

test('one selectable menu covers all four boards without prices or duplicates', () => {
  const ids = menu.map(i => i.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids).toEqual(expect.arrayContaining(['combo','pasta','espresso','croissant','chandler','watermelon','affogato','nitro','brisket','salmon-toast','freeze','smoothie','bear-claw','berry-loaf','coffee-cake','blueberry-muffin','chocolate-muffin','cookie','chocolate-cake']))
  expect(JSON.stringify(menu)).not.toMatch(/\$|price|total|payment/i)
  const combo = menu.find(i => i.id === 'combo')
  expect(combo.options[0].choices).toEqual(['Caprese','Turkey, bacon & avocado','Grilled portobello','Grilled chicken'])
  expect(describeItem('combo:20')).toContain('Grilled portobello')
  expect(describeItem('combo:20')).toContain('Ranch')
  expect(packing(['combo:20'])).toMatchObject({ pastry:true, drink:false })
  expect(packing(['combo:20','espresso'])).toMatchObject({ pastry:true, drink:true })
})
test('allow only bounded item codes and options defined for the item', () => {
  for (const bad of [null,{},[],[''],['espresso:'],['combo'],['combo:40'],['combo:00:1'],['combo:01\n'],['constructor'],['latte:00x'],[[]],['espresso', 7],Array(9).fill('espresso')])
    expect(validBasket(bad)).toBe(false)
  for(const item of menu) {
    const code = item.id + (item.options.length ? ':' + item.options.map(o => o.choices.length-1).join('') : '')
    const basket = Array(8).fill(code)
    expect(validBasket(basket)).toBe(true)
    expect(frameFits(JSON.stringify({ type:'object', action:'orderMenu', basket, command:12345678 }))).toBe(true)
  }
})
test('two tills can be reached from the customer side, with no reach into the staff aisle', () => {
  expect(atRegister({x:2.64,z:-4.4})).toBe(true)
  expect(atRegister({x:4.8,z:-4.3})).toBe(true)
  expect(atRegister({x:3.8,z:-2.54})).toBe(false)
  expect(atRegister({x:2.64,z:-4.4},false)).toBe(false)
})
test('menu selections survive re-entry and can only be picked up once', () => {
  vi.stubGlobal('document',{cookie:''})
  vi.stubGlobal('location',{href:'http://localhost/'})
  const table = {x:3.5,z:-4.3}, handoff = {x:.8,z:1}
  const shop = cafe([])
  const place = shop.action(table,0)[1]
  expect(place(['combo:20','espresso'], performance.now())).toBe(true)
  expect(place(['espresso'])).toBe(false)
  const next = cafe([])
  expect(next.service(performance.now()).pastry).toBe(true)
  expect(next.action(handoff,0)).toBeUndefined()
  const pickup = next.action(handoff,performance.now()+6000)
  expect(pickup[0]).toContain('2 items')
  pickup[1]()
  expect(cafe([]).action(handoff,performance.now()+6000)).toBeUndefined()
  document.cookie = 'caltech_order_v1=9.1.' + (Date.now()-10000)
  expect(cafe([]).action(handoff,performance.now())[0]).toContain('espresso and croissant')
})
test('a modal cannot place a stale room order into solo play', () => {
  useRoomObjects({ticket:()=>null, menu:true})
  const shop = cafe([])
  const place = shop.action({x:3.5,z:-4.3},0)[1]
  useRoomObjects(undefined)
  expect(place(['espresso'])).toBe(false)
  expect(shop.service(1)).toBeNull()
})

test('Talk holds a seated patron through small turns and respects the counter', async () => {
  const { conversation } = await import('../src/gameplay/marketTalk')
  const find = conversation([[-2.6,1.47],[-2.6,-1.98]])
  const chair = {x:-1.25,z:1.47}
  expect(find(chair,-Math.PI/2,2)).toBe(0)
  expect(find(chair,-.3,2)).toBe(0)
  expect(find(chair,Math.PI/2,2)).toBeUndefined()
  expect(find(chair,-Math.PI/2,0)).toBeUndefined()
  const cash = {x:3.86,z:-2.5}
  expect(find({x:3.5,z:-4.2},Math.PI,2,cash)).toBe('barista')
  expect(find({x:3.5,z:-4.2},Math.PI,2,{x:2.8,z:1})).toBeUndefined()
  expect(find({x:4,z:-2.1},Math.PI,2,cash)).toBeUndefined()
})

test('a grain salad cannot be both vegan and topped with chicken', () => {
  expect(validBasket(['grain:011'])).toBe(false)
})

test('alternate board choices survive ordering and pickup', () => {
  vi.stubGlobal('document',{cookie:''})
  vi.stubGlobal('location',{href:'http://localhost/'})
  const basket = ['waffle:0000011','nitro:1','salmon-toast:01']
  expect(validBasket(basket)).toBe(true)
  expect(describeItem(basket[0])).toContain('Dark chocolate sauce · Caramel sauce')
  expect(describeItem(basket[1])).toContain('24 oz')
  expect(describeItem(basket[2])).toContain('Poached egg')
  const shop = cafe([])
  expect(shop.action({x:4.3,z:-4.5},0)[1](basket,performance.now())).toBe(true)
  const restored = cafe([])
  const claim = restored.action({x:.8,z:1},performance.now()+6000)
  expect(claim[0]).toContain('3 items')
  claim[1]()
  expect(restored.action({x:.8,z:1},performance.now()+6000)).toBeUndefined()
})

test('never pass incomplete baskets to the packing station', () => {
  expect(validBasket(new Array(3))).toBe(false)
})
