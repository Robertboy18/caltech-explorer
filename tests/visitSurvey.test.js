import { describe, expect, test } from 'vitest'
import { buildingSpaces } from '../src/interiors/buildingSpaces'
import {
  bakedVisits, surveyAccess, surveyFor, visitFlags,
} from '../src/together/protocol'

const optional = {
  librarySpaces:['040-1','040-2','099-1'],
  techHub:['032-1'],castGallery:['046-1'],lloydDining:['054-1'],
}

describe('shared room capability lists',()=>{
  test('every modern picker destination is advertised by exactly one generation',()=>{
    const all=Object.entries(buildingSpaces)
      .filter(([code])=>!['014','051'].includes(code))
      .flatMap(([code,list])=>list.slice(1).map((_,i)=>code+'-'+(i+1)))
    expect(all.sort()).toEqual(Object.values(optional).flat().sort())
    expect(visitFlags.slice().sort()).toEqual([...Object.keys(optional),'eastBridge','extendedVisits'].sort())
    for(const code of Object.keys(buildingSpaces)) expect(surveyFor(code)).toBeUndefined()
    expect(surveyFor('051-1')).toBeUndefined()
    expect(surveyFor('057')).toBeUndefined()
    expect(surveyFor('constructor')).toBeUndefined()
  })

  for(const [flag,rooms] of Object.entries(optional)) {
    test(flag+' is disabled even if only one survey is absent',()=>{
      for(const omit of rooms) {
        expect(surveyFor(omit)).toBe(flag)
        const flags=bakedVisits(key=>key!==omit)
        const {access}=surveyAccess(flags)
        for(const [feature,keys] of Object.entries(optional)) {
          expect(flags[feature]).toBe(feature!==flag)
          for(const key of keys) expect(access[key.slice(0,3)]).toBe(feature!==flag)
        }
        expect(access['051']).toBeUndefined()
        expect(access['014']).toBeUndefined()
      }
    })
  }

  test('room restrictions are explicit, fail closed and keep the single-key lounge separate',()=>{
    const all=bakedVisits(()=>true)
    expect(surveyAccess(all).extendedVisits).toBe(false)
    expect(surveyAccess({...all,extendedVisits:true}).extendedVisits).toBe(true)
    for(const value of [0,1,null,{},'true',[],false,undefined]) {
      const {access,extendedVisits}=surveyAccess({lloydDining:value,extendedVisits:value})
      expect(extendedVisits).toBe(false)
      expect(Object.values(access).some(Boolean)).toBe(false)
    }
  })
})
