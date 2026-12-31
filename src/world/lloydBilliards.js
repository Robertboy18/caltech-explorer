// The late 2025 house gallery shows the two triangles on the blond
// rack between the tall windows. Leave the drapes visible behind it.
export function cueRack(k) {
  const rack=k.fixture(1.27,-k.d+.484,0)
  const maple='#c99051', trim='#784526'
  rack.solid(0,.022,.751,.219,true,1.99)
  rack.box(0,.988,-.029,.744,1.976,.051,maple,'wood')
  for (const y of [.046,1.348,1.949])
    rack.box(0,y,.036,.753,.069,.185,'#926238','wood')
  for (const s of [-1,1]) {
    rack.box(s*.358,.979,.033,.038,1.956,.148,'#b27a45','wood')
    const x=s*.171
    rack.box(x,1.831,.011,.027,.026,.075,'#604937','metal')
    rack.box(x,1.831,.032,.289,.022,.04,trim,'wood')
    for (const t of [-1,1])
      rack.box(x+t*.071,1.708,.032,.022,.289,.041,trim,'wood',0,0,-t*Math.PI/6)
  }
  for(let i=0;i<8;i++) {
    const x=(i-3.5)*.081
    rack.drum(x,.436,.071,.029,.73,.029,i%2?'#4f2b21':'#443634','wood')
    rack.drum(x,1.146,.071,.016,.705,.016,'#edd499','wood')
    rack.drum(x,1.506,.071,.016,.021,.016,'#353535','metal')
  }
}

// Silver pocket castings over walnut strips. Stop short of each pocket.
export function railCorners(k,z) {
  const edge='#b6b6b1'
  for (const s of [-1,1]) {
    // Rubber lip on the rail side, leaving an open throat at the felt.
    for (const x of [-1.304,0,1.304]) for (let i=-3;i<=3;i++) {
      const a=i*Math.PI/7
      k.box(x+.074*Math.sin(a),.851,z+s*(.658+.074*Math.cos(a)),
        .038,.148,.018,'#19181a','matte',s*a)
    }
    k.box(s*1.37,.909,z,.131,.006,1.119,'#77452b','wood')
    k.box(0,.907,z+s*.767,.21,.019,.061,edge,'metal')
    for (const t of [-1,1]) {
      k.box(t*.661,.909,z+s*.711,1.105,.006,.119,'#845439','wood')
      k.box(t*1.412,.849,z+s*.673,.079,.14,.241,edge,'metal')
      k.box(t*1.294,.85,z+s*.767,.164,.139,.066,edge,'metal')
    }
  }
}
