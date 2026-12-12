// Toy presets, not engineering or motor design data. Integrate a vertical flight.
export function launch(power,fins,nozzle){
 const dt=.01,m=1+.1*fins,f=[32,45,57][power]*[.8,1,.94][nozzle]
 let v=0,h=0,lean=.11,spin=.06,peak=0,apogee=0,track=[]
 for(let i=0;i<6000;i++){
 let t=i*dt,thrust=t<[3.7,2.9,2.4][power]?f:0
 spin+=dt*((.55-fins*.9)*lean-.48*spin+.12*Math.sin(t*4))
 lean=Math.max(-1.48,Math.min(1.48,lean+dt*spin))
 let drag=(.004+.001*fins+.009*Math.abs(Math.sin(lean)))*v*Math.abs(v)
 v+=((thrust*Math.cos(lean)-drag)/m-9.80665)*dt
 h+=v*dt
 if(h>peak){peak=h;apogee=t}
 track.push({t,h:Math.max(0,h),v,lean,thrust,drag})
 if(h<0)break
 }
 return {track,peak,apogee}
}
