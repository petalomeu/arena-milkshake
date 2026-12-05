'use strict';

function createDuelPerformance(output){
  const samples=new Uint32Array(101);
  let active=false,skipFrame=false,count=0,total=0,lastUpdate=0;
  document.addEventListener('visibilitychange',()=>{skipFrame=true;});
  return function measure(enabled,phase,elapsed,fx,paused=false){
    output.hidden=!enabled || phase==='characters' || phase==='stages' || phase==='countdown';
    if(!enabled || phase==='characters' || phase==='stages' || phase==='countdown'){
      if(active || count){samples.fill(0);active=false;count=total=lastUpdate=0;output.value='';}
      return;
    }
    if(phase==='fight' && !document.hidden && !paused && elapsed>0){
      if(!active){active=true;output.value='Medindo a partida…';return;}
      if(skipFrame){skipFrame=false;return;}
      const ms=elapsed*1000;
      samples[Math.min(100,Math.round(ms))]++;
      count++;
      total+=ms;
    }
    if(!count || phase==='fight' && total-lastUpdate<1000)return;
    if(phase==='end' && lastUpdate===total)return;
    lastUpdate=total;
    let range=0,p95=0;
    while(p95<100 && (range+=samples[p95])<Math.ceil(count*.95))p95++;
    output.value=Math.round(count*1000/total)+' FPS médios · P95 '+p95+(p95===100 ? '+ ms · ' : ' ms · ')+fx.backend;
  };
}
