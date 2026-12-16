import type {Cue} from './world'
import type {Session} from './session'

// The score is scheduled a few frames ahead on the audio clock. Each cue has
// its own tempo, modal harmony and melody, with a shared seven-note motif.
type Score={bpm:number,bass:number[],melody:number[],rhythm:number[],arp:number[],minor?:boolean}
const scores:Score[]=[
 {bpm:92,bass:[50,48,46,45,50,53,48,45],melody:[74,0,76,77,81,0,0,79,77,0,76,0,72,0,0,0,74,0,77,0,82,0,81,79,76,0,73,0,69,0,0,0],rhythm:[0,6,12],arp:[0,7,12,15,19,15,12,7],minor:true},
 {bpm:117,bass:[50,53,48,55,50,46,48,45],melody:[69,72,74,0,0,77,76,74,72,0,69,0,67,0,0,0,67,69,72,0,76,0,79,76,74,0,72,0,67,0,0,0],rhythm:[0,3,6,8,11,14],arp:[0,7,12,19,12,7,16,12]},
 {bpm:154,bass:[38,38,41,43,38,46,45,45],melody:[74,0,74,0,77,0,76,72,74,0,0,0,81,0,77,0,79,0,0,77,76,0,72,0,69,0,72,69,67,0,65,0],rhythm:[0,3,5,6,8,10,12,14],arp:[0,12,7,15,7,12,19,12],minor:true},
 {bpm:81,bass:[45,46,50,48,45,41,43,40],melody:[69,0,0,0,76,0,0,77,76,0,0,0,74,0,70,0,69,0,0,0,0,0,0,0,65,0,67,0,64,0,0,0],rhythm:[0,6],arp:[0,7,12,19,15,19,12,7],minor:true},
 {bpm:129,bass:[53,48,50,46,53,55,57,48],melody:[77,0,81,0,84,0,81,79,77,0,0,0,72,0,0,0,74,0,77,79,81,0,84,0,82,0,81,0,77,0,0,0],rhythm:[0,6,8,14],arp:[0,7,16,19,12,19,16,7]},
 {bpm:148,bass:[38,39,38,45,46,43,39,45],melody:[62,0,0,65,69,0,74,0,75,0,0,0,74,0,69,0,65,0,69,0,70,0,0,0,69,0,67,65,64,0,61,0],rhythm:[0,2,3,6,8,11,12,15],arp:[0,12,7,12,15,12,7,12],minor:true},
 {bpm:96,bass:[53,48,50,46,53,48,46,53],melody:[77,0,79,81,84,0,0,81,79,0,0,0,76,0,0,0,77,0,74,0,72,0,0,0,70,0,72,0,77,0,0,0],rhythm:[0,6,12],arp:[0,7,16,19,24,19,16,7]},
]
const hz=(m:number)=>440*Math.pow(2,(m-69)/12)
export class AudioEngine{
 ctx?:AudioContext
 master!:GainNode
 music!:GainNode
 fx!:GainNode
 buffer!:AudioBuffer
 track=-2
 beat=0
 next=0
 unlock(){
   if(!window.AudioContext)return
   if(!this.ctx){
     this.setup(new AudioContext())
   }
   if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{})
 }
 setup(c: AudioContext | OfflineAudioContext){
     this.ctx=c as AudioContext
     this.master=c.createGain();this.music=c.createGain();this.fx=c.createGain()
     const lim=c.createDynamicsCompressor()
     this.master.gain.value=.62
     this.music.connect(this.master);this.fx.connect(this.master)
     this.master.connect(lim);lim.connect(c.destination)
     const echo=c.createDelay(.6);echo.delayTime.value=.283
     const ret=c.createGain();ret.gain.value=.175
     this.music.connect(echo);echo.connect(ret);ret.connect(this.master);ret.connect(echo)
     this.buffer=c.createBuffer(1,c.sampleRate,c.sampleRate)
     const a=this.buffer.getChannelData(0)
     for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1

 }
 tone(dest:AudioNode,time:number,hz:number,secs:number,volume:number,type:OscillatorType='sine',end=hz,rise=.006){
   const c=this.ctx!,o=c.createOscillator(),g=c.createGain()
   o.type=type;o.frequency.setValueAtTime(hz,time);o.frequency.exponentialRampToValueAtTime(end,time+secs*.83)
   g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(volume,time+rise);g.gain.exponentialRampToValueAtTime(.0001,time+secs)
   o.connect(g);g.connect(dest);o.start(time);o.stop(time+secs+.02)
 }
 noise(dest:AudioNode,t:number,d:number,hz:number,v:number){
   const c=this.ctx!,n=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain()
   n.buffer=this.buffer;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.7
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.011);g.gain.exponentialRampToValueAtTime(.0001,t+d)
   n.connect(filter);filter.connect(g);g.connect(dest);n.start(t);n.stop(t+d)
 }
 schedule(t:number){
   this.score(t)
   this.beat++
   return 15/scores[this.track+1].bpm
 }
 score(t:number){
   const s=scores[this.track+1],i=this.beat%16,bar=Math.floor(this.beat/16)%8
   const root=s.bass[bar]
   const urgent=this.track===1||this.track===4
   if(i===0||i===8){
     this.tone(this.music,t,hz(root-12),2.1,.19,'triangle')
     this.tone(this.music,t,hz(root+7),1.9,.05,'sine',hz(root+7)*.998,.08)
   }
   if(i%2===0||urgent){
     let k=s.arp[(urgent?i:i/2)%8]
     if(k===16&&[50,55,57].includes(root))k--
     if(s.minor&&k===15&&[46,48,53,45,39,41].includes(root))k++
     const a=hz(root+k)
     this.tone(this.music,t,a,.63,i%2?.041:.083,'triangle')
     this.tone(this.music,t,a*2.002,.32,.022)
   }
   const note=s.melody[(this.beat/2)%s.melody.length]
   if(note&&i%2===0){
     const f=hz(note+(bar>3&&this.track===4?12:0))
     this.tone(this.music,t,f,.88,.089,'sine',f*1.003,.045)
     this.tone(this.music,t,f*2,.53,.012,'triangle',f*2,.05)
     this.noise(this.music,t,.21,1620,.011)
   }
   if(s.rhythm.includes(i)){
     this.tone(this.music,t,i%4?188:132,.28,i%4?.083:.2,'sine',i%4?95:52)
     this.noise(this.music,t,.16,i%4?2450:653,.049)
   }
   if(this.track>=0&&this.track!==2&&i%4===2)this.noise(this.music,t,.1,6880,.038)
 }
 sound(id:Cue,t=this.ctx!.currentTime){
   const ping=(f:number,d=.29,v=.16,delay=0)=>this.tone(this.fx,t+delay,f,d,v,'sine')
   const chime=(notes:number[])=>notes.forEach((note,i)=>ping(hz(note),.76,.126,i*.097))
   const sweep=(f:number,to:number,d:number,v=.19)=>this.tone(this.fx,t,f,d,v,'triangle',to)
   switch(id){
     case 'move':ping(587,.1,.066);break
     case 'select':chime([69,76]);break
     case 'talk':ping(377,.15,.062);break
     case 'back':ping(325,.15);break
     case 'coin':ping(988,.18,.12);ping(1480,.29,.066,.044);break
     case 'heart':chime([72,76,79]);break
     case 'seal':chime([74,77,81,86]);break
     case 'flag':chime([62,69,74]);break
     case 'jump':sweep(236,521,.19,.143);break
     case 'air':sweep(430,898,.23,.121);this.noise(this.fx,t,.27,1930,.12);break
     case 'dash':this.noise(this.fx,t,.26,1160,.39);sweep(342,97,.29);break
     case 'strike':this.noise(this.fx,t,.137,867,.26);break
     case 'hit':this.noise(this.fx,t,.18,814,.44);sweep(205,37,.225,.34);break
     case 'hurt':sweep(244,49,.46,.32);this.noise(this.fx,t,.3,370,.49);break
     case 'cast':this.noise(this.fx,t,.59,522,.48);sweep(483,77,.53);break
     case 'charge':this.tone(this.fx,t,109,.81,.21,'triangle',482,.51);break
     case 'shot':sweep(780,334,.122,.069);break
     case 'boom':sweep(106,25,.62,.45);this.noise(this.fx,t,.83,290,.48);break
     case 'clear':chime([62,69,74,77,81,86]);break
     case 'loss':chime([65,64,60,57,50]);break
   }
 }
 update(g:Session){
   const c=this.ctx
   if(!c||c.state!=='running'){g.cues.length=0;return}
   const t=c.currentTime
   this.master.gain.setTargetAtTime(g.muted||document.hidden?0:.62,t,.022)
   const playing=g.save.options.music&&!g.muted&&!document.hidden
   this.music.gain.setTargetAtTime(playing?g.screen==='pause'?.24:.8:0,t,.054)
   if(this.track!==g.track){
     this.track=g.track;this.beat=0;this.next=t+.065
   }
   if(this.next<t)this.next=t+.018
   if(playing)while(this.next<t+.136){
     this.next+=this.schedule(this.next)
   }
   if(g.save.options.fx&&!g.muted)for(const id of g.cues)this.sound(id)
   g.cues.length=0
 }
}
