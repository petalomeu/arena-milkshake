'use strict';

// These short synthesized layers sit below the existing impact samples and voices.
const arenaFXAudio = (()=>{
  const timbre={
    wave:[.81,.76],heart:[1.23,1.26],coin:[1.21,1.38],ember:[1.14,.89],drop:[.81,.91],
    smoke:[.76,1.10],shadow:[.68,1.04],quake:[.62,.71],crystal:[1.35,1.21],bolt:[1.43,1.34]
  };
  const milkTones=[
    {pitch:96,filter:740,tail:.49,duration:.16,wave:'sine'},
    {pitch:395,filter:2720,tail:1.55,duration:.13,wave:'triangle'},
    {pitch:315,filter:3860,tail:.66,duration:.18,wave:'triangle'}
  ];
  // Short local swing cues. Leave the confirmed impact and its cooldown independent.
  const milkSwing={
    straw:[540,1.27],cup:[262,.64],whip:[410,.38],stamp:[100,.6],spoon:[254,2.25],foam:[180,1.7],
    elastic:[370,2.1],whirl:[680,.67],lid:[815,.76],bubble:[155,2.8],slide:[126,.42],fountain:[230,2.6],
    rain:[750,.45],granita:[458,.24],clinch:[525,.46],signature:[315,2.14],charge:[143,1.21],
    airJab:[660,.88],airSwing:[445,1.36],airKick:[250,.83],hammer:[272,.27],sideKick:[490,.65],
    heel:[360,.26],dashKick:[184,1.34],sweep:[123,.78]
  };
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
    if(event.type==='swing'){
      const tone=milkSwing[event.milkArt];
      if(!tone || active>=3)return;
      const osc=audio.createOscillator(),level=audio.createGain();
      const end=at+.053+.018*event.intensity;
      osc.frequency.setValueAtTime(tone[0],at);
      osc.frequency.exponentialRampToValueAtTime(tone[0]*tone[1],end);
      level.gain.setValueAtTime(.001,at);
      level.gain.linearRampToValueAtTime(.033,at+.006);
      level.gain.exponentialRampToValueAtTime(.001,end);
      osc.connect(level).connect(output);active++;
      osc.onended=()=>{active=Math.max(0,active-1);osc.disconnect();level.disconnect();};
      osc.start(at);osc.stop(end);return;
    }
    const milk=event.type==='milkCombo' ? milkTones[event.slot] : undefined;
    if(!milk && at-last<.045)return;
    last=at;
    const {type,intensity,face}=event;
    const guard=type==='block' || type==='perfectGuard', miss=type==='whiff', counter=type==='counter';
    const rodeo=event.kind===0 && (intensity>=3 && !miss && !guard || type==='fury');
    const profile=characterFXProfiles[event.kind];
    const element=event.slot===2 ? profile?.specialB : event.slot===1 ? profile?.specialA : guard ? profile?.guard : profile?.[event.move];
    const [brightness,pitchScale]=timbre[element] ?? [1,1];
    const duration=milk?.duration ?? (guard ? .115 : miss ? .13 : rodeo ? .23 : .10+intensity*.035);
    const gain=audio.createGain(), filter=audio.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=milk?.filter ?? (guard ? 2550 : miss ? 1400 : counter ? 1900 : 1100)*brightness;
    filter.Q.value=guard ? 2.1 : .65;
    const hiss=audio.createBufferSource();hiss.buffer=noise;
    gain.gain.setValueAtTime(milk ? .050 : miss ? .021 : .029+intensity*.014,at);
    gain.gain.exponentialRampToValueAtTime(.001,at+duration);
    hiss.connect(filter).connect(gain);
    const pan=audio.createStereoPanner?.();
    if(pan){pan.pan.value=face*.18;gain.connect(pan).connect(output);}else gain.connect(output);
    let body, bodyGain;
    if(!miss){
      body=audio.createOscillator();body.type=milk?.wave ?? (guard || counter || rodeo ? 'triangle' : 'sine');
      const pitch=milk?.pitch ?? (type==='perfectGuard' ? 525 : guard ? 370 : rodeo ? 77 : counter ? 180 : 104-intensity*7)*pitchScale*(event.move==='kick' ? .86 : 1);
      body.frequency.setValueAtTime(pitch,at);
      body.frequency.exponentialRampToValueAtTime(pitch*(milk?.tail ?? .57),at+duration);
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
