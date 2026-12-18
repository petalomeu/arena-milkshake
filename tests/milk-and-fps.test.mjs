import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const asset=name=>new URL('../game/'+name,import.meta.url);
function load(files,expression,globals){
  const source=files.map(file=>readFileSync(asset(file),'utf8')).join('\n');
  return vm.runInNewContext(source+'\n'+expression,globals);
}

test('Milk Down has different contact frames and effects for each strike',()=>{
  class Image{
    set src(value){
      this.complete=existsSync(asset(value));
      assert(this.complete,value);
      this.naturalWidth=1536;
    }
  }
  const {milkBasics,milkMoves,milkCombos,milkAnimation:animation}=load(
    ['champion-styles.js','milk-animation.js'],'({milkBasics,milkMoves,milkCombos,milkAnimation})',{Image});
  const attacks=[{name:'sweep'},{name:'kick2',signature:true},
    {name:'punch3',dashStrike:true},{name:'kick3',dashStrike:true}];
  for(const name of Object.keys(milkBasics))attacks.push({name,milkBasic:name},{name,air:true});
  for(const [directional,step] of Object.entries(milkMoves)){
    if(directional!=='milkUltimate')attacks.push({name:step.move,directional,air:!!step.airInput});
  }
  for(const [id,combo] of Object.entries(milkCombos)){
    combo.hits.forEach(({move},part)=>attacks.push({name:move,signature:true,combo:{id,part}}));
  }
  const cells=new Set(),effects=new Set();
  for(const attack of attacks){
    const actor={x:320,y:400,face:1,v2:{}};
    const art=animation.attackArt(attack);
    Object.assign(attack,{startup:10,age:12,recovery:15});
    const frame=animation.pick(actor,'attack',attack,{index:1,active:3},0,0,false);
    assert(animation.ready(frame),art);
    const cell=frame.slice(0,2).join('/');
    assert(!cells.has(cell),art+' repeats '+cell);
    cells.add(cell);
    assert.equal(animation.landmarks(attack).length,6,art);
    const calls=[];
    const pen=new Proxy({},{
      get:(_,key)=>(...args)=>calls.push([key,...args]),
      set:(_,key,value)=>{calls.push([key,value]);return true;}
    });
    animation.attackFX(pen,actor,attack);
    assert(calls.some(([op])=>op==='fill'||op==='stroke'),art);
    assert(!effects.has(JSON.stringify(calls)),art);
    effects.add(JSON.stringify(calls));
  }
  assert.equal(cells.size,31);
});

test('FPS is local, updates by interval and ignores pauses and hidden tabs',()=>{
  let change;
  const document={hidden:false,addEventListener:(_,listener)=>{change=listener;}};
  const create=load(['duel-performance.js'],'createDuelPerformance',{document});
  const output={hidden:true},measure=create(output),fx={stats:()=>({backend:'WebGL 2'})};
  const run=(frames,dt)=>{for(let i=0;i<frames;i++)measure(true,'fight',dt,fx);};
  run(62,1/60);assert.equal(output.value,'60 FPS');
  measure(true,'fight',3,fx,true);
  document.hidden=true;change();run(1,3);document.hidden=false;change();run(1,4);
  run(32,1/30);assert.equal(output.value,'30 FPS');
  measure(true,'end',0,fx);assert.match(output.value,/FPS médios.*WebGL 2/);
  measure(true,'countdown',1,fx);assert.equal(output.hidden,true);
  run(62,1/60);assert.equal(output.value,'60 FPS');
  measure(false,'fight',1,fx);assert.equal(output.hidden,true);
});
