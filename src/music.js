// Original eight-bar loop. Schedule ahead on the audio clock.
export function soundtrack(button){
 let ctx,bus,timer,beat=0,when
 const chords=[[50,57,61,66],[47,54,57,62],[43,50,54,59],[45,52,59,61],[42,49,57,61],[47,54,62,66],[43,50,57,59],[45,52,56,62]]
 const lead=[78,0,76,73,0,69,73,0,74,0,0,73,71,0,69,0,66,0,71,0,74,73,71,0,69,0,73,0,76,0,0,0]
 function note(n,time,len,gain,type='sine'){
 const osc=ctx.createOscillator(),g=ctx.createGain()
 osc.type=type;osc.frequency.value=440*2**((n-69)/12);osc.connect(g).connect(bus)
 g.gain.setValueAtTime(.00001,time);g.gain.exponentialRampToValueAtTime(gain,time+.035)
 g.gain.exponentialRampToValueAtTime(.00001,time+len)
 osc.start(time);osc.stop(time+len+.03)
 }
 function fill(){
 if(when<ctx.currentTime)when=ctx.currentTime+.05
 while(when<ctx.currentTime+.8){
 const c=chords[Math.floor(beat/8)%8],k=beat%8
 if(k===0||k===4)note(c[0]-12,when,2,.16)
 if(!k)c.forEach(n=>note(n,when,4,.035,'triangle'))
 note(c[[0,1,2,3,1,3,2,1][k]]+12,when,1.1,.043)
 let n=lead[beat%32];if(n){note(n,when,1.8,.068);note(n+12,when,.31,.015);note(n,when+.51,1.2,.018)}
 beat++;when+=60/84/2
 }
 }
 button.onclick=async()=>{
 if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.54;bus.connect(ctx.destination)}
 if(timer){clearInterval(timer);timer=null;bus.gain.setTargetAtTime(.0001,ctx.currentTime,.06)}
 else{await ctx.resume();bus.gain.setTargetAtTime(.54,ctx.currentTime,.08);when=ctx.currentTime+.06;fill();timer=setInterval(fill,220)}
 button.classList.toggle('on',!!timer);button.setAttribute('aria-pressed',String(!!timer))
 }
}
