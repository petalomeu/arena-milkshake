'use strict';

// Source poses are the champion's original artwork. Each track adds timed,
// foot-anchored offsets, lean and stretch to those poses.
const championAnimations = (() => {
  const gestures=[
    // Arrival, taunt, victory, tempo and gesture amplitude.
    ['run','call','guard',.90,1.20],['jump','hug','hug',1.02,1.05],
    ['dash','guard','special',1.18,1.24],['walk','kick','jump',1.09,1.12],
    ['walk','call','call',1.00,.88],['teleport','guard','jump',1.23,1.05],
    ['guard','call','punch',.97,1.16],['jump','pill','jump',1.12,.96],
    ['rise','sleep','sleep',.74,.72],['rise','cheese','guard',.82,1.08],
    ['walk','guard','punch',1.02,.78],['run','jump','jump',1.27,1.35],
    ['guard','bat','bat',.92,.93],['run','wallet','wallet',1.13,1.16],
    ['guard','punch','guard',.80,1.28],['run','kick','guard',1.32,1.12]
  ];
  // Normalized time, pose, x, y, rotation, squash.
  const tracks={
    idle:[[0,'idle',0,0,0,1],[.25,'idle',1,-1,-.012,1.013],[.65,'idle',-1,0,.018,.993],[1,'idle',0,0,0,1]],
    entry:[[0,'arrival',-27,0,-.09,.93],[.29,'arrival',-10,-6,.085,1.05],[.58,'guard',1,0,.04,.97],[1,'idle',0,0,0,1]],
    taunt:[[0,'idle',0,0,0,1],[.23,'taunt',-5,-3,-.12,1.04],[.55,'taunt',3,0,.065,1.01],[1,'idle',0,0,0,1]],
    victory:[[0,'guard',0,0,0,1],[.28,'victory',0,-16,-.065,1.08],[.57,'victory',4,0,.06,.96],[1,'victory',0,0,0,1]],
    defeat:[[0,'fall',0,0,.08,.93],[.30,'fall',-6,-3,-.07,.99],[.65,'fall',-8,1,.03,.96],[1,'fall',-8,0,0,.98]],
    fatigue:[[0,'idle',0,0,0,1],[.35,'idle',0,2,.055,.90],[.70,'idle',0,1,.03,.94],[1,'idle',0,0,0,1]],
    reaction:[[0,'hurt',0,0,0,1],[.26,'hurt',-7,0,-.12,.94],[1,'hurt',0,0,0,1]],
    combo:[[0,null,-5,0,-.08,.90],[.37,null,0,-4,.09,1.04],[.68,null,5,-2,.11,1.02],[1,null,0,0,0,1]]
  };
  const duration={idle:1.82,entry:1.12,taunt:.92,victory:1.15,defeat:.76,fatigue:1.14,reaction:.22};
  const neutral={sprite:null,index:0,x:0,y:0,tilt:0,scale:1};
  function sample(kind,type,seconds,reduced=false){
    const frames=tracks[type],gesture=gestures[kind];
    if(!frames || !gesture || !Number.isFinite(seconds))return neutral;
    const [arrival,taunt,victory,tempo,weight]=gesture;
    const t=type==='idle' ? (Math.max(0,seconds)*tempo/duration.idle)%1
      : type==='combo' ? Math.min(1,Math.max(0,seconds))
      : Math.min(1,Math.max(0,seconds*tempo/duration[type]));
    const at=frames.findIndex((frame,i)=>i>0 && t<=frame[0]);
    const left=frames[at-1],right=frames[at];
    const progress=(t-left[0])/(right[0]-left[0]);
    const ease=progress*progress*(3-2*progress);
    const value=index=>left[index]+(right[index]-left[index])*ease;
    const pose=progress>=.88 ? right[1] : left[1];
    const sprite=pose==='arrival' ? arrival : pose==='taunt' ? taunt : pose==='victory' ? victory : pose;
    if(reduced)return {...neutral,sprite:type==='combo' ? null : type==='victory' ? victory : type==='defeat' ? 'fall' : null};
    return {sprite,index:Math.floor(t*7),x:value(2)*weight,y:value(3)*weight,tilt:value(4)*weight,scale:1+(value(5)-1)*weight};
  }
  return {sample};
})();
