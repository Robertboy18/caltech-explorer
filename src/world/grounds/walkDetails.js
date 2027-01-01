import { CylinderGeometry, IcosahedronGeometry } from 'three'
const leaf=new IcosahedronGeometry(1,0)
// Open ends are hidden by the post and cap.
const flare=new CylinderGeometry(1,.5,1,16,1,true)
const iron='#332f2c'
const brown='#584131'
export function hedge(b, g, x, z, dx, dz, h = 1, flowers = false) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 2.4))
  for (let i = 0; i <= n; i++) {
    const u = x + (dx * i) / n,
      v = z + (dz * i) / n,
      y = g(u, v),
      a = i * 13.7 + x
    b.steps?.shrubs?.push([u, y, v, h])
    for (let j = 0; j < 3; j++) {
      const t = a + j * 2.094,
        H = h * (0.858 + 0.06 * Math.sin(t * 3))
      const X = u + 0.19 * Math.cos(t),
        Z = v + 0.19 * Math.sin(t)
      b.shape(
        leaf,
        X,
        y + H * 0.47,
        Z,
        0.368,
        H * 0.602,
        0.368,
        ['#384e25', '#465f2f', '#3b5424'][j],
        t,
        0.15,
      )
      if (flowers)
        b.shape(
          leaf,
          X,
          y + H * 1.142,
          Z,
          0.061,
          0.066,
          0.062,
          typeof flowers === 'string' ? flowers : j % 2 ? '#b31841' : '#ed4267',
          a,
        )
    }
  }
}

// Long tendrils collect above the piers, leaving the arch crowns visible.
export function vines(b,x,y,z,w,h){
  const phase=x*.71+z*1.37
  for(let i=0;i<w*5;i++){
    const t=(i+.5)/(w*5), a=i*12.71+phase
    const drop=h*(.18+.12*Math.sin(a*4)+.62*Math.pow(Math.cos(t*Math.PI),4))
    const u=x+t*w
    for(let j=0;j<4;j++){
      const v=y+.08-drop*j/3, d=z+.083*Math.sin(a+j)
      b.shape(leaf,u+.088*Math.cos(a*j),v,d,.226,.156+drop*.069,.166,
        ['#779341','#577933','#527332','#36532d'][j],a,.31*Math.sin(i))
      if(j===3 || i%2===0)
        b.shape(leaf,u+.12*Math.sin(a),v-.102,d+(z>100?-.134:.134),
          .145,.052,.1,j===3?'#6d8837':'#879d42',a*.7,.7*Math.sin(a))
    }
  }
}
export function rack(b,g,x,z){
  const y=g(x,z)
  for(const s of [-1,1])b.cyl(x,y+.35,z+s*.57,.031,.89,iron)
  for(const h of [.36,.79])b.box(x,y+h,z,.061,.061,1.17,iron)
}
// About .85 m tall, estimated from the film. The cap is at waist height,
// so its full width blocks the walker.
export function poolLamp(b,g,x,z){
  const y=g(x,z)
  // h0V 1253 s. Most of the height is the casing, with a short
  // illuminated section directly below the rim.
  const cap = .155
  b.contacts?.circle(x,z,cap,y-.1,y+.85)
  b.cyl(x,y+.355,z,.075,.71,brown)
  b.shape(flare,x,y+.76,z,.105,.1,.105,'#fffae3')
  b.cyl(x,y+.83,z,cap,.04,brown)
}
// The B23 clusters over Moore Walk reach 3.59 m, including the hood.
export function studyLamp(b,g,x,z) {
  const y=g(x,z)
  b.cyl(x,y+.044,z,.14,.114,'#bcb4a3')
  b.cyl(x,y+1.577,z,.058,3.036,iron)
  b.shape(flare,x,y+3.167,z,.163,.145,.163,iron)
  b.cyl(x,y+3.282,z,.171,.088,'#fff3d4')
  b.cyl(x,y+3.457,z,.267,.266,iron)
  b.contacts?.circle(x,z,.14,y-.05,y+.101)
  b.contacts?.circle(x,z,.058,y+.101,y+3.095)
  b.contacts?.circle(x,z,.267,y+3.095,y+3.59)
}

export function lamp(b,g,x,z){
  const y=g(x,z)
  b.contacts?.circle(x,z,.055,y-.1,y+3.75)
  b.cyl(x,y+1.85,z,.054,3.7,iron)
  b.cyl(x,y+3.72,z,.21,.14,'#fff3d4')
  b.cyl(x,y+3.9,z,.34,.26,iron)
}
