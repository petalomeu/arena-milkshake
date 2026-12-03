'use strict';

function createArenaFXGPU(atlas, columns, rows, capacity) {
  const surface=document.createElement('canvas');
  surface.width=960;surface.height=500;
  // A software WebGL context can be slower than the pre-tinted Canvas atlas.
  const gl=surface.getContext('webgl2',{alpha:true,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!gl)return null;
  const vertex=`#version 300 es
    in vec2 corner;
    in vec4 pose;
    in vec2 atlasCell;
    uniform vec2 grid;
    out vec2 uv;
    out float opacity;
    void main(){
      float c=cos(pose.w),s=sin(pose.w);
      vec2 point=pose.xy+mat2(c,s,-s,c)*corner*pose.z;
      gl_Position=vec4(point.x/480.0-1.0,1.0-point.y/250.0,0.0,1.0);
      vec2 cell=vec2(mod(atlasCell.x,grid.x),floor(atlasCell.x/grid.x));
      uv=(cell+corner+0.5)/grid;
      opacity=atlasCell.y;
    }`;
  const fragment=`#version 300 es
    precision mediump float;
    uniform sampler2D sheet;
    in vec2 uv;
    in float opacity;
    out vec4 color;
    void main(){vec4 texel=texture(sheet,uv);color=vec4(texel.rgb,texel.a*opacity);}`;
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program,'grid'),columns,rows);
  const quad=gl.createBuffer(), data=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,data);
  gl.bufferData(gl.ARRAY_BUFFER,capacity*24,gl.DYNAMIC_DRAW);
  for(const [name,size,offset] of [['pose',4,0],['atlasCell',2,16]]){
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,24,offset);
    gl.vertexAttribDivisor(location,1);
  }
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(destination,vertices,count){
      if(gl.isContextLost())return false;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,count*6);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
      destination.drawImage(surface,0,0);
      return true;
    }
  };
}
