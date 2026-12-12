import {atmosphere} from './sky'
import {clock,afternoon} from './astro'
import * as T from 'three'
import {build,mountains} from './build'
import {move,occupied} from './geo'
const load=k=>fetch('./data/'+k+'.json').then(r=>r.json())
const [data,terrain]=await Promise.all(['campus','terrain'].map(load))
const canvas=document.querySelector('canvas')
document.body.style='margin:0;overflow:hidden'
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.2,34000)
const sky=new T.HemisphereLight(0xfff8f0,0xe1dbff,1.88)
const sun=new T.DirectionalLight(0xffefd6,2.15)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:.5,far:650})
sun.shadow.normalBias=.085;sun.shadow.bias=-.00015
scene.add(sky,sun,sun.target)
scene.background=new T.Color(0x85cef6);scene.fog=new T.FogExp2(0xc4e4ff,.000062)
const ground=build(scene,data,terrain)
mountains(scene,terrain)
const updateSky=atmosphere(scene,sun,sky,await load('stars'),renderer)
let ms=afternoon(Date.now()),speed=1
const hud=document.querySelector('#hud')
hud.style='position:fixed;top:20px;right:20px'
hud.innerHTML='<button id="time"></button><select><option>1</option><option>60</option><option>600</option><option>0</option></select>'
hud.querySelector('button').onclick=()=>ms=Date.now()
hud.querySelector('select').onchange=e=>speed=+e.target.value
function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
resize();addEventListener('resize',resize)
const p={x:-11,z:103,yaw:-1.27,pitch:.19}
const keys={}
onkeydown=e=>keys[e.code]=true
onkeyup=e=>keys[e.code]=false
onblur=()=>{for(let k in keys)keys[k]=false}
canvas.onpointermove=e=>{if(e.buttons||document.pointerLockElement){p.yaw+=e.movementX*.003;p.pitch=T.MathUtils.clamp(p.pitch-e.movementY*.003,-1.45,1.45)}}
let last=performance.now()
function frame(now){
 let dt=Math.min(.1,(now-last)/1000);last=now
 let f=(+!!keys.KeyW-!!keys.KeyS)*dt*6,s=(+!!keys.KeyD-!!keys.KeyA)*dt*6
 let a=Math.sin(p.yaw),b=Math.cos(p.yaw)
 move(p,a*f+b*s,-b*f+a*s,(x,z)=>occupied(data.buildings,x,z)||Math.abs(x)>485||z>530||z< -530)
 cam.position.set(p.x,ground(p.x,p.z)+1.77,p.z);cam.rotation.set(p.pitch,-p.yaw,0,'YXZ')
 ms+=dt*1000*speed;updateSky(ms,cam);hud.querySelector('button').textContent=clock(ms)
 renderer.render(scene,cam)
 requestAnimationFrame(frame)
}
frame(last)
