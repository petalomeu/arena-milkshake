'use strict';

// These short synthesized layers sit below the existing impact samples and voices.
const arenaFXAudio = (()=>{
  let context, noise, output, active=0, last=-1;
  function prepare(audio, destination) {
    if(audio===context)return;
    context=audio;
    output=audio.createDynamicsCompressor();
    output.threshold.value=-18;
    output.ratio.value=5;
    output.connect(destination);
    noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.24),audio.sampleRate);
    const samples=noise.getChannelData(0);
    let seed=74;
    for(let i=0;i<samples.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      samples[i]=seed/2147483648-1;
    }
  }
  function play(audio,destination,event){
    if(audio?.state!=='running' || !destination || active>=5)return;
    if(context!==audio){prepare(audio,destination);active=0;last=-1;}
    const at=audio.currentTime;
    if(at-last<.045)return;
    last=at;
    const {type,intensity,face}=event;
    const guard=type==='block', miss=type==='whiff', counter=type==='counter';
    const duration=guard ? .115 : miss ? .13 : .10+intensity*.035;
    const gain=audio.createGain(), filter=audio.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=guard ? 2550 : miss ? 1400 : counter ? 1900 : 1100;
    filter.Q.value=guard ? 2.1 : .65;
    const hiss=audio.createBufferSource();hiss.buffer=noise;
    gain.gain.setValueAtTime(miss ? .021 : .029+intensity*.014,at);
    gain.gain.exponentialRampToValueAtTime(.001,at+duration);
    hiss.connect(filter).connect(gain);
    const pan=audio.createStereoPanner?.();
    if(pan){pan.pan.value=face*.18;gain.connect(pan).connect(output);}else gain.connect(output);
    let body, bodyGain;
    if(!miss){
      body=audio.createOscillator();body.type=guard || counter ? 'triangle' : 'sine';
      const pitch=guard ? 370 : counter ? 180 : 104-intensity*7;
      body.frequency.setValueAtTime(pitch,at);
      body.frequency.exponentialRampToValueAtTime(pitch*.57,at+duration);
      bodyGain=audio.createGain();
      bodyGain.gain.setValueAtTime(.042+intensity*.016,at);
      bodyGain.gain.exponentialRampToValueAtTime(.001,at+duration);
      body.connect(bodyGain).connect(pan ?? output);body.start(at);body.stop(at+duration);
    }
    active++;
    hiss.onended=()=>{active=Math.max(0,active-1);hiss.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();body?.disconnect();bodyGain?.disconnect();};
    hiss.start(at,0,duration);
  }
  return {play};
})();
