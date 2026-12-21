/* Local WebGL scene renderer for the two-board workbench. */
(function(root){
"use strict";
const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){
 const o=new Float32Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];
 return o;
}
function move(x,y,z){const m=identity();m[12]=x;m[13]=y;m[14]=z;return m;}
function rotX(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m;}
function rotY(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
function rotZ(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m;}
const chain=(...matrices)=>matrices.reduce(mul,identity());
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(n=>n/l);};
function look(eye,target,up=[0,1,0]){
 const z=norm(sub(eye,target)),x=norm(cross(up,z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function perspective(fov,aspect,near,far){
 const f=1/Math.tan(fov/2),d=1/(near-far);
 return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*d,-1,0,0,2*far*near*d,0]);
}
function ortho(l,r,b,t,n,f){
 return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);
}
function roundedBox(size,r){
 const half=size.map(n=>n/2),radius=Math.min(r,...half.map(n=>n*.95));
 const positions=[],normals=[],indices=[];
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const u=(axis+1)%3,v=(axis+2)%3;
  const samples=h=>[-h,-h+radius*.28,-h+radius,h-radius,h-radius*.28,h];
  const us=samples(half[u]),vs=samples(half[v]),base=positions.length/3;
  for(let j=0;j<vs.length;j++)for(let i=0;i<us.length;i++){
   const p=[0,0,0];p[axis]=sign*half[axis];p[u]=us[i];p[v]=vs[j];
   const core=p.map((n,k)=>Math.max(-half[k]+radius,Math.min(half[k]-radius,n)));
   const normal=norm(sub(p,core));
   positions.push(...core.map((n,k)=>n+normal[k]*radius));normals.push(...normal);
  }
  for(let j=0;j<vs.length-1;j++)for(let i=0;i<us.length-1;i++){
   const a=base+j*us.length+i,b=a+1,c=a+us.length,d=c+1;
   indices.push(...(sign>0?[a,b,c,b,d,c]:[a,c,b,b,c,d]));
  }
 }
 return {positions,normals,indices};
}
function cylinder(radius,height,n=32){
 const positions=[],normals=[],indices=[];
 for(let i=0;i<=n;i++){
  const a=i*2*Math.PI/n,x=Math.cos(a),z=Math.sin(a);
  for(const y of [-height/2,height/2]){positions.push(radius*x,y,radius*z);normals.push(x,0,z);}
  if(i<n){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 for(const s of [-1,1]){
  const k=positions.length/3;positions.push(0,s*height/2,0);normals.push(0,s,0);
  for(let i=0;i<=n;i++){const a=i*2*Math.PI/n;positions.push(radius*Math.cos(a),s*height/2,radius*Math.sin(a));normals.push(0,s,0);if(i<n)indices.push(k,k+i+1,k+i+2);}
 }
 return {positions,normals,indices};
}
// Thin machined rings mark the edge of the studio display platform.
function ring(radius,tube,segments=64,sides=8){
 const positions=[],normals=[],indices=[];
 for(let i=0;i<=segments;i++)for(let j=0;j<=sides;j++){
  const a=i*2*Math.PI/segments,b=j*2*Math.PI/sides;
  const n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
  positions.push((radius+tube*Math.cos(b))*Math.cos(a),tube*Math.sin(b),(radius+tube*Math.cos(b))*Math.sin(a));
  normals.push(...n);
  if(i<segments&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);}
 }
 return {positions,normals,indices};
}
function sphere(radius,rows=8,cols=12){
 const positions=[],normals=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const a=j*Math.PI/rows,b=i*2*Math.PI/cols,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
  positions.push(...n.map(v=>v*radius));normals.push(...n);
  if(j<rows&&i<cols){const k=j*(cols+1)+i;indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
 }
 return {positions,normals,indices};
}
// Terrain and track meshes share the exact height function used by physics.
function terrainMesh(world){
 const positions=[],normals=[],indices=[],n=world.edge;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=-world.edge+i*2,z=-world.edge+j*2;
  positions.push(x,world.height(x,z),z);normals.push(...world.normal(x,z));
  if(i<n&&j<n){const k=j*(n+1)+i;indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
 }
 return {positions,normals,indices};
}
// A small local floor keeps the cargo scene independent of the outdoor map.
function workshopFloor(world){
 const positions=[],normals=[],indices=[],n=24;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=-6+i*.5,z=-6+j*.5;
  positions.push(x,world.height(x,z),z);normals.push(...world.normal(x,z));
  if(i<n&&j<n){const k=j*(n+1)+i;indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
 }
 return {positions,normals,indices};
}
function ribbon(world,path,offset,width,lift,dashed=false,closed=true){
 const positions=[],normals=[],indices=[];
 const count=closed?path.length+1:path.length;
 for(let i=0;i<count;i++){
  const p=path[i%path.length],rx=Math.cos(p.heading),rz=-Math.sin(p.heading);
  for(const d of [offset-width/2,offset+width/2]){
   const x=p.x+rx*d,z=p.z+rz*d;
   positions.push(x,world.height(x,z)+lift,z);normals.push(...world.normal(x,z));
  }
  if(i<count-1&&(!dashed||i%4<2)){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 return {positions,normals,indices};
}
function sleepers(world){
 const positions=[],normals=[],indices=[];
 for(let i=0;i<world.rail.length;i++){
  const p=world.rail[i],rx=Math.cos(p.heading),rz=-Math.sin(p.heading),fx=Math.sin(p.heading),fz=Math.cos(p.heading);
  const base=positions.length/3;
  for(const [a,b] of [[-1.15,-.13],[1.15,-.13],[-1.15,.13],[1.15,.13]]){
   const x=p.x+rx*a+fx*b,z=p.z+rz*a+fz*b;
   positions.push(x,world.height(x,z)+.16,z);normals.push(...world.normal(x,z));
  }
  indices.push(base,base+1,base+2,base+1,base+3,base+2);
 }
 return {positions,normals,indices};
}
const vertex="attribute vec3 aPos; attribute vec3 aNormal; uniform mat4 uModel,uVP,uLight; varying vec3 vWorld,vNormal; varying vec4 vShadow; void main(){vec4 p=uModel*vec4(aPos,1.0);vWorld=p.xyz;vNormal=mat3(uModel)*aNormal;vShadow=uLight*p;gl_Position=uVP*p;}";
const fragment="precision highp float; varying vec3 vWorld,vNormal; varying vec4 vShadow; uniform vec3 uColor,uEye,uLightDir; uniform float uRough,uMetal,uEmit,uGrid,uField,uDay,uLampOn; uniform vec3 uLampPos,uLampDir; uniform sampler2D uShadow; uniform float uShadowOn;"+
"float depth(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}"+
"float shadow(vec3 n){vec3 p=vShadow.xyz/vShadow.w*0.5+0.5;if(uShadowOn<0.5||p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;float s=0.0;float bias=max(0.0018*(1.0-dot(n,uLightDir)),0.0006);for(int x=0;x<=1;x++)for(int y=0;y<=1;y++){float d=depth(texture2D(uShadow,p.xy+(vec2(float(x),float(y))-vec2(0.5))/512.0));s+=p.z-bias<=d?1.0:0.0;}return mix(0.32,1.0,s/4.0);}"+
"void main(){vec3 n=normalize(vNormal),v=normalize(uEye-vWorld),l=normalize(uLightDir),h=normalize(v+l);vec3 col=uColor;"+
"if(uGrid>1.5){float n=0.5+0.20*sin(vWorld.x*0.42)*cos(vWorld.z*0.39)+0.12*sin(vWorld.x*1.7+vWorld.z*1.3);float high=smoothstep(0.15,0.95,vWorld.y);col=mix(vec3(0.035,0.115,0.055),vec3(0.14,0.25,0.095),clamp(n+high*0.18,0.0,1.0));}"+
"if(uGrid>0.5&&uField>0.5){float value=0.0;if(uField<1.5){value=clamp((512.0+440.0*sin(0.38*vWorld.x+0.22*vWorld.z)*cos(0.27*vWorld.z))/1023.0,0.0,1.0);col=mix(vec3(0.31,0.16,0.055),vec3(0.035,0.19,0.23),value);}else{value=clamp((550.0+310.0*sin(0.24*vWorld.x-0.19*vWorld.z)+100.0*cos(0.31*vWorld.z))/1023.0,0.0,1.0);col=mix(vec3(0.05,0.20,0.39),vec3(0.68,0.13,0.055),value);}}"+
"if(uGrid>0.5&&uGrid<1.5){vec2 g=abs(fract(vWorld.xz*0.5+0.5)-0.5);float line=1.0-smoothstep(0.012,0.027,min(g.x,g.y));vec2 fine=abs(fract(vWorld.xz*2.0+0.5)-0.5);float f=1.0-smoothstep(0.015,0.045,min(fine.x,fine.y));col=mix(col,col*1.38,(line*0.55+f*0.07)*(1.0-smoothstep(12.0,38.0,length(uEye-vWorld))));}"+
"float ndl=max(dot(n,l),0.0),sh=shadow(n);float hemi=(0.085+0.25*uDay)*(0.7+0.3*(n.y*0.5+0.5));float spec=pow(max(dot(n,h),0.0),mix(100.0,8.0,uRough));vec3 f0=mix(vec3(0.06),col,uMetal);"+
"float fres=pow(1.0-max(dot(n,v),0.0),5.0);vec3 sky=mix(vec3(0.09,0.15,0.17),vec3(0.47,0.67,0.78),clamp(n.y*0.5+0.5,0.0,1.0));vec3 c=col*(hemi+ndl*sh*1.05*uDay)*(1.0-uMetal*0.35)+f0*spec*sh*(1.5-uRough)*uDay+sky*(f0+vec3(fres*0.22))*(1.0-uRough)*0.65+col*uEmit; vec3 toLamp=uLampPos-vWorld;float ld=length(toLamp);vec3 ll=normalize(toLamp);float cone=smoothstep(0.77,0.96,dot(-ll,uLampDir));c+=col*vec3(1.0,0.85,0.58)*max(dot(n,ll),0.0)*cone*uLampOn*3.5/(1.0+ld*ld*0.13);c+=col*vec3(0.08,0.12,0.16)*max(dot(n,normalize(vec3(-0.7,0.3,-0.5))),0.0); c=c/(c+vec3(0.75));c=pow(c,vec3(1.0/2.2));gl_FragColor=vec4(c,1.0);}";
const shadowVertex="attribute vec3 aPos; uniform mat4 uModel,uLight; void main(){gl_Position=uLight*uModel*vec4(aPos,1.0);}";
const shadowFragment="precision highp float; vec4 pack(float d){vec4 c=fract(d*vec4(1.0,255.0,65025.0,16581375.0));c-=c.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return c;} void main(){gl_FragColor=pack(gl_FragCoord.z);}";
function create(canvas){
 let gl;
 const armPage=window.WorkbenchPageType==="arm";
 try{gl=canvas.getContext("webgl",{antialias:!armPage,alpha:true,powerPreference:"high-performance"});}catch(_e){return null;}
 if(!gl)return null;
 function program(v,f){
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,v),fs=shader(gl.FRAGMENT_SHADER,f);
  gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
 }
 let main,depth;
 try{main=program(vertex,fragment);depth=program(shadowVertex,shadowFragment);}catch(error){console.warn("3D scene unavailable",error);return null;}
 const locations=new Map();
 function loc(p,n){let m=locations.get(p);if(!m){m={};locations.set(p,m);}if(!(n in m))m[n]=gl.getUniformLocation(p,n);return m[n];}
 const attributes=new Map();
 function attr(p,n){let m=attributes.get(p);if(!m){m={};attributes.set(p,m);}if(!(n in m))m[n]=gl.getAttribLocation(p,n);return m[n];}
 const meshes=new Map();
 function mesh(key,build){
  if(meshes.has(key))return meshes.get(key);
  const g=build(),buffer=(target,data)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;};
  const m={pos:buffer(gl.ARRAY_BUFFER,new Float32Array(g.positions)),normal:buffer(gl.ARRAY_BUFFER,new Float32Array(g.normals)),index:buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.indices)),count:g.indices.length};
  meshes.set(key,m);return m;
 }
 const texture=gl.createTexture(),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();
 gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,512,512);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 const shadowOK=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const colors=new Map();
 function color(hex){if(!colors.has(hex))colors.set(hex,[1,3,5].map(i=>Math.pow(parseInt(hex.slice(i,i+2),16)/255,2.2)));return colors.get(hex);}
 let items=[];
 function add(m,matrix,col,rough=.65,metal=0,emit=0,grid=0){items.push({m,matrix,col,rough,metal,emit,grid});}
 function box(parent,pos,size,col,r=.06,rough=.65,metal=0,emit=0,grid=0){
  const key="b"+size.join(",")+":"+r;
  add(mesh(key,()=>roundedBox(size,r)),mul(parent,move(...pos)),col,rough,metal,emit,grid);
 }
 function cyl(parent,pos,r,h,col,rotation=identity(),rough=.55,metal=0,emit=0,n=20){
  const key="c"+[r,h,n].join(",");
  add(mesh(key,()=>cylinder(r,h,n)),chain(parent,move(...pos),rotation),col,rough,metal,emit);
 }
 function ball(parent,pos,r,col){
  add(mesh("s"+r,()=>sphere(r)),mul(parent,move(...pos)),col,.85,0);
 }
 const I=identity(),dark="#26343d",metal="#879da5",teal="#259e98",light="#64d2be",gold="#eab361";
 // A sloped cabin with separate glazing gives the vehicles a readable silhouette.
 function cabin(parent){
  const key="cabin";
  const m=mesh(key,()=>{
   const v=[[-.51,0,-.64],[.51,0,-.64],[.51,0,.64],[-.51,0,.64],
            [-.39,.39,-.42],[.39,.39,-.42],[.39,.39,.32],[-.39,.39,.32]];
   const faces=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]];
   const positions=[],normals=[],indices=[];
   for(const f of faces){
    const n=norm(cross(sub(v[f[2]],v[f[0]]),sub(v[f[1]],v[f[0]])));
    const k=positions.length/3;
    for(const i of f){positions.push(...v[i]);normals.push(...n);}
    indices.push(k,k+1,k+2,k,k+2,k+3);
   }
   return {positions,normals,indices};
  });
  add(m,mul(parent,move(0,.81,-.04)),"#244a5b",.19,.42);
  box(parent,[0,1.22,-.09],[.82,.07,.8],teal,.06,.32,.35);
  for(const side of [-1,1]){
   box(parent,[side*.51,.96,-.14],[.035,.29,.055],teal,.012,.4,.35);
   box(parent,[side*.56,.85,.39],[.16,.10,.18],dark,.035,.35,.3);
  }
 }
 function wheel(base,px,pz,spin){
  const w=chain(base,move(px,.38,pz),rotX(spin),rotZ(Math.PI/2));
  cyl(w,[0,0,0],.36,.24,"#20272e",I,.92);
  cyl(w,[0,0,0],.235,.255,"#536773",I,.38,.65);
  cyl(w,[0,0,0],.095,.28,metal,I,.3,.75);
  for(let k=0;k<3;k++){
   const a=k*2*Math.PI/3;
   const spoke=chain(w,rotY(a));
   box(spoke,[0,0,.157],[.045,.268,.12],"#9caeb5",.02,.35,.65);
  }
 }
 function vehicle(s){
  const w=window.WorkbenchWorld,h=w.height(s.x,s.z),fx=Math.sin(s.heading),fz=Math.cos(s.heading);
  const slopeF=(w.height(s.x+fx*.7,s.z+fz*.7)-w.height(s.x-fx*.7,s.z-fz*.7))/1.4;
  const slopeR=(w.height(s.x+fz*.7,s.z-fx*.7)-w.height(s.x-fz*.7,s.z+fx*.7))/1.4;
  const base=chain(move(s.x,h+.02,s.z),rotY(s.heading),rotX(-Math.atan(slopeF)),rotZ(Math.atan(slopeR)));
  if(s.background){
   box(base,[0,.55,0],[1.43,.4,2.05],gold,.12,.4,.3);
   box(base,[0,.94,-.1],[1.04,.42,1.13],"#244a5b",.14,.2,.4);
   box(base,[0,1.18,-.1],[.86,.08,.85],teal,.04,.4,.3);
   for(const side of [-1,1]){
    box(base,[side*.5,.76,1.03],[.27,.14,.06],"#ffe3a5",.025,.3,.1,2);
    for(const zz of [-.72,.72]){
     const axle=chain(base,move(side*.79,.38,zz),rotZ(Math.PI/2));
     cyl(axle,[0,0,0],.36,.23,dark);
     cyl(axle,[0,0,0],.17,.25,metal);
    }
   }
   return;
  }
  box(base,[0,.43,0],[1.43,.22,2.07],dark,.09,.76,.3);
  box(base,[0,.64,0],[1.44,.29,2.02],teal,.12,.32,.4);
  box(base,[0,.79,.72],[1.28,.15,.48],light,.07,.34,.32);
  cabin(base);
  box(base,[0,.66,1.02],[.78,.16,.045],dark,.02,.6,.3);
  for(const side of [-1,1]){
   box(base,[side*.51,.78,1.015],[.32,.17,.09],"#ffe3a5",.045,.22,.15,s.lights?2.5:.1);
   box(base,[side*.51,.73,-1.02],[.3,.14,.07],"#d35445",.035,.3,.2,.7);
   box(base,[side*.735,.65,0],[.065,.08,1.5],gold,.025,.35,.4);
   box(base,[side*.735,.79,-.27],[.055,.045,.25],metal,.02,.35,.55);
   for(const z of s.model==="rover"?[-.76,0,.76]:[-.72,.72])wheel(base,side*.81,z,s.wheel);
  }
  box(base,[0,.45,1.06],[1.32,.14,.16],metal,.05,.38,.55);
  box(base,[0,.45,-1.06],[1.32,.14,.16],metal,.05,.38,.55);
  if(s.model==="rover"){
   cyl(base,[0,1.39,-.42],.065,.4,metal);
   box(base,[0,1.62,-.42],[.53,.26,.3],gold,.07,.4,.3);
   for(const side of [-1,1])cyl(base,[side*.14,1.64,-.24],.07,.08,dark,rotX(Math.PI/2),.2,.5);
  }
 }
 function platform(radius){
  cyl(I,[0,-.075,0],radius,.15,"#263944",I,.45,.45,64);
  add(mesh("ring"+radius,()=>ring(radius-.045,.018)),move(0,.005,0),"#56b8ac",.3,.35,.65);
 }
 function arm(s){
  if(!s.worldMode)platform(2.05);
  box(I,[0,.12,0],[1.65,.24,1.65],"#435f6d",.1,.5,.4);
  cyl(I,[0,.3,0],.57,.18,dark);
  const base=rotY((s.joints[0]-90)*Math.PI/90);
  cyl(base,[0,.43,0],.45,.27,teal,I,.37,.4);
  let joint=chain(base,move(0,.57,0),rotZ((s.joints[1]-90)*Math.PI/180));
  for(let i=0;i<2;i++){
   cyl(joint,[0,0,0],.23,.48,metal,rotX(Math.PI/2),.35,.65);
   for(const side of [-1,1]){
    cyl(joint,[0,0,side*.247],.12,.035,dark,rotX(Math.PI/2),.45,.55);
    cyl(joint,[0,0,side*.269],.055,.035,metal,rotX(Math.PI/2),.3,.7,0,6);
   }
   box(joint,[0,.85,0],[.3,1.7,.32],i?light:gold,.1,.4,.3);
   box(joint,[0,.85,.17],[.12,1.15,.04],dark,.02,.55,.3);
   joint=chain(joint,move(0,1.7,0),rotZ(i===0?(s.joints[2]-90)*Math.PI/180:0));
  }
  if(s.exampleId==="arm-cargo")joint=mul(joint,rotY((s.joints[4]-90)*Math.PI/180));
  box(joint,[0,.2,0],[.4,.4,.35],metal,.08,.4,.5);
  const gap=.12+(s.exampleId==="arm-cargo"?180-s.joints[3]:s.joints[3])/180*.3;
  for(const side of [-1,1]){
   box(joint,[side*gap,.51,0],[.12,.52,.2],gold,.045,.4,.4);
   box(joint,[side*gap,.76,0],[.13,.12,.19],dark,.035);
   box(joint,[side*(gap-.055),.66,0],[.045,.2,.17],"#46555c",.018,.9);
  }
 }
 function lights(s){
  platform(2.4);
  box(I,[0,.14,0],[3.9,.28,1.7],"#435f6d",.12,.5,.4);
  s.values.forEach((v,i)=>{
   const x=(i-1)*1.12,col=["#ed6059","#3bd49b","#5b9ef5"][i];
   cyl(I,[x,.35,0],.43,.17,dark);
   cyl(I,[x,.69,0],.3,.52,v>0?col:"#34434a",I,.25,.15,v/160);
   ball(I,[x,.94,0],.3,v>0?col:"#34434a");
  });
 }
 const scenery=[[-9,-8,1],[8,-9,1],[-10,4,1],[10,6,1],[-5,9,1],[3,10,1],[-6,-1,0],[6,1,0],[0,7,0]];
 function beaconModel(b){
  cyl(I,[b.x,.06,b.z],.48,.12,dark);
  cyl(I,[b.x,.56,b.z],.09,.95,metal);
  cyl(I,[b.x,1.02,b.z],.27,.12,dark);
  cyl(I,[b.x,1.27,b.z],.22,.4,"#ffd379",I,.22,.15,2);
  cyl(I,[b.x,1.5,b.z],.26,.09,metal);
 }
 function sensorRay(hit){
  if(!hit)return;
  const [a,b]=[hit.from,hit.to],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len>.02){
   const line=chain(move((a[0]+b[0])/2,.24,(a[1]+b[1])/2),rotY(Math.atan2(dx,dz)));
   box(line,[0,0,0],[.025,.025,len],"#65e4d4",.008,.4,0,1.3);
  }
  ball(I,[b[0],.24,b[1]],.07,"#65e4d4");
 }
 function train(s){
  const w=window.WorkbenchWorld;
  for(let i=0;i<3;i++){
   const p=w.railAt(s.railDistance-i*4.25),y=w.height(p.x,p.z)+.22;
   const base=chain(move(p.x,y,p.z),rotY(p.heading));
   box(base,[0,.48,0],[1.5,.24,3.75],dark,.07,.7,.4);
   box(base,[0,.95,0],[1.35,.72,3.4],i?gold:teal,.1,.4,.3);
   if(!i){
    box(base,[0,1.48,-.7],[1.3,.55,1.35],light,.08,.4,.3);
    box(base,[0,1.58,-.03],[1.05,.3,.04],"#244a5b",.015,.2,.4);
    cyl(base,[0,1.45,.85],.16,.5,dark);
    box(base,[0,1.06,1.72],[.6,.18,.12],"#ffe3a5",.04,.25,.15,s.lights?3:.1);
   }else{
    for(const side of [-1,1])box(base,[side*.67,1.02,0],[.05,.23,2.8],dark,.02);
   }
   for(const side of [-1,1])for(const z of [-1.2,1.2]){
    const axle=chain(base,move(side*.69,.33,z),rotZ(Math.PI/2));
    cyl(axle,[0,0,0],.29,.15,dark);
    cyl(axle,[0,0,0],.14,.17,metal,I,.35,.6);
   }
  }
 }
 function cargoWorld(s){
  const w=window.WorkbenchWorld,d=w.drop,h=w.height(d.x,d.z);
  cyl(I,[d.x,h+.035,d.z],d.radius,.035,"#409c7e",I,.7,0,.3,48);
  add(mesh("drop-ring",()=>ring(d.radius,.035)),move(d.x,h+.07,d.z),"#7bf5c8",.35,.25,1);
  for(const [index,boxItem] of s.cargo.entries()){
   if(index===s.cargoTarget){
    const y=w.height(boxItem.x,boxItem.z)+.07;
    add(mesh("cargo-target-ring",()=>ring(.62,.035)),move(boxItem.x,y,boxItem.z),gold,.4,.1,1);
   }
   const base=chain(move(boxItem.x,boxItem.y,boxItem.z),rotY(boxItem.yaw||0));
   box(base,[0,0,0],[.61,.61,.61],boxItem.delivered?"#4aa981":"#b47b44",.045,.82);
   box(base,[0,.307,0],[.12,.018,.61],"#e5b66b",.008,.85);
   box(base,[0,0,.308],[.12,.61,.018],"#e5b66b",.008,.85);
  }
 }
 function trafficSignals(s){
  const w=window.WorkbenchWorld,c=s.cameraFocus;
  for(const p of w.signals){
   if(Math.hypot(p.x-c[0],p.z-c[1])>28)continue;
   const x=p.x+3.4,z=p.z-3.4,y=w.height(x,z);
   const base=chain(move(x,y,z),rotY(-Math.PI/2));
   cyl(base,[0,1.22,0],.075,2.44,metal);
   box(base,[0,2.45,0],[.56,1.4,.32],dark,.09,.5,.3);
   const colors=["#f0584c","#f2b94b","#47d58c"];
   colors.forEach((col,i)=>{
    const on=s.signal===i+1;
    cyl(base,[0,2.86-i*.41,.18],.15,.07,on?col:"#39464a",rotX(Math.PI/2),.3,.1,on?3:.05);
   });
  }
 }
 function environment(s){
  if(!s.worldMode){
   box(I,[0,-.23,0],[100,.4,100],"#364e5c",.1,.94,0,0,1);return;
  }
  const w=window.WorkbenchWorld;
  if(s.exampleId==="arm-cargo"){
   add(mesh("workshop-floor",()=>workshopFloor(w)),I,"#365d49",.95,0,0,2);
   return;
  }
  box(I,[0,-2.1,0],[180,.4,180],"#304b45",.1,.95);
  add(mesh("world-terrain",()=>terrainMesh(w)),I,"#365d49",.95,0,0,2);
  add(mesh("road",()=>ribbon(w,w.road,0,5.4,.045)),I,"#39434a",.94);
  for(const side of [-1,1])add(mesh("road-edge"+side,()=>ribbon(w,w.road,side*2.52,.08,.06)),I,"#c2c5ae",.9);
  add(mesh("road-dash",()=>ribbon(w,w.road,0,.08,.065,true)),I,"#dfbd73",.9);
  if(s.exampleId==="traffic-world")w.streets.forEach((path,i)=>{
   const lift=.075+(i%2)*.008;
   add(mesh("street"+i,()=>ribbon(w,path,0,5.4,lift,false,false)),I,"#39434a",.94);
   add(mesh("street-dash"+i,()=>ribbon(w,path,0,.08,lift+.01,true,false)),I,"#dfbd73",.9);
  });
  add(mesh("rail-bed",()=>ribbon(w,w.rail,0,2.65,.085)),I,"#70675b",.96);
  add(mesh("sleepers",()=>sleepers(w)),I,"#534536",.94);
  for(const side of [-1,1])add(mesh("rail"+side,()=>ribbon(w,w.rail,side*.78,.12,.21)),I,metal,.3,.7);
  beaconModel(w.beacon);
  const cx=s.cameraFocus[0],cz=s.cameraFocus[1];
  for(const o of w.obstacles){
   if(Math.hypot(o.x-cx,o.z-cz)>29)continue;
   const y=w.height(o.x,o.z),k=o.scale||1;
   if(o.type==="tree"){
    cyl(I,[o.x,y+.5*k,o.z],.15*k,1*k,"#74543b",I,.9,0,0,10);
    ball(I,[o.x,y+1.4*k,o.z],.75*k,"#397b52");
    ball(I,[o.x+.3*k,y+1.75*k,o.z-.1*k],.47*k,"#619c67");
   }else{
    box(I,[o.x,y+.32,o.z],[1.15,.64,1.15],"#a57a49",.07,.85);
    box(I,[o.x,y+.65,o.z],[1.05,.05,1.05],gold,.025,.7);
   }
  }
  if(s.exampleId==="car-game")for(let i=0;i<w.checkpoints.length;i++){
   const p=w.checkpoints[i];
   if(Math.hypot(p.x-cx,p.z-cz)>35)continue;
   const y=w.height(p.x,p.z),base=chain(move(p.x,y,p.z),rotY(p.heading));
   for(const side of [-1,1]){
    cyl(base,[side*3,.75,0],.11,1.5,i===s.nextCheckpoint?"#5ff0ba":"#eab361",I,.4,.2,1);
    cyl(base,[side*3,1.5,0],.18,.16,i===s.nextCheckpoint?"#5ff0ba":"#eab361",I,.3,.1,2);
   }
  }
  if(s.exampleId==="arm-cargo")cargoWorld(s);
  if(s.exampleId==="traffic-world")trafficSignals(s);
 }
 function render(s){
  const w=canvas.width,h=canvas.height;if(!w||!h||gl.isContextLost())return false;
  items=[];environment(s);
  if(s.model==="arm")arm(s);else if(s.model==="lights")lights(s);else if(s.model==="train")train(s);else vehicle(s);
  if(s.exampleId==="traffic-world"){
   vehicle({...s,...s.aiCar,model:"car",lights:true,background:true});
   train({...s,...s.autoTrain,lights:s.autoTrain.lights??true});
  }
  if(s.exampleId==="rover-distance")sensorRay(s.sensor.hit);
  const moving=["car","rover","train"].includes(s.model);
  const v=s.viewTarget||s;
  const target=moving&&s.follow?[v.x,window.WorkbenchWorld.height(v.x,v.z)+(s.controlTarget==="signal"?1.7:.52),v.z]:[0,s.model==="arm"?1.9:.5,0];
  const distance=(moving&&s.follow?(s.controlTarget==="signal"?7:4.8):s.model==="arm"?6.2:s.model==="lights"?5.7:34)/s.zoom;
  const eye=[target[0]+Math.sin(s.yaw)*distance,target[1]+distance*(moving ? .40 : .55),target[2]+Math.cos(s.yaw)*distance];
  const vp=mul(perspective(Math.PI/4,w/h,.1,220),s.camera?look(s.camera.eye,s.camera.target):look(eye,target));
  const actualEye=s.camera?s.camera.eye:eye;
  const ld=norm(s.sunDir||[.55,1,.42]),focus=s.camera?s.camera.target:target;
  const le=[focus[0]+ld[0]*24,ld[1]*24,focus[2]+ld[2]*24];
  const extent=moving?10:8;
  const light=mul(ortho(-extent,extent,-extent,extent,1,65),look(le,[focus[0],0,focus[2]]));
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  function bind(p,m,normals){
   const pos=attr(p,"aPos");gl.bindBuffer(gl.ARRAY_BUFFER,m.pos);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
   if(normals){const n=attr(p,"aNormal");gl.bindBuffer(gl.ARRAY_BUFFER,m.normal);gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,3,gl.FLOAT,false,0,0);}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index);
  }
  const useShadows=shadowOK&&!armPage;
  if(useShadows){
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,512,512);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(depth);gl.uniformMatrix4fv(loc(depth,"uLight"),false,light);
   for(const o of items){if(o.grid||o.matrix===I)continue;gl.uniformMatrix4fv(loc(depth,"uModel"),false,o.matrix);bind(depth,o.m,false);gl.drawElements(gl.TRIANGLES,o.m.count,gl.UNSIGNED_SHORT,0);}
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(main);
  gl.uniformMatrix4fv(loc(main,"uVP"),false,vp);gl.uniformMatrix4fv(loc(main,"uLight"),false,light);
  gl.uniform3fv(loc(main,"uEye"),actualEye);
  gl.uniform1f(loc(main,"uDay"),s.daylight??1);
  gl.uniform1f(loc(main,"uLampOn"),s.lights&&moving?1:0);
  gl.uniform3fv(loc(main,"uLampPos"),[s.x+Math.sin(s.heading)*1.05,window.WorkbenchWorld.height(s.x,s.z)+.75,s.z+Math.cos(s.heading)*1.05]);
  gl.uniform3fv(loc(main,"uLampDir"),[Math.sin(s.heading),-.12,Math.cos(s.heading)]);gl.uniform3fv(loc(main,"uLightDir"),ld);
  gl.uniform1f(loc(main,"uShadowOn"),useShadows?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(loc(main,"uShadow"),0);
  for(const o of items){
   gl.uniformMatrix4fv(loc(main,"uModel"),false,o.matrix);gl.uniform3fv(loc(main,"uColor"),color(o.col));
   gl.uniform1f(loc(main,"uRough"),o.rough);gl.uniform1f(loc(main,"uMetal"),o.metal);
   gl.uniform1f(loc(main,"uEmit"),o.emit);gl.uniform1f(loc(main,"uGrid"),o.grid);
   const field=s.exampleId==="rover-soil"?1:["rover-temperature","rover-climate"].includes(s.exampleId)?2:0;
   gl.uniform1f(loc(main,"uField"),o.grid===2?field:0);
   bind(main,o.m,true);gl.drawElements(gl.TRIANGLES,o.m.count,gl.UNSIGNED_SHORT,0);
  }
  return true;
 }
 return {render};
}
root.WorkbenchScene={create};
})(window);
