// Visible public features only. The Hameetman gallery shows the red threshold,
// pale suspended rafts and espresso island. The older Chandler photo documents
// a curved serving line and stainless cases. Dimensions and circulation estimated.
export function diningRoom({ box, solid, sign, table, chair, W, D, H }, red) {
  const steel = '#a5adb1', dark = '#26272b', white = '#f4f1e9'
  const crimson = '#c21622', maple = '#cd945b'
  const light = (x,y,z,w,d) => box(x,y,z,w,.045,d,'#fff8e6',0,'lit')
  const counter = (x,z,w,d,color) => {
    solid(x,z,w,d)
    box(x,.09,z,w-.12,.18,d-.1,dark)
    box(x,.55,z,w,.91,d,color)
    box(x,1.03,z,w+.08,.065,d+.07,white)
  }
  // Keep the central entry and return aisle clear.
  for (const s of [-1,1]) {
    box(1.29*s,1.52,D-.22,.27,3.04,.36,red ? crimson : dark)
    box(.65*s,1.09,D-.3,.94,.05,.055,steel)
    for (const z of [-1.45,1.22,3.95]) {
      const x = s*(W-1.54)
      table(x,z,1.55,maple)
      for (const dir of [-1,1]) chair(x,z+dir*.91,maple,dir)
    }
    for (let i=-2;i<=2;i++) {
      box(s*3.3,H-.28,i*3.12,.034,.55,.034,steel)
      if(red)light(s*3.3,H-.55,i*3.12,2.4,.075)
      else box(s*3.3,H-.55,i*3.12,.39,.093,.39,'#fff7dc',0,'pot')
    }
  }
  box(0,3.1,D-.22,2.84,.26,.36,red ? crimson : dark)
  box(0,.014,D-1.2,2.42,.025,1.85,red ? crimson : '#544737')
  for (const x of [-4.3,.6,4.2]) {
    box(x,H-.19,0,.35,.33,D*2,dark)
    for(let i=-D+1;i<D;i+=1.5) box(x,H-.19,i,.37,.35,.043,'#515257')
  }
  if (red) {
    counter(-1.36,-3.63,6.1,1.58,white)
    sign(-3.14,.58,-2.819,1.35,.56,'R │ D',white,crimson)
    box(-1.36,.134,-2.83,6.1,.042,.051,'#bf9b6c')
    // Suspended canopy, edge strips and suspended task lighting.
    for (const x of [-3.88,1.18])
      for (const z of [-4.68,-2.62]) box(x,3.47,z,.026,1.06,.026,steel)
    box(-1.35,2.96,-3.65,6.68,.14,2.8,white)
    for (const z of [-4.62,-3.65,-2.68]) {
      box(-1.35,2.83,z,5.82,.13,.14,steel)
      light(-1.35,2.75,z,5.74,.13)
    }
    // Espresso machine with group heads, stacked cups, grinders and till.
    box(-2.6,1.39,-3.52,1.4,.65,.61,steel)
    box(-2.6,1.48,-3.2,1.3,.31,.065,dark)
    for (const x of [-3,-2.6,-2.2]) {
      box(x,1.31,-3.1,.062,.076,.31,steel)
      for (let j=0;j<3;j++) box(x,1.76+j*.062,-3.57,.16,.1,.16,white,0,'pot')
    }
    for (const x of [-3.7,-1.56]) {
      box(x,1.34,-3.62,.31,.56,.36,dark)
      box(x,1.73,-3.62,.29,.29,.29,'#714930',0,'pot')
    }
    box(.14,1.24,-3.21,.06,.36,.06,dark)
    box(.14,1.49,-3.21,.57,.37,.082,dark)
    box(.14,1.49,-3.16,.52,.31,.024,'#526470')
    for(let i=0;i<6;i++) box(.7+i*.14,1.2,-3.34,.11,.3,.11,
      ['#cc6a1c','#519179','#e7bf7e'][i%3],0,'pot')
    solid(2.38,-2.76,.55,.45)
    box(2.38,.6,-2.76,.05,1.2,.05,steel)
    box(2.38,.045,-2.76,.53,.07,.53,steel,0,'pot')
    box(2.38,1.31,-2.77,.93,.62,.055,'#243c4d')
    for(const x of [2.18,2.58]) {
      box(x,1.31,-2.73,.34,.49,.037,white)
      for(let j=0;j<7;j++)box(x,1.48-j*.054,-2.703,j%3?.21:.258,.018,.022,j%3?steel:crimson)
    }
    // Refrigerated cases behind the bar, then the stainless work surface.
    counter(-1.2,-D+.74,2*W-4,1.08,steel)
    for (let i=-3;i<=2;i++){
      const x = i*1.34
      box(x,1.89,-D+.29,1.33,1.68,.45,dark)
      for (let j=0;j<4;j++){
        box(x,1.13+j*.38,-D+.55,1.31,.043,.52,steel)
        for (let k=-3;k<=3;k++) {
          const color=['#b33c31','#e69934','#438575','#e7dec9'][(i+j+Math.floor(k/2)+8)%4]
          box(x+k*.16,1.28+j*.38,-D+.59,.122,.24,.123,color,0,'pot')
          box(x+k*.16,1.42+j*.38,-D+.59,.075,.062,.075,white,0,'pot')
        }
      }
      box(x,2.67,-D+.67,1.25,.044,.084,'#fffae6',0,'lit')
    }
  } else {
    // The documented public serving area, without assigning current menus.
    for (let i=-2;i<=2;i++) {
      const x = 1.95*i, z = -3.18 - i*i*.23
      counter(x,z,1.94,1.41,i%2 ? '#c9a984' : '#e7d0aa')
      box(x,1.09,z,2,.09,1.52,'#5b4b3b')
      for(const s of [-1,1])box(x+s*.48,.55,z+.71,.93,.89,.04,s*i>0?'#e3c186':'#f6edd3')
      for(const s of [-1,1]) box(x+s*.86,1.37,z,.048,.54,.05,steel)
      box(x,1.67,z,1.94,.07,.86,steel)
      for(let j=-1;j<=1;j++) box(x+j*.57,1.2,z,.48,.1,.49,'#696a62')
      box(x,2.86,z,2.02,.41,1.86,'#e9bd72')
      light(x,2.64,z,1.8,.37)
      box(x,3.54,z,.055,1,.055,steel)
      // Narrow curved ledge and stools on the public side of the cases.
      if (!i) continue
      const ledge=z+1.64
      solid(x,ledge,1.99,.52)
      box(x,1.04,ledge,2,.08,.52,steel)
      box(x,.52,ledge,.075,1,.075,steel,0,'pot')
      solid(x,ledge+.6,.52,.52)
      box(x,.71,ledge+.6,.52,.12,.52,i%2?'#718d81':'#b7a246',0,'pot')
      box(x,.34,ledge+.6,.084,.69,.084,steel,0,'pot')
      box(x,.045,ledge+.6,.42,.07,.42,steel,0,'pot')
    }
    counter(0,-D+.74,2*W-1.2,1.08,steel)
    for (const x of [-4.5,-1.5,1.5,4.5]){
      box(x,2.21,-D+.19,2.81,2.34,.35,steel)
      box(x,1.64,-D+.4,2.52,1.04,.13,'#484642')
      box(x,2.26,-D+.8,2.83,.41,1.58,steel)
      light(x,2.03,-D+1,2.48,.2)
    }
  }
}
