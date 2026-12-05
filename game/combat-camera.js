'use strict';

// Logical match coordinates remain 960 × 500. This camera projects them into a 16:9 viewport.
const combatView = (() => {
  const config=Object.freeze({
    width:960,height:540,baseScale:.87,minZoom:1,maxZoom:1.15,cinematicMax:1.19,
    horizontalMargin:.08,verticalMargin:.10,floorRatio:.774,deadZone:15,
    followRate:6,zoomRate:5,edgePan:76,airLookAhead:.12,bodyAllowance:270,sideAllowance:59
  });
  const {width,height}=config;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const view={scale:config.baseScale,x:0,y:0,floor:0,pan:0};
  let center=width/2,floor=height*config.floorRatio,zoom=config.minZoom;
  function reset(){center=width/2;floor=height*config.floorRatio;zoom=config.minZoom;}
  function update(actors,ground,dt,{cue=0,focus=width/2,shakeX=0,shakeY=0,reduced=false,zoomFactor=1}={}){
    const [a,b]=actors;
    const left=Math.min(a.x,b.x)-config.sideAllowance,right=Math.max(a.x,b.x)+config.sideAllowance;
    const head=actor=>actor.y+Math.min(0,actor.vy || 0)*config.airLookAhead-config.bodyAllowance;
    const top=Math.min(head(a),head(b)),horizontal=width*config.horizontalMargin,vertical=height*config.verticalMargin;
    const span=Math.max(1,ground-top);
    const maxFloor=height-vertical;
    const fit=Math.min((width-2*horizontal)/(right-left),(maxFloor-vertical)/span);
    const gap=Math.abs(a.x-b.x);
    const pairedZoom=clamp((640-gap)/490,0,1);
    const airZoom=clamp((ground-Math.min(a.y,b.y))/220,0,1);
    const desired=config.minZoom+(config.maxZoom-config.minZoom)*pairedZoom*(1-airZoom);
    const zoomEase=-Math.expm1(-Math.min(dt,.1)*config.zoomRate);
    const ease=-Math.expm1(-Math.min(dt,.1)*config.followRate);
    zoom+=(desired-zoom)*zoomEase;
    const scale=Math.min(fit, config.baseScale*zoomFactor*(reduced ? config.minZoom : Math.min(config.cinematicMax,zoom+cue)));

    const mid=(a.x+b.x)/2,dx=mid-center;
    if(!reduced)center+=(dx-Math.sign(dx)*Math.min(config.deadZone,Math.abs(dx)))*ease;
    const maxPan=Math.max(config.edgePan,width/2-width/(2*scale)+config.edgePan);
    const middle=reduced ? width/2 : clamp(center+(focus-center)*cue*1.5,width/2-maxPan,width/2+maxPan);
    // Constrain the final, shaken projection as well as the interpolated camera.
    view.x=clamp(width/2-middle*scale+shakeX,horizontal-left*scale,width-horizontal-right*scale);
    const targetFloor=Math.max(height*config.floorRatio,vertical+span*scale);
    floor+=(targetFloor-floor)*ease;
    view.floor=clamp(floor+shakeY,Math.max(height*.74,vertical+span*scale),maxFloor);
    view.scale=scale;view.y=view.floor-ground*scale;view.pan=view.x+width/2*(scale-1);
    return view;
  }
  return {config,update,reset};
})();
