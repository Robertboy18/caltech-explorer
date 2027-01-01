import { strapLeaves } from '../grounds/strapLeaves'

// Wilson at Del Mar. The LA B23 returns put the top at about 238.2 m,
// just inside the step in Facilities bed 280. The join between panels and
// the proportions of the bronze letters are estimates from the 2023 walk.
const x = -230.45, z = -343.32, depth = .66, height = 1.94
const bronze = 'CALIFORNIA INSTITUTE OF TECHNOLOGY'
const stone = '#f0e7d8'

const cap = ground => ground(x,z) + height

// The northwest corner of planting bed 280. The signed lawn mask keeps
// the gravel off the return at the crossing. Clear shrubs at the join,
// including those whose crowns would project through the stone.
export const chenBorder = { west:-238.17, east:-230.15, north:-346.02, south:-338.72 }
export function inChenBed(u,v) {
  return u > chenBorder.west && u < chenBorder.east+.6 &&
    v > z-4-(u > x-1.12 ? .65 : 0) && v < chenBorder.south+.21
}

const leaves = ['#778574','#7d8581','#748d71','#989879']
// Approximate offset clumps and red flowering stalks in the May walk.
// Reuse the close foliage batch. A pair of crossing strips per stem
// avoids the cost of a cylinder and keeps the bloom visible in profile.
export function chenGarden(b,ground) {
  b.fine(() => {
    for (let i=0; i<30; i++) {
      const u=-231.42-1.405*Math.floor(i/6)+.279*Math.sin(17*i)
      const v=-345.26+i%6*1.095+.336*Math.sin(9*i)
      const y=ground(u,v)-.034, h=.83+.21*Math.sin(4*i)
      strapLeaves(b,u,y,v,i,h,.84,leaves)
      // Dry, nearly upright leaves behind the broader new growth.
      for (let j=0; j<7; j++) {
        const a=j*2.39+i,c=.11*Math.cos(a),s=.11*Math.sin(a)
        const color=j%2?'#a09472':'#7c7d69'
        b.vertex(u+c+.19*s,y,v+s-.19*c,color,.52)
        b.vertex(u+c-.19*s,y,v+s+.19*c,color,.52)
        b.vertex(u+c*1.85,y+h*(.6+.19*Math.cos(3*a)),v+s*1.85,color,1.28)
      }
      for (let j=0; j<3; j++) {
        const a=i*4.4+j*2.38, r=.16+.072*Math.sin(i*21+j)
        const height=h*.63+.16*Math.sin(i*2-j)
        const c=Math.cos(a), s=Math.sin(a)
        const p=(t,w,d=0)=>[u+(t*r+d)*c-w*s,y+t*height,v+(t*r+d)*s+w*c]
        b.quad(p(0,-.008),p(0,.008),p(1,.008),p(1,-.008),'#8c775b')
        b.quad(p(0,0,-.006),p(0,0,.006),p(1,0,.006),p(1,0,-.006),'#99876a')
        if ((i+j)%3 === 0) continue
        for (const t of [.71,.84,.97]) {
          const w=t===.84 ? -.052 : .05
          b.quad(p(t-.043,0),p(t,w),p(t+.061,w*.68),p(t+.046,0),'#cf5140')
        }
      }
    }
  })
}

export function chenPanel(solid,ground) {
  solid(x-depth/2,x+depth/2,z-4,z+4,cap(ground))
}

export function chenMarker(b, ground) {
  const top = cap(ground)
  b.beam(x, top-1.22, z, depth-.018, 2.436, .029, '#a49a89')
  for (const side of [-1, 1])
    b.box(x, top-1.22, z + 2.003*side, depth, 2.44, 3.994, stone)
}

export function chenMarkerBarrier(u,v,h,pad,ground) {
  if (u < x-depth/2-pad || u > x+depth/2+pad || Math.abs(v-z) > 4+pad) return false
  if (ground ? h + ground(u,v) > cap(ground) : h > height) return false
  const dx = Math.max(0,Math.abs(u-x)-depth/2)
  const dz = Math.max(0,Math.abs(v-z)-4)
  return dx*dx + dz*dz <= pad*pad
}

function inscription(c,w,h) {
  c.font = '600 ' + Math.round(.7*h) + 'px sans-serif'
  c.letterSpacing = .062*h+'px'
  c.shadowColor = '#31241c99'
  c.shadowBlur = .052*h
  c.shadowOffsetY = .059*h
  c.fillText(bronze,w*.5,h*.5,w*.96)
}

// Small, simplified torch on the older Wilson and California plaque.
// The narrow serif-free title starts after the seal rather than below it.
function plaque(c,w,h) {
  const r = h*.338, cx = h*.463, cy = h/2
  c.save()
  c.translate(cx,cy)
  c.scale(r,r)
  c.strokeStyle = c.fillStyle
  c.lineWidth = .034
  for (const radius of [.91,1]) {
    c.beginPath()
    c.arc(0,0,radius,0,2*Math.PI)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(0,-.16)
  c.bezierCurveTo(-.37,-.31,-.09,-.59,-.05,-.73)
  c.bezierCurveTo(-.06,-.48,.12,-.46,.1,-.26)
  c.quadraticCurveTo(.18,-.36,.15,-.54)
  c.quadraticCurveTo(.31,-.25,0,-.16)
  c.fill()
  c.fillRect(-.23,-.116,.46,.075)
  c.fillRect(-.053,-.06,.106,.79)
  c.beginPath()
  c.moveTo(-.33,.72)
  c.lineTo(-.28,.28)
  c.lineTo(-.03,.13)
  c.lineTo(.18,.23)
  c.lineTo(.19,.43)
  c.lineTo(.29,.72)
  c.moveTo(-.15,.37)
  c.lineTo(.14,.37)
  c.stroke()
  c.restore()
  c.font = Math.round(h*.458) + 'px sans-serif'
  c.letterSpacing = .016*h+'px'
  c.fillText('California Institute of Technology',w*.545,h*.51,w*.864)
}

export function wilsonMarkers(sign, ground) {
  // sign() sets its lettering plane 81 mm forward of its origin.
  const u = x-depth/2+.081-.031
  const y = cap(ground)-.6-ground(u,z)
  const mark = sign(u,z,y,7.28,inscription,-Math.PI/2,null,'#4c3b30',.42,true)
  mark.name = 'Chen entrance inscription'
  // Keep the Spalding panel aligned with the west retaining wall. The
  // September 2024 walk shows a smaller, inset panel near the north end.
  const base = ground(-219.55,219)
  const plate = sign(-219.78,218.09,base+1.01-ground(-219.78,218.09),3.42,
    plaque,-Math.PI/2,'#f0ede5','#3e3d38',.45,true)
  plate.name = 'Spalding corner plaque'
}
