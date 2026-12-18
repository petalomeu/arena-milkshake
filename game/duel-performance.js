'use strict';

function createDuelPerformance(output){
  const samples=new Uint32Array(101);
  let active=false,skipFrame=false,count=0,total=0,lastUpdate=0,lastCount=0,finished=false;
  document.addEventListener('visibilitychange',()=>{skipFrame=true;});
  return function measure(enabled,phase,elapsed,fx,paused=false){
    const hidden=!enabled || (phase!=='fight' && !(phase==='end' && count));
    if(output.hidden!==hidden)output.hidden=hidden;
    if(hidden){
      if(active || count){samples.fill(0);active=finished=false;count=total=lastUpdate=lastCount=0;output.value='';}
      return;
    }
    if(phase==='fight'){
      if(document.hidden || paused || elapsed<=0)return;
      if(!active){active=true;output.value='— FPS';return;}
      if(skipFrame){skipFrame=false;return;}
      const ms=elapsed*1000;
      samples[Math.min(100,Math.round(ms))]++;
      count++;
      total+=ms;
      const interval=total-lastUpdate;
      if(interval>=1000){
        const label=Math.round((count-lastCount)*1000/interval)+' FPS';
        if(output.value!==label)output.value=label;
        lastUpdate=total;lastCount=count;
      }
      return;
    }
    if(finished)return;
    finished=true;
    let range=0,p95=0;
    while(p95<100 && (range+=samples[p95])<Math.ceil(count*.95))p95++;
    output.value=Math.round(count*1000/total)+' FPS médios · P95 '+p95+(p95===100 ? '+ ms · ' : ' ms · ')+fx.stats().backend;
  };
}
