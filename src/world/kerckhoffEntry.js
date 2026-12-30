import { kerckhoffHead, kerckhoffSill } from './kerckhoffPlan'

const sides=[-1,1], trim='#e1ceb5', stone='#ebddc9'
const bronze='#325c52', recess='#615143', iron='#322e2b'

// Local wall coordinates, along Wilson, up, then out. The gates and
// botanical metalwork are approximated from the 17:30 front view.
function lantern(box,tilted,u) {
  // The bottom finial clears a mounted rider under the hanging cage.
  const h=3.075
  box(u,h+.806,.112,.443,.117,.28,bronze)
  box(u,h+.963,.048,.05,.346,.374,bronze)
  box(u,h+.728,.019,.473,.502,.018,iron)
  for(const s of sides) {
    box(u,h+s*.297,.436,.044,.506,.398,bronze)
    box(u+s*.173,h,.04,.568,.509,.397,bronze)
    box(u+s*.086,h,.018,.552,.694,.026,bronze)
    for(const t of sides)
      tilted(u+.095*s,h+t*.151,.031,.355,.718,.032,bronze,s*t*.53)
    for(const t of sides)
      tilted(u+.099*s,h+t*.405,.029,.251,.506,.057,bronze,s*t*.725)
  }
  box(u,h,.307,.526,.501,.264,'#688079')
  box(u,h,.123,.334,.651,.025,'#fff3d4')
  box(u,h-.536,.091,.131,.506,.091,bronze)
  box(u,h+.493,.097,.097,.506,.097,bronze)
}

export function kerckhoffEntry(b,pos,plane,box,length,center,base) {
  const u=center, half=1.055, sill=kerckhoffSill-base, top=kerckhoffHead
  const tilt=(a,h,w,H,r,d,color,t)=>b.box(...pos(a,h,r),w,H,d,color,-Math.PI/2,t)
  // Leave the gallery opening at the south end unobstructed.
  plane(0,-4,u-half,8.22,0,'#f6f1e6')
  plane(u+half,-4,length-3.55-u-half,8.22,0,'#f6f1e6')
  plane(u-half,top,2*half,4.22-top,0,stone)
  box(u,top+.056,2*half,.112,-.732,1.728,recess)
  box(u,top+.603,3.562,1.206,.067,.145,stone)
  box(u,(sill+top)/2,half*2,top-sill,-1.557,.063,recess)
  for(const s of sides) {
    box(u+s*1.131,(top+sill-1)/2,.151,top-sill+1,-.736,1.708,'#b69c80')
    const leaf=u+s*.356
    box(leaf,sill+1.113,.702,2.224,-1.477,.095,'#271e1c')
    box(leaf,sill+1.328,.591,1.536,-1.405,.055,'#24323a')
    box(leaf,sill+.309,.57,.34,-1.407,.058,'#43332a')
    box(u+s*.072,sill+.97,.039,.27,-1.342,.091,'#b29553')
    const pier=u+s*1.32
    for(let i=0;i<7;i++)box(pier,sill+(i+.5)*(top-sill)/7,.53,(top-sill)/7-.008,.055,.167,stone)
    tilt(u+s*.941,top-.124,.468,.154,.049,.177,trim,s*.922)
    tilt(u+s*.16,top+.162,.082,.291,.169,.072,trim,s*1.046)
    lantern(box,tilt,u+s*2.03)
    const [x,y,z]=pos(u+s*2.03,3.075,.482)
    b.contacts?.box(x,z,.516,.44,0,y-.602,y+.99)

    // Corbelled balcony and tall carved strips beside the return windows.
    box(u+s*1.44,4.047,.352,.304,.292,.642,trim)
    box(u+s*1.44,3.934,.237,.222,.244,.436,trim)
    box(u+s*2.505,5.713,.324,5.956,.093,.171,trim)
    for(let i=0;i<16;i++){
      const sign=i%2 ? 1 : -1
      tilt(u+s*2.505,2.939+i*.365,.074,.346,.21,.072,stone,sign*.504)
    }
    box(u+s*2.505,2.692,.443,.182,.118,.328,stone)
    box(u+s*2.505,2.563,.257,.152,.113,.226,trim)
    box(u+s*2.505,2.451,.123,.103,.113,.175,trim)
    for(let i=0;i<3;i++) box(u+s*2.77,4.29+i*.174,.405-i*.12,.182,.154,.126,trim)
    // Basement lights under the adjacent window bays.
    box(u+s*4.74,.348,1.303,.487,.019,.082,'#5d493e')
    box(u+s*4.74,.351,1.206,.395,.065,.032,'#39484f')
    for(const j of [-1,0,1]) box(u+s*4.74+j*.291,.351,.034,.395,.097,.038,iron)
  }
  // The small plate sits below the right lantern. No assumed wording.
  box(u+2.051,1.362,.545,.273,.053,.112,'#302a24')
  for(const y of [1.317,1.395])box(u+2.051,y,.394,.018,.112,.019,'#c0a373')
  box(u,top-.112,.027,.215,-.735,.027,iron)
  box(u,top-.276,.142,.176,-.735,.145,'#fff3d4')
  for(const y of [top-.386,top-.171])box(u,y,.219,.048,-.735,.22,iron)
  box(u,4.221,3.522,.215,.43,1.118,trim)
  box(u,4.356,3.646,.082,.453,1.145,stone)
  for(let j=-11;j<=11;j++)box(u+j*.147,4.204,.066,.131,1.012,.086,stone)
  for(const y of [4.479,5.228])box(u,y,3.389,.052,.963,.058,iron)
  for(let j=-10;j<=10;j++)box(u+j*.166,4.793,.027,.861,.966,.032,iron)
  for (const j of [-1,0,1]) for(const s of sides)
    tilt(u+j*1.46+s*.084,4.844,.04,.648,.983,.059,iron,s*.347)
}

// Trees flanking the front steps are missing from the paving polygons.
// Heights fit the two LA B23 crowns. Pit size and stem locations are
// estimates from the side and front views of the Wilson approach.
export function entryTrees(trees,shade,disk) {
  for(const tree of [
    [-215.244,58.47,0,10.51,.012,-.062,false,.721],
    [-215.773,70.436,3,7.056,.027,.029,false,.857],
  ]) {
    const [x,z]=tree
    disk(x,z,1.023,'#96775c')
    shade(x,z,2.556,'#332a1c89','#382c1b38')
    trees.push(tree)
  }
}
