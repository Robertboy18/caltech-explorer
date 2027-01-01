import { windowFilter } from '../engine/windowFilter'
import { mappedLighting, highlights } from './finishMaps'
import { wallFinish } from './materialPreview'
import { grain, joints } from './grain'
import { receiveBikeShadow } from '../engine/bikeShadow'
import { storefrontShader, terraceReflection } from './terraceReflection'
import { patioTeak, umbrellaOrange } from '../world/grounds/commons'
import { athleticsPaint, shelterCloth } from '../world/athletics/tennis'
import * as T from 'three'

// Synthetic panorama for distant reflections. Generated on startup without photos.
function skyline() {
  let a = document.createElement('canvas')
  a.width = 2048
  a.height = 512
  const g = a.getContext('2d')
  let seed = 245
  function rnd() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const sky = g.createLinearGradient(0, 0, 0, 512)
  for (const [s, c] of [
    [0, '#4e87ab'],
    [0.27, '#9dcee5'],
    [0.45, '#e1edf1'],
    [0.5, '#dadabf'],
    [0.56, '#86927e'],
    [0.75, '#64766c'],
    [1, '#aa9f8f'],
  ])
    sky.addColorStop(s, c)
  g.fillStyle = sky
  g.fillRect(0, 0, 2048, 512)
  for (let x = 0; x < 2048; x += 30) {
    const h = 16 + rnd() * 9
    g.fillStyle = '#6c828c'
    g.fillRect(x, 256 - h, 31, h)
  }
  for (let x = 20; x < 2048; x += 145 + rnd() * 160) {
    let h = 32 + rnd() * 64,
      w = 64 + rnd() * 150
    g.fillStyle = rnd() < 0.5 ? '#ddc69f' : '#999282'
    g.fillRect(x, 256 - h, w, h)
    g.fillStyle = '#454b43'
    for (let u = 6; u < w - 6; u += 11)
      for (let y = 248 - h + 16; y < 248; y += 15) g.fillRect(x + u, y, 6, 9)
  }
  for (let i = 0; i < 97; i++) {
    let x = rnd() * 2048,
      y = 224 - rnd() * 54,
      r = 11 + rnd() * 33
    g.fillStyle = '#483b27'
    g.fillRect(x - 2, y, 4, 269 - y)
    for (let j = 0; j < 402; j++) {
      const t = rnd() * 6.283,
        d = Math.sqrt(rnd()) * r
      g.fillStyle = ['#243f37', '#425634', '#3d4f34', '#64743b', '#20372d'][
        j % 5
      ]
      g.beginPath()
      g.arc(x + Math.sin(t) * d, y + Math.cos(t) * d, rnd() * 2.9 + 1, 0, 6.29)
      g.fill()
    }
  }
  // Soften the hard horizon of the reflected lawn with a second, lower
  // layer of garden foliage. Keep it independent of the tree layout seed.
  for (let i=0;i<380;i++){
    const x=rnd()*2048, y=257+12*Math.sin(x*.025)
    g.fillStyle=['#36483d','#516247','#667558','#425543'][i%4]
    g.beginPath()
    g.ellipse(x,y,6+22*rnd(),4+12*rnd(),0,0,Math.PI*2)
    g.fill()
  }
  const map = new T.CanvasTexture(a)
  map.wrapS = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
const surface = new Set([
  '#40505a', '#526070', '#405253', // Throop Memorial Garden labs
  '#27353c', '#93a9aa', // Linde west entrance and steel casements
  '#405155', // Bridge Annex
  '#626565', // Beckman Institute
  '#374955', // South Houses
  '#526357', '#405b65', // Schlinger behind the sunshades
  '#384447', // Beckman Labs and Baxter
  '#282d30', '#b9cbd3', // Beckman Auditorium entrance and ticket windows
  '#27343b', // Holliston windows and entry glazing
  '#688399', '#2e4044', // Morrisroe
  '#26383e', '#304047', '#38454a', '#384b51', '#63777d', '#79898c', // Dining
  '#415c6b',
  '#527483',
  '#466875',
  '#4e7783',
  '#374449',
  '#364543',
  '#276c71',
  '#567691',
  '#797966',
  '#68899c',
  '#315565',
  '#344454',
  '#42525c',
  '#4f6470',
  '#384a53',
  '#243440',
  '#517383',
  '#3c5b64',
  '#28424b',
])
const finishes = new Map([...surface].map((c) => [c, 1]))
for (const c of patioTeak) finishes.set(c, 21)
// Satin door frames share the metal atlas without the weathering on exposed zinc.
for (const c of ['#c6c8c4', '#bbb9b1', '#9fabb9']) finishes.set(c, 22)
for (const c of [
  '#874e3e', '#744638', '#9e6050', '#855142', '#915848', '#804437', '#a56550', '#935443', '#9f6251',
  '#7c534c', '#6f4943', // Muted mahogany sheets on Chen.
  '#ab683c',
  '#bf8052',
  '#be875f',
  '#a9774d',
  '#915435',
  '#a66a41',
  '#bf8959',
])
  finishes.set(c, 2)
for (const c of [
  '#49443e', // Terrace umbrella fittings.
  '#817d72',
  '#333738',
  '#989894',
  '#e8e9e7',
  '#a7b3b7',
  '#f3f6f4',
  '#343537',
  '#303b40',
  '#a2a6a1',
  '#b1b6b4',
])
  finishes.set(c, 3)
for (const c of [
  '#6f685d',
  '#a69c84',
  '#787369',
  '#746659',
  '#8d8575',
  '#b0aaa2',
  '#615e55',
])
  finishes.set(c, 4)
// Dark solar-control glazing on Caltech Hall.
// Deep blue solar glass on Ginsburg and the Downs–Lauritsen link.
finishes.set('#223353',7)
finishes.set('#182c50',5)
finishes.set('#243046',5)
finishes.set('#333842',5)
finishes.set('#494b4e',5)
// Behavioral Biology. Carry the bronze door reflection across the folded
// transom and the six tinted bands up to the dark reveal at the eave.
for (const c of ['#393635','#28313d','#323e4d','#3c4b5d','#485a6f','#3d4c5e','#303c4c'])
  finishes.set(c,5)
// Glazing recessed below Catalina's timber galleries.
finishes.set('#232323',17)
finishes.set('#262727',17)
finishes.set('#242625',18)
// Screened glass by the Bechtel entrance on Moore Walk.
finishes.set('#627b70',17)
finishes.set('#91a493',17)
finishes.set(umbrellaOrange,19)
for (const c of [athleticsPaint, shelterCloth]) finishes.set(c,19)
finishes.set('#29262a',5) // Bronze-framed glass doors at Braun Athletic Center.
finishes.set('#794837',6)
// Through-glass views into a furnished room and smooth rainscreen panels.
finishes.set('#92babc',8)
finishes.set('#f8f7f2',9)
finishes.set('#f9f3da',10)
// Coarse, exposed aggregate on Baxter and the cast bronze by the ponds.
finishes.set('#d5c3a3', 11)
finishes.set('#bab6aa', 11) // Throop dedication stone
finishes.set('#cfd0ca', 11) // Name wall at Wilson and California
finishes.set('#c4b8a9', 24) // Aggregate across the reflecting pool
// Broad Center's coursed limestone. Block sizes are estimated from 2011 photos.
finishes.set('#f1e9d6', 20)
for (const c of [
  '#576365', '#48565a', '#424e56', '#2b4040', '#566466',
  '#716e6b', '#42504c', '#59726b', '#608178',
]) finishes.set(c, 12)
// Recessed, varnished door leaves on the South House vestibules.
finishes.set('#54302a', 13)
finishes.set('#6c4236', 13)
finishes.set('#a46746',15) // North side of Olive Walk, brick planter walls.
finishes.set('#96704d',16) // Dry mulch in the raised beds.
// Burnished metal on the historic carriage.
for (const c of ['#8f5440','#653a30','#b6805e','#5a4639','#766458','#937e62']) finishes.set(c, 14)
// Polished granite at the base of Caltech Hall.
finishes.set('#2c2d30', 23)
export function isWindow(value) {
  const pane = value & 31
  return pane === 1 || pane === 5 || pane === 6 || pane === 7 || pane === 17 || pane === 18
}
export const reflects = (color) => finishes.get(color) || 0
let panorama
export function environment() {
  return (panorama ??= skyline())
}
export function glazing(shader, centerGrade) {
  receiveBikeShadow(shader, 'pointOnWall')
  mappedLighting(shader, 'wall')
  shader.uniforms.grain = { value: grain() }
  shader.uniforms.environmentStrip = { value: environment() }
  shader.uniforms.terraceAtlas = { value: terraceReflection() }
  shader.uniforms.hameetmanY = centerGrade
  const io = 'varying float finishId; varying vec3 pointOnWall; varying vec3 sash;\n'
  shader.vertexShader =
    io +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       // The glass flags travel with the finish index. See finishShader().
       finishId=mod(finish.y,32.);
       sash=mod(floor(finish.y/vec3(64.,128.,32.)),2.);
       pointOnWall=position;`,
    ).replace(
      '#include <shadowmap_vertex>',
      `
      #include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        // Batch vertices are in world space. Roof triangles may wind either
        // way, but a shadow lookup must move toward the sun-facing surface.
        // Match the bias to the projected filter footprint as the sun lowers
        // and the orthographic shadow map widens in flight.
        if(abs(normal.y)>.56){
          mat3 light=mat3(directionalShadowMatrix[0]);
          float scale=length(vec3(light[0].x,light[1].x,light[2].x));
          vec3 projected=light*normal;
          float slope=length(projected.xy)/scale;
          float texel=1./(scale*directionalLightShadows[0].shadowMapSize.x);
          float lift=min(.48,1.9*slope*texel);
          vDirectionalShadowCoord[0].xyz+=projected*(
            lift*sign(normal.y)-directionalLightShadows[0].shadowNormalBias);
        }
      #endif`,
    )
  shader.fragmentShader =
    io +
    joints +
    storefrontShader +
    (wallFinish ? 'uniform sampler2D localGrade;\n' : '') +
    'uniform sampler2D grain,environmentStrip;\n' +
    windowFilter(shader) +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 worldN=flatWorld;
 vec3 eyeRay=normalize(pointOnWall-cameraPosition);
 float dist=length(vViewPosition);
 #ifdef DISTANT_SURFACE
   const float detail=0.;
 #else
   float detail=1.-smoothstep(24.,105.,dist);
 #endif
 vec2 wall=vec2(dot(pointOnWall.xz,vec2(.933,.97)),pointOnWall.y);
 vec2 st=mix(wall,pointOnWall.xz,step(.74,abs(worldN.y)));
 vec4 weather=texture2D(grain,st*.109);
 vec4 tiny=texture2D(grain,st*.758);
 float fresnel=1.-clamp(abs(dot(eyeRay,worldN)),0.,1.);
 // The shaded color, before the finish adds its grain and joints.
 vec3 plain=outgoingLight;
 bool glazed=(pane>.5&&pane<1.5)||(pane>4.5&&pane<8.5)||(pane>16.5&&pane<18.5);
 // The light in the room behind a window. A negative value asks for a grid
 // of rooms, coded as in windowGlow(). Panes which carry their corners spread
 // it over the opening, so no room is left as a sliver. Others use a world grid.
 float roomLight=max(0.,glow);
 if(glazed && glow<-.5){
   vec3 room=floor(pointOnWall/vec3(3.1,3.85,3.1));
   if(sash.z>.5){
     float code=floor(-glow-.5);
     vec2 rooms=vec2(mod(code,32.),mod(floor(code/32.),8.))+1.;
     room=vec3(floor(clamp(sash.xy,0.,.999)*rooms),code);
   }
   float roomSeed=fract(sin(dot(room,vec3(17.19,73.21,41.37)))*43758.545);
   roomLight=step(.61,roomSeed)*roomSeed;
 }
 if(pane>22.5){
   // Soft sky and tree reflections in the granite, with fine mottling
   // that fades before it can shimmer from across the water.
   vec3 r=reflect(eyeRay,bumpedWorld);
   vec2 uv=vec2(skyTurn(r),.5+.8*r.y);
   vec3 reflection=texture2D(environmentStrip,uv,3.5).rgb;
   outgoingLight*=1.+.24*(tiny.a-.5)*detail;
   outgoingLight+=(vec3(.012,.012,.013)+reflection*vec3(.96,.92,.89)*(.063+.074*fresnel*fresnel))*(1.-.92*lamps);
 }else if(pane>19.5){
   // Running-bond courses, about 0.75 m tall with 1.65 m blocks, and a
   // slightly different tone for each block.
   vec2 cell=wall/vec2(1.65,.75);
   cell.x+=.5*mod(floor(cell.y),2.);
   float block=texture2D(grain,(floor(cell)+.5)/512.).b-.5;
   float upright=1.-step(.74,abs(worldN.y));
   // Bed joints read more strongly than the uprights. grout() filters itself.
   float courses=max(grout(vec2(cell.x,.5),.01),1.3*grout(vec2(.5,cell.y),.018));
   outgoingLight*=1.+detail*(.075*block+.09*(weather.a-.5)+.07*(tiny.r-.5))
     -upright*(.12+.1*detail)*courses;
 }else if(pane>18.5){
   // The orange cloth transmits warm daylight to its shaded underside.
   // Follow the visible normal on these open, double-sided canopies.
   float underside=smoothstep(.2,.85,-worldN.y);
   outgoingLight+=vColor.rgb*vec3(.32,.077,.035)*underside*(1.-lamps);
   outgoingLight*=1.+.13*detail*(tiny.a-.5);
 }else if(pane>16.5){
   // An upward ray hits the overhang, with diffuse amber light on
   // the soffit. Keep the lower part of the reflected courtyard.
   vec3 ray=reflect(eyeRay,bumpedWorld);
   vec2 uv=vec2(.5+atan(ray.z,ray.x)*.159155,.48+.73*ray.y);
   // A broad reflection in the shaded glass. The lowest mip here
   // merges individual windows in the distant panorama.
   vec3 court=textureLod(environmentStrip,uv,3.38+1.64*(1.-detail)).rgb;
   vec3 roof=vec3(.129,.081,.041)*(.76+.24*weather.g);
   vec3 glass=mix(court*vec3(.085,.099,.108),roof*.58,smoothstep(.07,.61,ray.y));
   float blinds=.7+.3*cos(116.*wall.y)*(1.-smoothstep(.012,.038,fwidth(wall.y)));
   float curtain=step(17.5,pane)*(.84+.16*detail);
   // Pale screen backing is visible through the glass in daylight.
   // Let it receive the moving tree shadow without shading the sky.
   float screen=.66*step(.075,vColor.g)*(1.-lamps);
   outgoingLight=mix(vColor.rgb*.61,outgoingLight,screen)
      +glass*(.66+1.32*fresnel*fresnel)*(1.-.92*lamps);
   outgoingLight+=curtain*blinds*vec3(.028,.025,.021)*(1.-lamps);
   outgoingLight+=lamps*roomLight*vec3(.84,.49,.20);
 }else if(pane>15.5){
   outgoingLight*=1.+detail*(.63*(tiny.r-.5)+.72*(tiny.a-.5)+.52*(weather.r-.5));
 }else if(pane>14.5){
   vec2 cell=wall/vec2(.211,.089);
   vec2 footprint=fwidth(cell);
   float brickDetail=1.-smoothstep(.35,.85,max(footprint.x,footprint.y));
   cell.x+=.5*mod(floor(cell.y),2.);
   float tint=texture2D(grain,(floor(cell)+.5)/512.).b-.5;
   float joints=grout(cell,.052);
   outgoingLight*=1.+.384*tint*brickDetail+.28*(tiny.a-.5);
   outgoingLight=mix(outgoingLight*brickTone,outgoingLight*vec3(1.5,2.29,3.36),joints*.57*detail);
 }else if(pane>13.5){
   vec3 ray=reflect(eyeRay,bumpedWorld);
   vec2 uv=vec2(skyTurn(ray),.5+.78*ray.y);
   vec3 sheen=texture2D(environmentStrip,uv,3.).rgb;
   float edge=pow(fresnel,3.);
   float shine=pow(max(0.,ray.y),8.);
   // Keep the metal from going black under the lamps.
   float body=.48+.36*(tiny.a-.5)+.55*(weather.r-.5);
   outgoingLight*=mix(body,max(body,.7),lamps);
   outgoingLight+=sheen*vec3(.89,.774,.76)*(.048+.26*edge+.187*shine)*(1.-.94*lamps);
   outgoingLight+=vec3(.72,.81,1.)*(.164*shine)*(1.-lamps);
 }else if(pane>12.5){
   vec4 fibres=texture2D(grain,st*vec2(.76,.086)+.004*weather.a);
   float veins=.27*(fibres.a-.5)+.48*(fibres.r-.5);
   vec3 r=reflect(eyeRay,bumpedWorld);
   // Soft reflection of the bright portal across the vestibule.
   float center=pointOnWall.x<216.?199.14:235.1;
   vec2 portal=pointOnWall.xy-vec2(center,.33)+r.xy*3.8/max(.1,-r.z);
   vec2 blur=smoothstep(vec2(.25,1.05),vec2(1.66,2.57),abs(portal+.18*veins));
   float sheen=(1.-blur.x)*(1.-blur.y)*smoothstep(.1,.66,-r.z)+.029;
   outgoingLight*=1.+veins*detail;
   outgoingLight+=vec3(.55,.58,.66)*(.107*sheen+.081*pow(fresnel,3.))*(1.-.95*lamps);
 }else if(pane>11.5){
   vec4 patina=texture2D(grain,st*vec2(.972,.631));
   vec4 tool=texture2D(grain,st*vec2(.347,.171)+.006*patina.aa);
   float pits=clamp(.8*(tool.r-.5)+.95*(patina.r-.5)+.75*(patina.a-.5),-.47,.58);
   float oxide=smoothstep(.41,.7,tool.a+.18*pits);
   outgoingLight*=1.+detail*pits;
   outgoingLight+=outgoingLight*vec3(-.23,.092,.115)*oxide;
   outgoingLight+=vec3(.62,.72,.93)*(.072*fresnel+.036*max(0.,pits))*(1.-lamps);
 }else if(pane>10.5){
   // Embedded stones are millimetres across. Mipmaps filter out the
   // grain beyond the apron and leave a much broader mottling.
   vec4 stone=texture2D(grain,st*.223);
   float aggregate=1.13*(stone.r-.5)+.35*(tiny.r-.5)+.23*(stone.a-.5);
   outgoingLight*=1.+clamp(aggregate*detail+.22*(weather.a-.5),-.48,.42);
 }else if(pane>9.5){
   outgoingLight=vec3(1.44,1.34,1.06);
 }else if(pane>8.5){
   outgoingLight*=panelGain(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
   outgoingLight*=1.+(.1*(weather.a-.5)+.045*(tiny.r-.5)-.235*cladding(pointOnWall,worldN))*detail;
 }else if((pane>.5&&pane<1.5)||pane>4.5){
   vec3 r=reflect(eyeRay,bumpedWorld);
   vec2 id=floor(wall/vec2(1.73,3.86));
   vec3 variation=texture2D(grain,(id+.5)/512.).rgb;
   vec2 coord=vec2(skyTurn(r),.50+.91*r.y);
   coord.x+=dot(pointOnWall.xz,vec2(.0019,.0012));
   coord.y+=min(.18,max(0.,pointOnWall.y)*.0078);
   coord+=.0021*(variation.gb-.5)+vec2(.0017,.0021)*sin(wall*vec2(3.8,2.1));
   vec3 reflected=reflectedWindow(coord,detail);
   vec2 roomRay=vec2(dot(eyeRay.xz,worldN.zx*vec2(1.,-1.)),eyeRay.y);
   vec2 room=wall+roomRay*(1.85+.7*variation.b);
   float ceiling=fract(room.y*.256);
   float interior=smoothstep(.04,.24,ceiling)*(1.-smoothstep(.815,.96,ceiling));
   float blind=step(.72,variation.b)*stripeCoverage(wall.y*.26,.27+variation.g*.44);
   // Window blinds are only resolvable at sidewalk distances. Fade to
   // their average coverage before the pitch drops below two pixels.
   float slats=.5+.5*cos(93.*wall.y)*(1.-smoothstep(.016,.034,fwidth(wall.y)));
   vec3 insideRoom=outgoingLight*(.25+.42*interior);
   insideRoom+=(1.-lamps)*vec3(.093,.082,.071)*blind*(.83+.17*slats)*detail;
   float vertical=stripeCoverage(room.x*.296,.977);
   insideRoom*=1.-.66*vertical*detail;
   float lightstrip=stripeCoverage(room.y*.26,.953)*stripeCoverage(room.x*.37,.32);
   insideRoom+=(1.-lamps)*vec3(.154,.139,.114)*lightstrip*step(.51,variation.b)*detail;
   float strength=.22+.054*variation.b+.53*pow(fresnel,2.);
   if(opacity<.8)strength+=.22;
   outgoingLight=insideRoom*(1.-.53*fresnel)+reflected*strength*vec3(.81,.956,1.04)*(1.-.965*lamps);
   outgoingLight+=vec3(.05,.066,.074)*pow(fresnel,3.5)*(1.-lamps);
   if(pane>7.5){
     #ifndef OPAQUE
     if(worldN.x>.95 && abs(pointOnWall.x-133.57)<.12 && pointOnWall.z>25.5 && dist<62.)
       reflected=mix(reflected,courtyard(reflected,pointOnWall,r),1.-smoothstep(40.,62.,dist));
     #endif
     outgoingLight=(reflected*vec3(.74,.935,.93)+vec3(.012,.031,.034))*(1.-.91*lamps);
   }else if(pane>6.5){
     vec3 tint=vec3(.009,.021,.067)+insideRoom*.075;
     outgoingLight=tint*(1.-.91*lamps)+reflected*vec3(.056,.097,.19)*(.83+1.7*fresnel*fresnel)*(1.-.97*lamps);
   }else if(pane>5.5){
     // Bronze screen over Braun's top-floor glazing.
     vec2 lattice=vec2(wall.x+wall.y,wall.x-wall.y)*4.5;
     outgoingLight=mix(outgoingLight,vColor.rgb*(1.-.91*lamps),.38)
       *mix(.88,.46+1.8*grout(lattice,.105),detail);
   }else if(pane>4.5){
     outgoingLight=vColor.rgb*(1.-.81*lamps)+reflected*vec3(.081,.112,.16)*(.85+1.6*fresnel*fresnel)*(1.-.95*lamps);
   }
   // Apply room light after the tint, which replaces the diffuse shading.
   // A grid of rooms has had no light added before the finish.
   if(pane>4.5||glow<-.5) outgoingLight+=lamps*roomLight*vec3(.84,.49,.20);
   if(opacity<.8)diffuseColor.a=min(.91,opacity+fresnel*.39);
   if(pane>7.5) diffuseColor.a=gl_FrontFacing
     ? mix(.36-.225*lamps+.47*fresnel*fresnel,1.,smoothstep(40.,72.,dist)) : 0.;
 }else{
   float fine=tiny.r-.5;
   float weathering=(weather.a-.5)*.128+(weather.r-.5)*.28;
   float surface=1.+weathering+.57*fine;
   // Tiled sloping roofs, with separate courses and a per-tile tint.
   if(worldN.y>.56&&vColor.r>2.05*vColor.g){
     // Follow the eaves even on a rotated lot. Use horizontal courses for
     // a level cap, where there is no projected normal to normalize.
     vec2 slope=worldN.xz/max(.001,length(worldN.xz));
     if(dot(slope,slope)<.5)slope=vec2(0.,1.);
     vec2 roof=vec2(dot(pointOnWall.xz,vec2(slope.y,-slope.x)),
                    dot(pointOnWall.xz,slope)/max(.56,worldN.y));
     // Barrel runs half a metre apart, courses and uneven batches of tile
     // outlast the single tiles in flight views. Level red surfaces stay plain,
     // as do crimson flowers and paint, which hold more blue than fired clay.
     float pitched=(1.-step(.998,worldN.y))
       *step(1.1*vColor.b,vColor.g)*step(vColor.r,12.*vColor.g);
     float column=roof.x*2.;
     float run=cos(column*6.2832)*(1.-smoothstep(.22,.5,fwidth(column)));
     float course=roof.y*1.8;
     float lap=(1.-smoothstep(.04,.2,fract(course)))*(1.-smoothstep(.2,.45,fwidth(course)));
     vec2 batchCell=vec2(floor(roof.x),0.);
     batchCell.y=floor(roof.y*1.6+.5*mod(batchCell.x,2.));
     vec2 batchSize=fwidth(roof)*vec2(1.,1.6);
     float batchTone=(texture2D(grain,(batchCell+.5)/512.).b-.5)
       *(1.-smoothstep(.3,.8,max(batchSize.x,batchSize.y)));
     // Broad patches of older and newer tile remain from any height.
     float weathered=.85*(texture2D(grain,pointOnWall.xz*.019).a-.46)
       +.5*(texture2D(grain,pointOnWall.xz*.067).a-.46);
     // Weathered clay reads rose-brick from the air, not bright orange.
     float flight=smoothstep(12.,45.,dist);
     outgoingLight*=mix(vec3(1.),
       (1.+(.09*run-.24*lap)*flight+weathered)
       *(vec3(.97,1.2,2.2)+batchTone*vec3(.34,.56,.82)),pitched);
     #ifndef DISTANT_SURFACE
     vec2 cell=roof*vec2(4.9,2.77);
     float tile=texture2D(grain,(floor(cell)+.5)/512.).b-.5;
     // Fade courses before they become subpixel stripes at a grazing angle.
     vec2 footprint=fwidth(cell);
     float ridge=cos(cell.x*6.283)*(1.-smoothstep(.22,.5,footprint.x));
     float courses=1.-smoothstep(.25,.75,max(footprint.x,footprint.y));
     surface*=1.+(.225*ridge+courses*(-.41*grout(cell,.034)+.3*tile))*(1.-smoothstep(29.,92.,dist));
     #endif
     // Larger patches of weathering survive the flight camera's mip levels.
     surface*=1.+.38*(texture2D(grain,pointOnWall.xz*.023).r-.5);
   }else if(pane>1.5&&pane<2.5){
     // Run the grain along the rails. Only siding has recessed joints.
     vec2 grainUV=furnitureSide?st.yx:st;
     vec4 fibers=texture2D(grain,grainUV*vec2(.89,.057)+.002*weather.a);
     surface+=.41*(fibers.a-.5)+.37*(fibers.r-.5);
     surface-=recess*.36;
   }else if(pane>2.5&&pane<3.5){
     if(id==22) surface=1.+.065*fine;
     // Zinc and aluminium battens pick up cool sky light at grazing angles.
     outgoingLight+=(.02+.088*fresnel)*vec3(.67,.81,.97)*(1.-lamps);
   }else if(pane>3.5){
     surface+=.66*(weather.a-.5)+.26*(tiny.r-.5);
     surface+=.105*sin(32.*st.x+21.*st.y+weather.a*8.);
   }else if(vColor.r>.28&&abs(worldN.y)<.1){
     vec2 joint=st/vec2(2.48,1.24);
     vec4 wash=texture2D(grain,vec2(st.x*.43,st.y*.025));
     // Large white cast panels have joints. Warm plaster on the historic
     // buildings is continuous, with softer streaking under the cornice.
     float castPanel=1.-smoothstep(.06,.18,vColor.r-vColor.b);
     surface-=.155*castPanel*grout(joint,.003)*detail;
     surface+=(.13+.07*castPanel)*(wash.a-.5)+.105*(wash.r-.5);
   }else if(vColor.r>.19 && abs(worldN.y)>.99){
     #ifndef DISTANT_SURFACE
     surface-=.12*grout(st/1.87,.004)*(1.-smoothstep(12.,40.,dist));
     #endif
   }
   outgoingLight*=mix(1.,surface,.45+.55*detail);
   if(glow < -1.)outgoingLight+=lamps*(-glow-1.)*diffuseColor.rgb*vec3(.853,.976,1.039);
 }
 // Every opaque finish takes the lamps. Glass reflects, and bulbs and lit
 // windows (positive glow, or finish 10) already shine.
 if(lamps>0. && glow<=0. && !glazed && !(pane>9.5&&pane<10.5)){
   vec3 luma=vec3(.2126,.7152,.0722);
   float pattern=clamp(dot(outgoingLight,luma)/max(.0001,dot(plain,luma)),.7,1.4);
   vec3 albedo=diffuseColor.rgb*pattern;
   // Floors keep the height of their own level. Blend over sloping faces.
   float floorness=smoothstep(.35,.65,worldN.y);
   vec3 lit=vec3(0.);
   if(floorness>0.)
     lit+=floorness*litSurface(pointOnWall,worldN,bumpedWorld,response,albedo,0.);
   if(floorness<1.)
     lit+=(1.-floorness)*litWall(pointOnWall,worldN,bumpedWorld,albedo);
   outgoingLight+=lamps*lit;
 }
 ${wallFinish}
 float dayAmount=1.-lamps;
 ${highlights}
 // Contact shadow under the lintel and at both jambs, with a thin,
 // sky-facing glazing bead. Fade it before the sash is subpixel.
 if(sash.z>.5 && abs(worldN.y)<.25){
   vec2 fw=fwidth(sash.xy);
   vec2 edge=min(sash.xy,1.-sash.xy);
   float visible=1.-smoothstep(.026,.105,max(fw.x,fw.y));
   float clearance=min(edge.x,sash.y);
   float jamb=smoothstep(.009,.094,clearance);
   float head=smoothstep(.018,.17,1.-sash.y);
   float bead=1.-smoothstep(.006,.022+fw.y,abs(sash.y-.018));
   outgoingLight*=mix(1.,(.66+.34*jamb)*(.55+.45*head),visible);
   outgoingLight+=visible*bead*vec3(.072,.086,.095)*(1.-.85*lamps);
 }
 #include <opaque_fragment>
`,
    )
}
