export class AudioEngine {
  constructor(){this.context=null;this.master=null;this.engineGain=null;this.engineOsc=null;this.overtone=null;this.skidGain=null;this.skidFilter=null;this.muted=false;this.ready=false;}
  start(){
    if(this.ready){if(this.context.state==='suspended')this.context.resume();return;}
    const AudioContextType=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextType)return;
    try{
      const context=new AudioContextType();this.context=context;
      this.master=context.createGain();this.master.gain.value=this.muted?0:.64;this.master.connect(context.destination);
      const engine=context.createGain();engine.gain.value=.06;engine.connect(this.master);this.engineGain=engine;
      const osc=context.createOscillator();osc.type='sawtooth';osc.frequency.value=48;osc.connect(engine);osc.start();this.engineOsc=osc;
      const overtone=context.createOscillator(),overGain=context.createGain();overtone.type='triangle';overtone.frequency.value=91;overGain.gain.value=.02;overtone.connect(overGain);overGain.connect(this.master);overtone.start();this.overtone=overtone;this.overGain=overGain;
      const length=context.sampleRate*1.4,buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);
      let seed=9927;for(let i=0;i<length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=(seed/4294967296-.5)*2;}
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),skid=context.createGain();
      noise.buffer=buffer;noise.loop=true;filter.type='bandpass';filter.frequency.value=1350;filter.Q.value=.7;skid.gain.value=0;
      noise.connect(filter);filter.connect(skid);skid.connect(this.master);noise.start();this.skidGain=skid;this.skidFilter=filter;
      this.ready=true;if(context.state==='suspended')context.resume();
    }catch{this.ready=false;}
  }
  update(speed,drifting,racing){
    if(!this.ready)return;
    const now=this.context.currentTime,ratio=Math.max(0,Math.min(1,speed/300));
    this.engineOsc.frequency.setTargetAtTime(42+ratio*112,now,.08);
    this.overtone.frequency.setTargetAtTime(82+ratio*218,now,.1);
    this.engineGain.gain.setTargetAtTime(racing?.025+ratio*.045:0,now,.14);
    this.overGain.gain.setTargetAtTime(racing?.008+ratio*.025:0,now,.15);
    this.skidGain.gain.setTargetAtTime(racing&&drifting?.08+ratio*.09:0,now,.045);
    this.skidFilter.frequency.setTargetAtTime(850+ratio*1800,now,.09);
  }
  beep(frequency=820,duration=.12,shape='sine'){
    if(!this.ready||this.muted)return;
    try{const now=this.context.currentTime,o=this.context.createOscillator(),g=this.context.createGain();o.type=shape;o.frequency.setValueAtTime(frequency,now);o.frequency.exponentialRampToValueAtTime(Math.max(160,frequency*.72),now+duration);g.gain.setValueAtTime(.08,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g);g.connect(this.master);o.start(now);o.stop(now+duration);}catch{}
  }
  checkpoint(){this.beep(910,.11);setTimeout(()=>this.beep(1260,.12),55);}
  scrape(){this.beep(185,.17,'triangle');}
  toggleMute(){this.muted=!this.muted;if(this.master&&this.context)this.master.gain.setTargetAtTime(this.muted?0:.64,this.context.currentTime,.03);return this.muted;}
  destroy(){if(this.context)this.context.close();this.ready=false;}
}
