'use strict';

const championVoices = (() => {
  let context, destination, source, epoch=0, playing=false;
  const banks=new Map(), pending=[];
  function load(kind){
    const bank=championVoiceCatalog[kind];
    if(!context || !bank)return Promise.resolve(null);
    if(!banks.has(kind)){
      const audio=context;
      banks.set(kind,fetch(bank.file).then(response=>{
        if(!response.ok)throw Error('Voice bank unavailable');
        return response.arrayBuffer();
      }).then(data=>audio.decodeAudioData(data)).catch(()=>{
        if(context===audio)banks.delete(kind);
        return null;
      }));
    }
    return banks.get(kind);
  }
  function bind(audio,bus){
    if(context!==audio){clear();banks.clear();context=audio;}
    if(!bus || destination?.bus===bus)return;
    const gain=audio.createGain();
    gain.gain.value=.40;
    gain.connect(bus);
    destination?.gain.disconnect();
    destination={gain,bus};
  }
  function warm(kind){void load(kind);}
  function clear(){
    epoch++;
    pending.length=0;
    playing=false;
    if(source){source.onended=null;source.stop();source.disconnect();source=null;}
  }
  async function drain(){
    if(playing || !pending.length)return;
    playing=true;
    const version=epoch, cue=pending.shift(), buffer=await load(cue.kind);
    if(version!==epoch)return;
    if(!buffer || context?.state!=='running' || performance.now()>cue.until){
      playing=false;
      void drain();
      return;
    }
    const clip=context.createBufferSource();
    const [start,length]=championVoiceCatalog[cue.kind].lines[cue.line];
    clip.buffer=buffer;
    if(cue.kind===championVoiceCatalog.length-1)clip.playbackRate.value=1.12;
    clip.connect(destination.gain);
    source=clip;
    clip.onended=()=>{
      clip.disconnect();
      if(version!==epoch)return;
      source=null;
      playing=false;
      void drain();
    };
    clip.start(0,start,length);
  }
  function play(kind,line){
    if(context?.state!=='running' || !destination || !championVoiceCatalog[kind]?.lines[line])return;
    if(pending.length>=3)pending.shift();
    pending.push({kind,line,until:performance.now()+(line==='entry' ? 4400 : 3200)});
    void drain();
  }
  return {bind,warm,play,clear};
})();
