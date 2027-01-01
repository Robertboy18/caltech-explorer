import { expect, test, vi } from 'vitest'
import { cloisterTrees, plantCloister } from '../src/world/houses/cloister'

test('the south garden has four crowns in the surveyed clusters and a clear central walk',()=>{
 const trees=[...cloisterTrees,[140,19,0,6.3]]
 const shade=vi.fn()
 plantCloister(trees,shade)
 expect(trees[2]).toEqual([140,19,0,6.3])
 const garden=trees.filter(([x,z])=>x>203 && x<231 && z>111 && z<133)
 expect(garden).toHaveLength(4)
 for (const [cx,cz,top] of [[210.8,115.56,8.13],[225.89,115.99,7.74],[211.35,125.65,7.42],[225.81,126.15,8.63]]){
   const [x,z,,h]=garden.find(([x,z])=>Math.hypot(x-cx,z-cz)<1.8)
   expect(Math.abs(h-top)).toBeLessThan(1)
   expect(Math.min(Math.abs(x-204.8),Math.abs(x-229.2),Math.abs(x-218)-3)).toBeGreaterThan(1.7)
   expect(shade.mock.calls.some(([u,v])=>u===x && v===z)).toBe(true)
 }
 expect(garden.slice(2).every(tree=>tree[6] && tree[7])).toBe(true)
})
