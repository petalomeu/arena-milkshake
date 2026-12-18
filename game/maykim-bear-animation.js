'use strict';

const maykimBearAnimation=(()=>{
  const scale=.51,images=new Map();
  const airRects=[[0,0,512,465],[512,0,512,465],[1024,0,512,465],
    [0,468,515,556],[515,468,490,556],[1005,468,531,556]];
  // Each anchor lines up the body with the collision origin and grounded feet.
  const anchors={
    ground:[[246,493],[238,495],[253,494],[261,499],[244,495],[230,493]],
    air:[[273,456],[263,447],[252,438],[273,473],[248,531],[271,528]],
    strike:[[241,498],[247,502],[235,498],[249,486],[252,485],[211,481]],
    react:[[247,501],[251,502],[249,504],[260,492],[245,500],[249,502]],
    power:[[248,506],[220,506],[249,425],[246,483],[247,483],[246,492]],
    slam:[[233,496],[249,496],[251,495],[223,481],[247,481],[252,479]]
  };
  const poses={
    paw:[['ground',1],['strike',0],['ground',0]],
    spin:[['ground',5],['strike',1],['ground',2]],
    cane:[['react',5],['strike',2],['ground',1]],
    stomp:[['ground',2],['strike',3],['air',5]],
    belly:[['ground',2],['strike',4],['ground',5]],
    sweep:[['react',1],['strike',5],['air',5]],
    slam:[['power',0],['power',1],['react',4]],
    roll:[['air',0],['air',1],['air',5]],
    quake:[['power',2],['power',3],['react',4]]
  };
  const paths={
    paw:[41,-118,59,-130,91,-126,44,-110],
    spin:[-24,-127,23,-150,93,-121,27,-90],
    cane:[27,-190,75,-160,136,-119,64,-85],
    stomp:[10,-53,37,-25,52,-10,34,-8],
    belly:[23,-91,55,-87,84,-77,28,-83],
    sweep:[26,-42,64,-32,128,-24,24,-18],
    slam:[102,-223,106,-5,50,-103],
    roll:[13,-86,52,-72,99,-49,32,-25],
    quake:[8,-65,30,-52,54,-17,21,-16]
  };
  const walk=[2,3,4,3];
  function load(name){
    if(!images.has(name)){
      const image=new Image();
      image.src='frames/2-urso-'+name+(name==='slam'?'.webp':'.png');
      image.decode?.().catch(()=>{});
      images.set(name,image);
    }
    return images.get(name);
  }
  function warm(){for(const name of Object.keys(anchors))load(name);}
  function art(attack){
    return (bearMoves[attack?.directional] ?? bearCombos[attack?.combo?.id]?.hits[attack.combo.part])?.art;
  }
  function landmarks(attack){return paths[art(attack)];}
  function cinematic(shot){
    const {ultimateHorn,ultimateImpact}=combat2.balance,age=shot.age;
    if(age<ultimateHorn)return ['power',4];
    if(age<ultimateImpact-38)return ['power',0];
    if(age<ultimateImpact-11)return ['air',3,25];
    if(age<ultimateImpact)return ['power',5,10];
    if(age<ultimateImpact+18)return ['power',1];
    return ['react',4];
  }
  function pick(a,state,attack,pose,floor,now,reduced){
    const shot=a.v2?.cinematic;
    if(shot?.bear && !(shot.clash && shot.age>=combat2.balance.ultimateImpact))return cinematic(shot);
    if(['fall','rise','hurt'].includes(state))return ['react',state==='fall'?3:state==='rise'?4:2];
    if(a.v2?.bearIntro>0)return ['power',a.v2.bearIntro>maykimBear.intro*.5?4:0];
    if(pose){
      const action=art(attack),frames=poses[action];
      if(action==='slam' && load('slam').naturalWidth){
        if(pose.index===0){
          const progress=attack.age/attack.startup;
          return ['slam',progress<.25?0:progress<.57?1:progress<.84?2:3];
        }
        return ['slam',pose.index===1 || attack.age<attack.startup+pose.active+6 ? 4 : 5];
      }
      if(action==='roll' && pose.index<2 && attack.age>=3)return ['air',reduced?1:1+Math.floor(attack.age/3)%2];
      if(action==='quake' && pose.index===0 && a.y>=floor)return ['air',5];
      if(frames)return frames[pose.index];
    }
    if(state==='guard' || state==='crouch')return ['react',state==='crouch' || a.v2.crouch?1:0];
    if(a.v2?.dash || a.v2?.escape){
      if(a.v2.dash>maykimBear.profile.dashLength-2)return ['air',0];
      return ['air',reduced?1:1+Math.floor(now/54)%2];
    }
    if(state==='jump')return a.y>floor-22 && a.vy>0?['air',5]:['air',a.vy<0?3:4];
    if(a.v2?.grauLand)return ['air',5];
    if(state==='walk' || state==='run'){
      if(a.v2.move*a.face<0)return ['ground',reduced || Math.floor(now/170)%2===0 ? 5 : 1];
      return ['ground',walk[reduced?0:Math.floor(now/130)%walk.length]];
    }
    return ['ground',reduced?0:Math.floor(now/530)%2];
  }
  function draw(ctx,a,frame){
    const [name,index,lift=0]=frame,image=load(name);
    if(!image.complete || !image.naturalWidth)return false;
    const cellWidth=image.naturalWidth/3,cellHeight=image.naturalHeight/2;
    const rect=name==='air' ? airRects[index] : null;
    const sx=rect?.[0] ?? index%3*cellWidth,sy=rect?.[1] ?? Math.floor(index/3)*cellHeight;
    const width=rect?.[2] ?? cellWidth,height=rect?.[3] ?? cellHeight;
    const [x,y]=anchors[name][index];
    ctx.save();ctx.translate(a.x,a.y-lift);ctx.scale(a.face,1);
    ctx.drawImage(image,sx,sy,width,height,-x*scale,-y*scale,width*scale,height*scale);
    ctx.restore();
    return true;
  }
  function portrait(ctx,x,y,size){
    const image=load('ground');
    if(!image.complete || !image.naturalWidth)return false;
    ctx.drawImage(image,132,4,190,190,x,y,size,size);
    return true;
  }
  return {warm,pick,draw,landmarks,portrait};
})();
