import * as T from 'three'
import { hideCover } from '../gameplay/hideCover'
import { lampReach } from './lighting'

// The hedge generator also emits the opaque cores, screens, contacts
// and translucent shoots. Only the two repeated ellipsoids move out of
// the static mesh. Keep the same flat normals and use the instance tint.
function mass(source) {
  const g = source.clone()
  g.computeVertexNormals()
  const n = g.attributes.position.count
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*3).fill(255),3,true))
  return g
}

const sharedRange = () => {}

export function plantCover(scene, batch, ground, material, { pieces, compact = false } = {}) {
  const tiles = new Map()
  const lit = lampReach(batch.fixtures ?? [],ground,compact)
  hideCover({
    box: batch.box.bind(batch),
    steps: batch.steps,
    contacts: batch.contacts,
    shape(g, ...pose) {
      const [x,,z,w,h,d] = pose
      if (g.type !== 'IcosahedronGeometry' || lit(x,z,Math.max(w,h,d)))
        return batch.shape(g,...pose)
      if (!tiles.has(g)) tiles.set(g, new Map())
      const groups = tiles.get(g)
      const key = Math.floor(x/40)*1024 + Math.floor(z/40)
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(pose)
    },
  },ground,pieces)

  const obj = new T.Object3D(), tint = new T.Color()
  for (const [source, groups] of tiles) {
    const full = mass(source)
    // Rotate a pair of opposite vertices to point straight up/down,
    // preserving the top of each shrub even when the leaves fade.
    const reduced = source.parameters.detail === 1
      ? mass(new T.IcosahedronGeometry(1,0).rotateX(Math.atan((Math.sqrt(5)+1)/2)).scale(1.11,1,1.06))
      : null
    for (const group of groups.values()) {
      const plant = new T.InstancedMesh(full, material, group.length)
      plant.name = 'Hedge crowns'
      plant.receiveShadow = plant.castShadow = true
      group.forEach(([x,y,z,w,h,d,c,ry=0,rz=0,rx=0],index) => {
        obj.position.set(x,y,z)
        obj.scale.set(w,h,d)
        obj.rotation.set(rx,ry,rz,'YXZ')
        obj.updateMatrix()
        plant.setMatrixAt(index,obj.matrix)
        plant.setColorAt(index,tint.set(c))
      })
      scene.add(plant)
      // Register even the small tufts for per-instance culling and
      // batching. Their original geometry already has only 20 faces.
      plant.userData.range = sharedRange
      if (!reduced) continue
      const far = new T.InstancedMesh(reduced,material,0)
      far.name = 'Distant hedge crowns'
      far.receiveShadow = far.castShadow = true
      far.instanceMatrix = plant.instanceMatrix
      far.instanceColor = plant.instanceColor
      far.count = group.length
      far.visible = false
      far.userData.range = sharedRange
      scene.add(far)
      plant.computeBoundingBox()
      plant.userData.range = (eye, low, maximum, level, fair) => {
        const radius = low ? 55 : 84
        // A round must always have the same silhouette on all devices.
        plant.visible = fair || maximum ||
          plant.boundingBox.distanceToPoint(eye) < radius + (plant.visible ? 6 : -6)
        far.visible = !plant.visible
      }
    }
  }
}
