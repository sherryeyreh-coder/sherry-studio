import * as THREE from 'three'
import {createButterfly} from './moth.js'

// All artwork and accessible controls remain usable when WebGL is unavailable.
const canvas=document.querySelector('#air')
const stage=window.studio
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'})
if(gl) createStudio(gl)
function createStudio(context){
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setClearColor(0,0)
 const scene=new THREE.Scene()
 const camera=new THREE.PerspectiveCamera(40,1,15,5500)
 const airGroup=new THREE.Group();scene.add(airGroup)
 const wing=createButterfly(airGroup)
 let W,H,night=+stage.night,previous=null,t=0,dim=true
 const {sin,cos,PI,exp,max,min}=Math, {lerp,clamp,damp}=THREE.MathUtils
 function resize(){
  W=stage.portrait?852:1672; H=stage.portrait?1846:stage.tile?1672:941
  airGroup.position.y=stage.tile?-316:0
  camera.aspect=W/H;camera.fov=2*Math.atan(H/2600)*180/PI
  camera.position.set(W/2,-H/2,1300);camera.updateProjectionMatrix()
  const resolution=min(1.45,devicePixelRatio*canvas.clientWidth/W,2350/Math.max(W,H))
  renderer.setSize(Math.round(W*resolution),Math.round(H*resolution),false)
  dim=false
 }
 new ResizeObserver(()=>{dim=true}).observe(canvas)
 function at(obj,x,y,z=0){
  const sy=y+(stage.tile?316:0)
  obj.position.set(x+(W*.5-x)*z/1300,-sy+(sy-H*.5)*z/1300,z)
 }
 // Tiny airborne particles occupy a volume in front of the room, with a shallow
 // focal plane. Defocused near-field flecks move farther than distant ones.
 let seed=834
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const count=198
 const params=new Float32Array(count*4)
 for(let i=0;i<count;++i)params.set([random(),random(),random(),random()],4*i)
 const cloud=new THREE.BufferGeometry()
 cloud.setAttribute('a',new THREE.BufferAttribute(params,4))
 cloud.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*count),3))
 const uniform={t:{value:0},n:{value:night},px:{value:1},cursor:{value:new THREE.Vector2()},size:{value:new THREE.Vector2()}}
 const dust=new THREE.Points(cloud,new THREE.ShaderMaterial({
  uniforms:uniform,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
  attribute vec4 a;
  uniform float t,n,px;
  uniform vec2 cursor,size;
  varying vec4 v;
  void main(){
   float z=mix(-340.,584.,a.z);
   float p=t*(.16+.12*a.w)+63.0*a.x;
   vec2 uv=vec2(fract(a.x+.032*sin(p*.84)+.002*t*a.z), fract(1.08+a.y-.006*t*(.5+a.z)+.012*cos(p)));
   float focal=1.-abs(a.z-.51)*1.8;
   float glint=pow(.5+.5*sin(1.84*p+82.*a.y),5.);
   float light=1.-smoothstep(.0,.52,abs(uv.x-.18-.46*uv.y));
   float energy=(.13+.74*glint+.1*a.z)*(.3+.7*light);
   vec3 color=mix(vec3(1.,.82,.46),mix(vec3(.43,.79,1.),vec3(1.,.7,.31),step(.48,uv.x)),n);
   v=vec4(color,energy*(.58+focal*.48));
   float k=1.-z/1300.;
   vec2 pxy=((uv-.5)*k+.5)*size-cursor*(z*.06);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(pxy.x,-pxy.y,z,1.);
   gl_PointSize=px*(3.2+5.2*a.w+9.*pow(a.z,6.)+glint*6.)/k;
  }`,
  fragmentShader:`
  varying vec4 v;
  void main(){
    vec2 d=gl_PointCoord-.5;
    float r=dot(d,d);
    gl_FragColor=vec4(v.rgb,v.a*(.25*exp(-19.*r)+.89*exp(-145.*r)));
  }`
 }))
 dust.frustumCulled=false;scene.add(dust)
 // Small additive pools of light at each physical emitter. The lights respond
 // individually to the current visitor focus and to the change of time.
 function glowMap(){
  const sz=96,pix=new Uint8Array(sz*sz*4)
  for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
   const r=((x-48)**2+(y-48)**2)/2304
   pix.set([255,255,255,Math.round(255*max(0,exp(-5.4*r)-.005))],(y*sz+x)*4)
  }
  const tx=new THREE.DataTexture(pix,sz,sz)
  tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true
  return tx
 }
 const map=glowMap()
 function halo(color){
  const obj=new THREE.Sprite(new THREE.SpriteMaterial({map,color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}))
  scene.add(obj);return obj
 }
 const lights=[
  [[1022,246,244,83],[546,678,191,76],'tower',0xff8233],
  [[1017,326,256,82],[547,746,210,80],'tower',0xff8b30],
  [[1017,401,315,90],[548,820,246,80],'tower',0xff9235],
  [[1018,487,378,126],[558,902,312,129],'tower',0xff8b34],
  [[1568,240,295,188],[770,622,265,163],'lamp',0xffac57],
  [[194,405,208,178],[81,844,167,173],'framepack',0x94ceff],
  [[870,69,152,142],[656,410,137,137],'starlit',0xffb963],
  [[411,492,44,36],[252,954,42,39],'fox',0xff4f27],
  [[1371,715,78,78],[586,1346,73,73],'film',0x97edff]
 ].map(([a,b,label,clr])=>({a,b,label,light:halo(clr),focus:0}))
 const stars=[]
 function glint(){
  const shape=new THREE.Shape()
  shape.moveTo(0,1);shape.quadraticCurveTo(.06,.06,.8,0);shape.quadraticCurveTo(.06,-.06,0,-1)
  shape.quadraticCurveTo(-.06,-.06,-.8,0);shape.quadraticCurveTo(-.06,.06,0,1)
  const g=new THREE.Mesh(new THREE.ShapeGeometry(shape,5),new THREE.MeshBasicMaterial({color:0xffedc5,transparent:true,depthWrite:false,side:THREE.DoubleSide}))
  scene.add(g);return g
 }
 for(let i=0;i<17;i++)stars.push({g:glint(),offset:random()*20,s:random()*4+3})
 // The folded envelope has an opening flap and an extruded heart wax seal.
 const letter=new THREE.Group()
 function face(points,color,z){
  const s=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)))
  const g=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:false}),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))
  g.position.z=z;letter.add(g);return g
 }
 face([[-30,-20],[30,-20],[30,20],[-30,20]],0xd8965c,0)
 face([[-30,-20],[-30,20],[-2,-3]],0xffdab0,1)
 face([[30,-20],[30,20],[2,-3]],0xffe2b7,1)
 face([[-30,-20],[0,2],[30,-20]],0xffd8a1,2)
 const flap=face([[-30,0],[0,-25],[30,0]],0xffefc4,3)
 flap.position.y=20
 function heartObj(){
  const shape=new THREE.Shape()
  shape.moveTo(0,3)
  shape.bezierCurveTo(5,10,12,3,0,-6)
  shape.bezierCurveTo(-12,3,-5,10,0,3)
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:1,bevelThickness:.6,bevelSize:.3,bevelSegments:2,curveSegments:10})
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xe04427}))
 }
 const seal=heartObj();seal.position.set(0,-22,1.3);flap.add(seal);scene.add(letter)
 const hearts=Array.from({length:3},()=>{const h=heartObj();h.material.color.setHex(0xffcd9e);scene.add(h);return h})
 function effect(u){
  const f=stage.effect
  const mobile=stage.portrait
  letter.visible=f==='fox'&&u<.91
  if(letter.visible){
   const k=min(u/.9,1)
   at(letter,(mobile?253:412)+sin(k*3.1)*(mobile?58:128),(mobile?951:487)-k*(mobile?310:245),k*590)
   letter.rotation.set(-.23+sin(k*6)*.3,cos(k*5)*.4,.41*sin(k*7), 'YXZ')
   letter.scale.setScalar(.16+1.69*(1-(1-k)**3))
   flap.rotation.x=-1.85*clamp((k-.51)*2.45,0,1)
  }
  hearts.forEach((heart,i)=>{
    const k=(u-.1*i)/.74
    heart.visible=f==='cat'&&k>0&&k<1
    if(!heart.visible)return
    at(heart,(mobile?753:1462)+(i-1)*39+sin(k*6)*16,(mobile?866:455)-145*k,15+260*k)
    heart.rotation.set(0,sin(k*4),.35*sin(k*4+i))
    heart.scale.setScalar(sin(k*PI)*2.2)
  })
 }
 let last=0,hidden=false
 function render(ms){
  if(stage.reduce||stage.paused||document.hidden){
   if(stage.reduce&&!canvas.hidden)canvas.hidden=true
   hidden=true;previous=null
   return
  }
  if(canvas.hidden)canvas.hidden=false
  if(ms-last<1000/42)return
  last=ms
  const dt=previous===null?0:min(.07,(ms-previous)/1000)
  previous=ms;t+=dt;hidden=false
  if(dim||H!==(stage.portrait?1846:stage.tile?1672:941))resize()
  night=damp(night,+stage.night,2.9,dt)
  if(Math.abs(night-Number(stage.night))<.003)night=+stage.night
  uniform.t.value=t;uniform.n.value=night;uniform.size.value.set(W,H)
  uniform.px.value=canvas.width/W
  uniform.cursor.value.x=damp(uniform.cursor.value.x,stage.pointer[0],4,dt)
  uniform.cursor.value.y=damp(uniform.cursor.value.y,stage.pointer[1],4,dt)
  wing(t,stage.portrait,night,false,stage.hover)
  for(let i=0;i<lights.length;i++){
   const ob=lights[i], [x,y,a,b]=stage.portrait?ob.b:ob.a
   const f=ob.focus=damp(ob.focus,+(stage.hover===ob.label),6,dt)
   const pulse=1+.15*sin(i*5+3.34*t)+.055*sin(i*1.86+8.35*t)
   at(ob.light,x+(i===6&&stage.tile?32:0),y)
   ob.light.scale.set(a*(1+f*.21),b*pulse,1)
   ob.light.material.opacity=(i===8?.02:i===5?.051:.063+.075*night)*pulse+f*.16
  }
  stars.forEach(({g,offset,s},i)=>{
   const k=(t*(i<11?.18:.29)+offset)%1
   const glow=sin(PI*k)**4
   
   const active=lights[6].focus
   let x,y,power
   if(i<11){
    x=stage.portrait?150+randomStatic(i)*170:355+randomStatic(i)*230
    y=stage.portrait?491+randomStatic(i+16)*117:128+randomStatic(i+16)*118
    power=night*.84
   }else{
    const a=(i-11)*1.047+1.23*t
    x=(stage.portrait?653:stage.tile?900:868)+cos(a)*81;y=(stage.portrait?406:69)+sin(a)*35-cos(a)*23
    power=active
   }
   g.visible=glow*power>.01
   if(!g.visible)return
   at(g,x,y,20*sin(i+t));g.material.opacity=power*glow
   g.scale.setScalar(glow*s*1.5);g.rotation.z=sin(t*.6+i)*.27
  })
  effect((ms-stage.t0)*.001)
  renderer.render(scene,camera)
 }
 function randomStatic(i){return (sin(i*656.38+9.482)*178.714%1+1)%1}
 function run(ms){requestAnimationFrame(run);render(ms)}
 requestAnimationFrame(run);window.hasScene=true
}
