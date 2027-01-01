import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three'
import { library, libraryPanes } from './averyThreshold'

// A view into the room from outside, a reflection of the same room from
// inside. The static atlas holds three elevations, including one shared
// transparent row for the two banks of tables. No photos or framebuffer
// reads. The atlas is shared by the outdoor material and all room visits.
const { w, d, h } = library
let atlas
export function libraryAtlas() {
  if (atlas) return atlas
  const canvas=document.createElement('canvas')
  const width=768, height=192
  canvas.width=width
  canvas.height=3*height
  const c=canvas.getContext('2d')
  function level(i,span){
    c.save()
    c.translate(width/2,height*(i+1))
    c.scale(width/span,-height/h)
  }
  function rect(x,y,a,b,tint) {
    c.fillStyle=tint
    c.fillRect(x-a/2,y,a,b)
  }
  function oval(x,y,a,b,tint) {
    c.beginPath()
    c.ellipse(x,y,a,b,0,0,2*Math.PI)
    c.fillStyle=tint
    c.fill()
  }
  function plaster(span) {
    const wash=c.createLinearGradient(0,0,0,h)
    wash.addColorStop(0,'#6c5140')
    wash.addColorStop(.48,'#d3bda0')
    wash.addColorStop(.88,'#e7d9c2')
    wash.addColorStop(1,'#948575')
    rect(0,0,span,h,wash)
    rect(0,0,span,.121,'#48372c')
    rect(0,h-.14,span,.14,'#8d684a')
  }
  function display(x,span) {
    rect(x,.83,span+.08,1.53,'#412c2452')
    rect(x,.99,span,1.46,'#6a3b22')
    rect(x,1.08,span-.14,1.28,'#c29b66')
    const n=Math.round(span/.57)
    for (let i=0;i<n;i++) {
      const u=x+span*((i+.5)/n-.5)
      rect(u,1.16,.39,.58,'#dbd2ba')
      rect(u,1.82,.41,.4,'#f7e8c8')
      rect(u,1.85,.34,.32,i%2 ? '#796055':'#817465')
      for(let j=0;j<4;j++) rect(u,1.52-.061*j,.25,.014,'#88745e')
    }
    rect(x,1,span,.07,'#b1784c')
  }

  level(0,2*w)
  plaster(2*w)
  for (const x of library.cases) {
    display(x,3.08)
    rect(x,2.51,.36,.87,'#8c7362')
    rect(x,2.58,.26,.73,'#e3e6d7')
  }
  c.restore()

  // North wall with the shelving and mantel, then the opposite display.
  level(1,4*d)
  plaster(4*d)
  for(const side of [-1,1]){
    const x=-d+side*2.216
    rect(x,.02,1.95,2.66,'#43281a')
    for(let j=0;j<7;j++){
      for(let k=0;k<20;k++){
        const ink=['#77634b','#423237','#403c3c','#925c39'][(k*29+j*3)%4]
        rect(x+(k-9.5)*.092,.12+j*.353,.082,.236+.064*Math.cos(k*j),ink)
      }
      rect(x,.083+j*.353,1.91,.035,'#987045')
    }
  }
  rect(-d,0,2.34,2.94,'#d0b696')
  rect(-d,.12,1.49,.74,'#362725')
  rect(-d,1.02,2.16,.11,'#73462a')
  rect(-d,1.29,1.17,1.434,'#473127')
  rect(-d,1.35,1.05,1.315,'#946751')
  oval(-d,2.18,.22,.29,'#433934')
  oval(-d,1.67,.41,.28,'#302928')
  display(d,5.944)
  c.restore()

  level(2,2*w)
  for(const x of library.tables) {
    for (const sign of [-1,1]) rect(x+sign*1.01,.01,.089,.7,'#51321e')
    rect(x,.63,2.19,.11,'#643b25')
    rect(x,.715,2.28,.061,'#d0955d')
    for(const offset of [-.736,0,.736]){
      const u=x+offset
      for(const sign of [-1,1]) rect(u+sign*.18,.01,.03,.61,'#201f22')
      rect(u,.42,.43,.047,'#242327')
      rect(u,.552,.428,.281,'#343336')
      oval(u,.823,.214,.047,'#413f3f')
    }
  }
  for(const x of library.bowls) {
    const y=h-.761
    for(const s of [-1,1]) {
      c.save()
      c.translate(x+s*.335,y+.012)
      c.rotate(s*.44)
      rect(0,0,.019,.819,'#42362f')
      c.restore()
    }
    oval(x,y,.386,.183,'#fff0c9')
    rect(x,y-.027,.83,.056,'#43322a')
  }
  c.restore()
  atlas=new CanvasTexture(canvas)
  atlas.flipY=false
  atlas.colorSpace=SRGBColorSpace
  return atlas
}

// Project from a point on the glass. The first wall, floor or ceiling
// terminates the ray, clipping the rows of furniture before sampling.
// Use an explicit mip level to avoid derivatives across a window boundary.
export const libraryShader = `
uniform sampler2D libraryScene;
const vec2 librarySize=vec2(${w},${h});
const float libraryDepth=${d};
vec4 libraryLayer(vec2 p,float row,float mip) {
  // Trilinear filtering at mip 2.6 reaches half a mip-3 texel (four
  // base texels). Keep those taps entirely inside the 192 px strip.
  vec2 margin=vec2(4.5)/vec2(768.,192.);
  vec2 uv=clamp(vec2(.5+p.x/(2.*librarySize.x),1.-p.y/librarySize.y),margin,1.-margin);
  uv.y=(row+uv.y)/3.;
  return textureLod(libraryScene,uv,mip);
}
vec3 libraryView(vec2 origin,vec2 slope,float mip) {
  vec2 bounds=mix(vec2(-librarySize.x,0.),librarySize,step(vec2(0.),slope));
  vec2 t=abs(bounds-origin)/max(abs(slope),vec2(.001));
  float depth=min(2.*libraryDepth,min(t.x,t.y));
  vec2 p=origin+depth*slope;
  vec3 wall;
  if(depth==t.y){
    float edge=min(librarySize.x-abs(p.x),min(depth,2.*libraryDepth-depth));
    float falloff=.59+.41*smoothstep(0.,.51,edge);
    vec2 offset=abs(vec2(abs(p.x),abs(depth-libraryDepth))-vec2(${library.tables[1]},${library.rows[1]}));
    float reach=length(max(offset-vec2(1.13,.62),0.));
    vec3 floorTint=vec3(.218,.183,.148)*(.46+.54*smoothstep(0.,.86,reach));
    wall=falloff*(slope.y<0.?floorTint:vec3(.73,.64,.51));
  } else if(depth==t.x) {
    float u=(depth-libraryDepth)*librarySize.x/(2.*libraryDepth);
    wall=libraryLayer(vec2(sign(p.x)*(librarySize.x*.5-u),p.y),1.,mip).rgb;
  } else {
    wall=libraryLayer(p,0.,mip).rgb;
  }
  // Adjacent rows share one painted elevation. The pendant bowls occupy
  // the top half of the same strip on the actual centre line of the room.
  vec3 result=wall;
  for (int i=1;i>=-1;--i) {
    float z=libraryDepth+float(i)*${library.rows[1]};
    vec2 hit=origin+slope*z;
    if(z>=depth || (hit.y>1.5)!=(i==0)) continue;
    vec4 layer=libraryLayer(hit,2.,mip);
    result=mix(result,layer.rgb,layer.a);
  }
  return result;
}
`

// A single transparent pass over the real panes. Let the ordinary glaze
// take over at grazing angles or in flight. Keeping the projection local
// avoids charging every wall for a room seen from just one courtyard.
export function libraryGlass(house,ground,lamps) {
  const [[x,z0],[,z1]]=house.averyWalls.slice(42,44)
  const z=(z0+z1)/2
  const y=ground(x-.3,z)
  const position=[], uv=[]
  const corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]
  libraryPanes(z,y,(u,v,w,h,offset)=>{
    for(const [a,b] of corners){
      // These face west. Leave 4 mm ahead of the backing and clear
      // of the mullions. Depth testing hides the view behind furniture.
      position.push(x-offset-.004,v+h*b,u+w*a)
      uv.push(a,b)
    }
  })
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  const libraryScene={value:null}
  const material=new ShaderMaterial({
    uniforms:{lamps,libraryScene,entry:{value:new Vector3(x-.15,y,z)}},
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 pane;
      varying vec2 sash;
      void main(){
        sash=uv;
        pane=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:libraryShader+`
      varying vec3 pane;
      varying vec2 sash;
      uniform float lamps;
      uniform vec3 entry;
      void main(){
        vec3 ray=pane-cameraPosition;
        float dist=length(ray);
        float facing=ray.x/max(.001,dist);
        float fade=smoothstep(.12,.54,facing)*(1.-smoothstep(21.,37.,dist));
        vec2 slope=ray.zy/max(.025,ray.x);
        vec2 origin=pane.zy-entry.zy+(entry.x-pane.x)*slope;
        float mip=clamp(log2((dist+5.)*.094/max(.1,facing)),0.,2.6);
        vec3 room=libraryView(origin,slope,mip);
        vec3 tint=mix(vec3(.414,.398,.357),vec3(.77,.54,.34),lamps);
        vec2 edge=min(sash,1.-sash);
        float reveal=smoothstep(.008,.068,min(edge.x,edge.y));
        float sheen=1.-facing;
        float alpha=mix(.72,.86,lamps)-.44*sheen*sheen;
        gl_FragColor=vec4(room*tint*(.55+.45*reveal),alpha*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const panes=new Mesh(g,material)
  panes.name='Avery Library glass'
  panes.onBeforeRender=()=>{ libraryScene.value ??= libraryAtlas() }
  // At 37 m every fragment is transparent, including on Maximum.
  g.computeBoundingBox()
  panes.userData.range=eye=>{ panes.visible=g.boundingBox.distanceToPoint(eye)<37 }
  return panes
}
