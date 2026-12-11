'use strict';
// Lazy audio startup: never creates audio before a user gesture. No external samples.
Runner.Audio = class {
 constructor(){this.enabled=false;this.ctx=null;this.beat=0;this.clock=0;this.level=Runner.LEVELS[0];}
 init(){try{if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=.16;this.master.connect(this.ctx.destination);}this.ctx.resume().catch(()=>{});}catch{this.enabled=false;}}
 toggle(){this.init();this.enabled=!!this.ctx&&!this.enabled;return this.enabled;}
 tone(freq,duration=.12,wave='sine',volume=.3,delay=0){if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),a=this.ctx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,t);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(volume,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(a);a.connect(this.master);o.start(t);o.stop(t+duration+.02);o.onended=()=>{o.disconnect();a.disconnect();};}
 update(dt,matrix){if(!this.enabled)return;this.clock-=dt;if(this.clock>0)return;this.clock=60/this.level.bpm/2;const scales=[1,1.5,2,1.25,1,1.875,1.5,2.5],n=this.beat++%8;this.tone(this.level.root*scales[n]*(matrix?2:1),.19,'triangle',.22);if(n%2===0)this.tone(this.level.root/2,.18,'sine',.6);if(n%4===2)this.tone(1500+n*70,.025,'square',.035);}
 sfx(type){const f={jump:420,dash:140,hit:65,coin:1100,item:740,portal:220,win:880}[type]||440;this.tone(f,.15,type==='hit'?'sawtooth':'sine',.35);if(type==='portal'||type==='win')for(let i=1;i<5;i++)this.tone(f*(1+i*.5),.25,'triangle',.3,i*.08);}
};
