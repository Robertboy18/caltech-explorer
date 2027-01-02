import { trackEdge } from '../world/athletics/trackSurface'
import { districtColor } from '../world/city/districtBlocks'
import { ladderShader } from '../world/grounds/hillCrossing'
import { roadMarkShader } from '../world/grounds/roadMarkings'
import { flightMaterials } from '../engine/flightShading'
import { mappedLighting, highlights } from './finishMaps'
import { groundFinish } from './materialPreview'
import { gymYaw, gymPoint, bedDepth } from '../world/braun/braunPlan'
import { court as garden, lowerSand, terraceEnd } from '../world/grounds/associatesPlan'
import { poolShader, poolUniforms } from '../engine/lighting'
import * as T from 'three'
import { grain, joints } from './grain'
import { receiveBikeShadow } from '../engine/bikeShadow'
import { air } from '../engine/weather'
import { chenBorder } from '../world/wilson/wilsonMarkers'

// Blend distant blocks into the atmosphere without hiding the mountain silhouette.
export function haze(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <fog_fragment>',
    `
 #include <fog_fragment>
 #ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb, fogColor, .30*smoothstep(105.,970.,vFogDepth));
 #endif`,
  )
}
// Institute's March 2026 plan. The diamond field is set out around
// the snub cube. Long panels run across the covered approaches.
const [bedX, bedZ] = gymPoint(0, bedDepth)
const courtPaving = `
vec2 gymOffset(vec2 p) {
 vec2 t=vec2(${Math.cos(gymYaw)},${Math.sin(gymYaw)});
 vec2 d=p-vec2(${bedX}, ${bedZ});
 return vec2(dot(d,t*vec2(1.,-1.)),dot(d,t.yx));
}
vec3 glanvillePaving(vec2 p,out float joint){
 vec2 d=abs(p);
 vec2 lane=vec2(min(abs(d.x-13.75),abs(d.x-25.23)),abs(mod(d.y,5.4)-2.7));
 vec2 uv=vec2(p.x/.616,p.y/5.4+.5);
 bool accent=lane.x<.49 || lane.y<.58 || d.x<9.7;
 float shade=1.;
 if(d.x<8.52){
   uv=vec2(p.x+p.y,p.x-p.y)/1.715+.5;
   vec2 cell=abs(floor(uv));
   float major=max(cell.x,cell.y),minor=min(cell.x,cell.y);
   accent=(major==3. && minor==3.) || (major==4. && minor==1.) ||
     (minor==0. && (major==6. || major==7.));
   // Soft contact at the tiled base. Account for all four lobes.
   float u=max(d.x,d.y), v=min(d.x,d.y);
   float edge=min(length(vec2(u-.86,v))-1.008,u-1.328);
   shade=.54+.46*smoothstep(-.02,.24,edge);
 }else if(d.x<9.7 || lane.x<.49){
   uv=vec2((d.x-8.52)/1.18,p.y/.616);
 }
 vec3 color=accent ? vec3(.413,.195,.109) : vec3(.629,.393,.222);
 float tint=texture2D(grain,(floor(uv)+.5)/512.).b-.5;
 float lines=grout(uv, .009);
 joint=lines;
 color=mix(color*(1.+.144*tint),vec3(.81,.636,.447),.81*lines);
 if(d.x>9.7 && lane.x<.49 && lane.y<.58){
   float slots=smoothstep(.16,.24,abs(fract(p.x*17.)-.5));
   vec3 metal=vec3(.073,.079,.088)*mix(.54+slots*.57,.82,smoothstep(.08,.58,fwidth(p.x)*17.));
   color=(lane.x<.364 && lane.y<.465) ? metal : vec3(.341,.322,.31);
 }
 return color*shade;
}
`
// Rock bed below Schlinger's south glass screen, from the tour at 791–803 s.
// The frame follows the glass. Widths and the bay count are estimates.
const screen = { x: -121.23, z: -28.07, dx: .990109, dz: -.140302, length: 33.784 }
const rockWidth = 1.13, borderWidth = rockWidth + .08, bay = screen.length / 5

// Shared with the planting, which keeps an additional margin for foliage.
export function inSchlingerBorder(x, z, margin = 0) {
  const a = x - screen.x, b = z - screen.z
  const u = a * screen.dx + b * screen.dz, d = b * screen.dx - a * screen.dz
  return u > -margin && u < screen.length + margin && d > -margin && d < borderWidth + margin
}
const float = (n) => n.toFixed(6)
const slack = .01
export const schlingerGravel = `
   if(x> ${float(screen.x - slack)} && x< ${float(screen.x + screen.length * screen.dx - borderWidth * screen.dz + slack)} && z> ${float(screen.z + screen.length * screen.dz - slack)} && z< ${float(screen.z + borderWidth * screen.dx + slack)}){
     vec2 offset=campus-vec2(${float(screen.x)},${float(screen.z)});
     vec2 along=vec2(${float(screen.dx)},${float(screen.dz)});
     float u=dot(offset,along), d=dot(offset,vec2(-along.y,along.x));
     if(u>=0. && u<=${float(screen.length)} && d>=0. && d<=${float(borderWidth)}){
       // Flush pale edging and cross-returns, widened softly with distance.
       float aa=clamp(dist*.0009,.006,.06);
       float cover=1.-smoothstep(${float(borderWidth)}-aa,${float(borderWidth)},d);
       float gap=abs(mod(u+${float(bay / 2)},${float(bay)})-${float(bay / 2)});
       float stone=max(smoothstep(${float(rockWidth)}-aa,${float(rockWidth)}+aa,d),
         1.-smoothstep(.04-aa,.04+aa,gap));
       // The existing mipmapped grain varies the rocks without another fetch.
       // Reuse the filtered dust at two scales. The larger fragments
       // retain a broken dark silhouette instead of reading as paving.
       float chips=.56*coarse.b+.44*patches.b;
       vec3 rocks=mix(vec3(.061,.079,.11),vec3(.32,.36,.414),smoothstep(.31,.66,chips));
       rocks*=1.+.56*(flecks.b-.5)+.37*(patches.r-.5);
       // A slight contact shade suggests the shallow step at each return.
       rocks*=.8+.2*smoothstep(.03,.17,min(gap,${float(rockWidth)}-d));
       base=mix(base,mix(rocks,vec3(.603,.579,.531),stone),cover);
       soil=mix(soil,1.-stone,cover);
       exposedStone=cover>.5 && stone<.5;
       lawnMask*=1.-cover;
       pavement*=1.-cover;
     }
   }`
// Six pale metal panels at the foot of Linde's east wall. Lines are averaged
// over the pixel footprint, so the fine grid settles to an even tone far away.
const lindeGrid = `
float lindeLine(float t,float span,float w){
 float a=t+.5*(span+w), b=t+.5*(span-w);
 return (floor(a)*span+min(fract(a),span)-floor(b)*span-min(fract(b),span))/w;
}
vec3 lindePanels(vec2 p,vec2 px){
 // Narrow pale bars bridge dark openings. Wider rails at the panel
 // boundaries stay visible beyond the distance where bars converge.
 vec2 pitch=vec2(.04,.1);
 vec2 cell=p/pitch, w=px/pitch;
 float bars=1.-(1.-lindeLine(cell.x,.19,w.x))*(1.-lindeLine(cell.y,.095,w.y));
 float frame=max(lindeLine(p.x/.4,.067,px.x/.4),lindeLine(p.y/.8,.057,px.y/.8));
 float join=lindeLine(p.y/.8,.009,px.y/.8);
 vec3 grille=mix(vec3(.041,.034,.029),vec3(.518,.489,.438),bars);
 return mix(grille,vec3(.69,.648,.58),frame)*(1.-.6*join);
}
`
export function soil(map, roads, planting, poolsMap, nightLight) {
  const mat = new T.MeshLambertMaterial({ map })
  mat.onBeforeCompile = (s) => {
    receiveBikeShadow(s, 'terrainPoint')
    mappedLighting(s, 'terrain')
    for (const key of ['wetPass', 'airTime', 'rainField', 'tile', 'rainfall', 'damp', 'skylight', 'sunward'])
      s.uniforms[key] = air[key]
    poolUniforms(s, poolsMap)
    s.uniforms.night = nightLight
    s.uniforms.planting = { value: planting }
    s.uniforms.roads = { value: roads }
    s.uniforms.grain = { value: grain() }
    s.vertexShader = 'varying vec3 terrainPoint;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nterrainPoint=position;')
    s.fragmentShader = poolShader +
      `
      uniform bool wetPass; uniform sampler2D rainField; uniform vec3 tile,skylight,sunward;
      uniform float airTime,rainfall;
      varying vec3 terrainPoint; uniform sampler2D roads, planting, grain;
      #ifdef DRY_DAY_FLIGHT
        const float night=0., damp=0.;
      #else
        uniform float night, damp;
      #endif
      ` +
      joints + courtPaving + lindeGrid + ladderShader + roadMarkShader +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   vec2 metres=vMapUv*2000.;
   vec2 mapDx=dFdx(vMapUv), mapDy=dFdy(vMapUv);
   vec4 coarse=texture2D(grain,metres*.0207);
   vec4 patches=texture2D(grain,metres*.139);
   vec4 flecks=texture2D(grain,metres*.74);
   float dist=length(vViewPosition);
   float pavement=smoothstep(.018,.13,diffuseColor.r-diffuseColor.b);
   vec3 base=diffuseColor.rgb;
   #ifdef DISTANT_SURFACE
     const float sharp=0.;
   #else
     float sharp=1.-smoothstep(25.,150.,dist);
   #endif
   // Recover a crisp grass/concrete boundary from the antialiased plan.
   if(base.g>base.b&&base.r>base.b&&base.g>.145&&base.r<.82){
     float offset=(texture2D(planting,vMapUv).r*255.-128.)/127.;
     float blur=clamp(dist*.0009,.009,.09);
     float blade=1.-smoothstep(-blur,blur,offset);
     float edge=1.-smoothstep(.24,.72,abs(offset));
     base=mix(base,mix(vec3(.753,.638,.497),vec3(.211,.314,.089),blade),edge*sharp);
     pavement=mix(pavement,1.-blade,sharp);
   }
   float lawnMask=smoothstep(.012,.078,base.g-base.r)*(1.-smoothstep(-.01,.045,base.b-base.g));
   // Brick paving follows the paths on the terrain map. Keep the lawns,
   // planter cutouts and asphalt out of the brick material.
   vec2 campus=vec2(metres.x-1000.,1000.-metres.y);
   // Stop at the west edges of the paired Olive Walk planters (116.92 and 117.09 m).
   bool olive=campus.x>=117. && campus.x<294. && abs(campus.y-92.6)<7.5;
   bool orange=campus.x>153. && campus.x<160.8 && campus.y>99. && campus.y<183.1;
   bool entrances=campus.x>153. && campus.x<266. && campus.y>99. && campus.y<111.8;
   // The walk below the Athenaeum's west arcade, as painted in surfaces.js.
   bool athenaeum=campus.x>=296.2 && campus.x<=301.1 && campus.y>=74.9 && campus.y<=116.6 ||
     campus.x>301.1 && campus.x<=307. && campus.y>=87.6 && campus.y<=100.;
   // Moore Walk narrows at Avery. Follow its mapped edges from the
   // west end of Bechtel to the sidewalk at Holliston.
   float northEdge=mix(-266.7,-266.2,clamp((campus.x-17.)/121.,0.,1.))
     +2.25*clamp((campus.x-138.)/2.,0.,1.);
   float southEdge=mix(-257.3,-258.95,clamp((campus.x-139.34)/7.21,0.,1.));
   bool moore=campus.x>=17.65 && campus.x<211.6 &&
     ((campus.y>=northEdge && campus.y<=southEdge && base.r>base.g && pavement>.5) ||
      (campus.x>=106.25 && campus.x<=119.54 && campus.y>= -266.31 && campus.y< -265.45));
   // Keep planting and the Holliston roadway visible through these path limits.
   float x=campus.x, z=campus.y;
   bool mooreLinks=x>135. && x<212.4 && z> -277.8 && z< -256.9 ||
     x>173. && x<179. && z> -258. && z< -254.9;
   bool venerable=(x>273. && x<282. && z>18. && z<75.) ||
     (z>70.5 && z<75. && x>264. && x<278.5) ||
     (z>74. && z<91.6 && x>264.6 && x<269.5);
   bool arcades=x> -104.6 && (x<30. && (x<27.1 || z>=56.58)) && ((z>55.4 && z<61.5) || (z>119.9 && z<127.7));
   // West of Merkin, two pale stretches of the main walk interrupt
   // the brick. Read the crossing and its verges from the ground map.
   // The 2023 walk also shows pale paving between the east ends of the
   // galleries, separated from the western crossing by a band of brick.
   bool merkin=(x> -175.84 && x< -132.94 && z>=84.88 && z<91.2) ||
     (x> -130.16 && x< -104.5 && z>=80.09 && z<90.) ||
     (x> -110.4 && x< -104.5 && z>=90. && z<=106.);
   bool mall=x> -216. && x<= -104.5 && z>=74. && z<114. && (!merkin || base.r>1.7*base.g);
   bool returns=x> -104.6 && ((x< -84. && z>58.9 && z<78.) ||
     (x< -89. && z>110. && z<124.) || (x<30. && z>61. && z<64.));
   bool sidePaths=(mall || returns || mooreLinks || venerable || arcades) &&
     base.r>base.g && pavement>.5;
   // Hill Avenue paths. Leave the public sidewalk and crossing driveway clear.
   float walkCenter=mix(-122.55,-122.81,clamp((x-341.)/18.,0.,1.));
   bool residence=((x>=331.2 && x<358.7 && (x<334. || x>341.) && abs(z-walkCenter)<.72) ||
     (x>360.3 && x<362.4 && abs(z+122.9)<.84));
   bool alumni=x>341.9 && x<357.9 && abs(abs(z+235.5)-.74)<.16;
   bool rickenbaugh=((x>336.2 && x<357.) || (x>358.46 && x<360.8)) && abs(z+361.98)<.72;
   // Brick courts at Del Mar, the central lawn and 434 S. Catalina.
   bool catalina=(x> -347.15+.5*abs(z+323.55) && x< -336.65 && z> -326.32 && z< -321.54) ||
     (x> -334.51 && x< -329.79 && z> -195.26 && z< -191.41) ||
     (z< -138.2 && z> -145.34 && x> -339.01 && x< -330.02 &&
       z> -145.29-.804*min(0.,x+337.84));
   bool associates=x>${garden[0]} && x<${garden[2]} && z>${garden[1]} && z<${garden[3]};
   bool sand=associates && (z<${terraceEnd} || (x>${lowerSand[0]} && x<${lowerSand[2]} && z<${lowerSand[3]}));
   bool oliveWell=associates && z>22. && diffuseColor.r<.124;
   bool brick=(associates && !sand && !oliveWell) || catalina || rickenbaugh || residence || alumni || moore || sidePaths || (olive||orange||entrances||athenaeum) && base.r>base.g*1.08 && base.r>base.b*1.18;
   bool labs=campus.x>=-212.2 && (
     (campus.x<-103.9 && campus.y>74.1 && campus.y<78.1) ||
     (campus.x<-104.5 && (campus.x<-162. || campus.x>-142.4) && campus.y>110.1 && campus.y<114.));
   bool hall=(x> -104.5 && x< -100.4 && ((z>58.9 && z<77.72)||(z>110.26 && z<124.0))) || (campus.x>-104.53 && campus.x<3.25 && campus.y>123.75 && campus.y<127.7) ||
     (campus.x>-103.55 && campus.x<-46.6 && campus.y>55.4 && campus.y<59.3) ||
     (campus.x>-18.4 && campus.x<5.8 && campus.y>56.2 && campus.y<60.1) ||
     (x> -41.91 && x< -38.53 && z>53.35 && z<55.4) ||
     (abs(campus.x+32.5)<14.4 && abs(campus.y-55.)<1.2);
   bool mudd=campus.x>=-162.35 && campus.x<=-158.5 && campus.y>=110.4 && campus.y<=127.4;
   bool mooreCourt=(x>17.7 && x<94.5 && abs(z+246.25)<2.58) ||
      (abs(x-55.88)<2.43 && z> -243.8 && z< -227.3);
   // Linde's terrace turns along the parapet. Stop clear of both stair flights.
   bool lindeCrossing=x> -158.5 && x< -146.39 && z>123.18 && z<125.35;
   bool linde=x> -147.13 && x< -134.25 && z>127.39 && z<142.93 &&
     (z>128.15 || x> -142.3) && (z<138.35 || x< -142.96);
   float paverJoint=0.;
   bool firedClay=false,flagstone=false,exposedStone=false;
   vec2 court=campus+vec2(131.,166.155);
   vec2 library=abs(campus-vec2(28.68,39.27));
   if(abs(court.x)<25.8 && abs(court.y)<13.15){
     base=glanvillePaving(court,paverJoint);
     flagstone=true;
     pavement=0.;
     lawnMask=0.;
   }else if(x> -40.63 && x< -24.99 && z>63.96 && z<71.2){
     // Staggered pale and grey courses on the pool terrace. The grey band
     // is two pavers wide. Fade the pattern before it aliases across the lawn.
     vec2 tile=(campus+vec2(40.63,-63.96))/.362;
     float band=step(2.,mod(floor(tile.x)+floor(tile.y),4.));
     float tint=texture2D(grain,(floor(tile)+.5)/512.).b-.5;
     float fade=1.-smoothstep(13.,41.,dist);
     paverJoint=grout(tile,.019);
     base=mix(vec3(.584,.552,.501),vec3(.277,.276,.261),mix(.5,band,fade));
     base*=(1.+.18*tint)*(1.-.26*paverJoint*sharp);
     pavement=0.;
     lawnMask=0.;
   }else if(max(library.x,library.y)<2.21){
     // Set the Fairchild diamond in the walking surface itself so it
     // follows the grade and never flickers against a second plane.
     float d=library.x+library.y;
     vec2 bands=abs(library-vec2(.836));
     float border=min(abs(d-2.124),min(bands.x,bands.y));
     float gap=clamp(dist*.0011,.006,.067);
     float line=1.-smoothstep(.088-gap,.088+gap,border);
     vec3 terracotta=mix(vec3(.489,.241,.192),vec3(.309,.276,.239),line);
     base=mix(base,terracotta,1.-smoothstep(2.175-gap,2.175+gap,d));
     paverJoint=grout(library/.256,.018);
     firedClay=true;
     base*=1.-.12*paverJoint;
     lawnMask=0.;
   }else if(lindeCrossing || linde || mooreCourt || (labs && !sidePaths) || (hall && !sidePaths) || mudd){
     vec2 paver=metres/.305;
     float tint=texture2D(grain,(floor(paver)+.5)/512.).b-.5;
     firedClay=true;
     paverJoint=grout(paver,.027);
     base=mix(brickTone*vec3(.52,.225,.116)*(1.+.29*tint),vec3(.77,.59,.4),paverJoint);
     // Set the metal strip in the walking surface along Linde's east wall.
     if(x>= -147.04 && x<= -146.24 && z>=133. && z<=137.8){
       vec2 p=campus-vec2(-147.04,133.);
       vec2 px=max((abs(mapDx)+abs(mapDy))*2000.,vec2(.0005));
       vec2 rim=min(p,vec2(.8,4.8)-p)/px;
       float cover=clamp(min(rim.x,rim.y),0.,1.);
       // Take out most of the concrete grit that is applied to all paving below.
       vec3 metal=lindePanels(p,px)/(1.+.51*((flecks.r-.5)*.96+(patches.r-.5)*.42));
       base=mix(base,metal,cover);
       if(cover>.5){
         firedClay=false;
         paverJoint=0.;
       }
     }
     pavement=0.;
     lawnMask=0.;
   }else if(brick){
     vec2 cell=((orange||venerable)?metres.yx:metres)/vec2(.225,.1125);
     cell.x+=.5*mod(floor(cell.y),2.);
     float tone=texture2D(grain,(floor(cell)+.5)/512.).b-.5;
     float mortar=grout(cell,.032);
     firedClay=true;
     paverJoint=mortar;
     base=catalina ? vec3(.592,.391,.286)*(1.+.36*tone) :
       vec3(.462,.238,.141)*(mall ? .84 : clamp(base.r/.72,.56,1.))*(1.+.33*tone);
     base=mix(base*brickTone,vec3(.49,.36,.26),.73*mortar*sharp);
     if(catalina && z> -148. && z< -135.){
       // The young tree and shrub grow out of a cutout in the pavers.
       vec2 bed=campus+vec2(331.39,144.13);
       float edge=length(vec2(bed.x-clamp(bed.x,-1.21,0.),bed.y));
       float radius=clamp(dist*.0012,.015,.21);
       base=mix(vec3(.156,.081,.041)*(.48+flecks.r),base,smoothstep(.49-radius,.49+radius,edge));
     }
     pavement=0.;
     lawnMask=0.;
   }
   // The brick courses around the Braun planter are narrower than one
   // ground texel. Keep the contact shade fixed to the brick apron.
   if(x> -194. && x< -168. && z>390. && z<417.){
     vec2 gym=gymOffset(campus);
     float r=length(gym);
     if(r<7.57 || (abs(gym.x)<9.43 && gym.y> -6.4 && gym.y< -2.2)){
       vec2 tile=vec2(gym.x-gym.y,gym.x+gym.y)/vec2(.311,.156);
       tile.x+=.5*mod(floor(tile.y),2.);
       float tint=texture2D(grain,(floor(tile)+.5)/512.).b-.5;
       firedClay=true;
       paverJoint=grout(tile,.029);
       vec3 brick=mix(brickTone*vec3(.337,.129,.088)*(1.+tint*.42),vec3(.61,.44,.317),.79*paverJoint);
       float gaps=min(r-3.09,min(abs(r-6.32)-.226,gym.y+5.23));
       float aa=clamp(dist*.00082,.006,.24);
       vec3 path=vec3(.622,.599,.546)*(.97+.66*(flecks.r-.5)+.17*(coarse.a-.5));
       base=mix(brick,path,smoothstep(-aa,aa,gaps));
       base*=.61+.39*smoothstep(1.69,2.05,r);
       pavement=0.;
       lawnMask=0.;
     }
   }
   float soil=0.;
   if(sand || oliveWell){
     // Retain the baked contact shade in the sand and keep wet slab
     // reflections and seams on the brick surround.
     base=oliveWell ? vec3(.14,.081,.039)*(.82+flecks.g*.47)
       : vec3(.96,.654,.266)*clamp(diffuseColor.r/.72,.38,1.)*(1.+.38*(flecks.g-.5)+.17*(patches.r-.5));
     soil=1.;
     pavement=0.;
     lawnMask=0.;
   }
   // The low seat wall turns around bare soil. Stop the paving where
   // it meets the ends of the cast units, even with a coarse soil map.
   if(x> -162.58 && x< -158.35 && z> -260.04 && z< -254.85) {
     float trunk=length(campus-vec2(-160.45,-257.55));
     base=vec3(.298,.227,.15)*(.86+.28*patches.r+.47*(flecks.r-.5));
     base*=.63+.37*smoothstep(.03,1.98,trunk);
     soil=1.;
     lawnMask=0.;
     pavement=0.;
   }
   // Narrow bands along the Tolman tables, ending in a curved brick-red
   // gravel border. The obtuse corner follows path 1767 around the hedge.
   if(x> -97.24 && x< -89.68 && z> -236.66 && z< -221.83){
     float u=x+96.45+.044*(z+236.62);
     float hedge=x+94.31-.445*max(0.,abs(z+226.05)-.32);
     float edge=z+221.95+.181*(x+97.09);
     if(u>=0. && z>= -236.62 && edge<.11 && (z< -228.54 || hedge<0.)){
       vec2 strip=vec2(u/.27,(z+236.62)/1.08);
       vec2 ix=floor(strip);
       float tone=texture2D(grain,(ix+.5)/512.).b;
       float inlay=step(.945,tone);
       float joint=grout(strip,.021);
       vec3 band=mix(vec3(.68,.619,.506),vec3(.441,.208,.132),inlay);
       base=band*(.88+.19*tone-.44*joint*sharp);
       if(edge>-.95 && edge<-.085)
         base=mix(base,vec3(.371,.191,.111)*(.58+.74*flecks.r+.1*patches.a),smoothstep(.203,.217,abs(u-2.15)));
       pavement=0.;
       lawnMask=0.;
     }
   }
   // A fine aggregate bed behind the Moore Walk brick edge. Its pale
   // colour alone reads as a concrete slab in the terrain mask.
   bool studyGravel=x>=106.25 && x<=119.54 && z>= -270.05 && z< -266.31;
   if (studyGravel) {
     float specks=.92+.68*(flecks.r-.5)+.49*(patches.g-.5)+.36*(coarse.a-.5);
     base=vec3(.506,.44,.366)*specks;
     soil=1.;
     lawnMask=0.;
     pavement=0.;
   }
   ${schlingerGravel}
   // Narrow apron under Keck's red return, then the red gravel fringe.
   if(x> -111.07 && x< -102.39 && z> -221.84 && z< -217.47){
     float front=mix(-219.89-.19*(x+110.71),-221.75,smoothstep(-107.08,-106.72,x));
     float gap=z-front;
     if(gap>=-.17 && gap<2.15){
       // Keep the narrow stone edging and a mottled gravel strip against it.
       float border=1.-abs(2.*smoothstep(1.23,1.45,gap)-1.);
       float strip=1.-smoothstep(1.27,1.37,gap);
       float pebble=texture2D(grain,metres*.185).a;
       vec3 verge=vec3(.36,.18,.113)*(.51+.68*flecks.r+.32*pebble);
       base=mix(mix(verge,vec3(.595,.56,.489),strip),vec3(.716,.666,.566),border);
       lawnMask=0.;
       pavement=strip;
       soil=1.-strip;
     }
   }
   // Resolve the flush sand edges more finely than the half-metre terrain texels.
   if(x> -236. && x< -220. && z> -279. && z< -248.){
     float row=z< -263. ? -272. : -254.5;
     vec2 stepSize=vec2(5.5,z< -263. ? 5. : 4.5);
     vec2 delta=vec2(x+228.,z-row);
     vec2 well=abs(delta-stepSize*clamp(floor(delta/stepSize+.5),-1.,1.));
     float r=max(well.x,well.y);
     if(r<1.65){
       soil=r<1.37?1.:0.;
       base=r<1.37 ? vec3(.54,.405,.23)+.095*(flecks.g-.5) : vec3(.86,.81,.72);
       pavement=0.;
     }
   }
   if(campus.x > -185. && campus.x < -120. && campus.y < -306. && campus.y > -352. && base.r > base.g*1.55){
     pavement=0.;
     base*=.68+flecks.r*.64;
   }
   // The pale walks meet dark wood chips at Gates Annex. Recover the
   // planted edge before applying the slab joints to the pavement.
   if (x> -87.98 && x< -64.65 && z>=3.2 && z<=29.95) {
     float warmth=base.r-1.33*base.g;
     soil=smoothstep(-.022,.005,warmth);
     vec3 chips=vec3(.183,.112,.078)*(.98+1.24*(flecks.g-.5)+.6*(patches.g-.5));
     base=mix(max(base,vec3(.49,.404,.322)),chips,soil);
     pavement=1.-soil;
     lawnMask=0.;
   }
   // At Hameetman and the Bechtel gate, use the painted mulch
   // contours to keep concrete slab seams and wet paving off exposed soil.
   bool mulch=((x> -136.2 && x< -111.9 && z>141.9 && z<148.5) ||
     (x> -236.5 && x< -222. && z>530. && z<573.) ||
     (x>=51.2 && x<58.07 && z>=-270.5 && z< -266.45) ||
     (x>=107.42 && x<=111.38 && z>=52.71 && z<=61.17) ||
     (x>=110.11 && x<=115.71 && z>=62.32 && z<=65.63) ||
     (x>=121.2 && x<=130.75 && z>=71.08 && z<=78.65)) &&
     base.r>base.g*1.43 && base.g>base.b*1.22;
   if(mulch){
     pavement=0.;
     soil=1.;
     base*=.94+.44*(flecks.r-.5)+.21*(patches.g-.5);
     // Broken amber leaf litter, using the existing filtered grain samples.
     float litter=smoothstep(.63,.81,coarse.g*.62+patches.r*.38)*sharp;
     base+=vec3(.13,.067,.024)*litter;
   }
   float seam=grout(metres*.524,.0045);
   float score=grout(metres*.524,.015);
   float aggregate=(flecks.r-.5)*.96+(patches.r-.5)*.42+(coarse.a-.5)*.21;
   float weather=texture2D(grain,metres*.066+patches.a*.002).a-.5;
   ${trackEdge}
   // Fox Stanton has poured orange polyurethane, without the square
   // concrete joints of the adjoining apron. Retain a fine rubber grain.
   if(z>461. && z<547. && x> -205. && x< -24. && base.r>base.g*2.){
     pavement=0.;
     aggregate=(flecks.r-.5)*.69+(patches.r-.5)*.19;
   }
   if(campus.x>130.7 && campus.x<142.55 && campus.y> -202.5 && campus.y< -157.){
     base=vec3(.245,.237,.223);
     if(abs(campus.x-136.36)<.36 && campus.y> -198. && campus.y< -160.) base=vec3(.55,.51,.45);
     pavement=0.;
   }
   // Suppress concrete joints and blend in uneven sun bleaching.
   if(x>=-33.6 && x<=3.5 && z>=217.65 && z<=364.85){
     pavement=0.;
     base=mix(base,vec3(.89,.55,.32),.12+.24*weather+.09*(coarse.g-.5));
   }
   float roadFootprint=length(fwidth(campus));
   vec2 roadSpan=fwidth(campus);
   vec2 roadUV=(campus+vec2(700.,950.))/vec2(1500.,1700.);
   vec2 road=texture2D(roads,roadUV).rg;
   float verge=(road.r*255.-128.)/127.;
   // Only a thin strip samples the adjoining lawn. Its neighbours can
   // be road pixels that never take that branch. Use the terrain footprint
   // for mip selection so curb edges stay stable across shader variants.
   // No terrain material or slab seams inside the street, including junctions.
   if(verge<=0.){
     base=mix(vec3(.089,.098,.105),vec3(.175,.184,.195),min(1.,road.g*2.));
     // Two yellow ladder crossings share the same red-channel coverage
     // as white paint elsewhere. Tint only that part of the street.
     bool yellow=(x>357.&&x<383.&&z> -24.&&z< -.5) ||
                  (x> -54.&&x< -32.&&z>190.&&z<211.);
     vec3 stripe=yellow?vec3(.87,.56,.069):vec3(.98,.91,.74);
     float cover=max(0.,road.g*2.-1.);
     bool fieldWalk=x> -50. && x< -39. && z>276. && z<285.;
     if((yellow || fieldWalk) && roadFootprint<.65){
       float exact=ladderPaint(campus,max(.009,.52*roadFootprint));
       cover=mix(exact,cover,smoothstep(.21,.65,roadFootprint));
     }
     base=mix(base,stripe,cover);
     vec2 marks=roadMarks(campus,roadSpan);
     base=mix(mix(base,vec3(.87,.56,.069),marks.x),vec3(.98,.91,.74),marks.y);
     lawnMask=0.;
     pavement=0.;
   }else if(verge<.62){
     // Sample outward to fill thin paving remnants along planted edges.
     // Full paths, driveway aprons and crossing paint stay connected.
     vec2 dx=vec2(.25/1500.,0.), dz=vec2(0.,.25/1700.);
     vec2 normal=vec2(texture2D(roads,roadUV+dx).r-texture2D(roads,roadUV-dx).r,
                      texture2D(roads,roadUV+dz).r-texture2D(roads,roadUV-dz).r);
     normal/=max(length(normal),.001);
     vec2 shoulder=vMapUv+normal*vec2(1.,-1.)*(.74-verge)/2000.;
     vec3 outside=textureGrad(map,shoulder,mapDx,mapDy).rgb;
     if(outside.g>max(outside.r,outside.b)+.045 && lawnMask<.5){
       base=vec3(.211,.314,.089);
       pavement=0.;
       lawnMask=1.;
     }
   }
   if(abs(verge)<.4){
     float aa=clamp(dist*.0007,.008,.085);
     float curb=smoothstep(-aa,aa,verge)*(1.-smoothstep(.23-aa,.23+aa,verge));
     base=mix(base,vec3(.753,.638,.497),curb);
     lawnMask*=1.-curb;
     pavement=mix(pavement,1.,curb);
   }
   // Keep the surveyed lawn edge and soften the joints in the two
   // long concrete walks. Leaf litter is confined to the narrow beds.
   // Same low bark mulch below the two stair wings at Bechtel. Use the
   // signed planting mask for the actual edges on the diagonal paths.
   bool northBeds=x>42. && x<101.54 && z> -324.8 && z< -310.35 &&
     z<(x<61.44 ? -317.47+.365*(x-42.05) : -310.35-.25*(x-61.44));
   bool wilsonMedian=x> -246.65 && x< -238.05 && z>57.6 && z<124.92;
   bool chenBed=x> ${chenBorder.west} && x< ${chenBorder.east}
     && z> ${chenBorder.north} && z< ${chenBorder.south};
   bool gateBeds=x>275. && x<301. && z>.45 && z<18.;
   // Open tree wells and bark behind the bleachers. Keep the two
   // concrete pads and crosswalks in the underlying Facilities map.
   bool courtBeds=x> -39.95 && x< -35.20 && z>210.48 && z<364.86;
   // Bare soil, not lawn, along the Braun Athletic Center's Wilson front.
   bool braunSoil=x> -237.4 && x< -227.5 && z>391.3 && z<446.2;
   // Under a trunk the baked shade reduces the contrast of the
   // planting mask. Recover the bed there without tinting the curb.
   if(courtBeds || chenBed) lawnMask=max(lawnMask,smoothstep(.002,.016,base.g-max(base.r,base.b)));
   if((northBeds || wilsonMedian || gateBeds || courtBeds || chenBed || braunSoil) && lawnMask>.01){
     vec3 chips=chenBed?vec3(.33,.22,.135):braunSoil?vec3(.235,.16,.104):courtBeds?vec3(.165,.113,.081):
       gateBeds?vec3(.253,.174,.128):vec3(.248,.139,.076);
     if(courtBeds) chips*=clamp(.52+1.74*base.g,.61,1.);
     base=mix(base,chips*(.9+.93*(flecks.g-.5)+.56*(patches.r-.5)),lawnMask);
     soil=lawnMask;
     pavement*=1.-soil;
     lawnMask=0.;
   }else if(z> -123. && z< -39. && x> -45.25 && x< -1.55){
     float endFade=smoothstep(0.,3.,min(-39.-z,z+123.));
     float concrete=endFade*pavement*(1.-lawnMask);
     base*=mix(vec3(1.),vec3(.762,.836,.946),concrete);
     seam*=1.-.48*concrete;
     score*=1.-.51*concrete;
     if((x> -8.45 || x< -38.15) && lawnMask>.01){
       vec3 bark=vec3(.216,.119,.064)*(.88+.87*(flecks.g-.5)+.55*(patches.r-.5));
       base=mix(base,bark,endFade*lawnMask);
       soil=endFade*lawnMask;
       lawnMask*=1.-endFade;
       pavement*=1.-endFade;
     }
   }
   // The southbound camera crosses a broad concrete apron, then
   // aggregate paving beneath the olive grove. Keep its joints flush.
   if(z> -34. && z< -7.6 && x> -37. && x< 5.) {
     float t=smoothstep(-29.48,-29.41,z)*(1.-smoothstep(-10.5,-9.8,z));
     float lane=(1.-smoothstep(-7.9,-7.83,x)) * smoothstep(-15.,-11.64,x);
     float verge=smoothstep(-7.90,-7.83,x)*(1.-smoothstep(-22.3,-22.12,z));
     if(x< -6.39) {
       float grass=t*verge*pavement;
       base=mix(base,vec3(.241,.293,.105),grass);
       lawnMask=max(lawnMask,grass);
       pavement*=1.-grass;
     }
     float aggregateWalk=t*lane*pavement*(1.-lawnMask);
     exposedStone=aggregateWalk>.5;
     base=mix(base,vec3(.213,.176,.155)*(1.+weather*.16),aggregateWalk);
     seam*=1.-.95*aggregateWalk;
     score*=1.-aggregateWalk;
     float dust=smoothstep(.81,.95,flecks.g)*smoothstep(.41,.66,patches.a);
     base+=vec3(.21,.163,.031)*dust*aggregateWalk*sharp;
     vec2 tree=campus-vec2(-14.53,-27.41);
     float bark=1.-smoothstep(2.22,2.81,length(tree*vec2(.96,1.1))+.43*weather+.41*(patches.g-.5));
     if(bark>0.) {
       base=mix(base,vec3(.21,.117,.069)*(.86+.88*(flecks.g-.5)),bark);
       soil=bark;
       lawnMask*=1.-bark;
       pavement*=1.-bark;
     }
   }
   // Throop's fine aggregate walk forks beside the geology plaques.
   // Preserve the planted edges and the brick steps up to Kellogg.
   if(x>2. && x<34. && z>82. && z<116.) {
     float extent=smoothstep(2.,6.,x)*(1.-smoothstep(32.,34.,x))*
       smoothstep(82.,88.,z)*(1.-smoothstep(111.,116.,z));
     float aggregate=extent*pavement*(1.-lawnMask);
     exposedStone=aggregate>.5;
     base=mix(base,vec3(.265,.218,.185)*(.96+.7*(flecks.g-.5)+.29*(patches.g-.5)),aggregate*.77);
     seam*=1.-.9*aggregate;
     score*=1.-.84*aggregate;
     float edge=min(29.65-.115*(z-90.)-x,3.9-length((campus-vec2(27.9,90.45))*vec2(1.23,1.)));
     float bed=smoothstep(-.07,.09,edge+.09*(patches.g-.5));
     float shade=.64+.36*smoothstep(.3,1.37,length(campus-vec2(28.59,90.45)));
     base=mix(base,vec3(.195,.106,.059)*shade*(.94+1.1*(flecks.g-.5)+.3*(coarse.g-.5)),bed);
     soil=bed;
     lawnMask*=1.-bed;
     pavement*=1.-bed;
   }
   // On north Wilson keep the path edges from Facilities. Bark covers
   // the front yards and pale gravel fills the narrow curb strip.
   if (x> -273. && x< -256.7 && z> -345.9 && z< -206. && lawnMask>0.) {
     vec3 bark=vec3(.149,.084,.052)*(.94+1.16*(flecks.g-.5)+.44*(patches.g-.5));
     vec3 gravel=vec3(.372,.359,.331)*(.93+1.32*(flecks.g-.5));
     exposedStone=x> -259.4 && z< -305. && lawnMask>.5;
     base=mix(base,x> -259.4 && z< -305. ? gravel : bark,lawnMask);
     soil=lawnMask;
     pavement*=1.-lawnMask;
     lawnMask=0.;
   }
   // The two small beds beside the new cooling towers are open mulch.
   // Use the original bed mask, leaving their rounded kerbs and cross path.
   if(x> -238. && x< -230. && z>355.6 && z<385.7){
     base=mix(base,vec3(.188,.128,.087)*(.95+.79*(flecks.g-.5)),lawnMask);
     soil=lawnMask;
     lawnMask=0.;
   }
   // Eight courses of square red pavers run from Bridge to the Linde steps.
   if (x> -42.6 && x< -22.82 && z>144.06 && z<147.03) {
     vec2 grid=(campus-vec2(-42.6,144.06))/.37125;
     vec4 tint=texture2D(grain,(floor(grid)+.5)/512.);
     paverJoint=grout(grid+.012*(patches.rg-.5),.022);
     base=mix(vec3(.229,.073,.058),vec3(.354,.128,.085),tint.g)*(.97+.18*weather);
     base=mix(brickTone*base,vec3(.63,.538,.438),.84*paverJoint*sharp);
     firedClay=true;
     pavement=0.;
     lawnMask=0.;
   }
   // Red quarry tiles run lengthwise at Ricketts. The Fleming hall
   // instead has square tiles. Both end at pale stone thresholds.
   if (x>168.35 && x<265.6 && z>104. && z<108.45 && (x<203.53 || x>=230.83)) {
     bool fleming=x<203.53||x>256.18;
     bool door=x>=194.74 && x<239.37;
     bool tile=door?z>(fleming?104.05:104.25):z>105.35;
     if(tile){
       vec2 grid=vec2(x-199.14,z-104.53)/vec2(.302,fleming?.302:.134);
       grid.x+=fleming?0.:.5*mod(floor(grid.y),2.);
       vec4 fired=texture2D(grain,(floor(grid)+.5)/512.);
       float joints=grout(grid+vec2(patches.g-.36,patches.r-.5)*.022,.014);
       base=mix(vec3(.208,.067,.045),vec3(.33,.132,.092),fired.b)*(.94+.25*(weather+patches.a-.5));
       base=mix(brickTone*base,vec3(.589,.492,.371),.84*joints*sharp);
       bool edge=(x>194.74 && x<195.31)||(x>202.93 && x<203.53)||(x>230.83&&x<231.29)||
          (x>238.91&&x<239.37)||(x>256.18&&x<256.74)||(door&&z<(fleming?104.53:104.67));
       firedClay=!edge;
       paverJoint=edge?0.:joints;
       if(edge)base=vec3(.535,.46,.35)*(1.+.21*weather);
       float border=min(abs(z-108.4),abs(z-105.43));
       float spill=door?exp(-.566*pow(abs(x-(fleming?199.14:235.1)),2.)-.122*(z-104.)*(z-104.)):0.;
       base*=(1.08-.27*exp(-6.*border))*(1.+.78*spill*(1.-night));
       pavement=0.;
       lawnMask=0.;
     }
   }
   // The brick apron extends from the column line to the east lawn
   // and turns toward the path past the end of Ricketts.
   if((x>=265.67 && x<269.53 && z>96.17 && z<134.98)||
      (x>=272.42 && x<297.05 && z>=134.99 && z<138.31)){
     vec2 block=(z<135.?campus.yx:campus)/vec2(.216,.108);
     block.x+=.5*mod(floor(block.y),2.);
     float red=texture2D(grain,(floor(block)+.5)/512.).b;
     base=brickTone*mix(vec3(.349,.151,.091),vec3(.455,.208,.141),red);
     firedClay=true;
     paverJoint=grout(block,.032);
     base*=1.-.43*paverJoint*sharp;
     pavement=0.;
     lawnMask=0.;
   }
   if(x>261.98 && x<272.445 && z>=108.45 && z<137.83 && (x<265.67 || z>=134.98)){
     bool corner=z<117.86;
     vec2 grid=(campus-vec2(261.98,108.42))/(corner?vec2(.301):vec2(.109,.218));
     float offset=corner?0.:.5*mod(floor(grid.x),2.);
     grid.y+=offset;
     float red=texture2D(grain,(floor(grid)+.5)/512.).b;
     vec3 fired=mix(vec3(.216,.081,.053),vec3(.391,.151,.096),red);
     firedClay=true;
     paverJoint=grout(grid,.014);
     base=mix(brickTone*fired,vec3(.59,.42,.33),paverJoint*sharp*(corner?.81:.32));
     if(abs(z-117.57)<.286 || abs(x-265.457)<.251&&z<135.44 ||
        abs(z-135.19)<.235&&x>265.47)base=vec3(.58,.5,.395);
     pavement=0.;
     lawnMask=0.;
   }
   // The transverse walk changes to large flagstones between the two
   // house vestibules. Keep the joints in world space across terrain cells.
   if(x>=203.53 && x<230.83 && z>104.96 && z<111.18){
     vec2 flag=vec2(x-203.53,z-104.96);
     float course=floor(flag.y/.691);
     float lengthOfBlock=1.07+.184*cos(course*2.41);
     vec2 block=flag/vec2(lengthOfBlock,.691);
     block.x+=.53*course+.18*sin(6.08*course);
     vec4 tint=texture2D(grain,(floor(block)+.5)/512.);
     float crack=grout(block+vec2(patches.b-.5,flecks.r-.5)*.013,.013);
     flagstone=true;
     paverJoint=crack;
     // Fine fissures and uneven flaking collect along worn joint edges.
     vec2 edge=abs(fract(block)-.5);
     float wear=smoothstep(.39,.493,max(edge.x,edge.y));
     float tone=.84+.219*(tint.b-.5)+.32*weather+.41*(patches.a-.5)+.16*(coarse.a-.5);
     tone+=sharp*((patches.r-.5)*.54+(flecks.r-.5)*.23+wear*((flecks.b-.5)*.38-.09));
     base=mix(vec3(.337,.296,.228),vec3(.417,.397,.352),smoothstep(.22,.85,tint.r))*tone;
     base*=1.-.48*crack*sharp;
     float dx=abs(mod(x-204.44+1.553,3.106)-1.553);
     float dz=max(0.,abs(abs(z-108.07)-2.538)-.445);
     base*=1.-.47*exp(-3.5*(dx*dx+dz*dz));
     pavement=0.;
     lawnMask=0.;
   }
   float slabs=(texture2D(grain,(floor(metres*.524)+.5)/512.).b-.5)*.048;
   // A warm, scored concrete apron extends from the timber soffit
   // around the east face of the café. Feather it into the public walk.
   vec2 apron=abs(campus-vec2(141.5,39.4))-vec2(7.6,14.35);
   float terrace=(1.-smoothstep(-.75,1.2,max(apron.x,apron.y)))*pavement*(1.-lawnMask);
   base*=mix(vec3(1.),vec3(1.115,.976,.88),terrace);
   // The aggregate walk west of Hameetman reads as a continuous surface.
   // Fade into neighbouring slabs away from the bend and spare the beds.
   vec2 walkEdge=abs(campus-vec2(105.4,52.9))-vec2(4.3,11.8);
   float westWalk=(1.-smoothstep(-.6,1.6,max(walkEdge.x,walkEdge.y)))*pavement*(1.-lawnMask);
   base*=mix(vec3(1.),vec3(1.145,1.025,.87),westWalk);
   base*=1.+aggregate*.64+weather*.106+(slabs-.65*seam-.13*score)*pavement*(1.-lawnMask)*sharp*(1.-.94*westWalk);
   float blades=1.+.96*(flecks.g-.5)+.61*(patches.g-.5)+.42*(patches.a-.5)+.37*(coarse.a-.5);
   vec3 grassColor=vec3(.78,.795,.715)*blades;
   grassColor+=vec3(.24,.075,-.09)*weather;
   base*=mix(vec3(1.),grassColor,lawnMask);
   float rings=abs(sin(1.8*metres.x+.28*metres.y+.3*coarse.a));
   base*=1.-.055*smoothstep(.45,.51,rings)*lawnMask;
   // Wet paving is darker underfoot, with a broken sky reflection at
   // grazing angles. Use the existing grain and survey masks. No second
   // draw of campus, no sheen over the planted beds or their tree wells.
   float film=0.;
   if(damp>0.){
     float hard=(1.-max(soil,lawnMask))*(verge<=0.?1.:max(.72,pavement));
     // Suppress wet highlights under canopies. Blend four nearest texels
     // explicitly so phones do not require linearly filtered float data.
     float exposure=damp;
     vec2 cell=(terrainPoint.xz-tile.xy)*tile.z;
     float edge=max(abs(cell.x-.5),abs(cell.y-.5));
     if(edge<.48){
       vec2 ij=cell/tile.z-.5;
       vec2 o=(floor(ij)+.5)*tile.z;
       vec2 jump=vec2(tile.z,0.);
       vec4 heights=vec4(texture2D(rainField,o).r,texture2D(rainField,o+jump.xy).r,
                         texture2D(rainField,o+jump.yx).r,texture2D(rainField,o+jump.xx).r);
       vec4 covered=smoothstep(.75,1.35,heights-terrainPoint.y);
       vec2 w=fract(ij);
       vec2 pair=mix(covered.xz,covered.yw,w.x);
       exposure*=1.-.96*mix(pair.x,pair.y,w.y)*(1.-smoothstep(.34,.48,edge));
     }
     film=exposure*hard*sharp;
     base*=1.-exposure*(.094+.215*hard);
   }
   diffuseColor.rgb=base;
  `,
      ).replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        // Use the actual stair faces, without carrying a pair of
        // shading-only bevels across every row of the dining court.
        #ifndef DISTANT_SURFACE
          bool averySteps=z< -278. && z> -292.58 &&
             ((x>153.72 && x<155.17) || (x>156.58 && x<158.03)) ||
             z<= -292.58 && z> -294.05 && x>153.72 && x<169.1 ||
             z> -294.05 && z< -280.76 && x>167.90 && x<171.88;
          vec3 treadFace=cross(dFdx(vViewPosition),dFdy(vViewPosition));
          if(averySteps) normal=normalize(treadFace);
        #endif
      `).replace('#include <opaque_fragment>', `
        ${groundFinish}
        float dayAmount=1.-night;
        ${highlights}
        if(night>0.) outgoingLight+=night*litSurface(terrainPoint,flatWorld,bumpedWorld,response,diffuseColor.rgb,film);
        float coat=0.;
        if(film>.001){
          vec3 eye=normalize(cameraPosition-terrainPoint);
          // The water film smooths the relief but still follows shallow slopes.
          vec3 reflected=reflect(-eye,normalize(mix(flatWorld,bumpedWorld,.42)));
          reflected.y=abs(reflected.y);
          float rim=pow(1.-smoothstep(.01,.92,reflected.y),2.);
          float puddle=smoothstep(.35,.69,.63*patches.r+.37*coarse.a);
          float wet=film*(.17+.83*puddle);
          float openSky=1.;
          for(int index=1;index<=4;index++){
            float reach=float(index*index);
            vec3 p=terrainPoint+reflected*reach;
            vec2 cell=(p.xz-tile.xy)*tile.z;
            if(all(greaterThan(cell,vec2(0.)))&&all(lessThan(cell,vec2(1.)))){
              float height=texture2D(rainField,cell).r;
              openSky*=smoothstep(-.4,.4+reach*.12,p.y+.22-height);
            }
          }
          float gloss=response.x/finish.shine;
          coat=wet*(.055+.46*rim)*(.58+.97*gloss);
          vec3 glint=skylight*(.18+.82*openSky);
          float spark=pow(max(0.,dot(reflected,sunward)),110.);
          glint+=vec3(1.,.75,.5)*openSky*(1.-rainfall)*spark*.55;
          float rough=.73+.24*flecks.b+.16*patches.a;
          outgoingLight=mix(outgoingLight,glint*rough,coat*(wetPass?.57:1.));
          if(rainfall>0.){
            float scatter=sin(airTime*17.+flecks.a*34.);
            outgoingLight+=wet*rainfall*.032*max(0.,scatter)*smoothstep(.64,.82,flecks.g);
          }
        }
        #include <opaque_fragment>
        if(wetPass)gl_FragColor.a=1.-coat;
      `)
    districtColor(s)
    haze(s)
  }
  return flightMaterials(mat, 151)
}
