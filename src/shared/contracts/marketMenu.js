// Ticket codes are saved in a cookie and replicated by the room. Preserve
// existing indices when adding choices to an option.
const choice = (name, ...choices) => ({ name, choices })
const toggle = name => choice(name, 'No', 'Yes')
const ham = toggle('Smoked ham'), egg = toggle('Poached egg'), bacon = toggle('Bacon')
const chicken = toggle('Chicken breast'), vegan = toggle('Vegan option')
const portion = choice('Portion', 'Full', 'Side')
const bread = choice('Bread', 'House bread', '7-grain', 'Gluten-free', '9-grain')
const side = choice('Side', 'Potato chips', 'Whole fruit')
const cheese = toggle('Substitute vegan cheddar')
const hot = choice('Size','8 oz','12 oz','16 oz'), cold = choice('Size','16 oz','24 oz')
const extras = [choice('Milk','House recipe','Soy milk','Almond milk','Oat milk'),
  toggle('Espresso shot'),toggle('Syrup'),toggle('Chocolate')]
const salad = ['Ranch','Marketplace grain','Roasted sweet potato','Watermelon & feta','Salmon avocado','Summer berry & blue']
const halves = ['Caprese','Turkey, bacon & avocado','Grilled portobello','Grilled chicken']
export const menu = []
function section(category, drink = false) {
  return (id, name, ...options) => menu.push({ id, name, category, drink, options })
}

const breakfast = section('Breakfast')
breakfast('avocado','RDM avocado toast',ham,egg)
breakfast('salmon-toast','Seasonal salmon avocado toast',ham,egg)
breakfast('tomate','Pan con tomate',egg)
breakfast('breakfast','Breakfast sandwich',ham,bacon)
breakfast('shakshuka','Shakshuka',ham,bacon)
breakfast('blueberry','Blueberry waffles')
breakfast('mornay','Eggs Mornay')
breakfast('huevos','Huevos rancheros')

const deli = section('Sandwiches')
deli('combo','Half sandwich & side salad',choice('Half sandwich',...halves),choice('Side salad',...salad))
deli('hummus','Hummus',side,bread,vegan)
deli('red-tofu','The Red Tofu sandwich',side,bread,vegan)
deli('grilled-cheese','Grilled cheese',side,bread,cheese)
deli('pork','Sweet chili pulled pork',side,bread)
deli('caprese',halves[0],side,bread,cheese,chicken)
deli('turkey',halves[1],side,bread,cheese)
deli('portobello',halves[2],side,bread,vegan)
deli('chicken',halves[3],side,bread,cheese)
deli('smoked-tofu','Smoked tofu',side,bread,cheese)
deli('brisket','Smoked brisket torta',side,bread,cheese)

const plates = section('Salads & pasta')
plates('ranch',salad[0]+' salad',portion,chicken)
plates('grain',salad[1]+' salad',portion,choice('Preparation','House recipe','Vegan option','Chicken breast'))
plates('yam',salad[2]+' salad',portion,vegan)
plates('watermelon',salad[3]+' salad',portion)
plates('salmon',salad[4]+' salad',portion)
plates('berry',salad[5]+' salad',portion,chicken)
plates('pasta','Daily pasta with garlic toast',choice('Pasta','Vegetarian','With meat'),
  toggle('Spinach'),toggle('Mushrooms'),toggle('Tofu'))

const coffee = section('Hot drinks',true)
coffee('espresso','Espresso')
for (const [id, label] of [
  ['coffee','Brewed coffee'],['mocha','Mocha'],['latte','Latte'],['cappuccino','Cappuccino'],
  ['americano','Americano'],['cocoa','Hot chocolate'],['matcha','Matcha latte'],
  ['steamer','Steamer'],['chai','Chai tea latte'],['fog','Vanilla London Fog'],
]) coffee(id,label,hot,...extras)
coffee('macchiato','Macchiato')
coffee('tea','Hot tea')
coffee('cortado','Cortado')
coffee('flat-white','Flat white')

const ice = section('Cold drinks',true)
ice('cold-brew','Cold brew coffee',cold,...extras)
ice('nitro','Nitro cold brew',cold)
ice('iced-tea','Iced tea',cold,choice('Tea','Black','Green'))
ice('iced-americano','Iced Americano',cold,...extras)
ice('iced-latte','Iced latte',cold,...extras)
ice('iced-matcha','Iced matcha latte',cold,...extras)
ice('iced-mocha','Iced mocha',cold,...extras)
ice('iced-chai','Iced chai tea latte',cold,...extras)
ice('freeze','Brain Freeze',cold,choice('Flavor','Vanilla','Caramel','Chocolate'))
ice('matcha-freeze','Brain Freeze matcha',cold)
ice('lemonade','Lemonade',cold)
ice('palmer','Arnold Palmer',cold)
ice('matcha-lemonade','Matcha lemonade',cold)
ice('seasonal','Seasonal drink',cold)
ice('smoothie','Seasonal smoothie',cold)

const dessert = section('Bakery & dessert')
dessert('croissant','Butter croissant')
// The display case has its own labels in addition to the printed boards.
dessert('bear-claw','Bear claw')
dessert('blueberry-muffin','Blueberry muffin')
dessert('chocolate-muffin','Chocolate muffin')
dessert('coffee-cake','Coffee cake')
dessert('cookie','Chocolate chip cookie')
dessert('chocolate-cake','Chocolate cake')
dessert('berry-loaf','Berry loaf')
dessert('waffle','Sweet waffle',...['Nutella','Whipped cream','Fresh berries','Sliced bananas','Chocolate chips',
  'Dark chocolate sauce','Caramel sauce'].map(toggle))
dessert('chandler','Fresh-baked Chandler pie',choice('Filling','Apple','Blueberry','Pumpkin','Pecan'),toggle('À la mode'))
dessert('affogato','Affogato')

const byId = new Map(menu.map(item => [item.id,item]))
export const ticketLimit = 8
export function itemCode(item, selections) {
  return item.id + (selections.length ? ':' + selections.join('') : '')
}
function itemFor(code) {
  if (typeof code !== 'string' || code.length > 36) return
  const [id,digits] = code.split(':')
  const item = byId.get(id)
  if (!item) return
  if (!item.options.length) return code === id ? item : undefined
  if (digits?.length !== item.options.length || code !== id+':'+digits ||
      !item.options.every((o,i) => Object.hasOwn(o.choices, digits[i]))) return
  return item
}
export function validBasket(basket) {
  return Array.isArray(basket) && basket.length > 0 && basket.length <= ticketLimit &&
    Array.from(basket).every(itemFor)
}
export function describeItem(code) {
  const item = itemFor(code)
  if (!item) return ''
  const digits = code.slice(item.id.length+1)
  const labels = item.options.flatMap(({name,choices},i) => {
    const label = choices[digits[i]]
    return label === 'No' || label.startsWith('House ') ? [] : [label === 'Yes' ? name : label]
  })
  return [item.name,...labels].join(' · ')
}
export function packing(basket) {
  return { pastry: basket.some(c => !itemFor(c).drink), drink: basket.some(c => itemFor(c).drink) }
}
