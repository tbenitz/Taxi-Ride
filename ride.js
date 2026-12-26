// After Hours | Taxi Ride
(()=>{
const {T,RGBELoader,RoundedBoxGeometry,mergeGeometries}=window.rideEngine;
const $=id=>document.getElementById(id),V=(...args)=>new T.Vector3(...args),C=x=>new T.Color(x),{PI,sin,cos,pow,sqrt,min,max,abs,floor,ceil,round,exp,atan2}=Math,TAU=PI*2,rad=PI/180,lerp=(a,b,t)=>a+(b-a)*t,sat=(x,a=0,b=1)=>max(a,min(b,x)),mod=(x,k)=>((x%k)+k)%k,smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)},ease=(a,b,s,dt)=>lerp(a,b,1-exp(-dt*s)),rng=k=>()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296},pick=(r,a)=>a[floor(r()*a.length)],pad=n=>('0'+n).slice(-2)
const u=x=>({value:x}),state={t:0,dist:0,v:0,acc:0,fare:3.50,clock:11*3600+12*60,timeFactor:1,paused:false,weather:8,wet:0,rain:0,glassWet:0,cloud:.025,fog:.008,snow:0,cover:0,storm:0,wind:0,wipeCycle:0,day:1,night:0,gold:0,exposure:1,lights:0,walkTime:0,roadLoad:.4,footLoad:.35,stop:false,phase:0,shake:0,yaw:0,pitch:0},cfg={q:1,traffic:.4,crowd:.35,speed:1,stops:1,motion:.68,fov:65,sense:1,sound:.66,adaptive:true,scene:0},tariff={base:3.50,mile:2.80,minute:.55},S=state
const EL=$('view'),canvas=document.createElement('canvas')
EL.append(canvas)
const gl=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance',alpha:false,depth:true})
if(!gl){$('loadtext').textContent='WebGL 2 is needed. Enable hardware acceleration in Chrome.';throw Error('WebGL 2 required')}
const R=new T.WebGLRenderer({canvas,context:gl,alpha:false}),cab=new T.Scene,world=new T.Scene,cam=new T.PerspectiveCamera(cfg.fov,innerWidth/innerHeight,.016,430),eye=V(.008,1.285,.625),wc=new T.PerspectiveCamera(cfg.fov,cam.aspect,.19,430),city=new T.Group
world.add(city);R.setPixelRatio(1);R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=false
const uniform={storm:u(0),glassWet:u(0),wind:u(0),clockHour:u(11),time:u(0),day:u(0),night:u(0),rain:u(.4),wet:u(.85),snow:u(0),cover:u(0),fog:u(0),cloud:u(.6),glow:u(0),speed:u(0),traveled:u(0),lightDir:u(V(0,1,0)),haze:u(C('#7789aa')),sunset:u(0),quality:u(1),resolution:u(new T.Vector2(1,1)),wiper:u(-1),moonDir:u(V(0,1,0)),cabinSun:u(1)}
const hdr=!!gl.getExtension('EXT_color_buffer_float')
const rt=(w,h,full=true)=>new T.WebGLRenderTarget(w,h,{type:full&&hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const outer=rt(1,1),frame=rt(1,1),rear=rt(400,130),puddle=rt(320,180),sideRT=rt(256,112)
outer.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
let width=1,height=1,scale=1,quality=1,tick=0,resizeNeeded=true,initDone=false
const G={},tex={}
function bytes(k){
 let a=DATA[k];DATA[k]=null
 if(typeof a!='string')return a
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(a)
 let str=atob(a),b=new Uint8Array(str.length)
 for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i)
 return b
}
async function readPack(spec){
 const [url,size]=spec
 for(let i=0;i<2;i++){
  let res=await fetch(url,{cache:i?'reload':'force-cache'})
  if(res.ok){
   let bin=await res.arrayBuffer()
   if(bin.byteLength==size)return bin
  }
 }
 throw Error('Could not load '+url.split('?')[0]+'. Reload to try again.')
}
async function loadTextures(){
 async function addImage(k,bytes){
  const blob=new Blob([bytes],{type:'image/webp'}),url=URL.createObjectURL(blob)
  const i=new Image()
  try{i.src=url;await i.decode()}finally{URL.revokeObjectURL(url)}
  let t=tex[k]=new T.Texture(i)
  t.colorSpace=['grit','grout'].includes(k)?T.NoColorSpace:T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.flipY=['shops','evening','mats','walls','loft','service','tarmac','grit','paving','grout'].includes(k)
  t.anisotropy=['paving','grout','tarmac','grit','loft','walls','shops','service'].includes(k)?4:2
  t.needsUpdate=true
 }
 if(typeof PACKS=='undefined'){
  await Promise.all(Object.keys(DATA).filter(k=>!['geometry','idle','hansaplatz','wide_street_01'].includes(k)).map(k=>addImage(k,bytes(k))))
 }else{
  await Promise.all(PACKS.bundles.map(async spec=>{
   let buf=await readPack(spec)
   await Promise.all(spec[2].map(async([k,p,n])=>{
    if(k=='hansaplatz'||k=='wide_street_01')DATA[k]=new Uint8Array(buf.slice(p,p+n))
    else await addImage(k,new Uint8Array(buf,p,n))
   }))
  }))
 }
}
async function loadGeometry(){
 if(typeof PACKS!='undefined'){
  let [url,size]=PACKS.model
  if(location.protocol=='file:')throw Error('Open the standalone After-Hours-City.html or use the hosted ride.')
  // Stream the compressed geometry directly into the browser decompressor.
  for(let i=0;i<2;i++){
   try{
    let res=await fetch(url,{cache:i?'reload':'force-cache'})
    if(!res.ok)throw Error('Missing models')
    let a=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if(a.byteLength==size)return a
   }catch(e){if(i)throw e}
  }
  throw Error('Incomplete model data. Refresh to retry.')
 }
 return new Response(new Blob([bytes('geometry')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function engineClip(){
 return typeof PACKS!='undefined'?readPack(PACKS.audio):bytes('idle').buffer
}
function procTex(w,h,draw,srgb=true){let c=document.createElement('canvas');c.width=w;c.height=h;let p=c.getContext('2d');draw(p,w,h);let t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function tile(t,x,y,w,h){let im=t.image;let a=procTex(w,h,(p)=>p.drawImage(im,x,y,w,h,0,0,w,h));a.wrapT=a.wrapS=T.RepeatWrapping;return a}
async function load(){
 let [a]=await Promise.all([loadGeometry(),loadTextures()])
 for(let [k,v] of Object.entries(META.g)){let g=G[k]=new T.BufferGeometry
 for(let [name,field] of Object.entries(v)){if(name=='i'){g.setIndex(new T.BufferAttribute(new Uint16Array(a,...field),1));continue}
 let [ty,s,b,l]=field,d=new window[ty+'Array'](a,b,l)
 if(name=='position'||name=='uv')d=Float32Array.from(d,x=>x/4096)
 g.setAttribute(name,new T.BufferAttribute(d,s,name!='skinIndex'&&!(d instanceof Float32Array)))
 }
 g.computeBoundingBox();g.computeBoundingSphere()
 }
 for(let [i,n] of ['leather','tweed','asphalt','stone'].entries())tex[n]=tile(tex.mats,3+(i%2)*627,3+floor(i/2)*627,620,620)
 for(let k of ['hansaplatz','wide_street_01']){
 const hd=new RGBELoader().parse(bytes(k).buffer);let t=tex[k]=new T.DataTexture(hd.data,hd.width,hd.height,T.RGBAFormat,hd.type)
 t.colorSpace=T.LinearSRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;t.flipY=true;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
 }
}
const at=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m},group=(p,...a)=>at(p,new T.Group,...a),mesh=(p,g,m,...a)=>at(p,new T.Mesh(g,m),...a),flat=(color,o={})=>new T.MeshBasicMaterial({color,...o}),std=(color,roughness=.55,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o}),phong=(color,o={})=>new T.MeshPhongMaterial({color,...o}),unibox=new T.BoxGeometry(),uniplane=new T.PlaneGeometry(),solid=(p,m,x,y,z,w,h,d,r=0,s=2)=>{let o=mesh(p,r?new RoundedBoxGeometry(w,h,d,s,r):unibox,m,x,y,z);if(!r)o.scale.set(w,h,d);return o},plane=(p,m,x,y,z,w,h,rx=0,ry=0)=>{let o=mesh(p,uniplane,m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rx,ry,0,'YXZ');return o},pipe=(p,m,pts,r,ns=16,seg=7,loop=false)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q)),loop),ns,r,seg,loop),m),cyl=(p,m,x,y,z,r,h,n=24,t=r)=>mesh(p,new T.CylinderGeometry(t,r,h,n),m,x,y,z),ring=(p,m,x,y,z,r,t,n=64)=>mesh(p,new T.TorusGeometry(r,t,8,n),m,x,y,z),line3=(p,m,a,b,r,n=9)=>{let v=V(...b).sub(V(...a)),c=V(...a).addScaledVector(v,.5),o=cyl(p,m,c.x,c.y,c.z,r,v.length(),n);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o}
const black=std(0x17191d,.42),hard=std(0x313034,.4,.18),silk=std(0x5e5853,.57),nickel=std(0xa8a9a4,.28,.82),chrome=std(0xc7c4bc,.14,.92),gold=std(0xeeb762,.22,.87),bronze=std(0xa27137,.38,.74),rubber=std(0x0b0e12,.77),amber=flat(0xffb54c),glass=(color,opacity,roughness=.1)=>std(color,roughness,.38,{transparent:true,opacity,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
function bake(parent,shadow=true){
 let parts=new Map;parent.updateWorldMatrix(true,true);let inv=parent.matrixWorld.clone().invert()
 parent.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.material.transparent||o.userData.keep)return
 if(!parts.has(o.material))parts.set(o.material,[])
 parts.get(o.material).push(o)})
 for(let [mat,arr] of parts){
 if(arr.length<=1){arr[0].castShadow=arr[0].receiveShadow=shadow;continue}
 let pieces=arr.map(o=>{let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(g.attributes.normal.normalized)g.setAttribute('normal',new T.Float32BufferAttribute(Float32Array.from(g.attributes.normal.array,x=>x/127),3));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));o.removeFromParent();return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))})
 let o=mesh(parent,mergeGeometries(pieces),mat);o.castShadow=o.receiveShadow=shadow
 }}
function font(p,text,x,y,size,color='#fff',align='center',f='bold Arial',maxw){p.fillStyle=color;p.font=(f.startsWith('bold ')?'bold ':'')+size+'px '+f.replace('bold ','');p.textAlign=align;p.textBaseline='middle';if(maxw)p.fillText(text,x,y,maxw);else p.fillText(text,x,y)}
function gradient(p,x,y,X,Y,colors){let g=p.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function photo(p,t,x,y,z,w,h,lit=true){return plane(p,lit?flat(0xffffff,{map:t}):std(0xffffff,.72,0,{map:t}),x,y,z,w,h)}
function rounded(p,x,y,w,h,r,c){p.fillStyle=c;p.beginPath();p.roundRect(x,y,w,h,r);p.fill()}
function noise(p,w,h,n,power,seed=67){let r=rng(seed);for(let i=0;i<n;i++){p.fillStyle=r()>.46?'rgba(255,249,237,'+r()*power+')':'rgba(0,0,0,'+r()*power+')';p.fillRect(r()*w,r()*h,1+r()*2,1+r())}}
let glowTex=procTex(128,128,p=>{let g=p.createRadialGradient(64,64,0,64,64,64);for(let [x,c] of [[0,1],[.07,.63],[.2,.24],[.48,.068],[.8,.012],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+c+')');p.fillStyle=g;p.fillRect(0,0,128,128)})
const glow=(p,c,x,y,z,w,h=w,op=.5)=>{let m=new T.SpriteMaterial({map:glowTex,depthWrite:false,color:c,blending:T.AdditiveBlending,transparent:true,opacity:op}),s=at(p,new T.Sprite(m),x,y,z);s.scale.set(w,h,1);return s}
const sun=at(world,new T.DirectionalLight(0xffdaa0,2),0,24,0),skyLight=at(world,new T.HemisphereLight(0xcbddff,0x908073,1.2)),room=at(cab,new T.HemisphereLight(0xb3cce9,0xc59469,.75)),key=at(cab,new T.DirectionalLight(0xffe1b4,1),-2,3,-1),passL=at(cab,new T.PointLight(0xffab60,1,4),-1,1.7,0),passR=at(cab,new T.PointLight(0x95caed,1,4),1,1.7,0),gaugeLight=at(cab,new T.PointLight(0xff772d,.045,.6),-.019,.97,.11)
sun.castShadow=key.castShadow=true;world.add(sun.target);cab.add(key.target)
function shadowCam(l,r,d,res){Object.assign(l.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:d});l.shadow.camera.updateProjectionMatrix();l.shadow.mapSize.set(res,res);l.shadow.normalBias=r*.0018;l.shadow.bias=-.00032;l.shadow.radius=1.3}
shadowCam(sun,39,166,1024);shadowCam(key,2,10,512)
world.fog=new T.FogExp2(0x8a96b0,.013)
const mirrorCam=new T.PerspectiveCamera(27,3.08,.2,300)
function flipView(target){let m=flat(0xffffff,{map:target.texture,side:T.DoubleSide});target.texture.wrapS=T.RepeatWrapping;target.texture.repeat.x=-1;target.texture.offset.x=1;return m}
const rearMat=flipView(rear),sideMat=flipView(sideRT)


// people
function actor(k,lod=2,tint=0xffffff,handOnly=false){
 let src=G['h'+k+lod],geometry=src,body=new T.Group,bones={},list=META.people[k].map(([name,pos])=>{let b=bones[name]=new T.Bone();b.name=name;b.position.fromArray(pos);return b})
 META.people[k].forEach((a,j)=>a[2].forEach(i=>list[j].add(list[i])))
 if(handOnly){
  geometry=src.clone();let ind=[],a=src.index.array,skin=src.attributes.skinIndex
  for(let j=0;j<a.length;j+=3){let n=skin.getX(a[j]);if(n==17||n>=23&&n%2==1||n==16&&src.attributes.position.getX(a[j])>.436)ind.push(a[j],a[j+1],a[j+2])}
  geometry.setIndex(ind)
 }
 let garment=u(C(tint))
 let m=std(0xffffff,.72,0,{map:tex['h'+k],alphaTest:.41,side:T.DoubleSide})
 m.onBeforeCompile=sh=>{sh.uniforms.cloth=garment;sh.uniforms.exposureToRain=lod===2?uniform.rain:u(0);sh.uniforms.coatSnow=lod===2?uniform.cover:u(0);sh.vertexShader='attribute vec4 color; varying vec4 vCloth;varying vec3 weave;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=color;weave=position;')
 sh.fragmentShader='uniform vec3 cloth; uniform float exposureToRain,coatSnow; varying vec4 vCloth;varying vec3 weave;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat suit=clamp(vCloth.b*1.44,0.,1.);float fold=sin(weave.y*132.+sin(weave.z*26.)*2.3+weave.x*41.);float thread=1.-smoothstep(.0,.026,fwidth(weave.y));diffuseColor.rgb*=mix(vec3(1.),cloth*1.42*(1.+fold*.064*thread)*(1.-.16*exposureToRain),suit);diffuseColor.rgb+=vec3(.059,.071,.085)*coatSnow*suit*smoothstep(1.25,1.53,weave.y)*smoothstep(.58,.89,fold);')}
 let model=new T.SkinnedMesh(geometry,m);model.add(list[0]);model.updateMatrixWorld(true);model.bind(new T.Skeleton(list));body.add(model)
 model.frustumCulled=false;model.castShadow=model.receiveShadow=true
 return {body,b:bones,list,model,k,garment,hip:bones.pelvis.position.y+list[0].position.y}
}
const vx=V(1,0,0),vy=V(0,1,0),vz=V(0,0,1)
function aim(b,base,d){b.quaternion.setFromUnitVectors(base.clone().normalize(),d.clone().normalize())}
function rigArm(a,s,goal,elbowHint,handDir,grip){
 let {b,model}=a,upper=b['upperarm_'+s],lower=b['lowerarm_'+s],hand=b['hand_'+s],left=s=='l'?1:-1
 model.updateWorldMatrix(true,true)
 let inv=model.matrixWorld.clone().invert(),sh=upper.getWorldPosition(V()).applyMatrix4(inv),v=goal.clone().sub(sh),len=lower.position.length(),len2=hand.position.length(),d=min(v.length(),len+len2-.001),mid=(len*len+d*d-len2*len2)/2/d
 v.normalize()
 let h=elbowHint.addScaledVector(v,-v.dot(elbowHint)).normalize(),elbow=sh.clone().addScaledVector(v,mid).addScaledVector(h,sqrt(max(0,len*len-mid*mid)))
 let r=upper.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(model.getWorldQuaternion(new T.Quaternion()))
 aim(upper,lower.position,elbow.clone().sub(sh).applyQuaternion(r))
 let rl=upper.quaternion.clone().invert().multiply(r)
 aim(lower,hand.position,goal.clone().sub(elbow).applyQuaternion(rl))
 let rh=lower.quaternion.clone().invert().multiply(rl)
 aim(hand,b['middle_01_'+s].position,handDir.clone().applyQuaternion(rh))
 for(let digit of ['index','middle','ring','pinky'])for(let i=1;i<=3;i++){
 let n=b[digit+'_0'+i+'_'+s];n.rotation.set(-.1*grip,-left*grip*(i==1?.48:.94),-left*.16*grip)}
}
function sit(a,x,y,z,sz=1){
 let {b,body}=a;body.rotation.y=PI;body.scale.setScalar(sz);body.position.set(x,y-sz*a.hip,z)
 for(let s of ['l','r']){
 let side=s=='l'?1:-1
 aim(b['thigh_'+s],b['calf_'+s].position,V(.125*side,.12,1))
 let r=b['thigh_'+s].quaternion.clone().invert()
 aim(b['calf_'+s],b['foot_'+s].position,V(.05*side,-1,.42).applyQuaternion(r))
 b['foot_'+s].quaternion.copy(b['calf_'+s].quaternion).invert().multiply(r)
 }}
let driver,steer,passenger,portrait
function makePeople(){
 driver=actor(0,0,0x657686);cab.add(driver.body)
 sit(driver,-.472,.652,-.334,1.044)
 passenger=actor(8,1,0x585b67);cab.add(passenger.body);sit(passenger,eye.x,.555,.75,.985)
 let pb=passenger.b;pb.spine_02.rotation.x=-.18
 let src=passenger.model.geometry.clone(),ix=src.index.array,p=src.attributes.position,sel=[]
 for(let i=0;i<ix.length;i+=3){if(p.getY(ix[i])<passenger.hip+.48)sel.push(ix[i],ix[i+1],ix[i+2])}
 src.setIndex(sel);passenger.model.geometry=src
 for(let s of ['l','r'])rigArm(passenger,s,V(s=='l'?.14:-.14,passenger.hip+.142,.255),V(s=='l'?.6:-.6,-1,-.5),V(s=='l'?-.3:.3,-.33,1),.12)
 let scene=new T.Scene,actorID=actor(0,0,0x435063),camID=new T.PerspectiveCamera(27,.83,.05,2)
 scene.add(actorID.body);actorID.b.upperarm_l.rotation.z=-.59;actorID.b.upperarm_r.rotation.z=.59
 scene.background=C(0xc4cccd);scene.add(new T.HemisphereLight(0xffffff,0xb89b87,1.9));at(scene,new T.DirectionalLight(0xfff2e1,1.9),-1,1,2)
 camID.position.set(0,1.55,.95);camID.lookAt(0,1.535,0)
 let target=rt(200,240,false);target.texture.colorSpace=T.SRGBColorSpace;R.setRenderTarget(target);R.render(scene,camID)
 let b=new Uint8Array(200*240*4);R.readRenderTargetPixels(target,0,0,200,240,b);R.setRenderTarget(null);target.dispose()
 portrait=procTex(200,240,p=>{let d=new ImageData(200,240);for(let j=0;j<240;j++)d.data.set(b.subarray((239-j)*800,(240-j)*800),j*800);p.putImageData(d,0,0)}).image
 actorID.model.material.dispose();actorID.model.skeleton.dispose()
}
function driving(){
 let {b,body}=driver,t=S.t,steering=.033*sin(t*1.36)+.047*sin(t*.571)
 steer.rotation.z=steering
 let turn=pow(max(0,cos(.46*t+2)),14),scan=pow(max(0,cos(.69*t)),12)
 b.neck_01.rotation.set(.048*sin(t*.6)-.06*scan-.06*S.stop,.13*sin(t*.38)-.61*turn+.34*scan,.018*sin(t), 'YXZ')
 b.head.rotation.y=-.16*turn-.047*sin(t*.9)
 b.spine_02.rotation.x=-.044-.021*S.acc+.017*sin(t*1.36)
 b.spine_03.rotation.y=.042*sin(t*.63)
 for(let s of ['l','r']){
 let x=s=='l'?1:-1,angle=.45+x*steering,h=.17*sin(angle),offset= x<0?pow(max(0,cos(t*.206+2.8)),30):0
 let target=V(.164*x*cos(angle)-.23*offset,driver.hip+.3+h-.19*offset,.332-.034*sin(angle))
 rigArm(driver,s,target,V(.46*x,-1,-.65),V(-.4*x,.72-offset,1),.93)
 }
}
// Distances are measured in the walker's local metres. On the stance half
// of a stride the foot travels backwards at exactly the speed of the hips.
function walk(a,travel,mode,umbrella,speed,seed){
 const {b,body,model}=a,scale=body.scale.y,time=S.t,clock=time*(.86+.34*seed)+seed*131
 const moving=mode==0?smooth(.01,.67,speed):0
 const stride=1.19+.195*seed,phase=travel/(stride*scale)+seed*17,beat=TAU*phase,step=sin(beat)
 const idle=sin(clock*.77),balance=.5+.5*sin(clock*.486),lean=sin(clock*1.41)
 const bow=mode==2?.31:0,weather=S.storm*.28+S.rain*.055
 const twist=.086*step*moving+.034*idle*(1-moving)
 b.pelvis.rotation.set(0,twist,.021*step*moving+.032*idle*(1-moving),'YXZ')
 b.spine_01.rotation.x=.021+.061*moving+weather*.55
 b.spine_02.rotation.set(.011*lean+bow*.25,-twist*1.63,.018*idle-.066*S.storm)
 b.spine_03.rotation.y=mode==3?.083*sin(clock):-.38*twist
 b.neck_01.rotation.y=.10*sin(clock*.54)+.31*pow(max(0,cos(clock*.73)),8)*(seed>.5?1:-1)
 b.head.rotation.set(bow+.027*lean+weather*.58+(mode==3?.083*sin(clock*2.12):0),.035*idle,-.032*sin(clock*.86))
 model.position.x=(.018*step*moving+.021*idle*(1-moving))
 model.position.y=-.016-.014*balance*(1-moving)-(.053+.023*cos(beat*2))*moving
 for(const s of ['l','r']){
  const side=s=='l'?1:-1,t=mod(phase+(side<0?.5:0),1),q=sat((t-.5)*2)
  const thigh=b['thigh_'+s],calf=b['calf_'+s],foot=b['foot_'+s]
  const ankleY=a.hip+thigh.position.y+calf.position.y+foot.position.y
  const origin=thigh.position.clone().applyQuaternion(b.pelvis.quaternion)
  origin.x+=model.position.x;origin.y+=a.hip+model.position.y;origin.z+=b.pelvis.position.z
  const heel=sin(q*PI)*moving,forward=stride*(.25-t+smooth(0,1,q))
  let dest=V(side*(.102+.015*seed)-origin.x,ankleY+.104*heel-origin.y,moving*forward+.035*side*(1-moving)-origin.z)
  const len=calf.position.length(),shin=foot.position.length(),reach=min(len+shin-.0001,dest.length())
  const offset=(reach*reach+len*len-shin*shin)/max(.001,2*reach)
  const along=dest.normalize(),knee=V(.1*side,0,1)
  knee.addScaledVector(along,-knee.dot(along)).normalize().multiplyScalar(sqrt(max(0,len*len-offset*offset))).addScaledVector(along,offset)
  let inv=b.pelvis.quaternion.clone().invert()
  aim(thigh,calf.position,knee.clone().applyQuaternion(inv))
  inv.premultiply(thigh.quaternion.clone().invert())
  aim(calf,foot.position,along.multiplyScalar(reach).sub(knee).applyQuaternion(inv))
  foot.quaternion.copy(calf.quaternion).invert().multiply(inv)
  foot.rotateX(heel*(.31-.48*q));foot.rotateY(side*.064)
  const up=b['upperarm_'+s],fore=b['lowerarm_'+s],wrist=b['hand_'+s],carry=s=='r'&&umbrella,phone=s=='l'&&mode==2
  const swing=cos(TAU*t)*moving*(a.bag.visible&&side>0?.115:.355)
  aim(up,fore.position,V(.145*side,-1,carry?.34:phone?.54:-swing+.06*lean))
  const elbow=carry?V(.16,.69,.78):phone?V(-.45,.77,.59):mode==3&&side>0?V(.32,-.26+.48*sin(clock*1.3),.67):V(-.093*side,-1,.26-swing+.12*weather)
  aim(fore,wrist.position,elbow.applyQuaternion(up.quaternion.clone().invert()))
  let invArm=fore.quaternion.clone().invert().multiply(up.quaternion.clone().invert())
  aim(wrist,b['middle_01_'+s].position,(carry?V(.1,.65,.3):phone?V(0,.86,.22):V(-.12*side,-.92,.22-swing)).applyQuaternion(invArm))
 }
 if(umbrella||a.bag.visible){
  model.updateMatrixWorld(true)
  if(umbrella){
   const grip=b.hand_r.getWorldPosition(V()).applyMatrix4(model.matrixWorld.clone().invert()).add(model.position)
   a.brolly.position.copy(grip).add(V(.022,.755,.045));a.brolly.rotation.z=.058+.13*S.storm+.022*lean
  }
  if(a.bag.visible){
   const grip=b.hand_l.getWorldPosition(V()).applyMatrix4(model.matrixWorld.clone().invert()).add(model.position)
   a.bag.position.copy(grip).add(V(.008,-.207,.026));a.bag.rotation.x=.13*step*moving
  }
 }
}


// cabin
let cabin,partition,faces={},fareTexture,speedNeedle,watchGroup,cardMat,stitch,leather,tweed,seatLight,visorLogo,glassLayer,wipers=[],windows=[],streaks=[]
function cushion(p,m,x,y,z,sections,curve=3.5,segments=48){
 let vs=[],uv=[],idx=[],n=segments
 for(let j=0;j<sections.length;j++){
  let [dy,w,d,cx=0,cz=0]=sections[j]
  for(let i=0;i<=n;i++){
   let a=TAU*i/n,sh=a=>Math.sign(a)*pow(abs(a),2/curve),X=w*sh(cos(a)),Z=d*sh(sin(a))
   vs.push(X+cx,dy,Z+cz);uv.push(i*2/n,(dy-sections[0][0])/(sections.at(-1)[0]-sections[0][0]))
   let k=j*(n+1)+i;if(i<n&&j){idx.push(k-n-1,k,k+1,k-n-1,k+1,k-n)}
  }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return mesh(p,g,m,x,y,z)
}
function seam(p,points,r=.0013,m=stitch){
 let c=new T.CatmullRomCurve3(points.map(q=>V(...q))),l=c.getLength(),n=ceil(l/.009)
 for(let i=0;i<n;i++)line3(p,m,c.getPoint(i/n).toArray(),c.getPoint((i+.62)/n).toArray(),r,4)
}
function seat(p,x,driverSide){
 let s=group(p,x,0,-.144)
 let back=group(s,0,driverSide?.523:.592,0);back.rotation.x=.115
 cushion(back,leather,0,0,0,[[-.12,.02,.002],[-.119,.225,.062],[-.08,.294,.083],[.05,.314,.096],[.22,.309,.083],[.38,.302,.072],[.495,.277,.059],[.536,.207,.048],[.55,.134,.042],[.558,.01,.001]],3.25)
 solid(s,leather,0,.553,-.237,.604,.17,.612,.073,4)
 solid(s,tweed,0,.612,-.24,.471,.066,.516,.032,3)
 for(let k of [-1,1]){
  let bolster=cushion(back,leather,k*.224,0,-.081,[[0,.012,.004],[.02,.061,.073],[.162,.075,.09],[.28,.06,.071],[.41,.051,.063],[.484,.044,.04],[.502,.004,.01]],2.7,24)
  bolster.rotation.z=k*.04
  let pt=[[k*.26,-.054,.062],[k*.269,.095,.075],[k*.268,.286,.056],[k*.25,.457,.048],[k*.216,.521,.043],[k*.128,.544,.043]]
  pipe(back,black,pt,.0037,28);seam(back,pt.map(([a,b,c])=>[a-k*.006,b,c+.002]),.0008)
  cyl(back,nickel,k*.078,.599,0,.0085,.161)
  cyl(back,black,k*.078,.553,0,.021,.016)
 }
 let h=driverSide?.647:.685
 let sec=[[-.1,.024,.005],[-.099,.147,.053],[-.088,.181,.068],[-.062,.194,.081],[.02,.198,.09],[.081,.185,.079],[.11,.151,.062],[.125,.093,.043],[.132,.002,.001]]
 cushion(back,leather,0,h,-.013,sec,3.2)
 for(let k of [-1,1]){let pts=[[k*.162,h-.086,.046],[k*.173,h-.044,.053],[k*.173,h+.017,.055],[k*.162,h+.079,.053],[k*.135,h+.106,.046],[k*.093,h+.117,.033]]
 pipe(back,black,pts,.0023,20);seam(back,pts.map(([a,b,c])=>[a-k*.005,b,c+.002]),.00074)}
}
function buildCabin(){
 cabin=group(cab);let p=cabin
 for(let name of ['leather','tweed']){
 let t=tex[name],b=t.clone();b.colorSpace=T.NoColorSpace;b.needsUpdate=true
 faces[name]=std(name=='leather'?0xa7afbd:0x7f8795,name=='leather'?.46:.87,.06,{map:t,bumpMap:b,bumpScale:name=='leather'?.008:.004,roughnessMap:b})
 faces[name].onBeforeCompile=sh=>sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*1.38+0.25,0.34,0.9);')
 }
 leather=faces.leather;tweed=faces.tweed;stitch=std(0x917960,.78)
 let ceiling=std(0x928b80,.95,0,{map:tex.tweed}),walnut=std(0x643c23,.27,.17,{map:tex.tweed})
 solid(p,tweed,0,.2,.08,2.29,.16,3.15,.077)
 solid(p,black,0,1.82,.235,2.29,.22,2.51,.109,5)
 solid(p,ceiling,0,1.771,.23,2.133,.134,2.363,.065,4)
 for(let k of [-1,1]){
  solid(p,tweed,k*.41,.294,.37,.648,.025,.684,.012)
  for(let i=0;i<15;i++)solid(p,rubber,k*.41+.03*(i-7),.307,.372,.009,.004,.47)
  solid(p,black,k*1.059,1.705,.212,.178,.137,2.46,.065)
  pipe(p,leather,[[k*.926,1.673,-.847],[k*.993,1.676,-.56],[k*.998,1.678,.28],[k*.992,1.678,1.246],[k*.93,1.638,1.414]],.031,32)
  let vis=solid(p,leather,k*.557,1.668,-.862,.641,.165,.048,.023,3);vis.rotation.x=-.46
  solid(p,black,k*.527,1.649,-.84,.396,.062,.012,.005).rotation.x=-.46
  for(let z of [-.482,.867]){
    let grab=[[k*.986,1.658,z-.118],[k*.92,1.63,z-.111],[k*.911,1.634,z],[k*.92,1.63,z+.111],[k*.986,1.658,z+.118]]
    pipe(p,hard,grab,.015,24)
    for(let off of [-.12,.12])solid(p,black,k*.97,1.662,z+off,.076,.047,.055,.012)
  }
  for(let [z,len] of [[-.567,1.275],[.756,1.263]]){
   let d=group(p,k*1.048,0,z);d.rotation.y=-k*PI/2
   solid(d,black,0,.574,0,len,.714,.15,.06)
   solid(d,leather,0,.868,.013,len-.014,.103,.189,.048,3)
   solid(d,rubber,0,.933,.002,len-.011,.026,.063,.012)
   solid(d,chrome,0,.835,.103,len-.082,.009,.01,.004)
   solid(d,walnut,0,.809,.089,len-.073,.038,.031,.012)
   solid(d,tweed,0,.668,.074,len-.115,.256,.051,.024)
   solid(d,leather,0,.549,.121,len-.22,.095,.168,.044)
   solid(d,black,0,.345,.118,len-.34,.16,.12,.039)
   solid(d,hard,0,.418,.116,len-.39,.06,.091,.026);solid(d,rubber,0,.448,.117,len-.406,.011,.071,.004)
   solid(d,black,k*.307,.724,.108,.257,.103,.042,.021);solid(d,chrome,k*.319,.718,.136,.16,.029,.018,.009).rotation.z=-k*.06
   solid(d,hard,k*.331,.601,.154,.136,.023,.091,.01)
   solid(d,black,k*.333,.615,.151,.074,.018,.047,.006).rotation.z=k*.13
   solid(d,silk,k*.342,.624,.15,.019,.004,.009)
   pipe(d,leather,[[k*.297,.539,.164],[k*.105,.567,.185],[-k*.024,.649,.161],[-k*.115,.77,.12]],.035,18)
   for(let j=0;j<18;j++){let x=j*.009-.078,s=sqrt(max(0,.007-x*x));solid(d,black,-k*.473+x,.468,.101,.006,.014+s*2,.011,.002,1)}
   seam(d,[[-.53,.872,.112],[0,.87,.114],[.53,.872,.112]],.0008)
  }
  solid(p,leather,k*1.015,1.259,.081,.135,.899,.136,.053)
  solid(p,rubber,k*.984,1.292,.021,.053,.821,.034,.012)
  solid(p,nickel,k*.94,1.433,.087,.035,.107,.072,.014)
  solid(p,tweed,k*.927,1.082,.085,.017,.685,.054,.008).rotation.z=-k*.03
  let a=[[k*1.021,.851,-1.339],[k*1.01,1.022,-1.292],[k*.984,1.454,-1.012],[k*.94,1.674,-.848],[k*.849,1.728,-.76]]
  pipe(p,leather,a,.061,24,12);pipe(p,rubber,a.map(([x,y,z])=>[x-k*.06,y,z]),.012,24)
  pipe(p,chrome,a.map(([x,y,z])=>[x-k*.047,y,z+.024]),.0042,24)
  pipe(p,leather,[[k*1.02,.847,1.467],[k*.989,1.216,1.48],[k*.964,1.49,1.375],[k*.878,1.689,1.272]],.112,30)
  pipe(p,rubber,[[k*.89,.879,1.562],[k*.874,1.326,1.47],[k*.838,1.648,1.285]],.024,18)
  solid(p,tweed,k*.795,1.036,1.244,.052,.931,.012,.005).rotation.z=k*.073
  solid(p,black,k*.866,1.465,1.331,.085,.129,.119,.036)
  solid(p,nickel,k*.818,1.409,1.317,.096,.042,.02,.007)
  let mir=group(p,k*1.221,1.003,-1.061);mir.rotation.y=-k*.48
  solid(mir,black,0,0,0,.255,.157,.117,.055,4);plane(mir,sideMat,0,0,.06,.202,.106)
  pipe(p,hard,[[1.025*k,.94,-1.09],[1.096*k,.95,-1.099],[k*1.151,.991,-1.076]],.031)
 }
 seat(p,-.475,true);seat(p,.569,false)
 solid(p,leather,0,.482,.931,2.008,.232,.757,.103,4)
 for(let k of [-1,0,1]){
  let x=k*.616;solid(p,tweed,x,.567,.963,.525,.078,.632,.038,3)
  solid(p,leather,x,.819,1.29,.673,.728,.196,.092,4).rotation.x=.225
  solid(p,tweed,x,.832,1.211,.488,.521,.106,.052,3).rotation.x=.225
  for(let i=-2;i<=2;i++)solid(p,leather,x+i*.083,.853,1.159,.003,.48,.008,.001,1).rotation.x=.225
  if(k){solid(p,leather,x,1.225,1.341,.403,.205,.174,.083,5)
  for(let s of [-1,1])cyl(p,nickel,x+s*.08,1.131,1.331,.01,.13)}
  solid(p,black,x+.234,.608,1.08,.093,.102,.066,.015);solid(p,std(0xb32117),x+.234,.654,1.076,.071,.021,.05,.007)
 }
 solid(p,black,0,1.021,1.623,2.023,.16,.477,.067)
 solid(p,leather,0,.659,1.623,2.06,.636,.33,.088)
 solid(p,leather,0,1.696,1.359,1.99,.143,.234,.055)
 solid(p,hard,0,1.694,.281,.41,.056,.223,.025)
 for(let k of [-1,1]){
  solid(p,flat(0xe2bd8b),k*.093,1.663,.288,.128,.012,.141,.005)
  for(let i=-4;i<=4;i++)solid(p,hard,k*.093+i*.012,1.655,.288,.0013,.004,.14)
 }
 dashboard(p,walnut)
 bake(p)
 makePeople();makeDivider();makeMeter();makeWindows()
}
function dashboard(p,walnut){
 solid(p,black,0,.627,-1.164,2.15,.554,.565,.105,4)
 solid(p,leather,0,.839,-1.163,2.143,.174,.662,.084,5)
 solid(p,walnut,0,.779,-.848,2.018,.152,.101,.041)
 solid(p,nickel,0,.805,-.795,1.872,.008,.01,.004)
 solid(p,leather,0,.56,-.767,.466,.452,.324,.073)
 solid(p,black,.052,.443,-.343,.343,.252,.728,.066)
 solid(p,leather,.049,.57,-.189,.321,.106,.393,.049)
 solid(p,leather,-.461,.884,-.929,.59,.246,.362,.104,5)
 solid(p,black,-.461,.877,-.773,.51,.202,.082,.037,4)
 let gauges=procTex(750,300,(p,w,h)=>{
 p.fillStyle='#06080a';p.fillRect(0,0,w,h)
 for(let x of [181,565]){
 p.save();p.translate(x,152);p.strokeStyle='#917957';p.lineWidth=5;p.beginPath();p.arc(0,0,140,0,TAU);p.stroke()
 for(let j=0;j<=60;j++){
 let a=2.35+j*.0785;p.save();p.rotate(a);p.fillStyle=j>51?'#ec6130':'#c7edec';p.fillRect(122,-1,j%5?7:15,3);p.restore()
 if(!(j%5))font(p,''+(x==181?j*2:j/10),cos(a)*103,sin(a)*103,18,'#f7e5c5')}
 p.strokeStyle='#f74729';p.beginPath();p.moveTo(0,0);p.lineTo(-99,-37);p.stroke();font(p,x==181?'MPH':'RPM',0,42,14,'#85bcbd');p.restore()}
 font(p,'D',374,146,26,'#5bffc9')})
 photo(p,gauges,-.461,.887,-.728,.446,.164)
 for(let x of [-.852,-.091,.091,.844]){
 solid(p,hard,x,.856,-.81,.176,.103,.056,.019);solid(p,rubber,x,.858,-.778,.151,.081,.02,.007)
 for(let j=-2;j<3;j++)solid(p,black,x,.86+j*.014,-.761,.152,.006,.017,.002)
 solid(p,nickel,x,.86,-.751,.045,.008,.011,.003)}
 let stereo=procTex(450,180,p=>{p.fillStyle='#080d0e';p.fillRect(0,0,450,180);font(p,'94.3    J A Z Z',214,61,45,'#e3a54a','center','monospace');font(p,'FM   ST      1   2   3   4   5   6',220,133,21,'#6ea5ac','center','monospace')})
 photo(p,stereo,0,.688,-.593,.297,.113)
 for(let k of [-1,0,1]){let r=ring(p,nickel,k*.106,.559,-.603,.034,.004,24);cyl(p,hard,k*.106,.559,-.593,.033,.019).rotation.x=PI/2;solid(p,amber,k*.106,.58,-.579,.003,.012,.002)}
 let a=group(cab,-.469,.942,-.697);a.rotation.x=-.374
 steer=group(a)
 for(let m of ['Trim','Chrome']){let g=G['wheel'+m].clone().translate(.328,-.775,.261).rotateX(.384);mesh(steer,g,m=='Trim'?leather:nickel)}
 ring(steer,leather,0,0,0,.177,.017)
 solid(steer,leather,0,0,0,.16,.122,.068,.033)
 ring(steer,nickel,0,0,.036,.023,.002)
 cyl(steer,hard,0,0,.036,.021,.003).rotation.x=PI/2
 bake(steer)
 solid(p,black,0,1.605,-.883,.039,.205,.044,.014).rotation.x=.54
 solid(p,black,0,1.536,-.829,.354,.125,.046,.023,5)
 solid(p,nickel,0,1.536,-.805,.332,.104,.007,.003)
 plane(p,rearMat,0,1.536,-.8,.324,.097)
 for(let y of [1.482,1.49])solid(p,black,0,y,-.794,.041,.013,.013,.005)
 let thread=pipe(p,black,[[-.042,1.548,-.846],[-.017,1.44,-.809],[.026,1.548,-.86]],.002)
 let sign=procTex(256,256,(q,w,h)=>{q.fillStyle='#e1aa48';q.fillRect(0,0,w,h);font(q,'407',128,122,102,'#211e17');font(q,'METRO CAB',128,196,25,'#211e17')})
 photo(p,sign,-.017,1.412,-.814,.055,.055).rotation.z=-.081
}
function makeDivider(){
 let p=partition=group(cab,0,0,.011)
 let m=std(0x27272a,.36,.48)
 solid(p,tweed,0,.514,-.006,1.977,.708,.068,.032)
 solid(p,leather,0,.864,.001,1.98,.129,.081,.036)
 solid(p,m,0,.922,.013,1.982,.036,.066,.013)
 solid(p,nickel,0,.94,.034,1.979,.009,.012,.004)
 solid(p,m,0,1.679,.001,2.027,.059,.06,.02)
 for(let k of [-1,1]){
  solid(p,m,k*.923,1.315,0,.053,.801,.067,.024)
  solid(p,nickel,k*.908,1.315,.037,.006,.733,.006,.003)
  for(let y of [.976,1.617]){
   solid(p,hard,k*.91,y,.029,.123,.065,.029,.01)
   for(let x of [.87,.936])cyl(p,nickel,k*x,y,.046,.01,.007,6).rotation.x=PI/2
  }
  let x=.337*k
  solid(p,m,x,1.304,.005,.016,.744,.032,.007)
  solid(p,nickel,x-k*.007,1.304,.023,.0034,.712,.0034,.0015)
  solid(p,rubber,x+k*.011,1.304,.004,.006,.715,.016,.003)
  solid(p,nickel,x,1.078,.024,.032,.076,.012,.005)
  for(let y of [1.05,1.103])cyl(p,black,x,y,.032,.004,.004,6).rotation.x=PI/2
 }
 let slot=group(p,-.206,.849,.048);solid(slot,nickel,0,0,0,.282,.072,.023,.009);solid(slot,rubber,0,.002,.015,.254,.036,.011,.004);solid(slot,black,0,-.017,.025,.253,.011,.032,.004)
 solid(p,leather,0,.609,.052,.69,.14,.073,.031)
 solid(p,black,0,.677,.075,.62,.027,.084,.012)
 for(let x of [-.73,-.515,-.3,-.089,.115,.314,.515,.729])cyl(p,nickel,x,.922,.049,.0062,.007,8).rotation.x=PI/2
 for(let x of [-.476,.477]){solid(p,black,x,.728,.043,.209,.135,.042,.018)
  for(let i=-5;i<=5;i++)solid(p,hard,x+i*.015,.728,.067,.006,.082,.014,.002)
  solid(p,nickel,x,.734,.08,.052,.008,.01,.004)}
 bake(p)
 let q=procTex(1024,512,(p,w,h)=>{
  p.fillStyle='#f1e6cd';p.fillRect(0,0,w,h);p.fillStyle='#e5ac40';p.fillRect(0,0,w,90)
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){if((i+j)%2==0){p.fillStyle='#211e1a';p.fillRect(i*30,j*30,30,30)}}
  font(p,'TAXI   •   OPERATOR PERMIT',268,47,45,'#211e19','left','bold Arial',730)
  p.drawImage(portrait,25,112,271,325);font(p,'Nº  004071',158,472,29,'#222');font(p,'DANIEL  PARK',335,180,64,'#232425','left')
  font(p,'METROPOLITAN CAB CO.',337,252,37,'#55534e','left')
  font(p,'PASSENGER CAPACITY   4',337,327,30,'#55534e','left')
  font(p,'D. Park',338,423,68,'#28384d','left','Georgia')
  for(let i=0;i<88;i++){p.fillStyle='#29251e';p.fillRect(677+3.62*i,385,1+2*sin(i*i),80)}
  noise(p,w,h,51000,.15)
 })
 let notice=procTex(1024,512,(p,w,h)=>{
  p.fillStyle='#191c20';p.fillRect(0,0,w,h);p.strokeStyle='#aa9368';p.strokeRect(9,9,w-18,h-18)
  font(p,'M E T R O P O L I T A N     C A B    C O .',w/2,70,37,'#ddae65','center','Georgia')
  p.fillStyle='#827350';p.fillRect(52,124,920,2)
  for(let [i,[k,v]] of [['Initial charge','$3.50'],['Distance rate','$2.80  /  mile'],['Waiting or slow traffic','$0.55  /  min']].entries()){
   font(p,k,64,188+i*72,43,'#f4eddf','left','Arial');font(p,v,w-64,188+i*72,43,'#f4eddf','right','Arial')}
  font(p,'PLEASE FASTEN YOUR SEAT BELT',w/2,444,36,'#e8bb76')
  noise(p,w,h,21000,.16)
 })
 for(let k of [-1,1]){
  let id=group(p,k<0?-.453:.454,1.015,.049);id.rotation.z=k*.015
  solid(id,black,0,0,0,.258,.138,.021,.008);solid(id,nickel,0,0,.011,.248,.126,.004,.002)
  let v=photo(id,k<0?q:notice,0,0,.014,.242,.121)
  v.material.color.setScalar(.59);if(k<0)cardMat=v.material
  for(let x of [-.119,.119])cyl(id,hard,x,-.063,.016,.0042,.004,7).rotation.x=PI/2
 }
 let band=procTex(1024,224,(p,w,h)=>{p.fillStyle='#e0ad55';p.fillRect(0,0,w,h);p.fillStyle='#151718';for(let j=0;j<4;j++)for(let i=0;i<4;i++)if((j+i)%2==0)p.fillRect(56*i,56*j,56,56)
 font(p,'TAXI',275,119,141,'#131619','left');font(p,'4 0 7',666,116,103,'#131619','left')})
 photo(p,band,.568,1.493,.025,.232,.051).material.color.setScalar(.67)
 let v=procTex(1024,256,(p,w,h)=>{p.fillStyle='#141820';p.fillRect(0,0,w,h);font(p,'AFTER HOURS',512,100,101,'#f5d7a4','center','Georgia');font(p,'M E T R O P O L I T A N    •    4 0 7',512,203,33,'#d3b480')})
 photo(p,v,0,.607,.091,.29,.072).material.color.setScalar(.53)
 let t=procTex(1024,512,(p,w,h)=>{
 let r=rng(828);noise(p,w,h,20000,.14)
 for(let j=0;j<166;j++){let x=r()*w,y=r()*h;p.strokeStyle='rgba(215,220,210,'+(.06+r()*.21)+')';p.lineWidth=.3+r()*.72;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+6,y+4,x+r()*56,y+r()*11-6);p.stroke()}
 for(let i=0;i<17;i++){p.save();p.translate(r()*w,r()*h);p.rotate(r()*6);p.strokeStyle='#fff2';p.lineWidth=.56;for(let q=4;q<17;q++){p.beginPath();p.ellipse(0,0,q,q*1.4,.5,.2,4.7);p.stroke()}p.restore()}
 })
 let m2=glass(0x839ba7,.05,.074);m2.envMapIntensity=.58
 // Reflected traffic is from the actual rear camera. Soft edge refraction makes the
 // three acrylic panes legible while keeping the clear line of sight to the road.
 m2.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniform,{reflectionRear:u(rear.texture),rearFilm:u(t)})
  sh.vertexShader='varying vec2 sheet;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheet=uv;')
  sh.fragmentShader='uniform sampler2D reflectionRear,rearFilm;uniform float night,cabinSun;varying vec2 sheet;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 c=sheet-vec2(.5,.47);
    vec2 disp=vec2(.0027*sin(c.y*28.),.0031*cos(c.x*32.));
    float rough=texture2D(rearFilm,sheet).a;
    vec2 ref=clamp(vec2(.5)-c*vec2(1.02,-1.)+disp+rough*.008,.002,.998);
    vec3 behind=texture2D(reflectionRear,ref).rgb;
    float border=smoothstep(.4,.499,abs(c.y))+.71*smoothstep(.416,.5,abs(c.x));
    outgoingLight+=min(vec3(1.12),behind)*(.461+.36*night)+vec3(.061,.081,.088)*border;
    outgoingLight+=rough*(.38+cabinSun)*vec3(.86,.769,.581);
    diffuseColor.a+=.031*border+.012*abs(c.x);
    #include <opaque_fragment>`)
 }
 for(let s of [-1,1]){
  solid(p,chrome,s*.348,1.298,.014,.0022,.712,.011,.001)
  solid(p,hard,s*.337,1.61,.026,.028,.061,.012,.003)
  for(let y of [1.59,1.63])cyl(p,nickel,s*.337,y,.033,.0041,.004,8).rotation.x=PI/2
  pipe(p,nickel,[[s*.883,1.65,.017],[s*.897,1.636,.017],[s*.901,1.608,.017]],.0034,12)
  solid(p,glass(0x80aca1,.29),s*.89,1.299,.009,.014,.706,.016,.005)
 }
 solid(p,nickel,0,1.643,.016,.648,.003,.006,.0014)

 glassLayer=plane(p,m2,0,1.299,-.004,1.845,.727);glassLayer.renderOrder=8
 let grime=plane(p,flat(0xc4cccf,{map:t,transparent:true,depthWrite:false,opacity:.182}),0,1.299,.008,1.84,.724);grime.renderOrder=9
 for(let k of [-1,1]){
 let t=procTex(256,512,(p,w,h)=>{p.fillStyle=gradient(p,0,0,w,0,['#ffffff00','#ffedbe27','#fff1c108','#f9cb8a25','#ffffff00']);p.fillRect(0,0,w,h)})
 let a=plane(p,flat(k<0?0xfab063:0x94d4ff,{transparent:true,blending:T.AdditiveBlending,map:t,opacity:.4,depthWrite:false}),k*.56,1.3,.013,.34,.69)
 a.renderOrder=10;streaks.push(a)
 }
}
let lastFare='',meterPos=V(.024,1.033,.072)
function makeMeter(){
 const p=group(cab,...meterPos.toArray());p.scale.setScalar(.865);p.rotation.x=-.205
 solid(p,black,0,0,-.021,.302,.138,.07,.019,4);solid(p,hard,0,0,.01,.295,.131,.021,.01,3);solid(p,black,0,0,.019,.286,.122,.012,.006)
 solid(p,rubber,0,0,.023,.278,.113,.008,.004)
 for(let k of [-1,1]){
   solid(p,hard,k*.091,-.085,-.027,.028,.061,.039,.007)
   solid(p,nickel,k*.091,-.099,-.025,.048,.011,.049,.004)
   for(let n=0;n<6;n++)solid(p,black,k*.151,.037-.0095*n,-.021,.003,.0037,.037,.001)
 }
 pipe(p,rubber,[[.069,-.012,-.05],[.157,-.057,-.046],[.134,-.106,-.038],[.116,-.128,-.041]],.0057,17)
 let m=procTex(1024,352,()=>{});fareTexture=m
 photo(p,m,0,.007,.028,.267,.092)
 for(let j=0;j<5;j++){let x=.028+j*.022;solid(p,j===4?std(0xa94222):hard,x,-.047,.029,.016,.009,.005,.002);solid(p,black,x,-.05,.029,.014,.001,.007)}
 for(let x of [-.139,.139])for(let y of [-.055,.055]){cyl(p,nickel,x,y,.027,.003,.002,8).rotation.x=PI/2;solid(p,black,x,y,.028,.004,.0007,.001).rotation.z=-.52}
 for(let x of [-.078,.078])cyl(p,black,x,-.075,-.025,.014,.047)
 let t=procTex(512,48,p=>font(p,'M E T R O     /     TX-8',256,24,34,'#bab8ac'))
 photo(p,t,-.072,-.047,.029,.096,.009)
 glow(p,0xff6411,-.063,.003,.031,.202,.108,.089)
 let lens=solid(p,glass(0xb7cee6,.048,.13),0,.006,.029,.272,.095,.002,.0009)
 lens.renderOrder=12
 updateMeter()
}
function segmented(p,txt,x,y,w,h){
 for(let c of txt){
 if(c=='.'){p.fillStyle='#ff963a';p.beginPath();p.arc(x+w*.1,y+h-9,9,0,TAU);p.fill();x+=w*.32;continue}
 let a=w*.85,t=min(.18*w,h*.084),m=h/2
 function bar(n,X,Y,len,rot){
 let on=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][Number(c)]?.includes(n)
 p.save();p.translate(X,Y);p.rotate(rot);p.fillStyle=on?'#ff933c':'#251b15';p.shadowColor='#ff5f18';p.shadowBlur=on?13:0;p.beginPath();p.moveTo(2,0);p.lineTo(t*.62,-t*.5);p.lineTo(len-t*.62,-t*.5);p.lineTo(len-2,0);p.lineTo(len-t*.62,t*.5);p.lineTo(t*.62,t*.5);p.closePath();p.fill();p.restore()}
 bar('a',x,y,a,0);bar('g',x,y+m,a,0);bar('d',x,y+h,a,0);bar('b',x+a,y,m,PI/2);bar('c',x+a,y+m,m,PI/2);bar('e',x,y+m,m,PI/2);bar('f',x,y,m,PI/2);x+=w*1.09
 }}
function updateMeter(){
 let s=S.fare.toFixed(2),d=(S.dist/1609.344).toFixed(2),t=floor(S.t)
 let label=s+d+t;if(lastFare==label)return;lastFare=label
 let p=fareTexture.image.getContext('2d');p.fillStyle=gradient(p,0,0,0,352,['#211e1d','#0b0e0e','#0e0e0c']);p.fillRect(0,0,1024,352)
 font(p,'F A R E    •    U S D',34,41,34,'#ccbea9','left')
 p.fillStyle='#a9ff9b';p.beginPath();p.arc(389,42,10,0,TAU);p.fill();font(p,'OCCUPIED',419,43,27,'#a9ff9b','left')
 p.fillStyle='#615444';p.fillRect(617,24,3,300)
 font(p,'$',74,210,100,'#fc883f')
 let w=min(119,453/((s.length-1)*1.09+.28));segmented(p,s,143,111,w,182)
 font(p,'TRIP  TIME',667,49,29,'#b9aea0','left')
 font(p,(t>=3600?floor(t/3600)+':':'')+pad(floor(t/60)%60)+':'+pad(t%60),663,124,71,'#ffc174','left','monospace',329)
 font(p,'DISTANCE   /   MI',667,211,29,'#b9aea0','left')
 font(p,d,667,286,70,'#ffc174','left','monospace',329)
 fareTexture.needsUpdate=true
}


// watch
let watchRoot,watchHinge,watchHands=[],stem,meridian,chain=[],watchHit,handActor,watchLid,watchDial,meridianNow='',watchCrown
function makeWatch(){
 watchRoot=group(cab);watchGroup=group(watchRoot)
 let p=group(watchGroup),enamel=std(0x142939,.16,.47),blue=std(0x142335,.24,.419),brass=std(0xe0a653,.241,.877)
 let disc=(parent,mat,r,h,z,n=96)=>{let o=cyl(parent,mat,0,0,z,r,h,n);o.rotation.x=PI/2;return o}
 let dial=roundTile(1024,(q,w,h)=>{
 let g=q.createRadialGradient(500,501,0,515,475,552);g.addColorStop(0,'#fff7dc');g.addColorStop(.68,'#eee6cc');g.addColorStop(.92,'#e2d3b2');g.addColorStop(1,'#786340');q.fillStyle=g;q.fillRect(0,0,w,h)
 noise(q,w,h,54000,.14)
 q.save();q.translate(512,512)
 for(let rad of [266,277,401,458,469,476]){q.lineWidth=rad==401?3:2;q.strokeStyle='#92703e';q.beginPath();q.arc(0,0,rad,0,TAU);q.stroke()}
 for(let i=0;i<240;i++){q.save();q.rotate(i*TAU/240);q.fillStyle='#29201a';q.fillRect(-1.5,i%20==0?-453:-449,i%20?i%4?1.7:3.5:7,i%20?i%4?10:22:49);q.restore()}
 let n='XII I II III IV V VI VII VIII IX X XI'.split(' ')
 for(let j=0;j<12;j++){
 let a=j*PI/6;q.save();q.rotate(a);if(j>3&&j<9){q.translate(0,-340);q.rotate(PI);font(q,n[j],0,0,91,'#1a2025','center','Georgia')}
 else font(q,n[j],0,-340,91,'#1a2025','center','Georgia');q.restore()
 }
 font(q,'A U R E L I A',0,-156,44,'#292822','center','Georgia')
 font(q,'1 9 2 7',0,-109,28,'#885423','center','Georgia')
 font(q,'S E V E N T E E N   J E W E L S',0,215,16,'#52361b','center','Georgia')
 q.restore()
 })
 disc(p,bronze,.0573,.012,0);disc(p,gold,.0579,.008,.0025)
 for(let [r,z,t,m] of [[.0566,.005,.0023,gold],[.0524,.006,.003,brass],[.0496,.007,.00139,bronze],[.0483,.007,.00072,gold],[.0523,.008,.00043,bronze]])ring(p,m,0,0,z,r,t,116)
 for(let i=0;i<88;i++){let a=TAU*i/88;solid(p,bronze,.058*cos(a),.058*sin(a),.001,.0013,.0015,.007).rotation.z=a}
 let face=mesh(p,new T.CircleGeometry(.0485,100),flat(0xffffff,{map:dial}),0,0,.0071);watchDial=face
 let ct=procTex(192,94,()=>{});meridian=ct;photo(p,ct,0,-.014,.0072,.016,.0078)
 let crystal=mesh(p,new T.SphereGeometry(.0487,56,18,0,TAU,0,PI/2),glass(0xabc2dc,.079),0,0,.009)
 let etching=roundTile(512,(ctx,w,h)=>{
 let r=rng(478);ctx.fillStyle='#ababab';ctx.fillRect(0,0,w,h)
 for(let i=0;i<335;i++){let x=r()*w,y=r()*h;ctx.lineWidth=.3+r()*.5;ctx.strokeStyle=i%2?'#d2ceb744':'#6b695451';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r()*52,y+r()*11-5);ctx.stroke()}
 })
 etching.colorSpace=T.NoColorSpace
 crystal.material.roughnessMap=etching;crystal.material.opacity=.053
 brass.roughnessMap=etching;brass.roughness=.392
 crystal.scale.y=.098;crystal.rotation.x=PI/2;crystal.renderOrder=20
 stem=group(watchGroup,0,.0623,0)
 cyl(stem,bronze,0,0,0,.0049,.015,26);cyl(stem,gold,0,.003,0,.009,.009,36)
 for(let j=0;j<23;j++)cyl(stem,bronze,.00895*cos(TAU*j/23),.003,.00895*sin(TAU*j/23),.000615,.0089,4)
 ring(p,gold,0,.074,0,.012,.00197,48);ring(p,bronze,0,.074,0,.013,.00081,44)
 watchCrown=stem
 for(let k=0;k<3;k++){
 let a=group(watchGroup,0,0,.00785+.00071*k);watchHands.push(a)
 let w=[.00221,.00154,.00047][k],l=[.026,.039,.042][k],m=k==2?flat(0x942511):blue
 solid(a,m,0,l*.38,0,w,l*1.23,.00049)
 if(k!=2){let rr=ring(a,m,0,l*.701,0,w*1.312,w*.445,22)
 let sh=new T.Shape();sh.moveTo(-w*.71,l*.75);sh.lineTo(0,l);sh.lineTo(w*.71,l*.75);mesh(a,new T.ShapeGeometry(sh),m)}
 }
 disc(p,gold,.0032,.003,.0102);disc(p,blue,.00138,.0008,.01194)
 let axis=cyl(p,gold,-.0564,0,.007,.0038,.028,26)
 watchHinge=group(watchGroup,-.0568,0,.009)
 let lid=group(watchHinge,.0568,0,0);watchLid=lid
 disc(lid,brass,.0568,.003,.003)
 let etch=roundTile(768,(q,w,h)=>{
 let a=gradient(q,0,0,680,730,['#4b2b10','#c78736','#fbdb8f','#93602c','#eab660']);q.fillStyle=a;q.fillRect(0,0,w,h);q.translate(384,384)
 for(let j=0;j<150;j++){
 q.rotate(TAU/150);q.lineWidth=1.17;q.strokeStyle='#603a1e8f';q.beginPath();q.ellipse(0,-196,83,153,.231,0,TAU);q.stroke()}
 for(let i=133;i<357;i+=67){q.strokeStyle='#6b4219';q.beginPath();q.arc(0,0,i,0,TAU);q.stroke()}
 q.fillStyle='#bf8849';q.beginPath();q.arc(0,0,137,0,TAU);q.fill();font(q,'A',0,-12,130,'#72481e','center','Georgia')
 font(q,'Nº 1407',0,73,24,'#653b1e','center','Georgia');q.translate(-384,-384);noise(q,w,h,29000,.14)
 })
 for(let k of [-1,1]){
 let m=std(0xfff4de,.34,.59,{map:etch,emissive:0x482504,emissiveIntensity:.26});let e=mesh(lid,new T.CircleGeometry(.0543,80),m,0,0,.003+k*.0017);e.rotation.y=k==1?0:PI
 for(let r of [.054,.056])ring(lid,gold,0,0,.003+k*.0019,r,.0015,84)}
 bake(p,false);bake(lid,false);bake(stem,false)
 watchHit=mesh(watchGroup,new T.CircleGeometry(.058,56),flat(0xffffff),0,0,.012);watchHit.visible=false
 let link=new T.TorusGeometry(.00318,.00072,5,13)
 for(let i=0;i<50;i++){let a=mesh(watchRoot,link,gold);a.scale.y=1.42;chain.push(a)}
 handActor=actor(0,0,0xffffff,true)
 let {b,body}=handActor
 watchRoot.add(body)
 body.updateWorldMatrix(true,true)
 let center=b.hand_l.getWorldPosition(V()),y=b.middle_01_l.getWorldPosition(V()).sub(center).normalize(),x=b.index_01_l.getWorldPosition(V()).sub(b.pinky_01_l.getWorldPosition(V())).normalize()
 let z=x.clone().cross(y).normalize();x=y.clone().cross(z)
 let rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()
 let turn=new T.Quaternion().setFromEuler(new T.Euler(.035,-.12,-.66,'ZYX'))
 body.quaternion.copy(turn.multiply(rot));body.position.copy(center).applyQuaternion(body.quaternion).negate().add(V(-.067,-.074,-.037))
 for(let dig of ['index','middle','ring','pinky']){
 let a=b[dig+'_01_l'],b1=b[dig+'_02_l'],c=b[dig+'_03_l']
 a.quaternion.setFromAxisAngle(x,.156);b1.quaternion.setFromAxisAngle(x,.641);c.quaternion.setFromAxisAngle(x,.67)}
 b.thumb_01_l.quaternion.setFromAxisAngle(y,-.84);b.thumb_01_l.rotateOnWorldAxis(z,.225)
 let sleeve=group(watchRoot,-.107,-.14,-.034);sleeve.rotation.z=-.608
 let knit=std(0x454954,.91,0,{map:tex.tweed})
 cyl(sleeve,knit,0,-.073,0,.066,.198,38,.042)
 for(let j=0;j<7;j++)cyl(sleeve,tweed,0,.026+.0038*j,0,.043,.0039,34)
 bake(sleeve,false)
 watchRoot.visible=false
}
function moveWatch(dt){
 watchT=sat(watchT+(open&&handheldT<.0001?1:-1)*dt*1.79)
 watchRoot.visible=watchT>.0001;if(!watchRoot.visible)return
 let r=smooth(0,.813,watchT),t=S.t,openAmount=smooth(.49,1,watchT)
 watchRoot.position.set(-.15+.187*r-.066*sin(PI*r)+.0016*sin(1.45*t),-.422+r*.423+.0016*cos(t*1.72)+.012*sin(PI*r),-.229-.043*r-.046*sin(PI*r))
 if(cam.aspect<1.08)watchRoot.position.z-=.244*max(0,1.15-cam.aspect)
 watchRoot.position.applyQuaternion(cam.quaternion).add(cam.position)
 watchRoot.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.094+.59*(1-r),-.134+.014*cos(t*.771),.021-.627*(1-r))))
 watchHinge.rotation.y=-2.683*openAmount
 stem.rotation.y=S.clock/514
 for(let [i,h] of watchHands.entries())h.rotation.z=-TAU*S.clock/[43200,3600,60][i]
 let ap=S.clock>=43200?'PM':'AM'
 if(ap!=meridianNow){
 let p=meridian.image.getContext('2d');p.fillStyle='#a88344';p.fillRect(0,0,192,94);p.fillStyle='#18232e';p.fillRect(6,6,180,82);font(p,ap,96,48,71,'#fff1c8');meridian.needsUpdate=true;meridianNow=ap}
 for(let i=0;i<chain.length;i++){
 let l=chain[i],a=i*.00678,x=.012+.064*(1-exp(-a*11))+(.009*sin(t*.63)+.048*sin(PI*r)*cos(a*8)+.016*S.acc)*a,y=.078-a*.872,dx=.704*exp(-a*11)+.009*sin(t*.63)
 l.position.set(x,y,-.002-.22*a);l.rotation.set(.22,i%2*1.14,Math.atan2(dx,.872),'ZXY')}
}


// exterior
const BLOCK=106,FIRST=42,roadHalf=9.15,lanex=1.68
const blocks=new Map,paint=[0x873e29,0x46555a,0x554646,0x575256,0x916144,0x82654d],names=['Long Acre','Astor','West End','Fairview','Arcadia','Hudson','Rosehill','Monroe','Sutton','Dean','Neptune','Edison','Pearl','Oakland','Cypress','Tenth','Olive','Academy','Kent','Archer','Clay','Albion','Foster','Orchard','Crescent','Mason','Linden','Terrace','Union','Pacific','Pioneer','Argyle']
const BRANDS=[
['BELL   &   BIRCH','COFFEE ROASTERS'],['TOMMY’S','MARKET  •  OPEN 24 HRS'],['SALVO','PIZZA   •   PASTA'],['Spine & Leaf','BOOKSELLERS'],['WILD HORSE','BAR AND SOCIAL CLUB'],['HOTEL MARLOWE','EST.  1928'],['WASH CLUB','SELF SERVICE'],['HOSHI','RAMEN    •    SAKE'],
['Daybreak','ESPRESSO   &   PASTRIES'],['BLUE   STAR','GROCERY  +  DELI'],['Bobby’s','ALL DAY BREAKFAST'],['BROADWAY','RECORDS & BOOKS'],['THE  FOX','TAP ROOM'],['CLAREMONT','RESIDENCES'],['WASH & FOLD','PICKUP   •   DELIVERY'],['RED LANTERN','DUMPLING  HOUSE'],
['LOMA','BAKERY  &  CAFE'],['NORTH   DRUG','PHARMACY'],['FRANKLIN GRILL','BURGERS & SHAKES'],['VINTAGE','ART   +   ANTIQUES'],['DEL CIELO','CANTINA'],['THE  STRAND','CINEMA    •    SCREEN  1'],['ALPINE CLEANERS','ALTERATIONS'],['KUMO','JAPANESE  KITCHEN'],
['SUNDAY','BREAD   •   COFFEE'],['PALACE DELI','BEER  +  WINE'],['GINO’S','RISTORANTE'],['Nº 17','DESIGN   •   HOME'],['THE VELVET','LIVE JAZZ  NIGHTLY'],['Maison   Jules','BOUTIQUE HOTEL'],['NOVA','LAUNDRY AND LINEN'],['EAST  WOK','TAKEOUT & DELIVERY'],
['Fine Grind','CAFE   •   TEA'],['MARCO & SONS','FINE FOODS'],['RUBY’S','DINER'],['MANCINI','STATIONERS'],['AFTERGLOW','THEATRE'],['OPAL','BALLROOM'],['SOAP CITY','LAUNDROMAT'],['LITTLE   TOKYO','SUSHI   •   GRILL'],
['COMMON','BAKEHOUSE'],['DAY & NIGHT','CORNER STORE'],['FOUR SEASONS','BISTRO'],['EASTSIDE','WINE   +   CELLAR'],['LOU’S','BILLIARDS   •   TAVERN'],['THE ORPHEUM','THEATRE    •    LIVE'],['MAYFAIR','DRY CLEANING'],['TIGER  LILY','KITCHEN & BAR']]
function makeSigns(){
 tex.signs=procTex(3072,2048,(q,w,h)=>{
 let r=rng(9588);for(let j=0;j<64;j++){
 let [n,b]=BRANDS[j]||['',''],x=j%4*768,y=floor(j/4)*128
 q.save();q.translate(x,y)
 if(j<48){
 let lit=j%6==1||j%7==2,c=lit?'#efdfb0':pick(r,['#162525','#792d22','#292121','#174f46','#162641','#4a131d','#162831','#322019','#232021']),ink=lit?'#362319':pick(r,['#f8bd61','#fee6bb','#f5f6f6','#ff5a36','#bfffea','#ffe7bc'])
 q.fillStyle=c;q.fillRect(0,0,768,128);q.strokeStyle=ink;q.globalAlpha=.51
 if(j%3)q.strokeRect(7,6,754,116);q.globalAlpha=1
 q.shadowColor=ink;q.shadowBlur=lit?0:9;font(q,n,384,50,68,ink,'center',j%3?'bold Arial':'Georgia',706)
 q.shadowBlur=0;font(q,b,384,101,22,ink,'center','bold Arial',620)
 }else{
 let green=j<56;q.fillStyle=green?'#12523c':'#1b2225';q.fillRect(0,0,768,128);q.strokeStyle='white';q.lineWidth=3;q.strokeRect(6,6,756,116)
 font(q,green?names[j-48]+'  Ave':(['ONE  WAY    →','BUS   STOP     M 15','NO PARKING','M E T R O   •   407','OPEN   24   HRS','P    •    PARKING','CROSS   HERE','CITY   TRANSIT'])[j-56],384,67,73,'#f5f2e3','center','bold Arial',710)}
 q.restore()}
 })
}
const shades=new Map,shade=c=>{if(!shades.has(c))shades.set(c,C(c));return shades.get(c)}
let surfaces,props=[],squares={},cabinet=[],modulemats=[],roadMaterial,mirrorVP=u(new T.Matrix4),glare
const stoneColors=[0x988276,0x80695e,0xc3b695,0x89786d,0xd6c8a6,0x666669,0x8a7365],doorColors=[0x543931,0x173638,0x393637,0x363226,0x675542,0x8e7457,0x605849,0x463836],iron=0x414245
function cityMaterials(){
 makeSigns()
 let roofs=tex.walls
 function surf(map,type){
 const masonry=['walls','loft','service'].includes(type),polished=masonry||type=='concrete'||type=='glass'||type=='river'
 const par={map,vertexColors:true,side:T.DoubleSide}
 let mat=polished?new T.MeshStandardMaterial({...par,roughness:.82,metalness:.012}):new T.MeshLambertMaterial(par)
 if(type==='glass'){
  Object.assign(mat,{roughness:.14,metalness:.51,opacity:.218,transparent:true,depthWrite:false,forceSinglePass:true})
 }
 if(type==='river')Object.assign(mat,{roughness:.174,metalness:.45})
 mat.customProgramCacheKey=()=>type
 mat.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,uniform,{grain:u(tex.grout),supper:u(tex.evening),stucco:u(tex.stone),reflWall:u(tex.loft)})
 // The avenue sweeps gently around neighboring blocks beyond the active traffic area.
 sh.vertexShader='attribute vec2 detail; varying vec2 style; varying vec3 point;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 style=detail;point=(modelMatrix*vec4(position,1.)).xyz;
 float arc=max(0.,abs(point.z)-122.);
 transformed.x+=.00252*arc*arc;`)
 sh.fragmentShader='uniform float night,day,cover,wet,time,sunset,traveled,clockHour,quality; uniform sampler2D grain,supper,stucco,reflWall; varying vec2 style; varying vec3 point;\n'+noiseGL+sh.fragmentShader
 if(masonry){
 sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
 vec2 st=vMapUv;float pane=clamp(style.x,0.,1.);float roll=style.y;
 if(style.x < -1.){
   float idx=-style.x-2.;
   vec2 off=vec2(mod(idx,2.),1.-floor(idx*.5))*.5;
   vec2 unit=fract(st*3.);
   pane=step(abs(unit.y-.49),.318)*step(abs(unit.x-.5),idx==3.?.432:idx==2.?.35:.247);
   roll=fract(style.y+rnd(floor(st*3.)+style.y));
   st=off+.003+fract(st)*.494;
 }
 vec4 sampleWall=texture2D(map,st);
 diffuseColor*=sampleWall;
 vec2 pW=vec2(point.x+point.z-traveled,point.y);
 float damp=qu(pW*vec2(1.41,.134)+style.y*.11);
 float edgeStain=(1.-smoothstep(.04,1.24,pW.y))*(.55+damp*.52);
 float dirt=.055*damp+.078*qu(pW*.27)+.24*edgeStain;
 diffuseColor.rgb*=1.-dirt*(1.-.84*pane);
 `).replace('#include <roughnessmap_fragment>',`
 float roughnessFactor=mix(.82+.12*damp-.07*wet,.18+.045*roll,pane);`)
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=.007+.38*pane;')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(quality>.5&&length(vViewPosition)<40.){
 float lumBrick=dot(sampleWall.rgb,vec3(.26,.62,.12));
 vec3 bumpN=vec3(dFdx(lumBrick),dFdy(lumBrick),0.);
 normal=normalize(normal-bumpN*(1.-pane)*.39);
 }`)
 }
 if(type=='shops')sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
  float litInterior=smoothstep(.11,.95,night*.82+style.x*.099);
  vec3 inside=mix(texture2D(map,vMapUv).rgb,texture2D(supper,vMapUv).rgb,litInterior);
  diffuseColor.rgb*=inside;`)
 if(type=='concrete')sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 ridges=texture2D(grain,vMapUv).rgb;
 vec2 pavement=vec2(point.x,point.z-traveled);
 float stain=qu(pavement*.87);
 float aoo=smoothstep(9.2,9.55,abs(point.x))*(1.-smoothstep(13.,15.2,abs(point.x)));
 diffuseColor.rgb*=(1.13-.32*stain)*(.72+.28*aoo)*(1.-wet*.32);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.85+.7*(ridges.b-.5)-wet*.39,.19,1.);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(normal+mat3(viewMatrix)*vec3(ridges.x-.5,0.,.5-ridges.y)*.81);`)
 if(type=='river')sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 pp=vec2(point.x,point.z-traveled);
 vec2 waves=vec2(qu(pp*vec2(.61,7.31)+time*.39),qu(pp*vec2(1.2,12.1)-time*.41));
 normal=normalize(normal+mat3(viewMatrix)*vec3((waves.x-.5)*.29,0.,(waves.y-.5)*.57));`)
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
 float d=length(vViewPosition);float g=style.x;
 vec3 f=diffuseColor.rgb;vec3 n=normalize(normal);
 float distLight=pow(max(0.,1.-abs(point.y-2.8)*.17),1.4);
 float light=night*(.38+.65*pow(.5+.5*cos((point.z-traveled)*.55+style.y*6.28),4.))*distLight;
 outgoingLight+=f*vec3(.71,.45,.24)*light;
 `+(masonry?`
 float interior=smoothstep(.682,.736,roll+.105*cos(clockHour*.2618+roll*24.));
 vec3 bulb=mix(vec3(.8,.47,.207),vec3(.62,.776,.91),smoothstep(.82,.91,roll));
 vec3 viewDir=normalize(vViewPosition);
 float fres=pow(1.-abs(dot(n,viewDir)),3.);
 float warmWindow=step(.064,f.r)*smoothstep(.021,.18,f.r-f.b);
 outgoingLight+=vec3(.047,.095,.14)*(.48+day)*fres*pane;
 outgoingLight+=bulb*interior*night*pane*(.046+.88*f.r+warmWindow*.61);
 outgoingLight+=vec3(.92,.57,.296)*warmWindow*night*max(pane,${type=='service'?'.43':'.0'});
 `:type=='shops'?`
 float openLight=1.-smoothstep(1.08,1.18,abs(sin(.1309*(clockHour-14.)))*(.72+style.x*.191));
 outgoingLight=f*(.84+1.03*night)*style.y*(.11+.89*openLight)+vec3(.012,.015,.021)*night;
 outgoingLight+=vec3(.05,.118,.19)*day*(.1+pow(1.-abs(dot(n,normalize(vViewPosition))),2.));
 `:type=='sign'?`
 vec2 emboss=vec2(point.x+point.z-traveled,point.y);
 float tarnish=qu(emboss*vec2(1.97,5.3));
 outgoingLight=f*mix(.78,1.03+.76*g,night)*(.82+.174*tarnish)+f*f*.114;
 `:type=='concrete'?`
 outgoingLight=mix(outgoingLight,vec3(.57,.63,.71)*(.17+day),min(.97,cover*1.41)*(.83+.17*qu(vec2(point.x,point.z-traveled)*4.)));
 outgoingLight+=light*vec3(.146,.061,.013)*smoothstep(8.,12.,abs(point.x));
 `:type=='glass'||type=='river'?`
 vec3 refWorld=inverseTransformDirection(reflect(-normalize(vViewPosition),n),viewMatrix);
 float projDist=min(90.,26./max(.115,abs(refWorld.x)));
 vec2 reflected=vec2(point.z+refWorld.z*projDist-traveled,point.y+refWorld.y*projDist);
 vec2 repeatU=fract(reflected*vec2(.056,.077));
 float glassEdge=pow(1.-abs(dot(n,normalize(vViewPosition))),3.);
 outgoingLight+=vec3(.039,.068,.088)*(.45+day)*glassEdge;
 outgoingLight+=texture2D(reflWall,vec2(.503,.502)+repeatU*.493).rgb*(.53+glassEdge)*(.38+day)*smoothstep(-3.,3.,reflected.y);

 `:`
 if(g==0.&&d<53.){
 vec2 uv=vec2(point.x+point.z-traveled,point.y+.164*(point.z-traveled));
 float grainValue=texture2D(stucco,uv*.59).r;
 outgoingLight*=.785+.577*grainValue;
 outgoingLight+=.019*vec3(.71,.81,.96)*pow(1.-abs(dot(n,normalize(vViewPosition))),5.)*(.21+day);
 }
 if(g>0.)outgoingLight+=f*g*(night+.16);
 if(g<0.&&g> -7.)outgoingLight+=f*(-g);
 if(g< -7.){
 vec2 uv=vec2(point.x,point.z-traveled);
 if(cover>.113&&qu(uv*2.79)*.69+qu(uv*11.)*.29<cover*.89)discard;
 float wear=qu(uv*9.8)*.48+qu(uv*31.)*.29+qu(uv*.81)*.36;
 if(wear<.36)discard;
 outgoingLight*=(.36+.62*wear)*(1.-.33*wet);
 }
 outgoingLight=mix(outgoingLight,vec3(.62,.68,.74)*(.23+day),cover*smoothstep(.75,.99,(vec4(n,0.)*viewMatrix).y)*step(.04,point.y));
 `)+`
 #include <opaque_fragment>`)
 }
 return mat
 }
 surfaces={walls:surf(roofs,'walls'),loft:surf(tex.loft,'loft'),service:surf(tex.service,'service'),shops:surf(tex.shops,'shops'),sign:surf(tex.signs,'sign'),plain:surf(null,'plain'),concrete:surf(tex.paving,'concrete'),glass:surf(null,'glass'),river:surf(null,'river')}
 for(let i=0;i<5;i++)modulemats.push(i==1?std(0x253338,.15,.58):new T.MeshLambertMaterial({map:tex['a'+i],side:T.DoubleSide}))
 for(let [i,pr] of META.props.entries()){
 let m=std(0xffffff,i>=8&&i<=10?.33:.64,i>=8&&i<=10?.26:.1,{map:tex['p'+i],side:T.DoubleSide})
 if(i==7||i>=36&&i<=41){
 m.color.setHex(i==7?0x84936a:0xacb193);m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uniform)
 sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.011*position.y*sin(position.x*2.+time*1.1);')}
 }
 if([8,9,10,27,28,29,42,43,44,45,60].includes(i)){
   m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniform)
    sh.fragmentShader='uniform float cover,day,wet;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     float surface=inverseTransformDirection(normal,viewMatrix).y;
     outgoingLight=mix(outgoingLight*(1.-.08*wet),vec3(.72,.8,.88)*(.19+.81*day),min(.976,cover*1.52)*smoothstep(.32,.89,surface));
     #include <opaque_fragment>`)
   }
 }
 props.push(m)}
}
class Batch {
 constructor(){this.a={};this.local(0,0,0)}
 local(x,z,yaw=0){this.x=x;this.z=z;this.cs=cos(yaw);this.sn=sin(yaw)}
 quad(type,c,a,b,d,e,g=0,h=0,uvs=[0,0,1,1]){
 let out=this.a[type]??={p:[],c:[],u:[],s:[],i:[]},n=out.p.length/3
 c=shade(c)
 for(let pt of [a,b,d,e]){out.p.push(this.x+this.cs*pt[0]+this.sn*pt[2],pt[1],this.z-this.sn*pt[0]+this.cs*pt[2]);out.c.push(c.r,c.g,c.b);out.s.push(g,h)}
 let [u,v,U,V]=uvs;out.u.push(u,v,U,v,U,V,u,V);out.i.push(n,n+1,n+2,n,n+2,n+3)
 }
 face(t,c,x,y,z,w,h,g=0,s=0,uv){this.quad(t,c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],g,s,uv)}
 flat(c,x,y,z,w,l,g=0,t='plain',a=1){this.quad(t,c,[x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],[x-w/2,y,z-l/2],g,0,[0,0,w/a,l/a])}
 box(c,x,y,z,w,h,l,g=0,all=false){
 let a=x-w/2,b=x+w/2,d=y-h/2,e=y+h/2,f=z-l/2,j=z+l/2
 this.face('plain',c,x,y,j,w,h,g)
 if(all)this.face('plain',c,x,y,f,w,h,g)
 this.quad('plain',c,[a,d,f],[a,d,j],[a,e,j],[a,e,f],g)
 this.quad('plain',c,[b,d,j],[b,d,f],[b,e,f],[b,e,j],g)
 this.flat(c,x,e,z,w,l,g);if(all||l>.3)this.flat(c,x,d,z,w,l,g)
 }
 rod(c,x,y,z,r,h,n=7,rt=r,g=0){
 for(let i=0;i<n;i++){let a=i*TAU/n,b=a+TAU/n
 this.quad('plain',c,[x+sin(a)*r,y,z+cos(a)*r],[x+sin(b)*r,y,z+cos(b)*r],[x+sin(b)*rt,y+h,z+cos(b)*rt],[x+sin(a)*rt,y+h,z+cos(a)*rt],g)}
 }
 sign(j,x,y,z,w,h,g=0){let a=(j%4)/4,b=1-(floor(j/4)+1)/16;this.face('sign',0xffffff,x,y,z,w,h,g,0,[a+.0008,b+.001,a+.249,b+.0616])}
 finish(parent){
 let geo=[]
 for(let [k,a] of Object.entries(this.a)){
 let g=new T.BufferGeometry();for(let [name,d,n]of [['position',a.p,3],['color',a.c,3],['uv',a.u,2],['detail',a.s,2]])g.setAttribute(name,new T.Float32BufferAttribute(d,n));g.setIndex(a.i);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
 let o=mesh(parent,g,surfaces[k]);o.castShadow=k!='sign'&&k!='glass'&&k!='concrete'&&k!='decal'&&k!='river';o.receiveShadow=true;o.userData.shadow=o.castShadow;geo.push(g)
 }this.a={};return geo
 }}
function addModule(block,id,x,y,z,ang,scale=1){
 let parts=META.modules[id]
 if(!parts)return
 let box=new T.Box3();for(let [id] of parts)box.union(G[id].boundingBox)
 let center=box.getCenter(V())
 for(let [id,j]of parts){
 let g=G[id],a=mesh(block.fine,g,modulemats[j],x,y,z);a.rotation.y=ang
 a.scale.setScalar(scale);a.translateX(-center.x*scale);a.translateY(-center.y*scale);a.translateZ(-center.z*scale);a.receiveShadow=true
 }}
function facade(bl,b,f,r,w,floors,style,business,k,z,x,town,dep,flanks,atlas){
 const stone=pick(r,stoneColors),trim=style==3?0x555d60:pick(r,doorColors),base=4.45,height=3.22
 const n=max(2,round(w/(style==3?3.8:3.18))),bw=w/n,total=base+floors*height
 const edge=(atlas=='walls'?[.27,.23,.27,.095]:[.255,.182,.122,.056])[style],end=1-edge,top=style==3?.883:.82,bot=style==3?.18:.127
 const col=pick(r,[0xfff7ef,0xe6e5df,0xc1c4c7,0xf0ddd2,0xd1d9dc,0xd2c1b3])
 const rear=x+k*dep
 bl.footprints.push([min(x,rear),max(x,rear),z-w*.5,z+w*.5,total])
 // Complete the envelope on both corners, on the party wall returns and at the rear.
 for(let a of [-1,1]){
   let sideZ=z+a*w*.5,exposed=flanks[a>0?0:1]
   b.local((x+rear)*.5,sideZ-a*.002,a>0?0:PI)
   wallStrip(b,atlas,style,col,0,base,dep,floors,r)
   const count=ceil(dep/9.8)
   for(let t=0;t<count;t++){
     let cx=dep*((t+.5)/count-.5),idx=exposed=='corner'?(business+16+t)%48:-1
     if(idx!=-1)sideRetail(b,r,cx,dep/count,idx)
     else serviceFace(b,exposed=='residential'?2:exposed=='industrial'?1:pick(r,[0,0,1,3,6]),cx,0,dep/count,base,0,col)
   }
   if(exposed){
    b.box(stone,0,base,.051,dep,.183,.236)
    b.box(trim,0,total,.055,dep,.25,.282)
    b.rod(iron,(-dep*.5+.24)*k*a,.13,.112,.082,total-.24)
    if(exposed=='corner'){
     for(let t=-2;t<=2;t++)b.box(stone,t*dep*.196,2.23,.092,.263,4.414,.201)
     b.rod(iron,(dep*.5-.14)*k*a,.146,.09,.068,total-.1)
    }
   }
 }
 b.local(rear,z,k*PI/2)
 serviceFace(b,town.industry?1:pick(r,[0,3,6,2]),0,0,w,base,0,col)
 wallStrip(b,atlas,style,col,0,base,w,floors,r)
 b.flat(0x535151,0,total,dep*.5,w,dep)
 b.box(trim,0,total+.055,.05,w+.08,.262,.31)
 b.rod(iron,w*.35,.13,.085,.073,total)
 if(r()<.37)b.box(0x55575a,-w*.16,total+.94,-2.46,3.22,1.89,3.7,0,true)
 b.local(x,z,-k*PI/2);f.local(x,z,-k*PI/2)
 let tier=style==3&&floors>10
 if(floors>4)wallStrip(b,atlas,style,col,0,base+4*height,w,floors-4,r)
 for(let j=0;j<min(floors,4);j++){
 for(let i=0;i<n;i++){
 let cx=(i-(n-1)/2)*bw,cy=base+height*j
 let u=style%2*.5+floor(r()*3)/6,v=.5-floor(style/2)*.5+floor(r()*3)/6
 let X=a=>cx+(a-.5)*bw,Y=t=>cy+t*height
 function face(a,s,c,t,d,flag=0){
 b.face(atlas,col,X(.5*(a+c)),Y((s+t)*.5),d,(c-a)*bw,(t-s)*height,flag,r(),[u+.0005+a*.1657,v+.0005+s*.1657,u+.0005+c*.1657,v+.0005+t*.1657])}

 face(0,0,1,bot,0);face(0,top,1,1,0);face(0,bot,edge,top,0);face(end,bot,1,top,0)
 face(edge,bot,end,top,-.155,1)
 for(let a of [edge,end]){
 b.quad('plain',trim,[X(a),Y(bot),0],[X(a),Y(bot),-.159],[X(a),Y(top),-.159],[X(a),Y(top),0])}
 for(let a of [bot,top])b.flat(trim,cx,Y(a),-.08,bw*(1-edge*2),.162)
 if(j<4){
 f.box(stone,cx,Y(bot),.046,bw*(1.09-2*edge),.081,.188)
 f.face('plain',0x303235,cx,Y((top+bot)*.5),-.12,.035,(top-bot)*height)
 if(style!=3&&r()<.166){let xx=cx+.19;f.box(0xb9b8aa,xx,Y(bot)+.23,.154,.77,.411,.437)
 for(let v=0;v<6;v++)f.face('plain',0x555452,xx-.089,Y(bot)+.112+v*.045,.374,.456,.018)}
 }
 }}
 for(let j=0;j<=n;j++)if(style==3||style==1||j==0||j==n)b.box(style==3?trim:stone,bw*j-w*.5,base+height*floors/2,.08,.156,height*floors,.2)
 for(let a of [base,total]){
 b.box(trim,0,a,-.04,w+.14,.23,.54);b.box(stone,0,a+.171,-.03,w+.17,.097,.75);b.box(stone,0,a-.163,-.02,w+.09,.071,.48)}
 if(style==0||style==2){
 if(r()<.6){
 let xx=(r()-.5)*w*.45
 for(let j=0;j<min(floors,5);j++){
 let h=base+j*height+.27
 b.box(iron,xx,h,.617,3.42,.093,1.35)
 for(let yy of [.21,.98])b.box(iron,xx,h+yy,1.25,3.46,.047,.054)
 for(let i=-8;i<=8;i++)f.box(iron,xx+i*.206,h+.47,1.25,.029,.99,.03)
 for(let s of [-1,1]){b.box(iron,xx+1.692*s,h+.96,.64,.04,.047,1.19);b.box(iron,xx+s*.31-.91,h+1.6,1.299,.041,3.22,.041)}
 if(j<3)for(let j=0;j<11;j++)f.face('plain',iron,xx-.91,h+.28*j,1.31,.65,.025)
 }
 }else{
 for(let j=0;j<min(floors,4);j++){
 let h=base+height*j+.235;b.box(stone,.12,h,.44,w*.72,.134,.96)
 b.box(iron,.12,h+1,.953,w*.72,.063,.062);for(let a=-6;a<=6;a++)f.box(iron,.12+w*.059*a,h+.5,.95,.041,1,.041)
 }}
 }
 if(style==1||tier)for(let i=-2;i<=2;i++)b.box(trim,i*w*.17,total+.31,.03,.2,.75,.3)
 b.box(0x6b6b69,1,total+.66,-1.7,w*.33,1.38,2.4,0,true)
 if(r()<.32&&style!=3)prop(bl,55,x+k*(dep*.48),z-.65,1,r()*TAU,total+.025)
 if(style==3||style==1){
  for(let s of [-1,1])b.box(iron,s*(w/2-.17),total+.66,-dep/2,.202,1.44,dep)
  if(floors>7){
   tierTop(b,r,atlas,style,col,w*.72,dep*.69,total,0,-dep*.48,1+floor(r()*4))
   b.rod(iron,0,total,-dep*.55,.099,17,6,.026)
  }
 }
}
function storefront(b,f,r,w,j,side,z,x,res=false){
 b.local(x,z,-side*PI/2);f.local(x,z,-side*PI/2)
 let mat=pick(r,doorColors),tone=pick(r,stoneColors),id=j%8
 b.box(mat,0,.285,-.61,w,.57,1.28)
 b.box(mat,0,3.814,-.58,w,1.055,1.27)
 let u=(id%2)*.5,v=.75-floor(id/2)*.25
 let shopLit=r()>.12||j%8==4?1:.16
 for(let i=0;i<2;i++){
 let a=u+(i==0?0:.25);b.face('shops',0xffffff,(i-.5)*w*.5,1.96,-1.53,w*.5,2.995,1.+mod(j,5),shopLit,[a+.001,v+.003,a+.249,v+.247])
 }
 b.flat(0x7b6e61,3*w/10,.193,-.608,w*.23,1.75)
 b.flat(0x8e7861,0,3.331,-.604,w,1.96)
 b.flat(0x7a6c5c,0,.57,-.721,w,1.67)
 for(let s of [-1,1]){
 b.box(tone,s*(w*.5-.19),2.175,-.64,.419,4.24,1.72);b.box(mat,s*(w/2-.219),.465,.165,.522,.616,.312)
 b.box(tone,s*(w*.5-.193),3.988,.184,.561,.5,.348)
 }
 for(let i=1;i<5;i++){
 let q=(i-2.5)*w*.202;b.box(mat,q,1.851,-.03,.073,3.144,.135)
 f.box(0xbcaa83,q-.026,1.845,.034,.01,3.044,.012)
 }
 b.box(mat,0,2.842,.012,w,.088,.111)
 b.box(tone,0,.604,.04,w,.122,.199)
 let dx=w*.302
 b.box(mat,dx,1.483,.003,1.25,2.673,.112)
 b.face('shops',0xbbbaba,dx,1.58,.069,1.092,2.16,1,shopLit,[u+.25,v+.017,u+.369,v+.235])
 f.box(0xccbfa3,dx-.427,1.558,.128,.035,.561,.061)
 b.sign(j,0,3.84,.078,w-.65,.953,1.04)
 if(!res&&r()<.72){
 let c=pick(r,[0x61211c,0x15403a,0x46342c,0x8d3220,0x302d38,0x604336,0x232729]),stripe=r()<.36
 let n=stripe?23:1;for(let i=0;i<n;i++){let x0=(-.5+i/n)*(w-.5),x1=x0+(w-.5)/n,color=i%2?0xd6d2b4:c
 b.quad('plain',color,[x0,2.892,1.12],[x1,2.892,1.12],[x1,3.355,.06],[x0,3.355,.06]);b.face('plain',color,(x0+x1)/2,2.78,1.12,x1-x0,.23)}
 }else if(!res&&r()<.63){b.box(0xb97b40,-w*.29,3.28,.8,w*.28,.091,1.7,2.5);for(let i=0;i<6;i++)b.box(0xfbb150,-w*.423+i*.502,3.34,1.67,.11,.111,.11,5)}
 for(let i=0;i<4;i++)f.box(0xfdb170,-.33*w+i*.214*w,3.211,-.59,.158,.061,.253,shopLit*3.8)
 if(id==0||id==2||id==4||id==7){
 for(let a=0;a<3;a++){let q=w*(a*.207-.302)
 f.rod(0x60412f,q,.541,-.717,.047,.674);f.rod(0x996341,q,1.17,-.715,.41,.069,10)
 f.box(0xf3e1b7,q,1.203,-.71,.58,.031,.577,.21)
 f.rod(0xf1b565,q,2.55,-.625,.244,.239,8,.096,1.5)
 f.rod(0x4b443b,q,2.77,-.627,.018,.57,4)
 if(a==0&&r()<.5){f.rod(iron,q,.209,1.17,.062,.775);f.box(0x966747,q,1,1.17,.85,.081,.826)
 for(let s of [-1,1]){f.box(mat,q+s*.766,.628,1.16,.44,.076,.426);f.box(mat,q+s*.95,.79,1.16,.059,.42,.43);f.rod(iron,q+s*.761,.167,1.16,.052,.495)}}
 }}else{
 for(let i=0;i<3;i++){f.box(mat,-1.38,.89+i*.59,-.674,4.15,.075,.667)
 for(let j=0;j<10;j++){let c=pick(r,[0xad503b,0xeecc92,0xd8d5b1,0x51765a,0x7d4827]);f.box(c,-3.1+j*.393,1.08+i*.59,-.648,.303,.27+r()*.144,.37,.36)}}
 }
 if(id==5||id==4||r()<.127){
 let y=5.8,c=id==5?0xde4e2b:0x2c665b
 b.box(c,-w*.39,y,1.083,.315,4.776,1.676,1,true)
 for(let s of [-1,1]){
 b.local(x-side*1.092,z-side*w*.39,s>0?0:PI)
 b.sign(j,0,y,.176,1.62,.548,1.12)
 for(let i=0;i<6;i++)b.face('plain',0xffc169,(-.69+i*.27),y+2.183,s*.174,.093,.1,3)
 for(let yy of [y+1.5,y+1.75,y-1.72,y-1.48])b.face('plain',0xffce83,0,yy,s*.174,1.52,.041,2.6)
 }}
}
function hash(i){let n=Math.imul(i,0x5bd1e995)^0x23ae36f;n=Math.imul(n^(n>>>16),0x7feb352d);return ((n^n>>>13)>>>0)/4294967296}
function district(i){let f=mod(i+1,33),index=floor(f/3),a=[.91,.96,.75,.54,.32,.27,.43,.53,.61,.49,.79,.91]
 return {id:index,dense:lerp(a[index],a[index+1],f%3/3),park:index==4||index==5,water:index==7,old:index>=3&&index<=9,night:index==0||index==2,industry:index==8||index==9}}
const intersection=i=>FIRST+i*BLOCK
function signal(i,t=S.t){
 let duration=12+cfg.stops*10,period=duration+14,phase=mod(t+ (i===0?duration-4.5:hash(i+88888)*period),period)
 return {phase,period,main:phase<duration-3?2:phase<duration?1:0,wait:phase>=duration?period-phase:0,cross:phase-duration,crossGo:phase>duration+1&&phase<period-2.7}
}
function streetLight(b,bl,k,z,style){
 b.local(k*9.57,z,-k*PI*.5)
 b.rod(0x2e3235,0,.16,0,.174,.354,9,.11);b.rod(iron,0,.5,0,.098,5.91,8,.05)
 b.rod(0x474845,0,6.14,0,.089,.164);b.box(iron,0,6.267,.946,.091,.076,2.032)
 b.box(0x23292b,0,6.238,1.854,.419,.144,.941)
 let c=style?0xb2e5ff:0xffc279;b.box(c,0,6.15,1.831,.318,.059,.702,5.6)
 bl.lamps.push([k*7.73,6.097,z,c])
 if(z<-20){
 b.box(iron,0,4.28,.284,.033,1.72,.84)
 b.face('plain',pick(rng(round(z*8897)),[0x80352d,0x234953,0xb27335]),0,4.27,.347,.542,1.632,.18)
 }
}
function prop(bl,id,x,z,scale=1,yaw=0,y=.166) {
 let v=bl.props[id]??=[];v.push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(vy,yaw),V(scale,scale,scale)))
}
function lightPoles(bl,b,f){
 for(let k of [-1,1]){let z=-k*7.81
 b.local(k*9.48,z,k==1?0:PI)
 b.rod(iron,0,.162,0,.159,5.345,10,.095)
 b.rod(0x28292b,0,.162,0,.234,.71,9,.145)
 b.box(0x575b5b,-4.338,5.56,0,8.91,.121,.155,0,true)
 for(let x of [-7.33,-4.26]){
 b.box(0x242a28,x,4.723,.015,.687,1.797,.319,0,true)
 b.box(0xa36c27,x,4.703,.13,.571,1.646,.219)
 for(let j=0;j<3;j++){
 let y=5.201-j*.504
 b.box(0x191c1c,x,y,.22,.479,.488,.089)
 b.box(0x161819,x,y+.222,.383,.435,.055,.338)
 bl.bulbs.push([k*(9.48+x),y,z+k*.273,j,k,0])}}
 b.sign(48+mod(bl.i,8),-1.954,5.091,.158,2.931,.478)
 b.box(iron,-2.048,5.116,.035,3.008,.539,.14,0,true)
 b.box(0x282c2d,-.42,2.59,.167,.648,.785,.4,0,true)
 bl.bulbs.push([k*9.06,2.595,z+k*.375,0,k,1])
 b.box(0x394335,-.173,3.463,0,1.34,.272,.123)
 b.sign(56,-.173,3.463,.073,1.328,.25)
 b.local(k*9.487,-z,k==1?PI/2:-PI/2)
 b.rod(0x535655,0,.16,0,.081,4.7)
 b.box(0xaa7330,0,4.28,0,.494,1.43,.375,0,true)
 for(let j=0;j<3;j++)bl.bulbs.push([k*9.683,4.675-j*.401,-z,j,k,2])
 b.box(iron,.71,3.219,.06,2.445,.457,.093,0,true)
 b.sign(48+mod(bl.i+4,8),.71,3.219,.114,2.406,.423)
 b.local(k*9.487,-z,k==1?-PI/2:PI/2)
 b.sign(48+mod(bl.i+4,8),-.71,3.219,-.006,2.406,.423)
 }
}
function furniture(bl,b,f,k,z,r,d,j){
 let fx=k*(9.63+r()*.24)
 let c=pick(r,[0x524c43,0x32585b,0x513329,0x60584b,0x423434])
 let choice=floor(r()*9),seed=rng(44021+151*bl.i+17*k+143*j),angle=-k*PI/2
 if(choice==5)choice=6
 if(j==1)choice=4
 if(j==3&&bl.bus)choice=5
 if(j==6&&d.industry)choice=7
 b.local(fx,z,-k*PI/2);f.local(fx,z,-k*PI/2)
 if(choice==0||choice==4){prop(bl,choice==0&&d.industry?18:pick(seed,[1,33,1,33]),fx+.22*k,z,.92,angle+k*.133);for(let l=0;l<1+r()*(d.industry?4:2);l++)prop(bl,5,fx+(r()-.5)*.39,z-.653-l*.481,.69+.47*r(),r()*PI)}
 if(choice==1){
 prop(bl,12,k*10.06,z,1.07,angle);prop(bl,pick(seed,[14,15,19,25]),k*9.88,z-1.84,.89,angle)
 }else if(choice==5&&bl.i%2!=0){
 prop(bl,13,k*10.53,z,1.02,angle);b.sign(57,0,3.124,.164,2.84,.43,.65)
 }else if(choice==5){
 let back=choice==5?-1.88:-.58
 for(let i=0;i<5;i++){f.box(0x674337,0,.604,back+i*.092,2.136,.07,.082);f.box(0x70503e,0,.752+i*.08,back,2.132,.073,.063)}
 for(let s of [-1,1]){f.box(iron,s*.88,.383,back+.16,.064,.489,.333);f.box(iron,s*.88,.811,back-.04,.045,.581,.067)}
 if(choice==5){
 for(let s of [-1,1])b.box(iron,2.127*s,1.648,back,.084,3.034,.19)
 b.box(iron,0,3.131,back+.804,4.51,.142,2.011)
 b.box(0xe1efde,0,2.998,back+1.04,4.1,.1,.132,2.32)
 b.sign(57,0,3.071,back+1.829,3.804,.524,.32)
 b.box(c,1.775,1.579,back+.062,.813,2.121,.145)
 b.face('shops',0xffffff,1.775,1.58,back+.15,.751,2.042,1,1,[.306,.517,.362,.737])
 }}
 if(choice==2){prop(bl,6,fx,z,.87,k*.09);prop(bl,20,k*10.168,z,.886,angle)}
 if(choice==3){prop(bl,pick(seed,[2,26,22,19,23,31,25]),fx+.229*k,z,.96,angle);prop(bl,pick(seed,[0,32]),fx,z+1.6,.89,r()*6)}
 if(choice==6){
 prop(bl,pick(seed,[14,15,31,32,19,33]),k*9.973,z,1,angle)
 prop(bl,pick(seed,[16,17,30,17,22]),k*9.953,z+1.24,1.08,angle)
 }
 if(choice==6&&d.industry&&j==2){b.local(fx,z-1.42,angle)
 b.box(c,0,.679,-.04,.765,.98,.578);b.box(0x384451,0,1.15,-.032,.82,.271,.63)
 b.face('plain',0xe7dece,0,.918,.262,.564,.294);b.face('plain',0x282a2a,0,1.166,.298,.57,.075)
 }
 if(choice==7&&d.night){prop(bl,pick(seed,[35,23,25]),k*9.986,z,.96,angle)}
 else if(choice==7){for(let q=0;q<4;q++)prop(bl,q==2?11:3,fx,z+q*.56,.9+r()*.22,.26*r());prop(bl,4,fx,z-.76,.91,r()*4)}
 if(choice==8){prop(bl,pick(seed,[19,26,22,14,17]),k*9.98,z,.96,angle)}
 if(j==6&&choice==8){b.local(k*9.92,z+1.27,angle);b.rod(0x5c5d5a,0,.16,0,.041,2.502);b.box(0xe6dfc9,0,2.579,0,.61,.72,.04);b.sign(58,0,2.623,.031,.596,.269)
 b.rod(0x484849,1.31,.16,0,.061,1.067);b.box(iron,1.31,1.367,0,.3,.41,.261);b.face('plain',0x82b6b3,1.31,1.405,.136,.17,.09,1)}
 if(j===2&&d.night&&mod(bl.i+k,3)==0)prop(bl,24,k*10.45,z+3.24,.819,angle)
 if(j==1&&d.old)prop(bl,seed()>.5?21:35,k*10.06,z+2.14,.946,angle)
 if(j==4){prop(bl,d.old?21:17,k*9.967,z+1.421,1.08,angle);prop(bl,d.industry?34:16,k*12.977,z-.923,.83,angle)}
 if(j==5&&d.old)for(let i=0;i<3;i++)prop(bl,30,k*9.533,z+i*.912,.79,angle)
 for(let i=0;i<(d.industry?14:5);i++){let u=r()*4-2,v=r()*.68-.294
 if(r()<.18){f.rod(pick(r,[0x897356,0xacac98,0x9b3823]),u,.165,v,.045,.133,6,.054);f.rod(0xdddacc,u,.29,v,.058,.015)}
 else f.flat(pick(r,[0xb6a074,0xb39234,0xcfc0ab,0x8e877a,0x75552e]),u,.169+r()*.005,v,.028+r()*.145,.077+r()*.051)}
 if((r()<.34||d.park||d.water)&&choice!=5){
 let zt=z-3.78
 let tree=pick(seed,d.park?[38,39,37,41,36,40]:d.night?[36,38,39,36]:d.industry?[36,37,7,40]:[7,38,36,39])
 prop(bl,tree,k*10.357,zt,.691+r()*.298,r()*PI*2)
 if(d.dense>.61&&j%3==0)prop(bl,47,k*10.357,zt,.947,angle)
 f.flat(0x292720,-k*3.78,.18,-.64,1.64,1.303)
 for(let i=-4;i<=4;i++)f.flat(iron,-k*3.78+.171*i,.184,-.64,.035,1.33)
 }
}


// neighborhood
// All lots are in metres, relative to their intersection. Both sides share a second
// avenue, two outer cross streets and a final T junction at the edge of the district.
function wallStrip(b,atlas,style,col,x,y,w,floors,r,t=0){
 let nx=max(2,round(w/(style==3?3.68:3.24)))
 b.face(atlas,col,x,y+floors*1.61,t,w,floors*3.22,-2-style,r(),[0,0,nx/3,floors/3])
}
function serviceFace(b,j,x,y,w,h,t=0,col=0xffffff){
 const u=(j%2)*.5,v=.75-floor(j*.5)*.25
 b.face('service',col,x,y+h*.5,t,w,h,0,j*.131,[u+.003,v+.004,u+.497,v+.246])
}
function sideRetail(b,r,x,w,id){
 const j=id%8,u=j%2*.5,v=.75-floor(j*.5)*.25,c=pick(r,doorColors)
 b.face('shops',0xece7df,x,1.915,-.113,w,3.162,1+id%5,r()>.14?.94:.23,[u+.003,v+.004,u+.497,v+.246])
 b.box(c,x,.207,-.041,w,.414,.26)
 b.box(c,x,3.884,-.047,w,1.147,.333)
 b.sign(id,x,3.894,.127,w-.244,.81,.47)
 for(let i of [-2,-1,0,1,2])b.box(c,x+i*w*.248,1.8,-.031,.114,3.1,.196)
 b.face('glass',0x536679,x,1.856,.022,w-.13,2.86)
 b.box(c,x,3.328,.207,w,.106,.761)
}
function tierTop(b,r,atlas,style,col,w,l,y,x,z,n){
 for(let s of [-1,1]){
  wallStrip(b,atlas,style,col,x,y,w,n,r,z+s*l/2)
  let a=x+s*w/2
  b.quad(atlas,col,[a,y,z-l/2],[a,y,z+l/2],[a,y+n*3.22,z+l/2],[a,y+n*3.22,z-l/2],-2-style,r(),[0,0,round(l/3)/3,n/3])
 }
 b.flat(0x5a5a61,x,y+n*3.22,z,w,l)
 b.box(0x686569,x,y+n*3.22+.186,z,w+.43,.41,l+.26,0,true)
}
function bar(b,c,from,to,r=.028){
 const [x,y,z]=from,[X,Y,Z]=to,a=[x,y+r,z],d=[X,Y+r,Z],s=[x+r,y,z],e=[X+r,Y,Z]
 b.quad('plain',c,[x,y-r,z],[X,Y-r,Z],d,a)
 b.quad('plain',c,[x-r,y,z],[X-r,Y,Z],e,s)
 b.quad('plain',c,[x,y,z-r],[X,Y,Z-r],[X,Y,Z+r],[x,y,z+r])
}
function escape(b,f,x,base,n,res){
 // Counter-running stairs, a grate, side returns, stringers, and both handrails.
 const c=res?0x454843:0x483c37,t=res?0x6b6765:0x302f31
 for(let j=0;j<n;j++){
  let y=base+3.22*j,s=j%2?-1:1,l=x-s*1.49
  b.box(c,x,y,.567,4.18,.109,1.22)
  for(let a of [-1,1]){
   b.box(t,x+2.063*a,y+.53,.623,.055,1.09,1.24)
   bar(b,t,[x+a*1.876,y-.83,.07],[x+a*1.876,y,1.088],.04)
  }
  for(let h of [.16,.95])b.box(c,x,y+h,1.187,4.19,.05,.04)
  for(let i=-9;i<=9;i++)f.face('plain',t,x+i*.218,y+.506,1.21,.033,.947)
  if(j==n-1||res)continue
  for(let d of [.46,1.09]){
   bar(b,c,[l,y,d],[x+s*1.49,y+3.22,d],.079)
   bar(b,c,[l,y+.94,d],[x+s*1.49,y+4.16,d],.033)
  }
  for(let i=1;i<14;i++){
   let px=l+s*2.98*i/14,h=y+3.22*i/14
   f.flat(t,px,h,.76,.26,.68)
   if(i%2)f.face('plain',c,px,h+.474,1.092,.034,.947)
  }
 }
}
function scaffold(b,f,w){
 const c=0x62716e
 let n=ceil(w/2.56)
 for(let a of [.35,2.123]){
  for(let i=0;i<=n;i++){
   let x=(w-.19)*(i/n-.5)
   b.rod(c,x,.16,a,.04,8.78,6)
   if(i<n)for(let y of [3.45,5.88]){
    bar(b,c,[x,y,a],[x+(w-.19)/n,y+2.42,a],.027)
    bar(b,c,[x,y+2.42,a],[x+(w-.19)/n,y,a],.027)
   }
  }
 }
 for(let y of [3.41,5.85,8.32]){
  b.box(0x826c54,0,y,1.15,w,.14,2.29)
  b.box(c,0,y+.83,2.106,w,.055,.045)
 }
 b.box(0x194a47,0,3.685,2.184,w,.582,.143)
 b.sign(58,-w*.37,3.68,2.267,2.55,.396)
 for(let i=-1;i<=1;i++)f.box(0xffe0af,i*w*.26,3.219,1.26,1.33,.071,.158,2.72)
}
function vestibule(bl,b,f,r,w,k,z,x,j){
 let stone=j==4?0x765246:j==6?0x73483b:j==5?0x31302e:0xc0b49e,mat=j==5?0xb6935d:iron
 b.local(x,z,-k*PI/2);f.local(x,z,-k*PI/2)
 let stoop=j==4?.55:.135
 b.box(stone,0,stoop*.5,-.293,w,stoop,.65)
 serviceFace(b,j,0,stoop,w,4.46-stoop,-.205)
 for(let a of [-1,1]){
  let end=a*(w/2-.18)
  b.box(stone,end,2.22,-.016,.388,4.45,.603)
  b.box(stone,end,.416,.08,.494,.523,.537)
  b.box(stone,end,4.04,.088,.537,.297,.576)
  b.box(stone,a*w*.153,2.077,-.101,.158,3.76,.341)
  b.rod(mat,a*w*.157,.29,.093,.076,3.463)
  let h=j==4?2.863:2.452
  f.box(iron,a*w*.21,h,.026,.21,.584,.237)
  f.box(0xffd299,a*w*.21,h,.132,.153,.404,.114,2.6)
  if(j==4){
   for(let i=0;i<=5;i++)f.rod(iron,a*1.154,.498-i*.066,.197+i*.261,.028,.874)
   bar(f,iron,[a*1.154,1.426,.042],[a*1.154,1.043,1.58],.046)
   f.box(stone,a*w*.332,1.255,-.052,w*.209,.106,.459)
  }else {prop(bl,j===6?30:16,x-k*.838,z+a*w*.34,.796,-k*PI*.5)}
 }
 if(j==5||j==7){
  b.box(mat,0,3.666,1.092,w*.79,.291,2.589,0,true)
  b.box(0xe0cbaa,0,3.509,1.177,w*.75,.046,2.292,.52)
  for(let i=-3;i<=3;i++)f.box(0xffffcb,i*w*.102,3.465,2.042,.142,.07,.122,3.1)
  for(let a of [-1,1])b.rod(mat,w*.363*a,.16,2.235,.078,3.381)
  b.face('glass',0x859699,0,1.813,-.18,w*.286,3.15)
 }
 for(let step=0;step<3;step++)b.box(stone,0,.18+step*(stoop-.15)/4,.25+(2-step)*.326,2.47,.066+step*(stoop-.15)/2,.551)
 b.box(stone,0,4.314,.018,w,.271,.61)
 if(j==4||j==6)addModule(bl,j==4?'door_centered_small_01':'door_window_small_02',x-k*.01,1.479+stoop,z,-k*PI/2,.842)
}
function shopDetails(bl,b,f,r,k,x,z,w,id){
 const cafe=[0,2,4,7].includes(id%8),angle=-k*PI/2
 b.local(x,z,angle);f.local(x,z,angle)
 f.face('glass',0x586471,-w*.107,1.74,.013,w*.74,2.156)
 f.face('glass',0x678182,w*.304,1.556,.084,1.023,2.011)
 if(cafe&&w>8){
  // Brass-framed printed menu on a street easel.
  let px=-w*.25
  for(let s of [-1,1])bar(f,0x846347,[px+s*.281,.179,1.63],[px+s*.263,1.265,1.376],.036)
  f.box(0x8d6745,px,.786,1.52,.68,.929,.07)
  f.face('plain',0x151c20,px,.79,1.561,.612,.859)
  f.sign(id,px,1.067,1.562,.58,.13)
  for(let i=0;i<9;i++)f.face('plain',0xe2dabe,px-.02,.452+i*.057,1.564,.19+.27*r(),.014)
  if(w>10.3&&r()<.74){
   let seatZ=z+k*(.042*w)
   prop(bl,16,x-.726*k,seatZ-1.27*k,.86,angle)
   for(let s of [-1,1])bl.people.push({x:x-k*1.586,z:seatZ+s*.652,seed:r(),mode:3,dir:s>0?PI:0,k})
  }
 }else if(r()<.42){
  prop(bl,id%8==1?52:6,x-k*.683,z-k*w*.287,.86,angle)
  prop(bl,3,x-k*.671,z-k*w*.207,.78,angle)
 }
 bl.windows.push([x,z,w,pick(r,cafe?[0xff9459,0xffc167,0xff6445]:[0x67cbff,0xffeed0,0x86f1e1,0xff9771])])
}
function alley(bl,b,f,k,slot,r){
 const {z,w,kind,through}=slot,industrial=kind=='industrial',res=kind=='residential'
 const door=industrial?1:res?2:pick(r,[0,3]),L=through?60:38
 // Drain down the middle and a curb cut across the sidewalk.
 b.local(0,0);f.local(0,0)
 b.flat(0x7c7973,k*(L+9.3)/2,.162,z,L-9.3,w,0,'concrete',2.2)
 for(let s of [-1,1]){
  let p=z+s*(w/2-.21)
  b.flat(0x403f3a,k*(L+13.31)/2,.167,p,L-13.31,.257)
  f.flat(0x5f6057,k*10.94,.167,z+s*w*.5,3.77,.042)
 }
 for(let q of [15.86,26.21,34.5])prop(bl,57,q*k,z,.97,PI/2,.117)
 for(let s of [-1,1]){
  // Work in the plane of the exposed party wall. In this frame +Z faces the alley.
  let orient=s>0?PI:0,sz=z+s*(w/2-.056),cx=21.98*k
  b.local(cx,sz,orient);f.local(cx,sz,orient)
  let col=pick(r,[0x796f61,0x555858,0x7e4f32])
  for(let u of [-5.72,4.044,4.28]){
   let thick=u==4.28?.036:.092
   b.rod(col,u,.141,.133,thick,9.33,7)
   for(let y of [.83,3.72,7.74])f.rod(iron,u,y,.133,thick+.021,.12)
  }
  for(let l=0;l<2;l++)b.box(col,0,3.76+l*.146,.097,14.14,.061,.103)
  let offset=2.436*signSide(s*k)
  b.box(0x77756b,offset,3.137,.249,1.468,.886,.552)
  for(let j=-3;j<=3;j++)f.box(0x282729,offset,3.121+j*.095,.549,1.21,.04,.045)
  for(let j of [-1,1]){
    b.box(0x373636,j*5.12,2.86,.125,.491,.176,.34)
    b.box(0xffcf8b,j*5.12,2.772,.238,.371,.093,.173,3.732)
  }
  if(s==1||res)escape(b,f,-.54,4.711,slot.levels,res)
  if(s==-1&&industrial){
   b.box(0x716963,.14,.42,.453,5.46,.73,1.021)
   for(let i=0;i<4;i++)b.box(0x535452,2.95+i*.286,.449-i*.071,.443,.311,.616-i*.152,.96)
   bar(f,iron,[2.821,1.734,.882],[4.174,1.085,.882],.044)
   for(let i=0;i<4;i++)f.rod(iron,2.918+i*.324,.71-i*.163,.89,.028,1)
  }
 }
 const sign=k>0?1:-1,ang=-k*PI/2
 b.local(0,0);f.local(0,0)
 for(let wire=0;wire<3;wire++){
   let y=5.681+wire*.285,px=(15.66+wire*4.771)*k
   for(let i=0;i<9;i++){
    let pt=j=>[px+j*.091,y-.425*sin(j*PI/9),z+(j/9-.5)*w]
    bar(f,0x202020,pt(i),pt(i+1),.014)
   }
 }
 let edge=w*.5-.793
 prop(bl,res?33:18,17.671*k,z-edge,res?.98:.93,.093)
 for(let i=0;i<4;i++)prop(bl,5,(15.36+i*.418)*k,z-edge+.103+r()*.332,.651+r()*.43,TAU*r())
 prop(bl,58,15.915*k,z+edge,.94,PI)
 if(!res){
  for(let i=0;i<(industrial?4:2);i++)prop(bl,51,20.37*k,z+edge,.966,ang,.166+i*.179)
  prop(bl,52,21.731*k,z+edge,.88,ang)
  if(industrial)prop(bl,50,31.4*k,z+edge-.33,1.012,ang+.18)
  else prop(bl,11,24.321*k,z-edge,.82,ang)
 }else{
  prop(bl,6,k*24,z+edge,.97,PI/2)
  for(let j=0;j<=7;j++)b.rod(iron,k*(29+j*1.34),.153,z+edge,.055,2.094)
  for(let j=0;j<3;j++)b.box(0x646054,33.64*k,.64+j*.66,z+edge,9.38,.049,.043,0,true)
 }
 if(!through){
  // The service yard closes against its own back building, leaving a route behind.
  b.local(37*k,z,ang);f.local(37*k,z,ang)
  serviceFace(b,door,0,0,w+3,4.45)
  wallStrip(b,'loft',industrial?2:0,0xc4c0b1,0,4.45,w+3,4,r)
  b.box(iron,0,4.246,.389,w+3,.139,1.043)
  b.box(0xffc082,0,3.954,.267,1.28,.082,.246,2.758)
  for(let a of [-1,1])b.rod(0xd6a13f,w*.384*a,.16,1.46,.094,1.08)
  if(res||r()<.46)prop(bl,res?44:8,k*30.23,z-(w*.5-1.377),.952,ang+.08)
 }else{
  prop(bl,34,k*38.51,z-w*.44,.91,ang)
  prop(bl,21,k*56.641,z+w*.47,1.044,ang)
  bl.people.push({x:k*57.82,z,seed:r(),k,mode:0})
 }
}
function signSide(a){return a<0?-1:1}
function smallLot(bl,b,r,x,z,w,dep,floors,style,atlas,c,shop=false,detail=0){
 const base=4.45,h=base+floors*3.22
 if(abs(x)<61)bl.footprints.push([x-w/2,x+w/2,z-dep/2,z+dep/2,h])
 let idx=pick(r,[0,1,3,6]),top=pick(r,[0x686563,0x49484c,0x828489])
 function face(cx,cz,ay,span,active){
  b.local(cx,cz,ay)
  wallStrip(b,atlas,style,c,0,base,span,floors,r)
  if(active&&detail==2&&shop){
   let n=ceil(span/14)
   for(let j=0;j<n;j++)sideRetail(b,r,span*((j+.5)/n-.5),span/n,floor(r()*48))
  }else{
   let n=detail<1?1:ceil(span/12)
   for(let j=0;j<n;j++)serviceFace(b,active&&shop?pick(r,[4,5,6,7]):idx,span*((j+.5)/n-.5),0,span/n,base,0,c)
  }
  if(detail&&active){
   b.box(top,0,4.44,.071,span,.162,.33)
   b.box(top,0,h,.053,span+.099,.347,.449)
   if(detail>1){
    for(let s of [-1,1])b.box(top,(span/2-.095)*s,h/2,.074,.194,h,.183)
    if(r()<.59)b.rod(iron,span*.321,.117,.104,.079,h-.07)
    if(style==3||style==1)for(let i=-2;i<=2;i++)b.box(top,span*i*.164,(h+4.4)/2,.111,.141,h-4.4,.144)
   }
  }
 }
 face(x,z+dep*.5,0,w,z>-53)
 face(x,z-dep*.5,PI,w,z<=-53)
 face(x-w*.5,z,-PI/2,dep,x>0)
 face(x+w*.5,z,PI/2,dep,x<0)
 b.local(x,z);b.flat(top,0,h,0,w,dep)
 if(detail||floors>10){
  b.box(top,0,h+.83,0,w*.409,1.66,dep*.47,0,true)
  if(r()>.71)b.rod(iron,0,h+1.61,0,.089,6+r()*5,6,.042)
 }
 if(floors>14&&r()>.39)tierTop(b,r,atlas,style,c,w*.68,dep*.68,h,.2,.4,1+floor(r()*4))
}
function crane(b,x,z,h,k){
 b.local(x,z,k*.64)
 let c=0xbd7b34
 for(let a of [-1,1]){
  b.box(c,a*.61,h*.5,0,.24,h,1.27,0,true)
  bar(b,c,[0,h,.05],[a*10,h-6,.05],.057)
 }
 for(let j=0;j<h;j+=3)bar(b,c,[(j%2?1:-1)*.53,j,0],[(j%2?-1:1)*.53,j+3,0],.063)
 b.box(c,8,h-6.4,.04,39,.72,1.14,0,true)
 b.box(0x62605d,-9.51,h-7.23,.03,4.58,1.64,1.7)
 b.box(0xfad688,1.42,h-7.55,.03,2.1,2.57,2.47)
 b.rod(iron,19,h-29,0,.059,22)
 bar(b,c,[0,h,.03],[26.81,h-6.22,.03],.064)
}
function towerStyle(r,d,near=false){
 if(d.industry&&near)return 2
 return r()<.67*d.dense?3:r()<.36?1:r()<.45?2:0
}
const shells=[0xe3daca,0xe9dedb,0xcacecc,0xd2d6d6,0xf3dfca,0xc2b4aa,0xb2b8ba]
function surroundings(bl,b,f,k,r,slots,park){
 const {i,d}=bl
 let outer=new Batch()
 // Second frontage on either side of a service court, with the through routes cut out.
 let start=11.45
 for(let gap of [...slots.filter(p=>p.through),{z:-94.55,w:0}]){
  let end=-gap.z-gap.w*.5,dist=end-start,n=max(1,round(dist/(d.industry?22:15)))
  for(let m=0;m<n;m++){
   let lot=dist/n,atZ=-start-lot*(.5+m),dep=14.56+r()*3.03
   let fl=d.industry?1+floor(r()*3):2+floor(d.dense*(4+r()*9))
   let corner=m==0&&start<12||m==n-1&&end>94
   smallLot(bl,b,r,k*(57.21-dep/2),atZ,dep,lot-.009,fl,towerStyle(r,d,true),r()<.69?'loft':'walls',pick(r,shells),corner&&!d.industry,corner?2:1)
   if(!corner&&r()<.4&&dist>25)prop(bl,55,k*48,atZ,.94,0,4.45+fl*3.22)
  }
  start=end+gap.w
 }
 b.local(0,0);f.local(0,0)
 if(!park){
  for(let j=0;j<7;j++){
   let z=-16.6-11.974*j
   if(slots.some(p=>abs(p.z-z)<p.w*.5+3))continue
   b.flat(0xaeaa93,35*k,.019,z,7.28,.111, -8)
   if(r()<.56)bl.parked.push({id:r()<.16?6:floor(r()*6),x:k*35.3,z:z+1.7,k,seed:r(),angle:-k*PI/2})
  }
 }
 // Each additional street has a continuous curb, separate sidewalks and opposing lots.
 for(let [j,[west,east]] of [[75.45,122.55],[141.45,200.55],[219.45,238.55]].entries()){
  let span=east-west,mid=(west+east)/2
  outer.local(0,0)
  outer.flat(0x898889,k*mid,.155,-53,span+6.44,90.23,0,'concrete',2.16)
  for(let side of [0,1]){
   let zEdge=side?-94.55:-11.45
   let n=j==2?1:3+floor(r()*2),a=west
   for(let p=0;p<n;p++){
    let w=p==n-1?east-a:(east-a)/(n-p)*(.79+.42*r()),dep=14.58+r()*11.32
    let fl=d.industry?2+floor(r()*4):max(2,2+floor((.38+r())*d.dense*12))
    let z=zEdge+(side?1:-1)*(dep/2+r()*.78)
    smallLot(bl,outer,r,k*(a+w/2),z,w-.022,dep,fl,towerStyle(r,d,true),r()>.54?'loft':'walls',pick(r,shells),!d.industry,Number(j<2))
    a+=w
   }
  }
  // Taller cores, setbacks, roof beacons, mast and mechanical volumes.
  let count=j==2?1:2
  for(let m=0;m<count;m++){
   let w=span/count-1.13,dep=23.05+r()*5.4,px=k*(west+(m+.5)*span/count)
   let floors=d.industry&&j==0?4:5+floor((d.dense*.69+.29)*(.63+r()*1.68)*16)
   let z=-53+(r()-.5)*5
   smallLot(bl,outer,r,px,z,w,dep,floors,r()<.65?3:1,pick(r,['loft','walls']),pick(r,shells),false,0)
   if(d.industry&&j==0){
    outer.local(px,z);outer.rod(0x8b5243,1,1,1,1.69,41,9,.91)
    for(let t=0;t<3;t++)outer.rod(0xe9d4b1,1,32+3*t,1,1.18,.964,9,1.11)
   }else if(floors>19&&r()<.37)crane(outer,px,z,23+floors*3.22,k)
  }
 }
 // A parallel avenue turns the cross street into a real T, backed by the next city block.
 // Lots on its far side span the entire interval including the mouth of the cross street.
 let endX=254+floor(r()*3)
 for(let j=0;j<5;j++){
  let w=BLOCK/5,z=-w*j,dep=20+r()*9,style=towerStyle(r,d)
  smallLot(bl,outer,r,k*(endX+dep/2+r()*2.32),z,dep,w+.012,6+floor((.28+d.dense*.79)*r()*30),style,pick(r,['loft','walls']),pick(r,shells),false,0)
 }
 // An offset skyline layer behind the cross-street terminus.
 for(let j=0;j<3;j++){
  let z=-j*35-11,fl=10+round((.54+d.dense)*(8+r()*21))
  smallLot(bl,outer,r,k*(303+r()*18),z,28.413,26+r()*7,fl,r()<.62?3:1,'loft',pick(r,shells))
 }
 let back=group(bl.root)
 bl.geo.push(...outer.finish(back));back.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
 bl.outskirts.push([k,back])
}
function crossStreet(bl,b,f,k,r){
 const {i,d}=bl
 b.local(0,0);f.local(0,0)
 // Stop bars, pedestrian markings and a second set of street signals on the far avenue.
 for(let a of [-1,1]){
  for(let j=0;j<12;j++){
   if(a<0)b.flat(0xbdbbae,k*10.574,.021,(j-5.5)*1.296,2.316,.67,-8)
   if(a<0)for(let X of [58.61,73.391,124.5])b.flat(0xbebbaa,k*X,.017,(j-5.5)*1.229,1.813,.551,-8)
   if(j<10)b.flat(0xaca99f,k*(60.76+j*1.182),.021,a*8.94,.534,2.03,-8)
  }
  b.flat(0xd5d3c4,k*12.21,.015,a*k*3.79,.245,7.39,-8)
  for(let [start,end]of [[13.1,56.96],[75.04,123.82],[140.5,202.4],[218,240.44]]){
   let span=end-start,cx=k*(end+start)/2
   b.flat(0xb3b3a8,cx,.016,a*5.323,span,.109,-8)
   b.flat(0xe8bc55,cx,.018,a*.117,span,.093,-8)
   for(let j=start;j<end-2;j+=8.25)b.flat(0xaaa99d,k*(j+1.66),.016,a*3.78,3.281,.098,-8)
  }
  // Sidewalk returns along the immediate block, main corner to the second avenue.
  let z=a<0?-9.676:-BLOCK+9.676
  b.flat(0xdfdcd0,36.713*k,.159,z,46.503,3.684,0,'concrete',1.85)
  b.box(0xa8a59e,k*34.62,.073,z+a*1.79,50.61,.157,.198,0,true)
  for(let s=0;s<22;s++)f.flat(0x494849,(14+s*2.115)*k,.162,z,.016,3.58)
  for(let m=0;m<3;m++){
   let x=k*(17.87+m*15.81+r()*2.2)
   let zt=z+a*1.109
   if(d.old&&m%2==0)prop(bl,21,x,zt,1.05,a<0?0:PI)
   else {
    b.rod(iron,x,.14,zt,.086,5.77,7,.047)
    b.box(iron,x,5.926,zt+a*.646,.11,.075,1.41)
    b.box(0x575759,x,5.877,zt+a*1.206,.47,.117,.836,0,true)
    b.box(0xffd6a8,x,5.794,zt+a*1.206,.409,.062,.706,3.11)
    bl.lamps.push([x,5.724,zt+a*1.206,0xffc891])
   }
   if(m<2){
    let treeX=x+4.63*k
    if(d.night&&m===1)prop(bl,23,treeX,zt,.927,0)
    else if(!d.industry)prop(bl,pick(r,[36,37,39,40]),treeX,zt,.671+r()*.232,r()*TAU)
    else prop(bl,m==0?58:18,treeX,zt,.9,0)
   }
  }
  for(let j=0;j<6;j++){
   let p=r()
   bl.crossWalk.push({x:k*(16.86+j*6.966),z:z-a*(.057+.71*r()),seed:p,mode:j==4&&p>.62?2:0,k,dir:p<.5?PI/2:-PI/2})
  }
  for(let m=0;m<6;m++)if(r()<.846){
   let px=(17.642+6.988*m+r()*.352)*k
   bl.parked.push({x:px,z:a*6.611,k,id:r()<.24?6:floor(r()*6),angle:-a*PI*.5,seed:r()})
  }
  for(let q of [66,132,210]){
   let x=k*(q+7.07*a),pz=-k*7.931*a
   b.local(x,pz,-k*PI*.5)
   b.rod(iron,0,.151,0,.103,5.847,7,.064)
   b.box(iron,4.155*a,5.953,.037,8.541,.113,.136,0,true)
   b.box(0x785330,6.231*a,5.121,.102,.592,1.619,.364,0,true)
   b.face('plain',0x141616,6.231*a,5.108,.306,.536,1.531)
   b.sign(48+mod(i+q,8),2.107*a,5.482,.136,2.687,.45)
   for(let j=0;j<3;j++)bl.sideBulbs.push([x-k*.338,5.584-.481*j,pz+6.231*a*k,j,k,q])
   b.local(0,0)
   b.flat(0xcfa451,k*(q+.1*a),.014,-53,.096,84,-8)
  }
 }
 b.flat(0xd9d8cd,58.51*k,.149,-53,3.001,90.24,0,'concrete',2)
 b.box(0x9f9e9b,59.908*k,.072,-53,.211,.156,90.066,0,true)
 for(let j=0;j<5;j++){
  let z=-14-j*18.51
  b.rod(iron,59.04*k,.147,z,.107,6.103,7,.055)
  b.box(0xffce92,59.43*k,6.204,z,.96,.11,.41,3, true)
  if(j>0&&j<4)bl.parked.push({x:61.38*k,z,k,id:floor(r()*6),seed:r()})
 }
}
function promenade(bl,b,f,k,r){
 const water=bl.d.water
 b.local(0,0);f.local(0,0)
 b.flat(0xb9b09c,14.96*k,.157,-53,5.65,82.98,0,'concrete',2)
 b.flat(water?0x2b5369:0x3c552e,k*28.77,.114,-53,22.36,83.24,0,water?'river':'plain')
 for(let a of [-1,1]){
  b.box(0x7a7367,28.773*k,.144,-53+a*41.527,22.63,.614,.42,0,true)
  b.box(0x8e8779,28.773*k,.516,-53+a*41.527,22.84,.182,.58,0,true)
 }
 if(water){
  for(let x of [17.85,39.596])b.box(0x625a54,x*k,.18,-53,.57,.319,82.95,0,true)
  // Bridges and moorings along the narrow canal.
  for(let i=0;i<2;i++){
   let z=-14.5-i*77
   b.box(0x484d4e,28.72*k,.774,z,22.52,.358,2.871,0,true)
   for(let s of [-1,1]){
    b.box(iron,28.72*k,1.944,z+s*1.384,22.53,.072,.068,0,true)
    for(let x=18;x<40;x+=.87)f.rod(iron,x*k,.929,z+s*1.39,.033,1.042,5)
    b.rod(iron,k*(28.72+s*6.6),0,z,.444,.684)
   }
  }
 }else{
  for(let q=0;q<3;q++){
   let px=(21+q*7.36)*k
   for(let t=0;t<8;t++){
    let z=-16.79-10.24*t-r()*2.81;if(q<2&&abs(z+53)>19&&abs(z+53)<34)continue
    prop(bl,pick(r,[7,36,37,38,39,40,41]),px+r()*3.41,z,.78+r()*.436,r()*TAU,.12)
   }
  }
  b.flat(0xbaa891,29*k,.134,-53,2.098,82.8,0,'concrete',2.3)
  for(let z of [-29,-66])b.flat(0xc7b699,28.4*k,.136,z,23,2.55,0,'concrete',2.3)
 }
 // Paired garden pavilions or canal-side boathouses make a visual turn at either end.
 for(let end of [-1,1]){
  let z=-53+end*27.48
  let span=water?10.86:11.751,front=water?14.47:15.79
  b.local(k*(front+.5*span),z)
  b.box(0x776959,0,.211,0,span+.62,.263,9.76,0,true)
  for(let a of [-1,1]){
   b.local(k*(front+.5*span),z+4.412*a,a<0?PI:0)
   serviceFace(b,water?2:6,0,.329,span,3.755)
   b.local(k*(front+(a>0?span:0)),z,a*k*PI/2)
   if(a<0)sideRetail(b,r,0,8.826,water?16:0)
   else serviceFace(b,6,0,.321,8.826,3.864)
  }
  b.local(k*(front+.5*span),z)
  b.box(0x535551,0,4.214,0,span+.4,.488,9.51,0,true)
  b.box(0x354744,0,4.718,0,span-.19,.498,8.823,0,true)
  b.box(0x3a4a49,0,5.132,0,span-1.37,.33,7.124,0,true)
  b.box(0x72716a,0,5.642,0,2.04,.873,1.28,0,true)
  bl.footprints.push([front,front+span,z-4.412,z+4.412,5.276])
 }
 b.local(0,0)
 for(let t=0;t<12;t++){
  let z=-12.15-6.791*t
  if(abs(z+53)>22&&abs(z+53)<33)continue
  if(t%3==0)prop(bl,t==3?35:21,k*15.42,z,.991,-PI*.5)
  if(t%3==1)prop(bl,12,k*15.441,z,.98,PI*.5)
  b.rod(iron,k*17.42,.16,z,.084,1.219)
  b.box(iron,k*17.42,1.338,z-3.409,.083,.082,6.853)
  for(let j=0;j<8;j++)f.rod(iron,k*17.42,.18,z-.856*j,.023,1.161,5)
  if(water&&t%2==0)b.rod(0x654531,18.34*k,-.01,z,.21,.718,9,.167)
 }
}
function planLots(i,k,d,r){
 let n=d.industry?5:d.dense>.76?6+floor(r()*2):7+floor(r()*2)
 let gaps=d.industry||mod(i+2*k,4)===0?[2,n-2]:[2+floor(r()*(n-3))]
 let lots=[],slots=[],facadeSpace=83.1
 for(let g of gaps){
  let res=d.park||d.old&&!d.industry&&r()<.62
  let through=gaps.length>1?g==2:r()<.48
  let kind=d.industry?'industrial':res?'residential':'commercial'
  let w=(d.industry?6.28:res?4.54:4.037)+1.77*r()
  slots.push({after:g,through,kind,w,levels:3});facadeSpace-=w
 }
 let left=facadeSpace,z=-11.45
 for(let j=0;j<n;j++){
   let a=slots.find(s=>s.after==j),end=slots.find(s=>s.after==j+1)
   if(a){a.z=z-a.w/2;z-=a.w}
   let w=j==n-1?left:left/(n-j)*(.834+r()*.328)
   let flanks=[!j?'corner':a?.kind,j==n-1?'corner':end?.kind]
   let near=flanks.some(Boolean),setback=near?.18:r()>.74?1.14:r()*.49
   let x=k*(13.596+setback)
   let dep=(near?15.55:13)+3.262*r(),floors=max(2,floor(2+pow(d.dense,1.65)*(4+14*r())))
   let style=towerStyle(r,d,true)
   let atlas=d.industry||r()<.59?'loft':'walls'
   if(a||end)floors=max(floors,3)
   if(d.industry)floors=2+floor(r()*3)
   if(a)a.levels=min(floors,lots.at(-1).floors,4)
   let business=mod(i*13+j*5+k*3+floor(r()*6)*8,48)
   if(d.night&&j==1&&k<0&&i%3==0)business=21
   let home=r()<(d.park?.79:d.industry?.77:d.old?.38:d.night?.135:.25)
   lots.push({x,z:z-w/2,w,flanks,dep,style,floors,atlas,business,home})
   left-=w;z-=w
 }
 return {lots,slots}
}
function* construct(i,prepare=false){
 const d=district(i),b=new Batch,f=new Batch,root=new T.Group,fine=group(root),propRoot=group(root)
 const bl={i,d,root,fine,propRoot,lamps:[],bulbs:[],props:[],parked:[],people:[],geo:[],inst:[],bus:i%3==0,glows:[],carves:[],alleys:[],footprints:[],windows:[],sideBulbs:[],crossWalk:[],outskirts:[]}
 for(let k of [-1,1]){
  let r=rng((i*8794487+76367+k*89161)>>>0)
  let park=k==1&&(d.park||d.water||mod(i,24)==13)
  let {lots,slots}=planLots(i,k,d,r)
  if(park){slots=[];lots=[]}
  b.local(0,0);f.local(0,0)
  for(let x=0;x<15;x++)b.flat(0xcac8bb,-8.377+x*1.198,.022,k*8.978,.594,2.412,-8)
  b.flat(0xd8d5c8,k*4.54,.021,11.128*k,8.793,.322,-8)
  b.flat(0xdbae41,k*.092,.017,-53,.099,BLOCK-22,-8)
  b.flat(0xb2b0a7,k*6.515,.016,-53,.112,BLOCK-23,-8)
  for(let j=0;j<10;j++)b.flat(0xccc9bf,k*3.29,.015,-14-j*8.451,.156,3.714,-8)
  b.flat(0xeeeae2,k*11.943,.16,-53,5.603,BLOCK-15.69,0,'concrete',1.805)
  b.box(0xaaa598,k*9.175,.078,-53,.193,.176,BLOCK-15.78,0,true)
  for(let j=0;j<41;j++){
   let z=-9.301-j*2.14
   f.flat(0x55524a,k*11.43,.166,z,4.46,.014)
   if(j%8==0){
    b.flat(0x343337,k*8.763,.016,z,.612,.766)
    prop(bl,57,k*8.764,z,1.292,PI/2,-.046)
   }
  }
  for(let j=0;j<3;j++)prop(bl,56,k*(1+r()*4.73),-16-j*26-r()*14,1,TAU*r(),-.119)
  if(park)promenade(bl,b,f,k,r)
  else{
   for(let [j,lot]of lots.entries()){
    let {x,z,w,floors,style,business:id,dep,atlas,flanks,home}=lot
    facade(bl,b,f,r,w,floors,style,id,k,z,x,d,dep,flanks,atlas)
    if(home)vestibule(bl,b,f,r,w,k,z,x,d.industry?6:style==3?7:style==1?5:4)
    else{
     storefront(b,f,r,w,id,k,z,x)
     shopDetails(bl,b,f,r,k,x,z,w,id)
     if(style!=3&&r()<.64)addModule(bl,pick(r,['door_centered_small_01','door_window_small_02','door_window_small_03']),x-k*.108,1.544,z+k*w*.302,-k*PI*.5,.881)
    }
    if(style!=3&&r()<.73)addModule(bl,'window_centered_small_0'+(1+floor(r()*3)),x-k*.014,6.047,z,-k*PI*.5,.85)
    if(mod(i,6)==2&&j===lots.length-2&&k==1){
     b.local(x,z,-k*PI/2);f.local(x,z,-k*PI/2)
     scaffold(b,f,w)
     crane(b,x+6*k,z,20+floors*3.22,k)
    }
    yield
   }
   for(let slot of slots){bl.alleys.push({...slot,k});alley(bl,b,f,k,slot,r)}
  }
  crossStreet(bl,b,f,k,r);yield
  surroundings(bl,b,f,k,r,slots,park);yield
  if(d.industry&&k<0){
   prop(bl,63,-35.427,-18.847,.926,PI/2,.024)
   prop(bl,60,-35.9,-84.1,.94,0,.018)
  }
  for(let j=0;j<8;j++){
   let z=-16.7-j*10.14-r()*.71
   let clear=slots.every(p=>abs(p.z-z)>p.w*.5+3)
   if(clear&&!(mod(i,6)==2&&k==1&&(j==4||j==5)))furniture(bl,b,f,k,z,r,d,j)
   let extra=hash(7000+i*17+j*67+k*419)
   if(mod(i,6)==2&&j>=4&&j<=5&&k==1){
    prop(bl,49,k*6.947,z,.925,PI/2,.014)
    for(let ii=-1;ii<=1;ii++)prop(bl,ii?48:46,7.44+k*ii*.104,z+1.891+ii*1.25,.9,.21,.016)
    if(j==4){
     prop(bl,53,k*8.16,z-2.556,.905,PI-.18,.015)
     prop(bl,54,8.144,z+2.26,1,.14,.019)
     prop(bl,61,9.95,z-.63,1.087,.16)
    }else prop(bl,18,8.09,z-1.86,.882,0,.018)
   }else if(clear&&!(j==3&&bl.bus)&&r()<.653){
    let id=floor(r()*7),seed=r()
    if(extra<.21)prop(bl,27+floor(extra/.07),k*7.974,z,1,(k==1?PI:0)+k*.23,.015)
    else if(extra>.756)prop(bl,extra>.944?d.industry?45:42:extra>.842?43:44,k*7.893,z,.98,k==1?PI:0,.016)
    else bl.parked.push({id,x:k*7.87,z,k,seed})
   }
   let density=.48+d.dense*.59
   for(let v=0;v<(j==3&&bl.bus?3:2);v++)if(r()<density-.15*v)
    bl.people.push({x:k*(v?11.512:12.261),z:z-.649+v*1.58,seed:r(),k,mode:j==3&&bl.bus?1:r()>.385?0:r()<.5?1:2})
  }
  for(let j=0;j<4;j++)streetLight(b,bl,k,-14.1-j*25.86+(k<0?3:0),!d.old&&j%3==0)
  prop(bl,0,9.76*k,-12.058,1,PI*.5)
  yield
 }
 b.local(0,0);f.local(0,0)
 if(mod(i,11)==3){
  for(let s of [-1,1]){b.box(iron,8.861*s,4.1,-51,.48,8.17,.688);b.box(iron,8.861*s,4.1,-58,.48,8.17,.688)}
  b.box(iron,0,8.1,-54,65,.55,9.57,0,true)
  for(let j=0;j<13;j++)b.box(0x3f3c38,0,7.751,-50-j*.66,41,.298,.205,0,true)
 }
 lightPoles(bl,b,f)
 bl.geo.push(...b.finish(root));yield
 bl.geo.push(...f.finish(fine));yield
 bl.fronts=bl.footprints.filter(([a,b])=>min(abs(a),abs(b))<15)
 bl.contacts=[];bl.batches=[]
 root.traverse(o=>{
  if(o.userData.shadow===undefined)return
  o.userData.shadow=o.castShadow
  o.frustumCulled=false
  bl.batches.push(o)
 })
 for(let [index,items]of Object.entries(bl.props)){
  let j=+index,o=new T.InstancedMesh(G['p'+j],props[j],items.length)
  let size=o.geometry.boundingBox.getSize(V())
  items.forEach((m,t)=>{
   o.setMatrixAt(t,m)
   const a=m.elements,h=a[13]
   if(h<0||h>.25||abs(a[12])>28||j==56||j==57||size.y<.18)return
   let width=size.x*a[5],depth=size.z*a[5]
   if(j==7||j>=36&&j<=41)width=depth=.97
   bl.contacts.push([a[12],a[14],h+.014,width*1.44+.49,depth*1.44+.49,atan2(a[8],a[10])])
  })
  o.castShadow=![56,57].includes(j);o.receiveShadow=true;o.computeBoundingSphere()
  propRoot.add(o);bl.inst.push([o,j,items])
 }
 root.position.z=S.dist-intersection(i)
 if(!prepare)attachBlock(bl)
 return bl
}
function attachBlock(bl){
 city.add(bl.root);blocks.set(bl.i,bl)
}
function newBlock(i){
 let it=construct(i),n
 do n=it.next();while(!n.done)
 return n.value
}
function disposeBlock(bl){
 bl.root.removeFromParent();bl.geo.forEach(g=>g.dispose());for(let [o]of bl.inst)o.dispose()
 if(blocks.get(bl.i)===bl)blocks.delete(bl.i)
}
// Complete prefetch in slices and publish the finished block as a unit.
let queued=null,prepared=null
function stream(init=false){
 let center=floor((S.dist-FIRST)/BLOCK)
 for(let [k,bl] of blocks)if(abs(k-center)>3)disposeBlock(bl)
 if(prepared){
  if(blocks.has(prepared.i)||abs(prepared.i-center)>4){disposeBlock(prepared);prepared=null}
  else if(abs(prepared.i-center)<=3){attachBlock(prepared);prepared=null}
 }
 if(!init){
  viewer=wc
  cameraCone.setFromProjectionMatrix(mat4.multiplyMatrices(wc.projectionMatrix,wc.matrixWorldInverse))
 }
 if(init)for(let j of [0,1,-1,2,-2,3,-3])if(!blocks.has(center+j))newBlock(center+j)
 for(let [k,bl]of blocks){
  let z=bl.root.position.z=S.dist-intersection(k),range=abs(z-BLOCK*.5)
  bl.root.visible=range<371
  bl.fine.visible=range<[93,113,136,163][cfg.q]
  bl.propRoot.visible=range<[119,146,178,193][cfg.q]
  for(let [,back]of bl.outskirts)back.visible=range<319
  if(!bl.propRoot.visible)continue
  for(let [o,j,items]of bl.inst){
   let tree=j==7||j>=36&&j<=41
   let radius=tree?[69,89,105,119][cfg.q]:j==55?88:j==56||j==57?34:[44,61,75,88][cfg.q]
   let nearest=Infinity,live=0
   for(let m of items){
    let x=m.elements[12]-lanex,rel=z+m.elements[14],d2=x*x+rel*rel
    if(d2>radius*radius)continue
    // Keep nearby shadow casters, even behind the passenger. Cull individual
    // instances before submitting a whole row of identical props to WebGL.
    if(!init&&d2>(tree?625:289)){
     tempBall.copy(G['p'+j].boundingSphere).applyMatrix4(m)
     tempBall.center.z+=z
     if(!cameraCone.intersectsSphere(tempBall))continue
     if(!tree&&tempBall.center.y+tempBall.radius<6&&behindFacade(tempBall.center.x,tempBall.center.z,tempBall.radius))continue
    }
    nearest=min(nearest,d2);o.setMatrixAt(live++,m)
   }
   o.visible=live>0
   if(!live)continue
   o.count=live;o.instanceMatrix.needsUpdate=true
   o.castShadow=nearest<(tree?1160:664)&&j!=56&&j!=57
   if(tree)o.geometry=G['p'+j+(nearest>[22,31,44,55][cfg.q]**2?'f':'')]
  }
 }
 // Prepare the next block in the final third of the current block. It stays
 // detached from the scene until the window slides past the intersection.
 if(!queued)for(let side of [0,1,-1,2,-2,3,-3,4])if(!blocks.has(center+side)){
  if(side===4&&(prepared||S.dist-intersection(center)<69))break
  let i=center+side
  const job=queued=construct(i,true)
  const run=()=>{
   if(blocks.has(i)||abs(floor((S.dist-FIRST)/BLOCK)-i)>4){queued=null;return}
   const start=performance.now()
   do{
    const next=job.next()
    if(next.done){
     queued=null
     if(abs(floor((S.dist-FIRST)/BLOCK)-i)<=3)attachBlock(next.value)
     else prepared=next.value
     return
    }
   }while(performance.now()-start<3.5)
   setTimeout(run,6)
  }
  setTimeout(run,5);break
 }
}

// Account for the distant bend applied in the vertex shader when testing
// a block against each camera. Retain nearby off-camera shadow casters.
const batchBounds=new T.Box3()
function renderStreets(target,view,coarse,shadows=false){
 view.updateMatrixWorld(true)
 transit(view,coarse)
 for(let bl of blocks.values()){
  if(!bl.root.visible)continue
  const z=bl.root.position.z
  for(let o of bl.batches){
   if(!o.parent.visible)continue
   const box=batchBounds.copy(o.geometry.boundingBox)
   box.min.z+=z;box.max.z+=z
   const bend=max(0,abs(box.min.z)-122,abs(box.max.z)-122)
   box.max.x+=.00252*bend*bend
   o.castShadow=!coarse&&o.userData.shadow&&abs(z-53)<122
   o.visible=(shadows&&o.castShadow)||cameraCone.intersectsBox(box)
  }
 }
 R.setRenderTarget(target);R.render(world,view)
}


// traffic
// The van, cab and bus have baked tyres. Rotate the alloy inserts about
// each measured axle in local coordinates without distorting the arches.
function commercialMaterial(i){
 let mat=props[i].clone()
 mat.customProgramCacheKey=()=>'fleet'+i
 const [rear,front,hub,rx,half]=[[-1.741,1.895,.338,.342,.738],[-2.49,2.79,.478,.613,.843],[-1.052,1.28,.309,.313,.587]][i-8]
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniform)
  sh.vertexShader='attribute float spin;varying float rotationAtHub;varying vec3 localHull;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrotationAtHub=spin;localHull=position;')
  sh.fragmentShader='uniform float cover,day,wet;varying float rotationAtHub;varying vec3 localHull;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 disk=vec2((localHull.z-(localHull.z>0.?${front}:${rear}))/${rx},(localHull.y-${hub})/${hub});
    float radius=length(disk);
    if(radius<.73&&abs(localHull.x)>${half}){
     float spoke=abs(cos(atan(disk.y,disk.x)*4.+rotationAtHub*4.));
     float rim=(1.-smoothstep(.49,.58,spoke))*.47+smoothstep(.52,.579,radius)*.49;
     float alloy=mix(rim,.324,1.-smoothstep(.14,.188,radius));
     diffuseColor.rgb=mix(vec3(.041,.043,.047)+alloy*vec3(.91,.963,1.),diffuseColor.rgb,smoothstep(.61,.708,radius));
    }
    diffuseColor.rgb*=1.-wet*.145;
   `).replace('#include <opaque_fragment>',`
   float facing=inverseTransformDirection(normal,viewMatrix).y;
   outgoingLight=mix(outgoingLight,vec3(.68,.75,.87)*(.24+.76*day),.64*cover*smoothstep(.53,.95,facing)*step(.83,localHull.y));
   #include <opaque_fragment>`)
 }
 return mat
}
let sprayPool
function makeSpray(){
 const dust=roundTile(128,(q,w)=>{
  const r=rng(424),g=q.createRadialGradient(64,64,2,64,64,64)
  g.addColorStop(0,'#fffffff0');g.addColorStop(.45,'#ffffff87');g.addColorStop(1,'#ffffff00')
  q.fillStyle=g;q.fillRect(0,0,w,w);q.globalCompositeOperation='destination-out'
  for(let j=0;j<300;j++){q.fillStyle='#0003';q.beginPath();q.arc(r()*128,r()*128,r()*5,0,TAU);q.fill()}
 })
 let mat=flat(0xb7cada,{transparent:true,map:dust,opacity:.297,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 sprayPool=new T.InstancedMesh(uniplane,mat,184)
 sprayPool.renderOrder=6;sprayPool.frustumCulled=false;world.add(sprayPool)
}
function sprayAt(x,z,yaw,k,v,seed){
 let amp=sat((v-1.05)*.119)*max(S.wet,S.cover),n=cfg.q?6:3
 if(amp<.021)return
 let sx=sin(yaw),sz=cos(yaw)
 let l=carLength(k)*.35
 sprayPool.material.opacity=(.19+.136*S.storm+.108*S.cover)*max(S.wet,S.cover)
 for(let side of [-1,1])for(let i=0;i<n;i++){
  let phase=mod(S.t*(1.46+v*.077)+i/n+seed,1)
  let w=(.3+phase*1.83)*amp*sin(PI*phase)
  let px=side*(.8+phase*(.44+S.storm*.56)),pz=l+phase*(.37+.25*v)
  stamp(sprayPool,x+px*sz+pz*sx,.118+.41*phase*amp,z+pz*sz-px*sx,w*1.66,w*.86,1,wc.rotation.y)
 }
}
const paints=[0x405160,0x231f21,0x808997,0xbec0bc,0xe1dfd8,0x612026,0x1f282b,0x282e38,0x19434b,0x121619,0x375b71,0x904a23,0xffffef,0x3c424b]
const lanes=[lanex,4.921,-lanex,-4.921],cars=[],movingPool=[],crowdPool=[],lightsPool=[],roadSignals=[],walkSignals=[]
let beamPool,plates,shadTex,shadowPool,passSoundX=null,signalMatt,reflectors,carMat,carGroups=[],platePanes=[],carShadows,heelShadows,marking,signalGeo,signalAura,haloPool,umbrella=[],nextId=0
function roundTile(sz,draw){return procTex(sz,sz,draw)}
function discTex(){return roundTile(128,(p,w,h)=>{
 let a=p.createRadialGradient(64,64,1,64,64,64);a.addColorStop(0,'#000f');a.addColorStop(.51,'#000d');a.addColorStop(1,'#0000');p.fillStyle=a;p.fillRect(0,0,128,128)})}
function makeTransit(){
 makeSpray()
 let g=new T.SphereGeometry(1,9,6)
 signalGeo=new T.InstancedMesh(g,flat(0xffffff),192)
 world.add(signalGeo);signalGeo.frustumCulled=false
 haloPool=new T.InstancedMesh(uniplane,flat(0xffffff,{map:glowTex,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}),240)
 haloPool.renderOrder=3;haloPool.frustumCulled=false;world.add(haloPool)
 shadTex=discTex()
 let beamTexture=roundTile(128,p=>{for(let j=0;j<128;j++){let h=j/128,w=10+53*h;let g=p.createLinearGradient(64-w,0,64+w,0)
 g.addColorStop(0,'#fff0');g.addColorStop(.5,'#fffc');g.addColorStop(1,'#fff0')
 p.fillStyle=g;p.globalAlpha=Math.pow(1-h,1.44);p.fillRect(0,j,128,1)}})
 beamPool=new T.InstancedMesh(uniplane,flat(0xffffff,{map:beamTexture,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),168)
 beamPool.frustumCulled=false;beamPool.renderOrder=1;world.add(beamPool)
 shadowPool=new T.InstancedMesh(uniplane,flat(0x000000,{transparent:true,opacity:.91,map:shadTex,depthWrite:false}),240);world.add(shadowPool);shadowPool.frustumCulled=false
 for(let k=0;k<6;k++)for(let lod=0;lod<2;lod++){
 let g=G['c'+k+lod],mt=lod?std(0xffffff,.33,.28,{vertexColors:true,side:T.DoubleSide}):new T.MeshPhysicalMaterial({vertexColors:true,roughness:.293,metalness:.23,clearcoat:1,clearcoatRoughness:.114,side:T.DoubleSide})
 let color=new T.InstancedBufferAttribute(new Float32Array(64*4),4);g.setAttribute('tint',color)
 mt.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,uniform,{streets:u(tex.loft)})
 sh.vertexShader='attribute vec3 extra; attribute vec4 tint; varying vec3 kind,shell; varying vec4 carPaint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkind=extra;carPaint=tint;shell=position;')
 sh.fragmentShader='uniform float night,day,wet,time,traveled,cover,storm,rain,fog; uniform sampler2D streets; varying vec3 kind,shell; varying vec4 carPaint;\n'+noiseGL+sh.fragmentShader.replace('#include <color_fragment>',`
 float part=floor(kind.x*10.+.5);
 float moving=step(-.1,carPaint.w),stopLamp=mod(max(0.,carPaint.w),2.);
 float headlight=moving*clamp(.06+night+.78*storm+.45*fog+.19*rain,0.,1.);
 diffuseColor.rgb=part==1.?carPaint.rgb:vColor*vColor;
 if(part==2.)totalEmissiveRadiance=vec3(1.,.008,.003)*(.024+headlight*1.18+stopLamp*3.73)*(.81+.19*cos(shell.x*238.));
 if(part==3.)totalEmissiveRadiance=vec3(1.,.925,.76)*(.014+headlight*4.29);
 if(part==4.)diffuseColor.rgb=vec3(.011,.024,.033);
 if((part==5.||part==2.&&shell.x>.57)&&carPaint.w>1.5&&shell.x>0.)totalEmissiveRadiance=vec3(4.5,1.02,.019);
 `).replace('#include <roughnessmap_fragment>','float roughnessFactor=part==1.?.238-.084*wet:part==4.?.082:max(.11,kind.y);').replace('#include <metalnessmap_fragment>','float metalnessFactor=part==1.?.465:kind.z;').replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 #ifdef USE_CLEARCOAT
 material.clearcoat=part==1.?.89:part==4.?.74:0.;
 #endif
 `).replace('#include <opaque_fragment>',`
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 if(part==1.||part==4.){
  vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  vec3 real=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  float rx=clamp((13.82*sign(dir.x)-real.x)/(abs(dir.x)<.015?.015:dir.x),0.,52.);
  vec2 face=vec2(real.z+rx*dir.z-traveled,real.y+rx*dir.y);
  float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
  vec3 re=texture2D(streets,vec2(.501,.503)+fract(face*vec2(.096,.102))*.494).rgb;
  float edge=smoothstep(-.3,.5,face.y)*(1.-smoothstep(14.,33.,face.y));
  float signBand=exp(-1.41*abs(face.y-3.52))*(.44+.44*cos(face.x*.78));
  vec3 sky=vec3(.21,.34,.52)*max(.0,dir.y);
  outgoingLight+=mix(sky,re,edge)*(.11+.89*day)*(.17+fres*.36+step(3.5,part)*.18);
  outgoingLight+=mix(vec3(.042,.117,.183),vec3(.338,.159,.066),.5+.5*sin(face.x*.233))*night*signBand;
  if(wet>.025&&length(vViewPosition)<12.){
   vec2 spot=vec2(shell.x+shell.z,shell.y-.31*shell.z)*113.;
   vec2 cell=fract(spot)-.5;
   outgoingLight+=vec3(.34,.43,.52)*wet*step(.67,rnd(floor(spot)))*(1.-smoothstep(.006,.034,dot(cell,cell)))*(.22+day);
  }
 }
 if(cover>.001){
  float chunky=qu((shell.xz+shell.y*.44)*20.)*.12;
  float layer=smoothstep(.31,.82,N.y+chunky)*smoothstep(.42,1.1,shell.y);
  vec3 frost=vec3(.72,.802,.864)*(.16+.87*day+chunky);
  outgoingLight=mix(outgoingLight,frost,min(1.,cover*1.61)*layer*mix(.98,.28,moving));
 }
 #include <opaque_fragment>`)
 }
 let o=new T.InstancedMesh(g,mt,64);o.frustumCulled=false;o.castShadow=!lod;o.receiveShadow=true;world.add(o)
 carGroups.push(o)
 }
 for(let k=0;k<6;k++){let o=new T.InstancedMesh(G['w'+k],std(0xffffff,.39,.19,{vertexColors:true,side:T.DoubleSide}),256);o.frustumCulled=false;world.add(o);carGroups.push(o)}
 for(let k=8;k<=10;k++)for(let l=0;l<2;l++){let g=G['p'+k+(l?'f':'')].clone();g.setAttribute('spin',new T.InstancedBufferAttribute(new Float32Array(30),1));let o=new T.InstancedMesh(g,commercialMaterial(k),30);o.frustumCulled=false;o.castShadow=!l;o.receiveShadow=true;world.add(o);carGroups.push(o)}
 for(let i=0;i<4;i++){
 let t=procTex(256,88,(q,w,h)=>{q.fillStyle=i==1?'#ffba3f':'#fff2cb';q.fillRect(0,0,w,h);font(q,['6QR•742','TX  407','P7K 196','306 KPM'][i],128,50,52,'#1f262a');font(q,'METROPOLITAN',128,11,14,'#364454')})
 let o=new T.InstancedMesh(uniplane,flat(0xb0aaaa,{map:t}),44);o.frustumCulled=false;world.add(o);carGroups.push(o)}
 let taxi=new T.InstancedMesh(new RoundedBoxGeometry(.54,.161,.225,2,.048),flat(0xffbd49),40)
 world.add(taxi);taxi.frustumCulled=false;carGroups.push(taxi)
 for(let k=0;k<6;k++){
 const o=new T.InstancedMesh(G['w'+k+'f'],carGroups[12+k].material,256)
 o.frustumCulled=false;world.add(o);carGroups.push(o)
 }
 for(let i=0;i<2;i++){
 let t=roundTile(128,(p)=>{p.fillStyle='#161818';p.fillRect(0,0,128,128);p.fillStyle=i?'#efffff':'#ff6738';p.lineWidth=10;p.lineCap='round';p.strokeStyle=p.fillStyle
 if(i){p.beginPath();p.arc(66,21,12,0,TAU);p.fill();p.beginPath();for(let a of [[64,37,60,72],[60,72,37,109],[60,72,84,110],[62,43,31,70],[66,44,94,64]]){p.moveTo(a[0],a[1]);p.lineTo(a[2],a[3])}p.stroke()}
 else{rounded(p,32,44,64,57,19,'#ff5232');for(let i=0;i<4;i++)rounded(p,33+i*17,15+abs(1-i)*6,12,45,5,'#ff5232')}})
 let o=new T.InstancedMesh(uniplane,flat(0xffffff,{map:t,side:T.DoubleSide}),20);o.frustumCulled=false;world.add(o);walkSignals.push(o)
 }
 for(let i=0;i<8;i++)umbrella.push(makeBrolly(i))
 for(let j=0;j<4;j++)for(let i=-3;i<=4;i++){
 let pos=i*42+[61,13,17,31][j]+(i==0?0:hash(j*51+i)*12-6)
 if(j==0&&pos>-14&&pos<45)continue
 if(i!==0&&!(j===0&&i===1)&&hash(351+j*83+i*59)>cfg.traffic*.92)continue
 spawnCar(j,pos)
 }
}
function makeBrolly(i){
 let g=new T.SphereGeometry(.578,24,9,0,TAU,0,PI/2),a=g.attributes.position
 for(let j=0;j<a.count;j++){let x=a.getX(j),z=a.getZ(j);a.setY(j,a.getY(j)*.422+cos(atan2(z,x)*8)*.032*(1-a.getY(j)))}
 g.computeVertexNormals()
 return [g,std([0x1c2530,0x791d18,0xac731f,0x344452,0x16233c,0x395b4d,0x5c414a,0x4f657d][i],.27,.134,{side:T.DoubleSide})]
}
const carLength=k=>k==7?10.82:k==6?5.59:k==8?4.68:META.cars[k].d.length
function spawnCar(l,pos){
 let id=nextId++,chance=hash(id*73+429),k=chance<.105?6:chance<.151&&l%2?7:chance<.20?8:floor(hash(id+719)*6)
 if(l==1&&pos===13)k=1
 let car={l,id,pos,v:pos>0&&l<2&&pos<50?3:7.9,k,seed:hash(id*47),roll:0,steer:0,bodyPitch:0,speed:7+hash(id*86)*4,len:carLength(k),stopped:-999,delay:0}
 cars.push(car)
}
function nextLight(x,dir){
 let idx=dir===1?ceil((x-FIRST+12.45)/BLOCK):floor((x-FIRST-12.45)/BLOCK),delta=(intersection(idx)-x)*dir-12.63
 return {idx,delta,light:signal(idx)}
}
function safeVel(c,dir,limit,taxi=false){
 let front=c.pos+dir*c.len*.5,{idx,delta,light}=nextLight(front,dir),dist=1e6,limitStep=1e5
 // Reserve the entire crossing, including the rear bumper at the far
 // stripes. Low-speed winter traffic needs more green time to get across.
 const brakeZone=1.51+c.v*.38+c.v*c.v/4.1
 const duration=light.period-14,remaining=duration-light.phase
 const entry=max(1.9,min(limit,c.v+1.31))
 const clearTime=(23.1+c.len+max(0,delta))/entry+max(0,entry-c.v)*.36
 const phaseId=round((S.t-light.phase)*10)
 if(delta>=0&&delta<brakeZone&&light.main!==0&&remaining<min(duration-.69,clearTime-.26)){
  c.yieldAt=idx;c.yieldCycle=phaseId
 }
 if(light.main===0||c.yieldAt===idx&&c.yieldCycle===phaseId)dist=max(0,delta)
 if(c.l==0&&!taxi){let dx=S.dist-c.pos;if(dx>0){let g=dx-2.2-c.len*.5;limitStep=min(limitStep,max(0,g-1.23));dist=min(dist,max(0,g-2.62-.78*c.v+S.v*S.v/5.02))}}
 for(let car of cars)if(car!==c&&car.l==c.l&&!(car.exit?.s>7)){
 let ahead=(car.pos-c.pos)*dir
 if(ahead>0){
 let gap=ahead-(c.len+car.len)*.5-2.62,d=max(0,gap-.78*c.v+car.v*car.v/4.95)
 limitStep=min(limitStep,max(0,gap+1.39))
 dist=min(dist,d)
 if(gap<.1&&car.v<.17)dist=0
 }}
 if(c.k==7&&c.l==1){
 const stopIndex=ceil((c.pos-FIRST-47)/BLOCK),dl=intersection(stopIndex)+47-c.pos
 if(dl>0&&dl<39&&c.stopped!==stopIndex&&stopIndex%3===0){
  dist=min(dist,dl)
  if(dl<.28&&c.v<.58){c.stopped=stopIndex;c.delay=4.5}
 }}
 if(c.delay>0)dist=0
 return {vel:min(limit,sqrt(4.5*max(0,dist-.11))),dist,limitStep}
}
function cruise(c,target,dt){
 const a=sat((target.vel-c.v)*2.21,-3.04,1.72*(1-.42*S.storm-.13*S.snow)*(c.k===7?.64:1))
 if(c.rest>0){c.rest-=dt;return 0}
 c.acc=ease(c.acc||0,a,a<0?5.38:3.87,dt)
 let before=c.v;c.v=sat(c.v+c.acc*dt,0,18)
 if(target.dist<.16&&c.v<.51){
  if(before>.001)c.rest=.21+(c.seed||.5)*.32
  c.v=0
 }
 let dx=min((c.v+before)*.5*dt,max(0,target.dist-.025),target.limitStep)
 if(dx>=target.limitStep)c.v=min(c.v,dx/dt)
 if(dx<1.e-6&&target.dist<.12)c.v=0
 if(c.v<.02&&dx<.001)c.acc=ease(c.acc,0,9,dt)
 return dx
}
const cabCar={l:0,pos:0,len:4.4,v:0,acc:0}
function simulate(dt){
 S.t+=dt
 S.roadLoad=ease(S.roadLoad,cfg.traffic,.31,dt)
 S.footLoad=ease(S.footLoad,cfg.crowd*(1-.38*S.storm),.38,dt)
 S.walkTime+=dt*(1-.19*S.storm-.068*S.cover+.047*S.rain)
 const caution=1-.32*S.storm-.104*S.cover-.102*S.rain-.058*S.fog
 if(!S.paused)S.clock=mod(S.clock+dt*S.timeFactor,86400)
 let target=safeVel(cabCar,1,caution*cfg.speed*(9.55+.856*sin(S.dist*.0132)+.48*sin(S.t*.34)),true)
 let dx=cruise(cabCar,target,dt)
 S.v=cabCar.v;S.acc=cabCar.acc;S.dist+=dx;cabCar.pos=S.dist
 S.fare+=max(dx/1609.344*tariff.mile,dt*tariff.minute/60)
 S.stop=S.v<.3;S.shake=ease(S.shake,0,9,dt)
 if(mod(S.dist,24.33)<dx)S.shake=.004
 for(let i=cars.length-1;i>=0;i--){
 let car=cars[i],dir=car.l<2?1:-1
 car.delay-=dt
 // Occasional right turns from the curb lane. Only enter the arc with
 // sufficient protected green to clear the crosswalk before WALK.
 let limit=car.speed*cfg.speed*caution
 if(car.l%2&&car.k<6&&!car.exit){
  let idx=dir>0?ceil((car.pos-FIRST)/BLOCK):floor((car.pos-FIRST)/BLOCK)
  let center=intersection(idx),gap=dir*(center-car.pos),sig=signal(idx)
  let wants=hash(idx*9949+car.id*71+811)<.255
  car.indicator=wants&&gap<28&&gap>8.7&&car.cancel!==idx
  if(car.indicator){
   limit=min(limit,5.31+max(0,gap-9)*.237)
   if(gap<=8.91){
    if(sig.main===2&&sig.cross< -3.9&&car.v>3.4){
     car.exit={center,s:8.91-gap}
    }else{car.indicator=false;car.cancel=idx}
   }
  }
 }
 let target=car.exit?{vel:min(8.72,5.25+max(0,car.exit.s-8)*.198),dist:1e5,limitStep:1e5}:safeVel(car,dir,limit)
 let d=cruise(car,target,dt)
 car.pos+=d*dir;car.roll+=d
 if(car.exit){
  car.exit.s+=d;car.indicator=car.exit.s<10.4
  if(car.exit.s>130){cars.splice(i,1);continue}
 }
 car.steer=ease(car.steer,car.exit&&car.exit.s<10.71?-.349:0,8,dt)
 car.bodyPitch=ease(car.bodyPitch,car.acc*.0045,8.9,dt)
 let delta=car.pos-S.dist
 if(!car.exit&&abs(delta)>227)cars.splice(i,1)
 }
 for(let l=0;l<4;l++){
 let hi=-300,lo=300,count=0
 for(let c of cars)if(c.l==l&&!c.exit){hi=max(c.pos-S.dist,hi);lo=min(c.pos-S.dist,lo);count++}
 if(count>=round((l==0?8:11)*S.roadLoad))continue
 let gap=34/S.roadLoad+hash(nextId)*18
 if(hi<208-gap)spawnCar(l,S.dist+208)
 else if(l<2&&lo>-208+gap)spawnCar(l,S.dist-208)
 }}
const mat4=new T.Matrix4,dummy=new T.Object3D(),sc=new T.Color()
function stamp(o,x,y,z,sx,sy,sz,yaw=0,pit=0,tint=null,roll=0){
 if(o.count>=o.instanceMatrix.count)return -1;let j=o.count++;dummy.position.set(x,y,z);dummy.rotation.set(pit,yaw,roll,'YXZ');dummy.scale.set(sx,sy,sz);dummy.updateMatrix()
 o.setMatrixAt(j,dummy.matrix)
 if(tint!==null)o.setColorAt(j,tint.isColor?tint:shade(tint))
 return j
}
function shine(x,y,z,c,w,op,ratio=1){
 if(haloPool.count>=238||abs(z)>113||op<.009)return
 stamp(haloPool,x,y,z,w,w*ratio,1,viewer.rotation.y,0,sc.copy(shade(c)).multiplyScalar(op))
}
let cameraCone=new T.Frustum,tempBall=new T.Sphere(),secondary=false,viewer=wc
 function inCamera(x,y,z,r){tempBall.center.set(x,y,z);tempBall.radius=r;return cameraCone.intersectsSphere(tempBall)}
 function drawVehicle(k,x,z,yaw,seed,braking,angle=0,park=false,velocity=0,pitch=0,steer=0,signalRight=false){
 let see=inCamera(x,1,z,k==7?6:3.5)
 if(!see||behindFacade(x,z,k==7?6:3.5))return
 let d=Math.hypot(x-lanex,z),lod=secondary||d>([9,15,24,35][cfg.q])?1:0
 if(d>(secondary?86:[83,115,136,154][cfg.q]))return
 let sinY=sin(yaw),cosY=cos(yaw),taxi=k==0&&seed<.48
 let o=carGroups[k<6?2*k+lod:18+2*(k-6)+lod]
 if(o.count>=o.instanceMatrix.count)return
 const motion=min(1,velocity*.135)
 const bump=motion*(.006*sin(angle*1.827)+.0025*sin(angle*3.23))
 const tilt=pitch+.0021*motion*sin(angle*1.394)
 let j=stamp(o,x,.009+bump,z,1,1,1,k>=6?yaw+PI:yaw,k>=6?0:tilt,null,steer*.066)
 const blink=signalRight&&mod(S.t+seed,.762)<.392
 if(k>=6)o.geometry.attributes.spin.setX(j,-angle/[.35,.485,.32][k-6])
 if(k<6){
 let a=META.cars[k],w=a.w
 let tint=shade(taxi?0xffac15:paints[floor(seed*paints.length)%paints.length])
  o.geometry.attributes.tint.setXYZW(j,tint.r,tint.g,tint.b,park?-1:(braking?1:0)+(blink?2:0))
 let wheel=carGroups[(lod||d>[7,10,19,30][cfg.q]?29:12)+k]
 for(let a of [w.front,w.rear])for(let sign of [-1,1]){
 let px=sign*(a.x+.026),pz=a.z
 stamp(wheel,x+px*cosY+pz*sinY,w.hubY,z+pz*cosY-px*sinY,-1*sign,1,1,yaw+(a===w.front?steer:0),angle/w.radius)}
 if(taxi)stamp(carGroups[28],x+.48*sinY,1.52,z+.48*cosY,.81,.81,.81,yaw)
 if(!secondary&&d<31&&a.plate){
 let [px,py,pz]=a.plate;stamp(carGroups[24+(taxi?1:floor(seed*4)%4)],x+(pz+.016)*sinY,py,z+(pz+.016)*cosY,.39,.119,1,yaw)}
 }
 if(!secondary&&velocity>1.06&&d<32&&(S.wet>.07||S.cover>.06))sprayAt(x,z,yaw,k,velocity,seed)
 if(!secondary&&d<62)stamp(shadowPool,x,.029,z,3.14,carLength(k)*1.37,1,yaw,-PI/2)
 if(!secondary&&!park&&d<54&&S.lights>.016){
 for(let kf of [1,-1]){
 let len=kf<0?7.4:braking?3.7:2.43
 for(let side of [-1,1]){
 let px=side*.685,pz=kf*(carLength(k)*.478+len*.5)
 stamp(beamPool,x+cosY*px+sinY*pz,.038,z-sinY*px+cosY*pz,kf<0?3.67:1.37,len,1,yaw+(kf<0?PI:0),-PI/2,sc.copy(shade(kf<0?0xffe6ba:0xff1504)).multiplyScalar(S.lights*(kf<0?.256:braking?.74:.162)*(.33+S.wet*.76)))
 }}}
 if(!park&&d<86){
 let front=(-cosY*z+(lanex-x)*sinY)<0
 for(let s of [-1,1]){
 let [px,y,pz]=k<6?META.cars[k][front?'head':'tail'][s<0?0:1]:[.78*s,.69,(front?-1:1)*carLength(k)*.489]
 pz+=front?-.22:.16
 let X=x+px*cosY+pz*sinY,Z=z+pz*cosY-px*sinY,color=blink&&s>0?0xff8909:front?0xfff1dc:0xff1807,v=front?1.03:braking?1.38:.66
 if(blink&&s>0)shine(X,y,Z,color,1.22,1.18)
 if(front&&S.storm>.06)shine(X,y,Z,0xffebce,3.1+S.storm*2,.41*S.storm)
 shine(X,y+.022,Z,color,front?1.72:1.041,v*(.19+.91*S.lights))
 if(k>=6)stamp(signalGeo,X,y,Z,.093,.051,.075,yaw,0,sc.copy(shade(color)).multiplyScalar(1.5))
 if(S.wet>.1&&d<35)shine(X,.089,Z,color,.52,S.wet*v*.4,.33)
 }}
}
// Dwell at either end, pivot over the planted foot and ease into the next step.
function promenadeStep(metres,span){
 const u=mod(metres,2*span),f=u<span,along=f?u:2*span-u
 const end=min(along,span-along),gain=smooth(0,.58,end)
 const s=sat(end/.58),r=.58*(s*s*s-.5*s*s*s*s)+max(0,end-.58)
 const turning=PI*smooth(span-.43,span+.43,u)-PI*smooth(2*span-.43,2*span+.43,u)+PI*(1-smooth(-.43,.43,u))
 return {z:along<span/2?r:span-.58-r,angle:turning,travel:floor(metres/span)*(span-.58)+(along<span/2?r:span-.58-r)*(f?1:-1)+(f?0:span-.58),gain}
}
// Retain the density decision for someone already in view. Changes are
// introduced from the edges of the populated region and around corners.
function pedestrianVisible(p,wanted,inSight){
 if(!inSight){p.inFrame=false;return false}
 if(!p.inFrame||p.lastSeen==null||S.t-p.lastSeen>.65)p.present=wanted
 p.inFrame=true;p.lastSeen=S.t
 return p.present
}
function humanAt(j,person,x,z,dir,mode,travel,speed,crossing=false){
 let a=crowdPool[j],seed=person.seed
 if(!a){
  let k=floor(seed*997)%10
  a=crowdPool[j]=actor(k,2,0xffffff)
  world.add(a.body)
  let p=a.brolly=group(a.body),[geo,m]=umbrella[(j*17+3)%8]
  mesh(p,geo,m).castShadow=true
  cyl(p,nickel,0,-.397,0,.006,.895,6)
  cyl(p,black,0,-.739,0,.015,.119,7)
  a.phone=group(a.b.hand_l,.006,.021,.035)
  solid(a.phone,black,0,0,.031,.071,.144,.012,.004,1)
  solid(a.phone,flat(0x8eafc1),0,0,.039,.062,.131,.002)
  a.bag=group(a.body)
  solid(a.bag,j%2?bronze:silk,0,0,0,.121,.272,.269,.012,1)
  ring(a.bag,black,0,.128,0,.079,.006,14).rotation.y=PI/2
 }
 if(a.owner!==person){
  a.garment.value.setHex(pick(rng(round(seed*54432)),[0x742a2a,0x937246,0x52677b,0x2f3749,0xcdb9a8,0x485747,0x795540,0x8b8c89,0x253d44,0x464049,0x285e6e,0xe9bb78]))
  a.seed=seed;a.stature=.975+.062*hash(floor(seed*533));a.width=.949+.121*hash(floor(seed*753))
 }
 let distance=Math.hypot(z,x-lanex)
 let rain=seed<min(.97,S.rain*1.88+.06)&&S.rain>.078
 let y=crossing?lerp(.022,.167,smooth(9.01,9.46,abs(x))):.167
 a.body.visible=true;a.body.position.set(x,y,z)
 a.body.scale.set(a.width,a.stature,a.stature)
 a.body.rotation.y=dir;a.brolly.visible=rain
 a.bag.visible=mode<2&&seed<.337&&distance<31;a.phone.visible=mode==2&&distance<27
 a.model.geometry=G['h'+a.k+(distance<[11,17,22,28][cfg.q]?1:2)]
 a.model.castShadow=distance<29
 if(distance<26||tick%2==0||a.prior!=mode||a.owner!==person)walk(a,travel,mode,rain,speed,seed)
 a.prior=mode
 stamp(shadowPool,x,y+.009,z,.91,.633,1,dir,-PI*.5)
}
function sideActivity(bl,sig,candidates){
 let z0=bl.root.position.z,i=bl.i
 if(abs(z0)<126){
 for(let [x,y,z,j,k,q]of bl.sideBulbs){
  if(q>145||!inCamera(x,y,z0+z,1.7))continue
  let idx=sig.crossGo?2:sig.cross>10?1:0
  if(idx!=j)continue
  let c=[0xff270f,0xffbd31,0x29ffa1][idx]
  stamp(signalGeo,x,y,z0+z,.25,.218,.218,-k*PI/2,0,sc.copy(shade(c)).multiplyScalar(4.7))
  shine(x,y,z0+z,c,2.897,.98)
 }
 // Convoys arrive, wait on their own stop line and clear the crossing before the next green.
 for(let k of [-1,1]){
  let cycle=floor((S.t+(i===0?sig.period-18.5:hash(i+88888)*sig.period))/sig.period)
  for(let j=0;j<4;j++){
   for(let prior of [0,1]){
    let phase=sig.cross+prior*sig.period
    if(phase< -14||phase>18)continue
    const turn=cycle-prior
    const slots=bl.flows??=new Map()
    if(!slots.has(turn)){
     if(slots.size>4)slots.delete(slots.keys().next().value)
     slots.set(turn,round(sat(3*S.roadLoad,1,4)))
    }
    if(j>=slots.get(turn))continue
    let seed=hash(i*109+k*71+j*331+(cycle-prior)*177)
    let bus=i%3==0&&k==1,car=bus&&j==0?7:seed>.882?6:seed<.072?8:floor(seed*6)
    let stop=-15.071-j*7.544-(bus?(j==0?3.344:6.077):0)
    let start=phase-.91-j*.65,arrive=min(0,phase+5.6-j*.82),leave=max(0,start)
    let move=a=>a<3.46?1.56*a*a:10.795*(a-1.73)
    let px=stop-move(-arrive)+move(leave)
    if(abs(px)>114)continue
    let pz=z0+k*1.792
    drawVehicle(car,k*px,pz,-k*PI/2,seed,arrive> -2.8&&leave<.26,-px,false,min(10.795,3.12*max(-arrive,leave)),.007*(leave>0&&leave<3.4?1:arrive<0&&arrive>-3.4?-1:0))
   }
  }
 }
 }
 if(abs(z0-53)>120)return
 if(!secondary)for(let p of bl.crossWalk){
  let v=1.061+p.seed*.474,path=promenadeStep(S.walkTime*v+p.seed*28,38.9)
  let x=p.mode==0?p.k*(16.57+path.z):p.x,Z=z0+p.z
  const visible=x*x+Z*Z<([36,48,54,60][cfg.q])**2&&inCamera(x,1,Z,2.2)&&!behindFacade(x,Z,1.2)
  if(pedestrianVisible(p,p.seed<.912*S.footLoad,visible))candidates.push([p,x,Z,p.k*PI/2+path.angle,p.mode,path.travel,v*path.gain,false])
 }
 for(let k of [-1,1])for(let dir of [-1,1]){
  for(let j=0;j<3;j++){
   let seed=hash(i*9181+j*557+k*31+dir*59)
   // Far-lane traffic glimpsed through the service courts.
   let x=k*66+dir*1.91
   let z=z0-53+dir*(mod(S.t*(6.91+seed*.47)+seed*12+28*j,81)-40.5)
   if(inCamera(x,1,z,3.44))drawVehicle(seed>.838?6:floor(seed*6),x,z,dir>0?PI:0,seed,false,(S.t*7.431))
  }
 }
}

// The curbside buildings are opaque. Only trim a vehicle if its full width
// projects inside a solid frontage, leaving a safety margin at each opening.
function behindFacade(x,z,r){
 if(abs(x)<17+r)return false
 const side=signSide(x),dx=x-viewer.position.x,dz=z-viewer.position.z
 const at=viewer.position.z+dz*(side*14-viewer.position.x)/dx
 const block=blocks.get(floor((S.dist-FIRST-at)/BLOCK))
 if(!block)return false
 for(const [a,b,l,h,height]of block.fronts){
  const wall=side>0?a:b
  if(wall*side<0||abs(wall)+r>=abs(x))continue
  const t=(wall-viewer.position.x)/dx
  const center=viewer.position.z+dz*t-block.root.position.z
  const pad=.47+t*r*(abs(dx)+abs(dz))/(abs(dx)-r)
  if(center>l+pad&&center<h-pad)return true
 }
 return false
}
function transit(view,coarse){
 secondary=coarse;viewer=view
 cameraCone.setFromProjectionMatrix(mat4.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
 let pools=[...carGroups,sprayPool,beamPool,signalGeo,haloPool,shadowPool,...walkSignals]
 for(let o of pools)o.count=0
 let candidates=[]
 for(let c of cars){
  const dir=c.l>1?-1:1,turn=c.exit
  let x=lanes[c.l],z=S.dist-c.pos,yaw=dir<0?PI:0
  if(turn){
   let r=7.118,a=min(PI/2,turn.s/r)
   x+=dir*(r*(1-cos(a))+max(0,turn.s-PI*r*.5))
   z=S.dist-turn.center+dir*(8.91-r*sin(a))
   yaw-=a
  }else{
   let f=c.roll*.128+c.seed*44
   x+=.061*sin(f)+.029*sin(.64*f)
   yaw-=dir*.00781*cos(f)
  }
  drawVehicle(c.k,x,z,yaw,c.seed,c.acc<-.58||c.v<.45,-c.roll,false,c.v,c.bodyPitch,c.steer,c.indicator)
 }
 for(let bl of blocks.values()){
 let {i,root,parked,lamps,bulbs,people}=bl,z0=root.position.z,sig=signal(i)
 sideActivity(bl,sig,candidates)
 if(abs(z0-BLOCK/2)<160){
 for(let c of parked)if(abs(z0+c.z)<78)drawVehicle(c.id,c.x,z0+c.z,c.angle??(c.k==1?0:PI),c.seed,false,0,true)
 for(let [x,y,z,color]of lamps){
 let Z=z0+z
 shine(x,y,Z,color,4.45,S.lights*(.72+S.fog*.65));if(abs(Z)<24)shine(x,y-.04,Z,color,1.14,S.lights*1.31,.47)
 }
 if(!secondary)for(let p of people){
 let v=1.032+p.seed*.525,path=promenadeStep(S.walkTime*v+(p.z+92)+(p.seed<.5?0:79),79)
 let dir=p.dir??(p.mode?(-p.k*PI/2+.65*(p.seed-.5)):path.angle)
 let Z=z0+(p.mode==0?path.z-92:p.z)
 let x=p.x
 if(p.mode==0&&abs(p.x)<14){
  // Aim down the clear centre of the pavement. Step around occupied
  // doorways, street furniture and other people waiting for the bus.
  x=p.k*(11.79+.293*cos(dir))
  let avoiding=0
  for(let q of people)if(q!==p&&q.mode&&q.k==p.k&&abs(q.x-x)<.63){
   let w=1-smooth(.56,1.9,abs(Z-z0-q.z))
   avoiding+=(x>q.x?1:-1)*w*(.64-abs(x-q.x))
  }
  x+=sat(avoiding,-.47,.47)
  for(let [px,pz,,w,d]of bl.contacts){
    if(p.k*px<9.6||p.k*px>13.6||abs(Z-z0-pz)>3||abs(x-px)>1.12)continue
    let half=min(.66,w*.263),push=max(0,half+.297-abs(x-px))
    x+=signSide(x-px)*push*(1-smooth(.47,min(2.95,1.39+d*.25),abs(Z-z0-pz)))
  }
  x=p.k*sat(abs(x),10.85,12.84)
 }
 let visible=abs(Z)<[28,41,51,59][cfg.q]&&inCamera(x,1,Z,2.2)
 if(pedestrianVisible(p,hash(floor(p.seed*83428))<.70*S.footLoad,visible))candidates.push([p,x,Z,dir,p.mode,path.travel,v*path.gain,false])
 }}
 if(abs(z0)>168)continue
 for(let [x,y,z,j,k,which]of bulbs){
 let Z=z0+z
 if(which==1){stamp(walkSignals[Number(sig.crossGo)],x,y,Z,.57,.661,1);continue}
 let on=which==0?sig.main==j:(sig.crossGo?j==2:sig.cross>10?j==1:j==0)
 let color=[0xff190c,0xffb20b,0x14f88c][j],m=on?3.9:.032
 stamp(signalGeo,x,y,Z,.17,.174,.065,which==2?PI/2:0,0,sc.copy(shade(color)).multiplyScalar(m))
 if(on)shine(x,y,Z+.071*k,color,2.074,.71+S.night*.28)}
 if(!secondary&&abs(z0)<74){
 for(let k of [-1,1]){
 for(let j=0;j<(k==1?3:2);j++){
 let seed=hash(i*108+k*11+j+778),start=1.02+j*.258
 let p=bl.carves[3*(k+1)+j]??={seed}
 let cycle=floor((S.t+(i===0?sig.period-18.5:hash(i+88888)*sig.period))/sig.period)
 let dirn=(j%2?1:-1)*k*(cycle%2?-1:1)
 // Walk only during the protected phase. The last person clears the curb
 // before traffic is released, even during the slowest winter crossing.
 let dur=11.18+seed*.55+.22*S.storm,u=sat((sig.cross-start)/dur)
 let ramp=.047,e=min(u,1-u),travel=(e<ramp?.5*e*e/ramp:e-ramp*.5)/(1-ramp)
 let progress=u<.5?travel:1-travel,x=dirn*(10.18-20.36*progress)
 let Z=z0+(8.28+j*.717)*k
 let dir=-dirn*PI/2+PI*(1-smooth(.3,1.78,sig.phase))
 let on=pedestrianVisible(p,(i===0&&k===1&&j===0)||seed<.6*S.footLoad,inCamera(x,1,Z,2.3))
 if(on)candidates.push([p,x,Z,dir,u>0&&u<1?0:1,progress*20.36,min(1,e/ramp)*20.36/(dur*(1-ramp)),true])
 }
 }}}
 if(!secondary){
 candidates.sort((a,b)=>a[1]*a[1]+a[2]*a[2]-b[1]*b[1]-b[2]*b[2])
 let count=min(candidates.length,[15,24,34,48][cfg.q])
 let used=new Set,order=[]
 for(let i=0;i<count;i++){let p=candidates[i][0];if(p.slot!==undefined&&crowdPool[p.slot]?.owner===p){used.add(p.slot);order[i]=p.slot}}
 for(let i=0;i<count;i++){let id=order[i]??0;if(order[i]==null){const want=floor(candidates[i][0].seed*997)%10;let free=crowdPool.findIndex((a,k)=>a.k==want&&!used.has(k));if(free>=0)id=free;else if(crowdPool.length<min(48,count+6))id=crowdPool.length;else while(used.has(id))id++;}used.add(id);humanAt(id,...candidates[i]);crowdPool[id].owner=candidates[i][0];candidates[i][0].slot=id}
 for(let j=0;j<crowdPool.length;j++)if(!used.has(j))crowdPool[j].body.visible=false
 for(let bl of blocks.values())if(bl.propRoot.visible){
  for(let [x,z,y,w,d,a] of bl.contacts){
   let Z=z+bl.root.position.z
   if(abs(Z)<29&&inCamera(x,y,Z,max(w,d)))stamp(shadowPool,x,y,Z,w,d,1,a,-PI/2)
  }
 }
 }
 for(let o of pools){o.visible=!!o.count;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;if(o.geometry.attributes.tint)o.geometry.attributes.tint.needsUpdate=true;if(o.geometry.attributes.spin)o.geometry.attributes.spin.needsUpdate=true}
}


// weather
const climates=[
 ['Sunny',0,0,.036,.006,0,0],['Partly cloudy',0,0,.375,.052,0,0],['Overcast',0,.09,.904,.107,0,0],['Light rain',.387,.81,.64,.172,0,0],['Heavy rain',1,1,.944,.414,0,0],['Fog',0,.196,.81,.963,0,0],['Mist',.025,.54,.53,.537,0,0],['Snow',0,.255,.74,.29,.536,.61],['Blizzard',0,.58,.99,.953,1,1]]
let planet,street,shower,steam,volMesh,sunShadow=u(null),shadowSpace=u(new T.Matrix4),fogTex=rt(1,1),skyNoise,shadeFactor=1,sunrise
const noiseGL=`
float rnd(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float qu(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(rnd(i),rnd(i+vec2(1,0)),a.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),a.x),a.y);}
`
const standardVert=`varying vec2 vUv; varying vec3 vPos;
void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
function makeSky(){
 prepareSkyField();uniform.skyField=veil;
 planet=mesh(world,new T.SphereGeometry(390,44,24),new T.ShaderMaterial({uniforms:uniform,depthWrite:false,side:T.BackSide,vertexShader:standardVert,
 fragmentShader:`uniform float day,night,time,sunset,cloud,fog,quality;
 uniform vec3 lightDir,haze;uniform highp sampler3D skyField;varying vec3 vPos;
 ${noiseGL}
 float fbm(vec2 q){float f=0.,a=.55;for(int i=0;i<5;i++){f+=qu(q)*a;q=mat2(1.76,1.04,-1.04,1.76)*q+vec2(62,143);a*=.5;}return f;}
 void main(){
 vec3 rd=normalize(vPos-cameraPosition);float h=max(0.,rd.y);
 float m=max(0.,dot(rd,lightDir)),a=max(0.,dot(rd,normalize(vec3(-lightDir.x,.43,-lightDir.z))));
 vec3 sky=mix(vec3(.006,.013,.043),vec3(.073,.362,.88),day);
 sky=mix(haze,sky,1.-exp(-3.3*h));sky+=vec3(1.,.44,.126)*sunset*(.19+pow(m,4.)*2.)*exp(-h*3.);
 vec2 q=rd.xz/(.086+h)*1.78+vec2(time*.003,0.);
 float w=fbm(q+fbm(q*2.5)*.7);
 float cell=texture(skyField,vec3(q*.195,time*.0041)).r;
 w=mix(w,cell,.21);
 if(quality>1.5){
  float a=0.;for(int i=0;i<5;i++){float z=float(i)*.062;
   float sampleV=texture(skyField,vec3(q*(.20+.04*z),z+time*.004)).r;
   a+=smoothstep(.24,.72,sampleV)*.2;}
  w=mix(w,a,.24);
 }
 float mask=smoothstep(.68-cloud*.49,.914-cloud*.4,w)*smoothstep(.0,.172,h);
 vec3 cl=mix(vec3(.027,.038,.084),vec3(1.,.973,.917),day);
 cl+=vec3(1.,.42,.13)*sunset*(.28+m);
 cl*=1.25-w*.63;
 sky+=vec3(1.,.93,.732)*(.22*pow(m,13.)+1.8*pow(m,430.)+9.*smoothstep(.99992,.999996,m))*smoothstep(-.08,.04,lightDir.y);
 sky+=vec3(.54,.698,1.)*night*(.38*pow(a,115.)+2.*smoothstep(.99992,.99996,a));
 sky+=night*step(.9991,rnd(floor(rd.xy*421.+rd.z*83.)))*h*.76;
 sky=mix(sky,cl,mask);
 sky=mix(sky,haze,fog*.76);
 gl_FragColor=vec4(sky,1.);
 }`}))
 planet.renderOrder=10
}
function makeRoad(){
 let m=roadMaterial=new T.MeshStandardMaterial({color:0xb9baba,map:tex.tarmac,roughness:.78})
 m.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,uniform,{wetResult:u(puddle.texture),mirrorVP,aggregate:u(tex.grit),repair:u(tex.asphalt)})
 sh.vertexShader='varying vec3 wPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwPos=(modelMatrix*vec4(position,1.)).xyz;')
 sh.fragmentShader='uniform float wet,night,cover,day,rain,time,traveled,quality,storm,wind;uniform sampler2D wetResult,aggregate,repair;uniform mat4 mirrorVP; varying vec3 wPos;\n'+noiseGL+sh.fragmentShader.replace('#include <map_fragment>',`
 vec2 roadUV=vec2(wPos.x,wPos.z-traveled);
 vec2 grid=vec2(abs(roadUV.x),abs(mod(roadUV.y+42.+53.,106.)-53.));
 bool crossStreet=grid.x>9.1&&grid.y<8.;
 vec2 lane=crossStreet?roadUV.yx:roadUV;
 vec2 surfUV=roadUV/3.+.009*qu(roadUV*.25);
 vec3 asp=texture2D(map,surfUV).rgb;
 vec3 relief=texture2D(aggregate,surfUV).rgb;
 vec3 a2=texture2D(repair,roadUV*.129).rgb;
 float patches=qu(roadUV*vec2(.77,.363));
 float tire=cos((lane.x+.028+qu(lane*.17)*.068)*3.87);
 float track=smoothstep(-.7,.89,tire);
 float gutter=1.-smoothstep(.04,.55,abs(crossStreet?grid.y-7.78:grid.x-8.877));
 float oil=1.-smoothstep(.055,.277,patches*.81+.17*qu(roadUV*4.1));
 float seams=qu(roadUV*4.);
 vec2 site=lane*vec2(.374,.193);
 float fix=step(.78,rnd(floor(site)));
 vec2 chip=abs(fract(site)-.5);
 float edge=max(chip.x,chip.y)+.024*seams;
 float asphaltPatch=fix*(1.-smoothstep(.32,.387,edge));
 float tar=1.-smoothstep(.0004,max(.0033,fwidth(seams)*.06),abs(fract(roadUV.x*.655+qu(roadUV*.774)*.44+seams*.077)-.5));
 diffuseColor.rgb*=mix(asp,a2,.15+.54*asphaltPatch)*(.84+.19*track+.18*patches-.49*oil-.28*gutter-.26*asphaltPatch-.29*tar);
 `).replace('#include <roughnessmap_fragment>',`
 float roughnessFactor=clamp(.76+(relief.b-.5)*.7-wet*(.32+.37*patches)-oil*.14,.11,.99);
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=normalize(normal+mat3(viewMatrix)*vec3(relief.x-.5,0.,.5-relief.y)*(.87-wet*.42));
 `).replace('#include <opaque_fragment>',`
 vec4 clip=mirrorVP*vec4(wPos,1.);vec2 projected=clip.xy/clip.w*.5+.5;
 float pool=smoothstep(.34,.805,patches*.782+.218*qu(roadUV*.99));
 float splash=0.;
 if(rain>.016&&length(vViewPosition)<32.){
  vec2 uvDrop=roadUV*3.83;
  float seed=rnd(floor(uvDrop));
  float age=fract(time*(2.63+seed*1.31)+seed*31.);
  vec2 delta=fract(uvDrop)-.5;
  float wave=length(delta)-age*.477;
  splash=(1.-smoothstep(.0,.066,abs(wave)))*(1.-age)*smoothstep(.29,.45+(.55-rain*.53),seed)*rain;
  projected+=delta*(splash*.027*pool);
 }
 float noise1=qu(roadUV*vec2(18.,61.));
 float noise2=qu(roadUV*vec2(2.4,33.)+vec2(0.,time*rain*.38));
 vec2 jitter=vec2(noise1-.5,1.6*(noise2-.5)+.7*(noise1-.5))*(.023-.015*pool);
 vec2 uv=clamp(projected+jitter+relief.xy*.006-.003,.004,.996);
 vec3 refl=texture2D(wetResult,uv).rgb*.44;
 refl+=texture2D(wetResult,uv+vec2(0.,.015)).rgb*.28;
 refl+=texture2D(wetResult,uv-vec2(0.,.018)).rgb*.28;
 float wetness=wet*clamp(.37+.49*pool+.15*track+gutter*.33+oil*.16,0.,1.);
 float graze=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
 outgoingLight*=(1.-.58*wetness)*(1.-.63*night);
 outgoingLight*=1.-.28*gutter;
 outgoingLight+=asp*night*vec3(.108,.156,.204);
 outgoingLight+=refl*(wetness*(.41+.427*graze)*(.61+.48*noise1))*(1.-cover);
 float dist=wPos.z+5.;float beams=(exp(-.173*pow(abs(wPos.x-1.),2.))+exp(-.173*pow(abs(wPos.x-2.46),2.)))*exp(-abs(dist)*.117)*smoothstep(0.,3.,-wPos.z);
 float longitudinal=mod(roadUV.y+42.+53.,106.)-53.;
 float lampDist=mod(longitudinal+(roadUV.x>0.?14.1:11.1)+12.93,25.86)-12.93;
 float cone=exp(-.096*pow(abs(grid.x-7.73),2.)-.066*lampDist*lampDist);
 if(crossStreet)cone=exp(-.14*pow(abs(grid.y-6.9),2.)-.089*pow(abs(mod(grid.x-10.7,15.81)-7.905),2.));
 outgoingLight+=night*(vec3(.316,.297,.21)*beams*asp*2.68+vec3(.004,.005,.006)+asp*vec3(.83,.461,.203)*cone);

 outgoingLight+=vec3(.41,.491,.56)*pool*splash*(day+.284);
 if(cover>.001){
   float grit=qu(roadUV*21.);
   float irregular=(patches-.5)*.088+(grit-.5)*.126+(seams-.5)*.09;
   float line=abs(lane.x)+.061*sin(lane.y*.143+patches*.115)+.04*qu(lane.yy*.88);
   float cut=abs(abs(mod(line,3.276)-1.65)-.738);
   float ruts=(1.-smoothstep(.103,.269,cut+irregular))*(1.-smoothstep(6.42,7.,line));
   float packed=1.-smoothstep(.226,.532,cut+irregular);
   float curb=smoothstep(6.54,8.93,abs(lane.x));
   float thin=qu(lane*vec2(1.41,.175));
   float salt=clamp(.59*thin+.24*seams+.17*grit,0.,1.);
   float crust=smoothstep(.015,.76,cover*(.97+curb*.74)+.33*(salt-.5));
   float muddy=smoothstep(.05,.54,cover)*(1.-curb)*(.44*packed+.49*ruts);
   float plow=crust*(1.-muddy*mix(.88,1.09,thin));
   vec3 fresh=mix(vec3(.103,.169,.246),vec3(.685,.765,.838),day)*(.71+.21*salt+.146*grit);
   vec3 slush=mix(outgoingLight,vec3(.257,.298,.328)*(.22+.68*day),.41*packed*salt)+refl*wet*.143;
   outgoingLight=mix(slush,fresh,clamp(plow,0.,1.));
   float drift=qu(roadUV*vec2(.44,2.76)-vec2(wind*.837,0.));
   outgoingLight+=storm*(.067+.098*curb)*smoothstep(.3,.89,drift)*(.23+day);
 }
 #include <opaque_fragment>`)}
 street=plane(world,m,0,0,0,840,840,-PI*.5);street.receiveShadow=true;street.renderOrder=2
}
// A small four-pane height field for the glass. Beads grow, absorb smaller
// neighbours and leave a trail until gravity, drying or a blade clears it.
const glassField=u(null),waterRandom=rng(22541),panes=[[],[],[],[]]
let lastWet=-1,oldBlade=.018,beadBrush
const gw=848,gh=302
function createGlassField(){
 let c=document.createElement('canvas');c.width=gw;c.height=gh*4
 let tex=glassField.value=new T.CanvasTexture(c)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false
 tex.flipY=false;tex.colorSpace=T.NoColorSpace
 beadBrush=document.createElement('canvas');beadBrush.width=beadBrush.height=48
 let p=beadBrush.getContext('2d'),g=p.createRadialGradient(24,24,0,24,24,24)
 for(let [f,v] of [[0,1],[.41,.91],[.72,.69],[.88,.38],[1,0]])g.addColorStop(f,'rgba(255,255,255,'+v+')')
 p.fillStyle=g;p.fillRect(0,0,48,48)
}
function rivulets(immediate){
 let wet=S.glassWet,now=S.t
 if(wet<.002&&S.rain<.002&&S.snow<.002){
  if(lastWet>=0){panes.forEach(a=>a.length=0);lastWet=-1;glassField.value.image.getContext('2d').clearRect(0,0,gw,gh*4);glassField.value.needsUpdate=true}
  oldBlade=S.wipe;return
 }
 if(!immediate&&lastWet>=0&&now-lastWet>=0&&now-lastWet<1/[15,23,28,32][cfg.q])return
 let dt=lastWet<0?.09:sat(now-lastWet,.001,.16)
 lastWet=now
 const ctx=glassField.value.image.getContext('2d'),rate=S.rain+.177*S.snow
 const size=[.71,1,1.18,1.35][cfg.q]
 ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1-exp(-dt*(3.34+2.7*(1-wet)));ctx.fillStyle='#fff';ctx.fillRect(0,0,gw,gh*4)
 ctx.globalCompositeOperation='source-over'
 for(let j=0;j<4;j++){
  let drops=panes[j],side=j==1?1:j==2?-1:0,base=gh*j
  const cap=round((side?212:162)*size)
  let count=min(cap-drops.length,floor(rate*size*(immediate?190:dt*(j===0?107+S.v*5:67))+waterRandom()))
  for(let n=0;n<count;n++){
   let r=.68+pow(waterRandom(),2.6)*(side?3.1:3.47)
   drops.push({x:waterRandom()*gw,y:waterRandom()*gh,r,v:0,life:1.5+waterRandom()*6.7,swirl:waterRandom()*TAU})
  }
  const tiles=new Map()
  for(let n=drops.length-1;n>=0;n--){
   let a=drops[n]
   if(a.r<.49||a.y>gh-1||a.x<1||a.x>gw-1||a.life<0){
    drops.splice(n,1);continue
   }
   let fall=sat((a.r-2.51)*.58)
   a.v=ease(a.v,fall*(34+a.r*11),4,dt)
   a.life-=dt*(1.3-.59*rate)
   a.r+=dt*(.18*rate-.63*(1-wet)-fall*.58)
   a.x+=dt*a.v*(.085*sin(a.y*.117+a.swirl)+(side?side*S.v*.045:sin(S.t*.48)*.037))
   a.y+=dt*a.v
   if(!j){
    const dx=a.x/gw*2.189,dy=(1-a.y/gh)*1.06-.084
    for(let px of [.624,1.474]){
     let radius=Math.hypot(dx-px,dy),angle=atan2(dy,px-dx)
     if(radius>.171&&radius<.858&&angle>=min(oldBlade,S.wipe)-.036&&angle<=max(oldBlade,S.wipe)+.036){a.r=0;break}
    }
    if(!a.r)continue
   }
   let cell=floor(a.x/10)+floor(a.y/10)*96,other=tiles.get(cell)
   if(other&&Math.hypot(a.x-other.x,a.y-other.y)<a.r+other.r){
    other.r=min(6.4,Math.hypot(other.r,a.r));other.life+=.42;a.r=0;continue
   }
   tiles.set(cell,a)
   let r=a.r,sy=r*(1+.009*a.v)
   ctx.globalAlpha=min(1,a.life*1.6)*min(1,wet*2)
   ctx.drawImage(beadBrush,a.x-r,base+a.y-sy,r*2,sy*2)
  }
  if(!j&&abs(oldBlade-S.wipe)>.005){
   ctx.save();ctx.globalAlpha=.88;ctx.globalCompositeOperation='destination-out'
   ctx.scale(gw/2.189,gh/1.06)
   for(let x of [.624,1.474]){
    ctx.beginPath();ctx.arc(x,.976,.852,PI+min(oldBlade,S.wipe),PI+max(oldBlade,S.wipe))
    ctx.arc(x,.976,.169,PI+max(oldBlade,S.wipe),PI+min(oldBlade,S.wipe),true);ctx.closePath();ctx.fill()
   }
   ctx.restore()
  }
 }
 ctx.globalAlpha=1;oldBlade=S.wipe;glassField.value.needsUpdate=true
}
function makeWindows(){
 createGlassField()
 for(let s=0;s<4;s++){
 let isSide=s==1||s==2,sign=s==1?1:-1,front=s==0
 let params={...uniform,paneWater:glassField,depthImage:u(outer.depthTexture),outerImage:u(outer.texture),mode:u(s),volume:u(fogTex.texture)}
 let m=new T.ShaderMaterial({uniforms:params,side:T.DoubleSide,vertexShader:standardVert,fragmentShader:`
 precision highp float;
 uniform sampler2D outerImage,volume,depthImage,paneWater;uniform float glassWet,storm;
 varying vec2 vUv;uniform float time,speed,rain,wet,night,day,wiper,quality,fog;uniform int mode;uniform vec2 resolution;
 ${noiseGL}
 vec3 drops(vec2 uv,float size,float layer,float falling){
 vec2 g=uv*size;
 vec2 id=floor(g);vec2 q=fract(g)-.5;
 float n=rnd(id+layer),k=rnd(id.yx+layer+32.);
 vec2 center=vec2(n-.5,k-.5)*.639;
 vec2 d=(q-center);
 d.y*=1.-falling*.42;
 float radius=(.032+.105*n*n+.027*falling)*(.86+.18*sin(time*(.35+n)+k*149.));
 float rate=1.-smoothstep(.15+.66*glassWet,.31+.66*glassWet,n);
 float rr=length(d)/radius;
 float a=(1.-smoothstep(.56,1.16,rr))*rate;
 return vec3(d*a/radius,a);
 }
 void main(){
 vec2 screen=gl_FragCoord.xy/resolution;
 bool side=mode==1||mode==2;
 vec2 uv=vUv*vec2(side?2.96:2.113,.991);
 vec3 water=vec3(0.);
 if(glassWet>.005){
   vec2 st=vec2(vUv.x,(float(mode)+clamp(1.-vUv.y,.01,.99))*.25);
   vec2 dx=vec2(.001172,0.),dy=vec2(0.,.000825);
   float h=texture2D(paneWater,st).a;
   vec2 bend=vec2(texture2D(paneWater,st-dx).a-texture2D(paneWater,st+dx).a,texture2D(paneWater,st+dy).a-texture2D(paneWater,st-dy).a);
   float small=side?1.:mode==0?.237:.68;
   vec3 mist=drops(uv,53.,6.,0.)*.61;
   if(quality>.5)mist+=drops(uv,97.,21.,0.)*.356;
   water=vec3(bend*1.13,h)+mist*small*glassWet*(1.-h);
 }
 vec2 warp=water.xy*vec2(.013,.021);
 vec2 p=clamp(screen+warp,vec2(.001),vec2(.999));
 vec3 scene=texture2D(outerImage,p).rgb;
 if(quality>.5){
 float z0=.19/max(.00044,1.00044-texture2D(depthImage,p).r);
 float ao=0.;
 for(int i=0;i<8;i++){
  if(i>3&&quality<1.5)break;float alpha=float(i)*2.3999;
  vec2 v=vec2(cos(alpha),sin(alpha))*(3.+float(i))*clamp(9./z0,.35,2.)/resolution;
  float zd=.19/max(.00044,1.00044-texture2D(depthImage,p+v).r);
  ao+=smoothstep(.015,.24,z0-zd)*(1.-smoothstep(.26,1.36,z0-zd));
 }
 scene*=1.-(quality<1.5?.092:.065)*ao;
 }
 scene+=texture2D(volume,p).rgb;
 vec3 sky=vec3(.47,.65,.76)*(.135+.55*day);
 float rim=max(.0,water.z*.53-water.y-.34);
 scene=mix(scene,sky,.18*clamp(water.z,0.,1.));
 scene*=1.-.19*smoothstep(.08,.68,water.y);
 scene+=rim*vec3(.68,.78,.83)*(.39+night*.23);
 float glaze=pow(abs(vUv.x*2.-1.),7.)+.5*pow(abs(vUv.y*2.-1.),6.);
 scene*=vec3(.968,.984,.994);
 scene+=vec3(.012,.018,.021)*(.245+glaze)+vec3(.035,.044,.048)*glaze*wet;
 gl_FragColor=vec4(scene,1.);
 }`})
 let o=plane(cab,m,isSide?sign*1.037:0,1.305,front?-1.119:isSide?.109:1.485,isSide?2.98:2.189,1.06,front?.565:isSide?0:-.417,isSide?-sign*PI/2:0)
 windows.push(o)
 }
 for(let x of [-.47,.38]){
 let arm=group(cab,x,.895,-1.352);arm.rotation.x=.565
 let rot=group(arm);wipers.push(rot)
 line3(rot,black,[0,0,0],[-.498,.041,.002],.007,7)
 solid(rot,rubber,-.521,.041,0,.64,.015,.012,.005)
 solid(rot,hard,-.52,.041,.009,.225,.013,.009,.004)
 }
}
let flakes,banks
function precipitation(isSnow){
 let seed=rng(isSnow?6029:921),g=new T.BufferGeometry,coords=[]
 for(let i=0;i<(isSnow?24000:12900);i++)coords.push(seed()-.5,seed(),seed()-.5)
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 let obj=at(world,new T.Points(g,new T.ShaderMaterial({uniforms:uniform,defines:{FLURRY:isSnow?1:0},vertexShader:`
 uniform float time,rain,snow,wind,traveled,speed,day,night,storm;uniform vec2 resolution;
 varying float amp,soft,lit;varying vec2 angle;
 void main(){
 float id=fract(position.x*467.28+position.y*338.),r=fract(position.z*57.71+id);
 float fall=FLURRY==1?.52+id*1.17:6.7+id*5.2;
 float field=FLURRY==1?44.:36.;
 vec3 p=position*vec3(field,11.,52.);
 float drag=FLURRY==1?.76+.36*r:.21+.13*r;
 p.y=mod(p.y-time*fall,11.);
 p.z=mod(p.z+traveled+26.,52.)-26.;
 p.x=mod(p.x+wind*drag+.5*field,field)-.5*field;
 if(FLURRY==1){
  p.z+=sin(time*1.43+id*61.)*.398;
  p.x+=sin(time*.61+p.y*1.31+id*14.)*(.38+.51*storm);
  p.y+=storm*sin(.46*p.x+.512*p.z+time*2.8)*.368;
 }
 vec4 view=modelViewMatrix*vec4(p,1.);
 vec3 velocity=mat3(modelViewMatrix)*vec3((1.51+9.01*storm+1.57*rain)*drag,-fall,speed);
 vec4 clip=projectionMatrix*view;gl_Position=clip;
 float d=max(.24,-view.z);
 vec2 motion=velocity.xy+velocity.z*view.xy/d;
 angle=normalize(vec2(motion.x,-motion.y)+vec2(.0001));
 float blur=length(motion)*.009;
 gl_PointSize=clamp(resolution.y*(FLURRY==1?.012+.033*r*r+.024*storm:.026+blur*.46)/d,1.1,FLURRY==1?13.:15.);
 soft=1.-smoothstep(1.4,5.,d);
 float head=exp(-.068*pow(abs(p.x-1.7),2.))*smoothstep(0.,4.,-p.z);
 float pole=exp(-.21*pow(abs(abs(p.x)-7.73),2.));
 lit=(pole*.62+head)*(.27+.89*night+.7*storm);
 amp=smoothstep(1.02,2.,d)*(.34+.61*r)*(1.-smoothstep(16.,26.,d));
 if(FLURRY==0)amp*=.61+.19*rain;
 if(p.y<.05)amp=0.;
 }`,fragmentShader:`
 uniform float day,storm;varying float amp,soft,lit;varying vec2 angle;
 void main(){
  vec2 p=gl_PointCoord-.5;float along=dot(p,angle),side=dot(p,vec2(-angle.y,angle.x));
  float d=FLURRY==1?length(vec2(along,side*(1.+.6*storm))):length(vec2(along,side*4.54));
  float a=(1.-smoothstep(.035,.5,d))*amp;
  vec3 color=mix(vec3(.56,.703,.91),vec3(.926,.966,1.),day)+lit*vec3(1.,.803,.63);
  if(FLURRY==0){a*=.72+along*.7;color*=.74;}
  gl_FragColor=vec4(color,a*(1.-soft*.41));
 }`,transparent:true,depthWrite:false})))
 obj.frustumCulled=false;obj.renderOrder=9;return obj
}
function makeAir(){
 shower=precipitation(false);flakes=precipitation(true)
 const snowMat=std(0xd9e2ec,.894,.004,{bumpMap:tex.grout,bumpScale:.069})
 banks=new T.InstancedMesh(new T.SphereGeometry(1,10,6),snowMat,142)
 banks.frustumCulled=false;banks.receiveShadow=true;world.add(banks)
 let mist=roundTile(128,p=>{let r=rng(741);for(let i=0;i<48;i++){let x=(r()+r())*36+24,y=(r()+r())*37+23;p.globalAlpha=.08+r()*.29;p.drawImage(glowTex.image,x-35,y-35,70,70)}})
 steam=Array.from({length:20},(_,i)=>{let s=at(world,new T.Sprite(new T.SpriteMaterial({color:0xf5dbbd,map:mist,transparent:true,depthWrite:false})));s.renderOrder=2;return s})
}
// Trace the light back through actual footprint intervals. Sampling across the taxi
// softens a window of sun without lighting the entire block as one unit.
function reachSun(dir){
 let sky=0
 for(let dz of [-1.43,-.416,.471,1.35]){
  let direct=1
  for(let bl of blocks.values()){
   if(abs(bl.root.position.z-53)>187)continue
   for(let [x0,x1,z0,z1,top] of bl.footprints){
    let ax=(x0-lanex)/(dir.x||1.e-8),bx=(x1-lanex)/(dir.x||1.e-8)
    let az=(z0+bl.root.position.z-dz)/dir.z,bz=(z1+bl.root.position.z-dz)/dir.z
    let t0=max(0,min(ax,bx),min(az,bz)),t1=min(max(ax,bx),max(az,bz))
    if(t1<t0||t0>120)continue
    direct=min(direct,smooth(-.41,.77,dir.y*t0+1.266-top))
   }
  }
  sky+=.25*direct
 }
 return sky
}
const bandTint=[new T.Color(),new T.Color()]
function cabinIllumination(dt,dir,cloud,day,night,gl){
 let seen=day>.01?reachSun(dir):0
 shadeFactor=ease(shadeFactor,seen,12,dt);uniform.cabinSun.value=shadeFactor
 key.position.copy(dir).multiplyScalar(3.1);key.position.y+=1;key.target.position.y=1;key.color.copy(sun.color)
 key.intensity=.089+day*(.16+(2.31+1.42*gl)*shadeFactor)*(1-.73*cloud)
 room.intensity=.301+day*(.49+.37*shadeFactor)
 for(let j=0;j<2;j++){
  const side=j?1:-1,point=j?passR:passL,band=bandTint[j]
  let nearZ=20,storeZ=20,glowPower=0,head=0
  band.setRGB(0,0,0)
  let bulb=0xffc479,headZ=0
  for(let bl of blocks.values()){
   if(abs(bl.root.position.z-53)>95)continue
   for(let [x,y,z,c]of bl.lamps){
    let p=z+bl.root.position.z
    if(signSide(x)==side&&abs(x)<11&&abs(p)<abs(nearZ)){nearZ=p;bulb=c}
   }
   for(let [x,z,w,c]of bl.windows){
    if(x*side<0)continue
    let rel=z+bl.root.position.z
    let weight=1-smooth(.04,w*.67+2.76,abs(rel))
    if(weight<=0)continue
    if(abs(rel)<abs(storeZ))storeZ=rel
    band.add(sc.copy(shade(c)).multiplyScalar(weight))
    glowPower+=weight
   }
  }
  if(glowPower>.001)band.multiplyScalar(1/glowPower)
  if(j==0)for(let c of cars){
   let rel=S.dist-c.pos
   if(c.l>1&&rel<2.5&&rel> -14){
    let p=(1-smooth(0,10,abs(rel+2.7)))*(c.l==2?1:.37)
    if(p>head){head=p;headZ=rel}
   }
  }
  let lamp=1-smooth(0,8.6,abs(nearZ)),store=min(1,glowPower)
  point.color.copy(shade(bulb)).lerp(band,store*.819*(1-lamp*.691)).lerp(shade(0xd6eaff),head*.87)
  let z=lerp(sat(storeZ,-6,6)*.36,nearZ*.362,lamp)
  point.position.set(side*1.517,1.344+.456*lamp-.571*head,lerp(z,headZ*.356,head))
  point.intensity=.124+(.157+night*1.73)*(store*.8+lamp*1.193+head*1.73)+day*lamp*.15
  let strip=streaks[j]
  strip.position.x=side*(.589-.042*sat(storeZ,-7,7))
  strip.material.opacity=(night*.287*store+.227*lamp*night+gl*.22*shadeFactor)
  strip.material.color.copy(point.color)
 }
}

function atmosphere(dt,immediate=false){
 const c=climates[S.weather],blowing=S.weather===8?1:0
 const blend=(key,target,k)=>S[key]=immediate?target:ease(S[key],target,k,dt)
 blend('storm',blowing,.614)
 blend('rain',c[1],.9)
 blend('cloud',c[3],.68)
 blend('fog',c[4],.57)
 blend('snow',c[5],.86)
 blend('cover',c[6],c[6]>S.cover?.079+.063*S.storm:.054+.15*S.rain)
 const melt=max(0,S.cover-c[6])
 blend('wet',max(c[2],sat(melt*1.51)),S.wet<c[2]?.32:.064)
 blend('glassWet',sat(S.rain*1.31+S.snow*.19),S.glassWet<S.rain?1.32:.183)
 S.wind+=dt*(1.51+9.01*S.storm+1.57*S.rain)*(1+.195*sin(S.t*.86)+.16*cos(S.t*.457))
 uniform.wind.value=S.wind;uniform.storm.value=S.storm;uniform.glassWet.value=S.glassWet
 let h=S.clock/3600,a=(h-6.08)*PI/12,alt=sin(a)*.895
 S.day=smooth(-.195,.273,alt)
 S.gold=exp(-pow((alt-.086)/.207,2))*(1-.72*S.cloud)
 S.night=1-S.day;S.lights=sat(1-smooth(-.166,.302,alt)+(.32*S.rain+.18*S.snow+.54*S.storm+.27*S.fog)*S.day)
 let sunVec=uniform.lightDir.value.set(.62*cos(a),alt,-.85+.46*sin(a)).normalize()
 let night=S.night,day=S.day,gl=S.gold,wet=S.wet,cloud=S.cloud
 S.exposure=ease(S.exposure,1.022+night*.093-cloud*.054,2.6,dt)
 let haze=uniform.haze.value.copy(C(0x253455)).lerp(C(0x98bdd3),day).lerp(C(0xf4a570),gl*.84).lerp(C(0x9aa4af),S.fog*.58)
 haze.lerp(C(0xd0d9de).multiplyScalar(.185+.815*day),S.storm*.94+S.snow*(1-S.storm)*.25)
 world.fog.color.copy(haze);world.fog.density=.00312+.00151*night+S.fog*.028+.00049*cloud+.0301*S.storm+.005*S.rain
 let dir=sunVec.clone()
 uniform.moonDir.value.set(-sunVec.x,.43,-sunVec.z).normalize()
 if(alt<-.079)dir.copy(uniform.moonDir.value)
 dir.y=max(.065,dir.y)
 sun.position.copy(dir).multiplyScalar(74);sun.position.z-=6;sun.target.position.z=-6
 sun.intensity=.166*night+(1-cloud*.82)*day*(2.77+gl*1.68)*(1-.81*S.storm)
 sun.color.copy(C(0x9cbefc)).lerp(C(0xfff2df),day).lerp(C(0xffae5a),gl)
 skyLight.color.copy(C(0x85abf0)).lerp(C(0xe3f0ff),day)
 skyLight.intensity=.243+day*(1.246+.196*S.storm)+.159*gl;skyLight.groundColor.setHex(0x947964)
 let env=alt>.12?tex.wide_street_01:tex.hansaplatz
 world.environment=cab.environment=env;cab.environmentIntensity=.219+.273*day;world.environmentIntensity=.186+.367*day
 room.intensity=.408+.594*day;room.color.setHex(0xb3c6dd)
 uniform.clockHour.value=h
 cabinIllumination(immediate?1:dt,dir,cloud,day,night,gl)
 gaugeLight.intensity=.007+.009*night;cardMat.color.setScalar(.326+.389*day)
 glassLayer.material.opacity=.041+.015*night
 const sweep=max(S.rain,S.snow*.62)
 if(sweep>.047||S.wipeCycle>0){
  S.wipeCycle+=dt*(.239+.634*sweep)
  if(S.wipeCycle>=1)S.wipeCycle=sweep>.047?mod(S.wipeCycle,1):0
 }
 const wave=S.wipeCycle<.812?sin(PI*S.wipeCycle/.812):0
 S.wipe=.018+1.924*wave*wave
 rivulets(immediate)
 uniform.wiper.value=S.wipe
 for(let w of wipers)w.rotation.z=-S.wipe
 for(let k of ['day','night','cloud','rain','wet','snow','cover','fog'])uniform[k].value=S[k]
 uniform.time.value=mod(S.t,8192);uniform.quality.value=cfg.q;uniform.traveled.value=mod(S.dist,60000);uniform.speed.value=S.v;uniform.sunset.value=gl
 const budget=.47+.53*scale
 shower.visible=S.rain>.014;shower.geometry.setDrawRange(0,floor(S.rain*[5600,8300,10400,12800][cfg.q]*budget))
 flakes.visible=S.snow>.012;flakes.geometry.setDrawRange(0,floor(S.snow*(.64+.36*S.storm)*[11200,16300,20700,24000][cfg.q]*budget))
 banks.count=0
 if(S.cover>.054){
  for(let bl of blocks.values()){
   let z0=bl.root.position.z
   if(abs(z0-53)>114)continue
   for(let side of [-1,1])for(let j=0;j<14;j++){
    let Z=z0-12-j*6.24,r=hash(j*938+bl.i*71+side)
    if(abs(Z)<57)stamp(banks,side*(9.093-.141*r),-.039,Z,.35+r*.287,(.238+.116*r)*S.cover,3.78)
   }
   for(let c of bl.parked){
    if(abs(c.x)>9.3||abs(z0+c.z)>44)continue
    for(let end of [-1,1])stamp(banks,c.x,-.053,z0+c.z+end*(carLength(c.id)*.53),1.23,.277*S.cover,.737,c.angle||0)
   }
  }
 }
 banks.visible=!!banks.count;banks.instanceMatrix.needsUpdate=true
 for(let i=0;i<steam.length;i++){
 let s=steam[i],f=mod(S.t*.341+i/10,1),k=i<10?1:-1,dist=mod(S.dist-FIRST-(k==1?24:65)+BLOCK*.5,BLOCK)-BLOCK*.5
 s.position.set(k*8.699+sin(i*8+f*3)*f*.65,.18+f*3.2,dist+f*.63+cos(i*7)*.23);s.scale.set(1.012+f*2,1.526+f*2,1)
 s.visible=abs(dist)<42;s.material.opacity=.221*sin(PI*f)*(.58+.4*night)
 }
}
const postCam=new T.OrthographicCamera(-1,1,1,-1,0,1),passV=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`
function pass(frag,uniforms){let m=new T.Mesh(uniplane,new T.ShaderMaterial({uniforms,vertexShader:passV,fragmentShader:frag,depthTest:false,depthWrite:false}));m.frustumCulled=false;return m}
let film,glowPass,invView=u(new T.Matrix4),eyePos=u(V()),bloomRT=rt(1,1),expU=u(1)
function makePost(){
 volMesh=pass(`
 varying vec2 vUv;uniform sampler2D depthMap,shadowTex;uniform mat4 inv,ws;uniform vec3 eye,lightDir,moonDir;uniform float fog,quality,day,sunset,night,traveled,storm,wind,snow;
 ${noiseGL}
 void main(){
 float depth=texture2D(depthMap,vUv).r;
 vec4 farP=inv*vec4(vUv*2.-1.,depth*2.-1.,1.);
 vec3 dir=farP.xyz/farP.w-eye;float d=min(45.,length(dir));
 dir=normalize(dir);float stepN=quality<.5?4.:quality<1.5?7.:quality<2.5?12.:20.;
 vec3 color=vec3(0.);float r=rnd(gl_FragCoord.xy);
 float toward=max(0.,dot(dir,mix(lightDir,moonDir,night)));
 for(int i=0;i<20;i++){
 if(float(i)>=stepN)break;
 float t=(float(i)+r)*d/stepN;
 vec3 pos=eye+dir*t;
 vec4 s=ws*vec4(pos,1.);vec3 p=s.xyz/s.w;
 float vis=1.;
 if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){
 vec4 b=texture2D(shadowTex,p.xy);
 vis=step(p.z-.0007,dot(b,vec4(.99609375,.00389099,.0000152,.0000000596)));}
 float air=exp(-.042*t);
 color+=vis*air*mix(vec3(.13,.19,.31),vec3(1.,.93,.76),day)*(.00029+.00059*day+.003*fog+.003*sunset)*(1.+pow(toward,10.)*4.8);
 float k=sign(pos.x); float along=mod(pos.z-traveled+42.,106.)-106.;float dz=mod(along+(k>0.?14.1:11.1)+12.93,25.86)-12.93;
 float ll=length(vec2(abs(pos.x)-7.73,dz));
 color+=vec3(1.,.631,.29)*max(0.,1.-ll*.386)*smoothstep(0.,5.,pos.y)*(1.-smoothstep(5.8,7.,pos.y))*night*(.009+.026*fog);
 if(storm>.01){
  vec2 drift=vec2(pos.x-wind*1.31,pos.z-traveled)*vec2(.124,.641);
  float plume=qu(drift+vec2(0.,pos.y*1.13));
  float density=storm*(.0029+.024*exp(-1.73*abs(pos.y-.35)))*smoothstep(.24,.81,plume);
  color+=vec3(.68,.742,.813)*(.22+.64*day)*density;
  color+=vec3(1.,.71,.39)*storm*max(0.,1.-ll*.371)*smoothstep(0.,4.,pos.y)*.042;
 }
 }
 gl_FragColor=vec4(color*d/stepN,1.);
 }`,{...uniform,depthMap:u(outer.depthTexture),shadowTex:sunShadow,inv:invView,ws:shadowSpace,eye:eyePos})
 glowPass=pass(`
 varying vec2 vUv;uniform sampler2D img;uniform vec2 resolution;
 void main(){vec3 a=vec3(0.);for(int i=0;i<9;i++){
 vec2 o=vec2(float(i%3-1),float(i/3-1))*1.43/resolution;
 vec3 c=texture2D(img,vUv+o).rgb;a+=max(vec3(0),c-.67);}
 gl_FragColor=vec4(a/9.,1.);}
 `,{resolution:uniform.resolution,img:u(frame.texture)})
 film=pass(`
 varying vec2 vUv;uniform sampler2D img,glare;uniform float exposure,quality,night;uniform vec2 resolution;
 ${noiseGL}
 vec3 tone(vec3 c){return clamp((c*(1.94*c+.11))/(c*(1.99*c+.72)+.161),0.,1.);}
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
 vec2 uv=vUv,px=1./resolution;vec3 orig=texture2D(img,uv).rgb;
 float a=luma(orig),n=luma(texture2D(img,uv+vec2(0,px.y)).rgb),s=luma(texture2D(img,uv-vec2(0,px.y)).rgb);
 float e=luma(texture2D(img,uv+vec2(px.x,0)).rgb),w=luma(texture2D(img,uv-vec2(px.x,0)).rgb);
 vec2 dir=vec2(n-s,w-e);float amount=smoothstep(.025,.31,length(dir));
 dir=dir/(length(dir)+.0006)*px*.68;
 vec3 c=mix(orig,(texture2D(img,uv+dir).rgb+texture2D(img,uv-dir).rgb)*.5,.54*amount);
 vec3 glow=texture2D(glare,uv).rgb;
 for(int i=0;i<8;i++){float an=float(i)*2.39996;vec2 delta=vec2(sin(an),cos(an))*px*(4.+float(i)*1.45);glow+=texture2D(glare,uv+delta).rgb;}
 c+=glow*(.018+.017*night);
 if(quality>.5){
  vec3 surround=texture2D(img,uv+vec2(px.x,0)).rgb+texture2D(img,uv-vec2(px.x,0)).rgb+texture2D(img,uv+vec2(0,px.y)).rgb+texture2D(img,uv-vec2(0,px.y)).rgb;
  c+=clamp(orig-.25*surround,vec3(-.05),vec3(.075))*(.156+.038*quality);
 }

 vec2 d=vUv-.5;
 c*=exposure*(1.-.61*dot(d,d));c=max(vec3(0.),c);
 c=tone(c);c=mix(vec3(luma(c)),c,1.062);c=pow(max(c,vec3(0.)),vec3(.454545));
 c=mix(c,c*vec3(.93,1.005,1.051)+vec3(.009,.016,.023),.8*night);
 c+=(rnd(gl_FragCoord.xy)-.5)*.015;
 gl_FragColor=vec4(c,1.);
 }`,{...uniform,img:u(frame.texture),glare:u(bloomRT.texture),exposure:expU})
}
let veil=u(null),cloudGPU=false
function densityTexture(data,size){
 const a=new T.Data3DTexture(data,size,size,size)
 a.format=T.RedFormat;a.type=T.UnsignedByteType
 a.minFilter=a.magFilter=T.LinearFilter;a.wrapS=a.wrapR=a.wrapT=T.RepeatWrapping;a.unpackAlignment=1;a.needsUpdate=true;return a
}
async function prepareSkyField(){
 let r=rng(827);veil.value=densityTexture(Uint8Array.from({length:32768},()=>r()*255),32)
 if(!navigator.gpu)return
 let device
 try{
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'})
 if(!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter||/swiftshader|llvmpipe/i.test(adapter.info?.architecture||''))return
 device=await adapter.requestDevice()
 let N=96,sz=N*N*N*4
 const kernel=device.createShaderModule({code:`
 @group(0) @binding(0) var<storage,read_write> result: array<f32>;
 fn hash3(k:vec3u)->f32{
 var m=k.x*1597334677u+k.y*3812015801u+k.z*2798796415u;
 m=(m^(m>>16u))*2246822519u; m=(m^(m>>13u))*3266489917u;
 return f32(m^(m>>16u))/4294967296.;
 }
 fn n(p:vec3f,res:u32)->f32{
 let q=p*f32(res);let a=vec3u(floor(q));let f=fract(q);
 let b=f*f*(vec3f(3.)-2.*f);
 var v=0.;
 for(var i=0u;i<8u;i++){
 let d=vec3u(i&1u,(i>>1u)&1u,i>>2u);
 let m=mix(vec3f(1.)-b,b,vec3f(d));
 v+=m.x*m.y*m.z*hash3((a+d)%vec3u(res));
 }
 return v;
 }
 @compute @workgroup_size(4,4,4)
 fn build(@builtin(global_invocation_id) id:vec3u){
 let p=vec3f(id)/96.;
 let f=n(p,6u)*.47+n(p,12u)*.29+n(p,24u)*.15+n(p,48u)*.09;
 result[id.x+96u*id.y+9216u*id.z]=clamp(.5+(f-.5)*1.52,0.,1.);
 }`})
 let pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:kernel,entryPoint:'build'}})
 let out=device.createBuffer({size:sz,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),staging=device.createBuffer({size:sz,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
 let bg=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:out}}]})
 let cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
 pass.setPipeline(pipeline);pass.setBindGroup(0,bg);pass.dispatchWorkgroups(24,24,24);pass.end()
 cmd.copyBufferToBuffer(out,0,staging,0,sz);device.queue.submit([cmd.finish()])
 await staging.mapAsync(GPUMapMode.READ)
 let data=Uint8Array.from(new Float32Array(staging.getMappedRange()),x=>x*255)
 staging.unmap();out.destroy();staging.destroy()
 let old=veil.value;veil.value=densityTexture(data,N);old.dispose();cloudGPU=true
 }catch{}finally{device?.destroy()}
}


// tags
// Read bounded tag regions directly from local files. Never buffer the audio
// stream for metadata. Only the current cover is decoded at display size.
const tagIndex=new WeakMap()
let tagRevision=0
async function readTags(f,withCover=false){
 const result={},limit=8*1024*1024
 const read=async(off,n)=>new Uint8Array(await f.slice(off,off+min(n,limit)).arrayBuffer())
 const latin=new TextDecoder('windows-1252'),unicode=new TextDecoder()
 const key=(a,p,n)=>latin.decode(a.subarray(p,p+n))
 const word=(a,p)=>a[p]*16777216+a[p+1]*65536+a[p+2]*256+a[p+3]
 const syn=(a,p)=>a[p]*2097152+a[p+1]*16384+a[p+2]*128+a[p+3]
 const field=(k,v)=>{if(k&&v&&!result[k])result[k]=v.replace(/\0+/g,' ').trim().slice(0,420)}
 const cover=bytes=>{
  if(!withCover||!bytes.length||bytes.length>limit||result.art)return
  let type=bytes[0]===255&&bytes[1]===216?'image/jpeg':bytes[0]===137&&key(bytes,1,3)==='PNG'?'image/png':key(bytes,0,4)==='RIFF'?'image/webp':key(bytes,0,3)==='GIF'?'image/gif':''
  if(type)result.art=new Blob([bytes],{type})
 }
 const decode=(a,p,n,t)=>new TextDecoder(['windows-1252',a[p]===254?'utf-16be':'utf-16le','utf-16be','utf-8'][t]||'utf-8').decode(a.subarray(p,n))
 const stop=(a,i,t)=>{
  let step=t==1||t==2?2:1
  while(i<a.length&&(a[i]||step===2&&a[i+1]))i+=step
  return i+step
 }
 const comments=a=>{
  const dv=new DataView(a.buffer,a.byteOffset,a.byteLength)
  let i=dv.getUint32(0,true)+4,n=dv.getUint32(i,true);i+=4
  for(let j=0;j<min(n,200)&&i+4<a.length;j++){
   let len=dv.getUint32(i,true);i+=4
   if(len<2048){let v=unicode.decode(a.subarray(i,i+len)),end=v.indexOf('=')
    if(end>0)field(({title:'title',album:'album',artist:'artist'})[v.slice(0,end).toLowerCase()],v.slice(end+1))}
   i+=len
  }
 }
 try{
  let head=await read(0,38)
  if(key(head,0,3)==='ID3'&&head[3]>=2&&head[3]<=4){
   let v=head[3],short=v===2,size=min(syn(head,6),limit)
   let a=await read(10,withCover?size:min(size,196608))
   let i=head[5]&64?(v==4?syn(a,0):word(a,0)+4):0
   for(let n=0;n<300&&i+10<=a.length&&a[i];n++){
    const k=key(a,i,short?3:4),len=short?a[i+3]*65536+a[i+4]*256+a[i+5]:v===4?syn(a,i+4):word(a,i+4)
    i+=short?6:10
    if(len<=0||i+len>size)break
    if(i+len>a.length){if(i+len<size&&i+len<limit)a=await read(10,size);else break}
    const target=({TT2:'title',TIT2:'title',TPE1:'artist',TP1:'artist',TALB:'album',TAL:'album'})[k]
    if(target)field(target,decode(a,i+1,min(i+len,i+4096),a[i]))
    if(withCover&&(k==='APIC'||k==='PIC')){
     const picture=a.subarray(i,i+len)
     let type=short?4:stop(picture,1,0)
     if(picture[type]===3)delete result.art
     let data=picture.subarray(stop(picture,type+1,picture[0]))
     if(head[5]&128)data=data.filter((v,j)=>v!==0||data[j-1]!==255)
     cover(data)
    }
    i+=len
   }
  }else if(key(head,0,4)==='fLaC'){
   let i=4
   for(let count=0;count<32&&i+4<f.size;count++){
    const h=await read(i,4),kind=h[0]&127,n=word(h,0)&16777215;i+=4
    if(kind===4&&n<=limit)comments(await read(i,n))
    if(kind===6&&withCover&&n<=limit){
     let b=await read(i,n),p=8+word(b,4);p+=20+word(b,p);cover(b.subarray(p+4,p+4+word(b,p)))
    }
    if(h[0]&128)break;i+=n
   }
  }else if(key(head,4,4)==='ftyp'){
   let i=0
   for(let j=0;j<36&&i+8<f.size;j++){
    const h=await read(i,16),n=word(h,0)
    if(key(h,4,4)==='moov'){
     let a=await read(i,n)
     for(let b=4;b+24<=a.length;b++){
      if(a[b]!==169&&a[b]!==99)continue
      let type=key(a,b,4),k=({'©nam':'title','©ART':'artist','©alb':'album',covr:'cover'})[type]
      if(!k||key(a,b+8,4)!=='data')continue
      let end=b+4+word(a,b+4)
      if(end>a.length||end<b+20)continue
      if(k==='cover')cover(a.subarray(b+20,end));else field(k,unicode.decode(a.subarray(b+20,min(end,b+4116))))
      b=end-1
     }
     break
    }
    if(n<8)break;i+=n
   }
  }else if(key(head,0,4)==='OggS'){
   let a=await read(0,65536)
   for(let j=0;j<a.length-8;j++)if(a[j]===79&&key(a,j,8)==='OpusTags'||a[j]===3&&key(a,j+1,6)==='vorbis'){comments(a.subarray(j+(a[j]===3?7:8)));break}
  }
  if(!result.title&&/\.mp3$/i.test(f.name)&&f.size>128){
   let t=await read(f.size-128,128)
   if(key(t,0,3)==='TAG')for(let [i,k]of ['title','artist','album'].entries())field(k,key(t,3+30*i,30))
  }
 }catch{} // Unreadable tags must not prevent playback.
 return result
}
function tagsFor(file){
 if(!file)return {}
 if(!tagIndex.has(file)){
  let info={};tagIndex.set(file,info)
  readTags(file).then(t=>{Object.assign(info,t);tagRevision++})
 }
 return tagIndex.get(file)
}


// music
// Media is streamed by the browser. Only the current track has a live object URL.
function bindMusic(){
 const player=new Audio()
 const soundtrack={name:'music.mp3'}
 let unlock=null
 function clearUnlock(){unlock?.abort();unlock=null}
 function waitForGesture(){
  if(unlock)return
  unlock=new AbortController()
  const resume=e=>{
   if(!e.isTrusted||e.repeat||e.target.closest?.('#playTrack'))return
   clearUnlock()
   if(file()===soundtrack&&player.paused)attempt()
  }
  for(const event of ['pointerdown','touchend','keydown','click'])
   window.addEventListener(event,resume,{capture:true,signal:unlock.signal})
 }
 const ui=$('musicHint'),deck=$('deck'),title=$('nowPlaying'),label=$('trackTitle'),mode=$('titleMode')
 let files=[],order=[],cursor=0,source='',repeating=false,shuffle=false,hideAfter=0,failures=0,epoch=0,fresh=false,finished=false
 const put=(k,v)=>{try{localStorage.setItem('afterhours.music.'+k,v)}catch{}}
 const get=(k,f)=>{try{return localStorage.getItem('afterhours.music.'+k)??f}catch{return f}}
 const format=t=>{t=Number.isFinite(t)?Math.floor(t):0;return floor(t/60)+':'+pad(t%60)}
 const toggle=(btn,on)=>btn.setAttribute('aria-pressed',String(on))
 let artwork=null
 const file=()=>files[order[cursor]]
 const position=()=>'Track '+(cursor+1)+' of '+order.length
 mode.value=get('name','change');if(!mode.value)mode.value='change'
 $('musicVolume').value=get('volume',65)
 const shortcut=$('musicKey'),hold=$('holdTime'),raising=$('autoRaise')
 for(let char of 'pabcdegijklnoqstuvxyz')shortcut.add(new Option(char.toUpperCase(),char))
 shortcut.value=get('key','p')
 function bindKey(){
  musicKey=shortcut.value||'p';shortcut.value=musicKey
  let label=musicKey.toUpperCase(),hint='Music player ('+label+')'
  $('keyHint').textContent=$('keyLegend').textContent=label
  $('btnmusic').dataset.hint=hint;$('btnmusic').setAttribute('aria-label',hint);put('key',musicKey)
 }
 shortcut.onchange=bindKey;bindKey()
 hold.value=get('hold','10')
 hold.oninput=()=>{$('holdLabel').textContent=hold.value+' s';put('hold',hold.value)}
 hold.oninput()
 raising.value=get('auto','yes')==='no'?'no':'yes'
 raising.onchange=()=>{put('auto',raising.value);if(raising.value==='no'&&(autoPlayer||queuedGlance))showHandheld(false)}
 $('openPlayer').onclick=()=>showHandheld(true)
 $('musicSettings').onclick=()=>setMenu('music')
 function setVolume(){
  let value=+$('musicVolume').value
  player.volume=value/100;$('musicLevel').textContent=value+'%';put('volume',value)
 }
 setVolume();$('musicVolume').oninput=setVolume
 function showTitle(change=false){
  clearTimeout(hideAfter)
  if(!file()||mode.value==='never'||(mode.value==='change'&&!change)){
    title.hidden=true;label.textContent='';return
  }
  label.textContent=file().name;title.hidden=false
  if(mode.value==='change')hideAfter=setTimeout(()=>{title.hidden=true;label.textContent=''},5200)
 }
 mode.onchange=()=>{put('name',mode.value);showTitle(false)}
 function status(){
  let on=!player.paused&&!player.ended,b=$('playTrack')
  b.innerHTML=icon(on?'pause':'play');b.title=on?'Pause':'Play';b.setAttribute('aria-label',b.title)
  $('btnmusic').classList.toggle('playing',on);title.classList.toggle('active',on)
 }
 function progress(){
  let t=player.currentTime,d=player.duration
  $('seekTrack').value=d&&isFinite(d)?Math.round(1000*t/d):0
  $('seekTrack').disabled=!isFinite(d)||!d
  $('elapsed').textContent=format(t);$('trackLength').textContent=format(d)
 }
 $('seekTrack').oninput=e=>{if(isFinite(player.duration))player.currentTime=player.duration*(+e.target.value/1000)}
 function attempt(){
  const token=epoch
  player.play().catch(err=>{
   if(token!==epoch||err.name==='AbortError')return
   if(err.name==='NotAllowedError'){
    ui.textContent='Press Play to start the music.'
    if(file()===soundtrack)waitForGesture()
    status();return
   }
   if(!player.error)skipBad(token)
  })
 }
 function skipBad(token){
  if(token!==epoch)return
  ++epoch
  if(file()===soundtrack){
   release();files=[];order=[];deck.hidden=true;showTitle()
   ui.textContent='Choose a file or folder to play your own music.'
   status();return
  }
  if(++failures>=order.length){ui.textContent='These tracks could not play. Try another file or folder.';deck.hidden=true;release();showTitle(false);title.hidden=true;return}
  ui.textContent='Skipping an unreadable track…'
  const next=epoch
  setTimeout(()=>{if(epoch===next)loadAt(cursor+1)},180)
 }
 function release(){
  clearUnlock();player.loop=false
  if(artwork)artwork.close?.();artwork=null;tagRevision++
  player.onerror=null;player.pause();player.removeAttribute('src');player.load()
  if(source)URL.revokeObjectURL(source);source=''
 }
 function loadAt(j){
  if(!order.length)return
  const token=++epoch
  release();cursor=mod(j,order.length);fresh=true;finished=false
  ui.textContent=position();label.textContent='';title.hidden=true
  player.onerror=()=>skipBad(token)
  if(file()===soundtrack){
   player.loop=repeating
   player.src='assets/music.mp3'
   progress();attempt();return
  }
  source=URL.createObjectURL(file());player.src=source
  progress();attempt()
  const current=file()
  readTags(current,true).then(async data=>{
   if(token!==epoch)return
   const {art,...labels}=data
   tagIndex.set(current,labels);tagRevision++
   if(art)try{
    const cover=await createImageBitmap(art,{resizeWidth:352,resizeQuality:'high'})
    if(token!==epoch){cover.close();return}
    artwork=cover;tagRevision++
   }catch{}
  })
 }
 function arrange(fixed=-1){
  order=files.map((v,i)=>i)
  if(shuffle){
   if(fixed>=0)order.splice(fixed,1)
   for(let i=order.length-1;i>0;i--){
    let j=floor(Math.random()*(i+1)),tmp=order[i];order[i]=order[j];order[j]=tmp
   }
   if(fixed>=0)order.unshift(fixed)
  }
  cursor=fixed<0?0:order.indexOf(fixed)
  if(files.length)ui.textContent=position()
 }
 function select(input,folder=false){
  const tracks=Array.from(input.files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|flac|ogg|opus|wav|weba)$/i.test(f.name))
  input.value=''
  if(!tracks.length){say('No audio files found');return}
  if(folder){const compare=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});tracks.sort((a,b)=>compare.compare(a.webkitRelativePath,b.webkitRelativePath))}
  if(!$('music').hidden)setMenu()
  trackPanel=false;pageStart=0
  if(file()===soundtrack){repeating=false;toggle($('repeatTracks'),false)}
  files=tracks;failures=0;arrange()
  deck.hidden=false;loadAt(0)
 }
 $('loadFiles').onclick=()=>$('musicFiles').click()
 $('loadFolder').onclick=()=>$('musicFolder').click()
 $('musicFiles').onchange=e=>select(e.target)
 $('musicFolder').onchange=e=>select(e.target,true)
 $('previousTrack').onclick=()=>{failures=0;loadAt(cursor-1)}
 $('nextTrack').onclick=()=>{failures=0;loadAt(cursor+1)}
 $('playTrack').onclick=()=>{if(finished)loadAt(0);else if(player.paused)attempt();else player.pause()}
 $('shuffleTracks').onclick=()=>{shuffle=!shuffle;toggle($('shuffleTracks'),shuffle);arrange(order[cursor])}
 $('repeatTracks').onclick=()=>{repeating=!repeating;player.loop=file()===soundtrack&&repeating;toggle($('repeatTracks'),repeating)}
 for(let [name,key]of Object.entries({previousTrack:'prev',nextTrack:'next',shuffleTracks:'shuffle',repeatTracks:'repeat',loadFiles:'file',loadFolder:'folder'}))$(name).innerHTML=icon(key)+$(name).innerHTML
 player.onplaying=()=>{clearUnlock();failures=0;status();ui.textContent=position();if(fresh){showTitle(true);if(file()!==soundtrack)glance()}fresh=false}
 player.onpause=status;player.ontimeupdate=progress;player.onloadedmetadata=progress
 player.onended=()=>{
  if(cursor+1<order.length||repeating)loadAt(cursor+1)
  else{finished=true;status();ui.textContent='End of playlist';if(mode.value!=='always')showTitle(false)}
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted){++epoch;release()}})
 pocket={
  state:()=>({builtIn:file()===soundtrack,current:file(),count:order.length,index:cursor,playing:!player.paused&&!player.ended,elapsed:player.currentTime,duration:isFinite(player.duration)?player.duration:0,volume:round(player.volume*100),shuffle,repeat:repeating,ended:finished,art:artwork,status:ui.textContent.startsWith('Track ')?'':ui.textContent}),
  item:i=>files[order[i]],format,select:i=>{failures=0;loadAt(i)},
  volume:v=>{$('musicVolume').value=sat(v,0,100);setVolume()},
  seek:q=>{if(isFinite(player.duration)&&player.duration>0){finished=false;player.currentTime=q*player.duration}}
 }
 if(typeof PACKS!=='undefined'){
  files=[soundtrack];tagIndex.set(soundtrack,{})
  repeating=true;toggle($('repeatTracks'),true)
  deck.hidden=false;arrange();loadAt(0)
 }
 status()
}


// handheld
// The player and watch share a clear space in front of the passenger.
// Only one hand can occupy it. Music continues independently of either hand.
let pocket,playerRoot,screenTex,playCap,keys3D={},playerScene,deviceSun,deviceFill,deviceSide
let handheldT=0,showPlayer=false,autoPlayer=false,autoSince=null,queuedGlance=false
let trackPanel=false,pageStart=0,playerStamp='',musicKey='p',downKey='',downUntil=0
const playerRay=new T.Raycaster(),faceInverse=new T.Matrix4(),frontPlane=new T.Plane(V(0,0,1),-.0118)
const deviceZ=.25
function invalidateScreen(){playerStamp=''}
function showHandheld(on,automatic=false){
 if(on){
  if(automatic&&(open||!$('settings').hidden||!$('weather').hidden||!$('music').hidden)){
   queuedGlance=true;return
  }
  if(!automatic&&open)toggleWatch(false)
  if(automatic&&showPlayer&&!autoPlayer){invalidateScreen();return}
  if(!automatic)setMenu()
  if(!showPlayer){trackPanel=false;pageStart=0}
 }
 showPlayer=on;autoPlayer=on&&automatic;autoSince=null;queuedGlance=false
 $('btnmusic').setAttribute('aria-pressed',String(on))
 invalidateScreen()
}
function takeControl(){autoPlayer=false;autoSince=null;queuedGlance=false}
function glance(){
 if($('autoRaise').value==='yes')showHandheld(true,true)
 else invalidateScreen()
}
function deviceMotion(dt){
 if(queuedGlance&&!open&&$('settings').hidden&&$('weather').hidden&&$('music').hidden)showHandheld(true,true)
 const now=performance.now()
 if(autoPlayer&&handheldT>=1){
  if(autoSince==null)autoSince=now
  if(now-autoSince>=1000*Number($('holdTime').value))showHandheld(false)
 }
 if(showPlayer&&watchT<=.0001)handheldT=min(1,handheldT+dt*1.61)
 else handheldT=max(0,handheldT-dt*1.95)
}
// Machined graphite chassis with a warm metal bezel and independent moving keys.
function makePlayer(){
 playerScene=new T.Scene()
 deviceSun=at(playerScene,new T.DirectionalLight(0xffefcd,1.44),-.74,2,1)
 deviceFill=at(playerScene,new T.HemisphereLight(0xeaf4ff,0xab8471,1.2))
 deviceSide=at(playerScene,new T.PointLight(0xffbd69,.024,.69))
 playerRoot=group(playerScene)
 const frame=group(playerRoot),lip=std(0xb5b3a9,.255,.855),body=std(0x343940,.336,.681),edge=std(0x0b0c11,.226,.539)
 const champagne=std(0xdb9b4f,.26,.77),matte=std(0x232a31,.499,.277)
 const skin=procTex(128,512,(c,w,h)=>{
  let r=rng(813);c.fillStyle='#f8f8f8';c.fillRect(0,0,w,h)
  for(let j=0;j<512;j++){c.fillStyle='rgba(0,0,0,'+r()*.183+')';c.fillRect(0,j,w,1)}
 })
 body.map=skin
 solid(frame,body,0,0,0,.116,.187,.018,.0085,4)
 solid(frame,lip,0,0,.001,.1167,.1877,.013,.0064,4)
 solid(frame,edge,0,0,.005,.1158,.1868,.009,.004,4)
 solid(frame,body,0,0,.007,.1143,.1854,.006,.0029,4)
 solid(frame,black,0,.021,.0097,.1052,.1252,.0026,.0012)
 solid(frame,lip,0,.021,.01023,.1028,.12276,.002,.0009)
 solid(frame,edge,0,.021,.0108,.1022,.1222,.0015,.0007)
 screenTex=procTex(600,720,()=>{})
 screenTex.generateMipmaps=true;screenTex.anisotropy=4
 let oled=photo(playerRoot,screenTex,0,.021,.01167,.1,.12)
 oled.material.color.setScalar(1.07)
 // A shallow glare on the cover glass, kept outside the display's hit plane.
 let glassMat=glass(0x879dae,.064,.14)
 glassMat.envMapIntensity=.63;plane(playerRoot,glassMat,0,.021,.01177,.101,.121)
 const engrave=procTex(640,64,(c,w,h)=>{
  c.fillStyle='#14191f';c.fillRect(0,0,w,h)
  font(c,'A U R E L I A',195,34,44,'#ddd3b8','center','Arial')
  font(c,'M 7',516,34,41,'#eda758')
 })
 photo(frame,engrave,0,.0873,.01022,.053,.0053).material.color.setScalar(.64)
 for(let k of [-1,1]){
  for(let y of [-.0868,.087]){
   let screw=cyl(frame,nickel,k*.049,y,.0101,.00165,.0007,12)
   screw.rotation.x=PI/2
   solid(frame,edge,k*.049,y,.0106,.0021,.00036,.00016).rotation.z=k*.74
  }
  for(let j=0;j<2;j++)solid(frame,k<0?lip:champagne,k*.0585,.036-j*.022,.001,.0037,.017,.006,.0016)
 }
 for(let j=0;j<12;j++)cyl(frame,edge,(j-5.5)*.00291,-.086,.01019,.00076,.00049,10).rotation.x=PI/2
 for(let k of [-1,0,1]){
  let x=k*.034,y=-.0624,r=k?.0119:.016
  let cap=keys3D[k+1]=group(playerRoot,x,y,.0103)
  cyl(frame,black,x,y,.0105,r+.0017,.001,42).rotation.x=PI/2
  ring(frame,k?lip:champagne,x,y,.0113,r+.001,.00046,56)
  cyl(cap,k?body:champagne,0,0,.0013,r,.0029,56).rotation.x=PI/2
  cyl(cap,k?matte:std(0xd89242,.36,.36,{emissive:0x5c2906,emissiveIntensity:.6}),0,0,.00237,r-.00066,.001,56).rotation.x=PI/2
  let tex=roundTile(128,()=>{})
  let glyph=plane(cap,flat(0xffffff,{map:tex,transparent:true,depthWrite:false}),0,0,.003,.016,.016)
  glyph.renderOrder=9
  if(k)drawGlyph(tex,k,false);else playCap=tex
 }
 // Headphone jack and braided cable curve around the away side of the case.
 cyl(frame,black,-.036,.095,-.003,.0044,.012,18)
 cyl(frame,champagne,-.036,.098,-.003,.0047,.0024,18)
 cyl(frame,rubber,-.036,.104,-.003,.0033,.009,16)
 pipe(frame,rubber,[[-.036,.108,-.003],[-.044,.115,-.017],[-.081,.084,-.048],[-.109,.007,-.049],[-.119,-.086,-.017],[-.125,-.191,.013]],.00137,48)
 bake(frame,false)
 // The hand uses the matched, mirrored passenger rig, with the wrist and
 // thumb posed against the right-hand side of this taller object.
 const right=group(playerRoot);right.scale.x=-1
 const grip=actor(0,0,0xffffff,true),b=grip.b
 right.add(grip.body);grip.body.updateWorldMatrix(true,true)
 let center=b.hand_l.getWorldPosition(V()),y=b.middle_01_l.getWorldPosition(V()).sub(center).normalize()
 let x=b.index_01_l.getWorldPosition(V()).sub(b.pinky_01_l.getWorldPosition(V())).normalize()
 // Resolve the rest pose in the unreflected wrist frame.
 center.x*=-1;x.x*=-1;y.x*=-1
 let z=x.clone().cross(y).normalize();x=y.clone().cross(z)
 let rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()
 let turn=new T.Quaternion().setFromEuler(new T.Euler(-.07,-.124,-.86,'ZYX'))
 grip.body.quaternion.copy(turn.multiply(rot))
 grip.body.position.copy(center).applyQuaternion(grip.body.quaternion).negate().add(V(-.068,-.078,-.039))
 for(let digit of ['index','middle','ring','pinky']){
  b[digit+'_01_l'].quaternion.setFromAxisAngle(x,.245)
  b[digit+'_02_l'].quaternion.setFromAxisAngle(x,.755)
  b[digit+'_03_l'].quaternion.setFromAxisAngle(x,.744)
 }
 b.thumb_01_l.quaternion.setFromAxisAngle(y,-.89);b.thumb_01_l.rotateOnWorldAxis(z,.25)
 let sleeve=group(right,-.111,-.143,-.035);sleeve.rotation.z=-.608
 let knit=std(0x454954,.9,0,{map:tex.tweed})
 cyl(sleeve,knit,0,-.077,0,.066,.213,36,.043)
 for(let j=0;j<7;j++)cyl(sleeve,tweed,0,.024+.0038*j,0,.043,.0039,34)
 bake(sleeve,false);playerRoot.visible=false
}
function drawGlyph(tex,side,playing){
 let q=tex.image.getContext('2d');q.clearRect(0,0,128,128)
 q.save();q.translate(64,64);q.fillStyle=side?'#f8eddd':'#15151b'
 if(side<0)q.scale(-1,1)
 if(side||!playing){
  q.beginPath();q.moveTo(-28,-35);q.lineTo(29,0);q.lineTo(-28,35);q.fill()
  if(side)q.fillRect(27,-34,11,68)
 }else{q.fillRect(-27,-34,19,68);q.fillRect(9,-34,19,68)}
 q.restore();tex.needsUpdate=true
}
function movePlayer(){
 const t=S.t,r=smooth(0,1,handheldT),lift=sin(PI*r)
 playerRoot.visible=r>.0001
 if(!playerRoot.visible)return
 let z=deviceZ+.069*max(0,.88-cam.aspect)+.061*max(0,.84-height/780)
 const sx=min(.019,max(0,(cam.aspect-.5)*.05))
 z=max(z,.153/max(.25,cam.aspect))
 playerRoot.position.set(.216+(sx-.216)*r+.023*lift+.00081*sin(t*1.348),-.384+.394*r+.00074*cos(t*1.781)-.0008*S.acc,-.216+(.216-z)*r-.049*lift)
 playerRoot.position.applyQuaternion(cam.quaternion).add(cam.position)
 playerRoot.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.036+.51*(1-r)+.005*sin(t*1.74),-.064+.25*lift+.008*cos(t*.779),-.022+.48*(1-r)+.004*sin(t*1.153))))
 playerScene.environment=cab.environment;playerScene.environmentIntensity=cab.environmentIntensity+.18
 deviceFill.intensity=1.04+.831*S.day
 deviceSun.color.copy(key.color);deviceSun.position.copy(key.position).add(V(-.21,.41,.56))
 deviceSun.intensity=.81+key.intensity*.63
 deviceSide.color.copy(passR.color);deviceSide.position.copy(cam.position).add(V(.155,.09,.02).applyQuaternion(cam.quaternion));deviceSide.intensity=.016+.015*min(2,passR.intensity)
 for(let k=0;k<3;k++)keys3D[k].position.z=downKey===String(k)&&performance.now()<downUntil?.0088:.0103
 playerRoot.updateMatrixWorld(true)
 paintScreen()
}
function renderPlayer(){
 if(!playerRoot.visible)return
 const prev=R.autoClear
 R.autoClear=false;R.clearDepth();R.shadowMap.needsUpdate=false
 R.render(playerScene,cam);R.autoClear=prev
}
// Display space is 600 by 720. The same coordinates drive drawing and picking.
function paintScreen(){
 const v=pocket.state(),{current,playing,count,index,elapsed,duration,volume,shuffle,repeat,art}=v
 let stamp=[trackPanel,pageStart,tagRevision,index,count,playing,Math.floor(elapsed*3),Math.floor(duration),volume,shuffle,repeat,v.status].join('/')
 if(stamp===playerStamp)return
 playerStamp=stamp
 drawGlyph(playCap,0,playing)
 const q=screenTex.image.getContext('2d'),gold='#ffbf66',muted='#b5c2ce',white='#f6f7fa'
 function textLine(str,x,y,size,col=white,align='left',maxW=550,weight=540){
  q.font=weight+' '+size+'px system-ui,sans-serif';q.textAlign=align;q.textBaseline='middle';q.fillStyle=col
  if(q.measureText(str).width>maxW){
   let l=0,h=str.length
   while(l<h){let m=ceil((l+h)/2);if(q.measureText(str.slice(0,m)+'…').width>maxW)h=m-1;else l=m}
   str=str.slice(0,l)+'…'
  }
  q.fillText(str,x,y)
 }
 function stroke(pts,width=5,col=white){
  q.beginPath();q.strokeStyle=col;q.lineWidth=width;q.lineCap='round';pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.stroke()
 }
 function card(label,x,y,w,h,on=false){
  rounded(q,x,y,w,h,18,on?'#74471e':'#25303d')
  textLine(label,x+w/2,y+h/2,32,on?gold:white,'center',w-12,630)
 }
 function bar(x,y,w,f){
  rounded(q,x,y-6,w,12,6,'#47535e')
  if(f>0)rounded(q,x,y-6,w*f,12,6,gold)
  q.fillStyle=white;q.beginPath();q.arc(x+f*w,y,12,0,TAU);q.fill()
 }
 function titleOf(f,t){return t.title||f.name.replace(/\.[^.]+$/,'')||f.name}
 q.fillStyle=gradient(q,0,0,480,700,['#202937','#0a1019','#101722']);q.fillRect(0,0,600,720)
 const clock=pocket.format
 textLine(trackPanel?'‹  Playlist':!current?'Music player':playing?'Now playing':v.ended?'Finished':'Paused',26,46,37,gold,'left',305,695)
 if(count)textLine((index+1)+' / '+count,419,46,29,muted,'right',145)
 for(let i=0;i<3;i++){
  let x=475,y=32+i*14,j=x+[-10,11,-4][i]
  stroke([[x-20,y],[x+20,y]],4.2)
  q.fillStyle=white;q.beginPath();q.arc(j,y,6,0,TAU);q.fill()
 }
 stroke([[542,31],[572,61]]);stroke([[572,31],[542,61]])
 stroke([[23,90],[577,90]],2,'#556370')
 if(trackPanel&&count){
  pageStart=sat(pageStart,0,max(0,count-5))
  for(let i=0;i<5&&pageStart+i<count;i++){
   const at=pageStart+i,f=pocket.item(at),t=tagsFor(f),y=103+i*101,selected=at===index
   if(selected)rounded(q,14,y,551,96,14,'#4d361f')
   textLine(String(at+1),74,y+48,28,selected?gold:muted,'right',52)
   textLine(titleOf(f,t),94,y+(t.artist?29:48),34,selected?gold:white,'left',451,640)
   if(t.artist)textLine(t.artist,94,y+70,29,muted,'left',450)
   stroke([[93,y+98],[547,y+98]],1,'#384352')
  }
  if(count>5){
   let h=max(36,493*5/count)
   rounded(q,576,105,8,493,4,'#39434d');rounded(q,574,105+(493-h)*pageStart/(count-5),12,h,6,gold)
  }
  card('↑',19,622,113,78);card('Now playing',145,622,309,78);card('↓',467,622,113,78)
 }else if(!current){
  q.save();q.translate(300,223)
  for(let i=-8;i<=8;i++){
   let h=10+abs(66*cos(i*.63)+22*sin(i*2))*(1-abs(i)/12)
   rounded(q,i*21-6,-h,12,h*2,6,i%3===0?'#ba7543':gold)
  }
  q.restore()
  textLine('Your music',300,358,52,white,'center',545,700)
  textLine('Play files from this device',300,415,32,muted,'center')
  card('Choose files',44,483,512,88,true)
  card('Choose folder',44,593,512,87)
 }else{
  const tag=tagsFor(current)
  q.save();q.beginPath();q.roundRect(25,117,194,194,15);q.clip()
  if(art){
   let side=min(art.width,art.height)
   q.drawImage(art,(art.width-side)/2,(art.height-side)/2,side,side,25,117,194,194)
  }else{
   q.fillStyle=gradient(q,26,120,219,310,['#f5ad58','#914227','#492338','#191d34'])
   q.fillRect(25,117,194,194);q.fillStyle='#131d2b';q.beginPath();q.arc(139,230,89,0,TAU);q.fill()
   for(let i=30;i<90;i+=6){q.strokeStyle='#8193a855';q.lineWidth=1.41;q.beginPath();q.arc(139,230,i,0,TAU);q.stroke()}
   q.fillStyle='#fbb364';q.beginPath();q.arc(139,230,28,0,TAU);q.fill();q.fillStyle='#141719';q.beginPath();q.arc(139,230,6,0,TAU);q.fill()
  }
  q.restore()
  let title=titleOf(current,tag),x=245
  textLine(title,x,153,40,white,'left',327,720)
  textLine(tag.artist||current.name.split('.').at(-1).toUpperCase(),x,217,33,tag.artist?gold:muted,'left',327)
  textLine(tag.album||'',x,271,30,muted,'left',327)
  bar(34,356,532,duration?sat(elapsed/duration):0)
  textLine(clock(elapsed),30,405,31,muted);textLine(duration?clock(duration):'–:––',570,405,31,muted,'right')
  if(v.status)textLine(v.status,300,405,27,gold,'center',307)
  if(v.builtIn){
   card('Files',20,451,173,76,true);card('Folder',207,451,186,76,true)
  }else{
   card('Shuffle',20,451,173,76,shuffle);card('Playlist',207,451,186,76,true)
  }
  card('Repeat',407,451,173,76,repeat)
  textLine('−',44,591,55,white,'center');textLine('+',556,591,48,white,'center')
  bar(108,591,384,volume/100)
  textLine('Volume  '+volume+'%',300,668,33,muted,'center')
 }
 screenTex.needsUpdate=true
}
function hitDevice(x,y){
 if(handheldT<.81||!showPlayer)return null
 playerRay.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam)
 let hit=playerRay.ray.clone().applyMatrix4(faceInverse.copy(playerRoot.matrixWorld).invert()).intersectPlane(frontPlane,V())
 if(!hit)return null
 const u=300+hit.x*6000,v=(.081-hit.y)*6000
 if(u< -53||u>653||v< -89||v>1056)return null
 return {u,v}
}
function deviceAction({u,v}){
 if(v>740)return u<188?'0':u>413?'2':'1'
 if(v<100)return u>517?'close':u>432?'options':trackPanel?'home':'idle'
 if(!pocket.state().count)return v>=584?'folder':v>=451?'files':'idle'
 if(trackPanel)return v<614?(u>556?'scroll':'list'):u<144?'up':u>464?'down':'home'
 if(v<324)return 'idle'
 if(v<439)return 'seek'
 if(v<540&&u<=400&&pocket.state().builtIn)return u<199?'files':'folder'
 if(v<540)return u<199?'shuffle':u>400?'repeat':'playlist'
 return u<90?'quieter':u>506?'louder':'volume'
}
function scrollTracks(n){pageStart=sat(pageStart+n,0,max(0,pocket.state().count-5));invalidateScreen()}
function operate(k,pos){
 if(!pos)return
 const {u,v}=pos,st=pocket.state()
 if(k==='close'){showHandheld(false);return}
 if(k==='idle')return
 if(!['0','2'].includes(k)||!autoPlayer)takeControl()
 if(k==='options'){showHandheld(false);setMenu('music');return}
 if(k==='playlist'){trackPanel=true;pageStart=sat(st.index-1,0,max(0,st.count-5))}
 if(k==='home')trackPanel=false
 if(k==='list'){
  let row=pageStart+floor((v-101)/101)
  if(row>=0&&row<st.count){trackPanel=false;pocket.select(row)}
 }
 if(k==='up'||k==='down')scrollTracks(k==='up'?-5:5)
 if(k==='scroll')pageStart=round(max(0,st.count-5)*sat((v-110)/478))
 if(k==='seek')pocket.seek(sat((u-34)/532))
 if(k==='quieter'||k==='louder'||k==='volume')pocket.volume(k==='volume'?round(100*sat((u-108)/384)):st.volume+(k==='quieter'?-5:5))
 const id=({files:'loadFiles',folder:'loadFolder',shuffle:'shuffleTracks',repeat:'repeatTracks',0:'previousTrack',1:'playTrack',2:'nextTrack'})[k]
 if(id){
  if(!st.count&&Number(k)>=0){$('loadFiles').click();return}
  downKey=k;downUntil=performance.now()+128
  $(id).click()
 }
 invalidateScreen()
}


// ui
const ICONS={
 music:'<path d="M8 18V5l12-3v13M8 9l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
 prev:'<path d="M5 5v14m14-14L8 12l11 7z" fill="currentColor"/>',
 next:'<path d="M19 5v14M5 5l11 7-11 7z" fill="currentColor"/>',
 play:'<path d="M6 3.8L20 12 6 20.2z"/>',
 pause:'<path d="M6 4h3.5v16H6zM14.5 4H18v16h-3.5z"/>',
 shuffle:'<path d="M3 6h2c5 0 7 12 12 12h4m-3-3 3 3-3 3M3 18h2c1.7 0 3-1.2 4-3m5-6c1-2 2-3 4-3h3m-3-3 3 3-3 3"/>',
 repeat:'<path d="M3 11V9a4 4 0 0 1 4-4h13m-3-3 3 3-3 3m4 5v2a4 4 0 0 1-4 4H4m3-3-3 3 3 3"/>',
 file:'<path d="M14 3H5v18h14V8zM14 3v5h5M9 14h6m-3-3v6"/>',
 folder:'<path d="M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/>',
 watch:'<circle cx="12" cy="14" r="8"/><path d="M9.5 2h5M12 2v4m6 2 2-2m-8 4v4l3 2"/><circle cx="12" cy="14" r=".7"/>',
 weather:'<path d="M6 15a4 4 0 0 1-.3-8 6 6 0 0 1 11.5.3A4.1 4.1 0 0 1 18 15M10 13l-2 4m7-4-2 4m-2.5 2-1 2m7-3-1 2"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
 center:'<circle cx="12" cy="12" r="7.7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1.55"/>',
 settings:'<path d="M3 7h4m5 0h9M3 17h10m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 full:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
 hide:'<path d="M3 3l18 18M10 6c5-1 9 2 12 6l-2.7 3.6M6 7Q3.5 9 2 12c4 6 9 7.5 14.6 4.6M10 10a3 3 0 0 0 4 4"/>',
 eye:'<path d="M2 12q10-14 20 0-10 14-20 0"/><circle cx="12" cy="12" r="3"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 cloud:'<path d="M7 18a5 5 0 0 1-1-10 6 6 0 0 1 11.6.5A4.8 4.8 0 1 1 18 18z"/>',
 fog:'<path d="M4 6h10m3 0h3M2 10h17M5 14h17M2 18h4m4 0h9"/>',
 snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[k]+'</svg>'
const presetNames=['Custom ride','Morning commute','Golden hour','Rainy midnight','Quiet night','Downtown afternoon','Foggy evening','Snowy city','Last call']
const presets=[null,[7.73,1,1.32,1.26,1,1.22],[17.462,1,.89,1,.94,.92],[.3,4,.91,.8,.89,.95],[2.86,0,.54,.52,.84,.652],[14.51,0,1.39,1.42,1.03,1.42],[18.58,5,.94,.92,.813,1.16],[16.3,7,.93,.8,.79,1.2],[22.47,3,1.16,1.47,.904,1.1]]
let pointer=null,keys=new Set,hidden=false,watchUnit=3600,clockDelta=0,openingYaw=0,openingPitch=0,audioOn=false,boost,hideTimer,timer2
function say(t){clearTimeout(timer2);$('note').textContent=t;$('note').hidden=false;timer2=setTimeout(()=>$('note').hidden=true,2180)}
function button(name,label,text,handler){
 let el=document.createElement('button');el.id='btn'+name;el.setAttribute('aria-label',label);el.innerHTML=icon(name)+(text?'<span>'+text+'</span>':'');if(text)el.className='txt';else el.dataset.hint=label
 el.onclick=handler;document.querySelector('nav').append(el)
}
function setMenu(id=''){
 if(id&&showPlayer)showHandheld(false)
 for(let k of ['weather','settings','music']){
 let show=id==k&&$(k).hidden;$(k).hidden=!show;$('btn'+k).setAttribute('aria-pressed',show)}
 $('btnmusic').setAttribute('aria-pressed',String(showPlayer||!$('music').hidden))
 $('controls').classList.toggle('panel',!$('weather').hidden||!$('music').hidden||!$('settings').hidden||open)
 $('watchPanel').hidden=!open||!$('weather').hidden||!$('music').hidden||!$('settings').hidden
}
function toggleAll(v){
 hidden=v;$('controls').hidden=v;$('restore').hidden=!v
 if(v){setMenu();$('restore').classList.add('show');clearTimeout(hideTimer);hideTimer=setTimeout(()=>$('restore').classList.remove('show'),864)}
}
function selectWeather(i){
 S.weather=i;let ic=['sun','cloud','cloud','weather','weather','fog','fog','snow','snow'][i]
 $('btnweather').innerHTML=icon(ic)+'<span>'+climates[i][0]+'</span>'
 for(let e of $('weatherList').children)e.setAttribute('aria-pressed',+e.dataset.index===i)
}
const fields=[
 ['scene','Atmosphere',presetNames],
 ['q','Graphics',['Efficiency','Balanced','High','Cinematic']],
 ['adaptive','Adaptive resolution',['Off','On']],
 ['rate','Clock speed',['Paused','Real time','5×','15×','60×','240×']],
 ['speed','Cruising speed',.65,1.31,.01],['stops','Signal stops',.55,1.65,.05],
 ['traffic','Traffic',.4,1.55,.05],['crowd','Pedestrians',.35,1.55,.05],
 ['motion','Cabin motion',0,1.2,.01],['sense','Look sensitivity',.4,2,.05],['fov','Field of view',42,85,1],['sound','City volume',0,1,.01]]
const timeRates=[0,1,5,15,60,240]
function refresh(){
 for(let [k,word,opt]of fields){
 let e=$('f_'+k)
 if(!e)continue
 let val=k=='rate'?timeRates.indexOf(S.paused?0:S.timeFactor):cfg[k]
 e.value=+val
 if(!Array.isArray(opt))$('o_'+k).textContent=round(val*(k=='fov'?1:100))+(k=='fov'?'°':'%')
 }
 $('freeze').textContent=S.paused?'Start time':'Pause time'
 for(let k of ['hour','minute'])$(k).setAttribute('aria-pressed',watchUnit==(k=='hour'?3600:60))
}
function adjustClock(sec){
 clockDelta=0;S.clock=mod(S.clock+sec,86400);cfg.scene=0;$('f_scene').value=0
}
function clockTo(sec){clockDelta=mod(sec-S.clock+43200,86400)-43200}
function preset(j){
 if(!j)return
 let [hour,weather,traffic,crowd,speed,stops]=presets[j]
 clockTo(hour*3600);selectWeather(weather);Object.assign(cfg,{traffic,crowd,speed,stops})
}
function toggleWatch(v){
 if(v&&showPlayer)showHandheld(false)
 open=v
 if(open){openingYaw=requestedYaw;openingPitch=requestedPitch;requestedPitch=sat(pitch-.13,-.58,-.13);watchUnit=3600}
 else {requestedYaw=openingYaw;requestedPitch=openingPitch}
 setMenu();$('btnwatch').setAttribute('aria-pressed',open);$('btnwatch').querySelector('span').textContent=open?'Put away':'Pocket watch'
 clickFX(open?1380:1000)
}
function rotateTo(a,b=-.16){
 if(open)toggleWatch(false)
 requestedYaw+=mod(a-requestedYaw+PI,TAU)-PI
 requestedPitch=b;setMenu()
}
async function expand(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('Open the downloaded file in a Chrome tab for fullscreen.')}}
const shortcuts={'1':[0,-.16],'2':[PI/2,-.014],'3':[-PI/2,-.014],'4':[PI,-.036],'5':[-.021,-.426],'6':[0,-1.187],r:[0,-.16]}
function prepareControls(){
 button('watch','Pocket watch (W)','Pocket watch',()=>toggleWatch(!open))
 button('weather','Change weather','Weather',()=>setMenu('weather'))
 document.querySelector('nav').append(document.createElement('i'))
 button('music','Music player (P)',null,()=>showHandheld(!showPlayer));bindMusic()
 button('sound','City sounds (M)',null,toggleSound)
 $('btnsound').innerHTML=icon('silent')
 toggleSound()
 if(audioOn&&ac.state==='suspended'){
  const unlock=new AbortController()
  const resume=e=>{
   if(!e.isTrusted||!audioOn||ac.state!=='suspended')return
   ac.resume().catch(()=>{})
  }
  ac.addEventListener('statechange',()=>{if(ac.state==='running')unlock.abort()},{signal:unlock.signal})
  for(const event of ['pointerdown','touchend','click','keydown'])
   window.addEventListener(event,resume,{capture:true,signal:unlock.signal})
 }
}
function bind(){
 button('center','Recenter (R)',null,()=>rotateTo(0))
 button('settings','Ride settings',null,()=>setMenu('settings'))
 button('full','Fullscreen (F)',null,expand)
 button('hide','Hide controls (H)',null,()=>toggleAll(true))
 $('restore').innerHTML=icon('eye');$('restore').onclick=()=>toggleAll(false)
 for(let btn of document.querySelectorAll('[data-action]')){btn.innerHTML=icon('close');btn.onclick=()=>setMenu()}
 for(let [i,[name]]of climates.entries()){
 let e=document.createElement('button');e.dataset.index=i;e.innerHTML=icon(['sun','cloud','cloud','weather','weather','fog','fog','snow','snow'][i])+name;e.onclick=()=>{selectWeather(i);cfg.scene=0;refresh();setMenu()};$('weatherList').append(e)
 }
 for(let [k,label,opts,b,stepSize] of fields){
 let item=document.createElement('label');item.innerHTML='<span>'+label+'</span>'
 let select=Array.isArray(opts),e=document.createElement(select?'select':'input');e.id='f_'+k;item.append(e)
 if(select)opts.forEach((n,i)=>e.add(new Option(n,i)))
 else{Object.assign(e,{type:'range',min:opts,max:b,step:stepSize});let o=document.createElement('small');o.id='o_'+k;item.append(o)}
 e.oninput=()=>{
 let val=Number(e.value)
 if(k=='rate'){S.paused=!val;if(val)S.timeFactor=timeRates[val]}
 else cfg[k]=val
 if(k=='scene')preset(val)
 if(k=='sound'&&val>0&&!audioOn)toggleSound()
 if(['q','adaptive'].includes(k)){scale=1;resizeNeeded=true}
 if(['speed','traffic','crowd','stops'].includes(k))cfg.scene=0
 refresh()
 }
 $('fields').append(item)
 }
 selectWeather(S.weather);refresh()
 $('hour').onclick=()=>{watchUnit=3600;refresh()};$('minute').onclick=()=>{watchUnit=60;refresh()}
 $('freeze').onclick=()=>{S.paused=!S.paused;refresh()}
 $('now').onclick=()=>{let d=new Date();clockTo(d.getHours()*3600+d.getMinutes()*60+d.getSeconds());S.paused=false;S.timeFactor=1;refresh()}
 $('carcredit').innerHTML=META.cars.map(c=>'<a href="'+c.source+'" target="_blank" rel="noopener">'+c.title+'</a>').join(', ')+ ' by vinish.dev under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Adapted with new plates, paint, wheel placement, light switching, simplified geometry and compressed materials. The steering wheel uses the Executive Sedan model.'
 function onGlass(x,y){
 let v=V(0,0,0);watchGroup.updateWorldMatrix(true,true)
 let center=watchGroup.localToWorld(v).project(cam),edge=watchGroup.localToWorld(V(.05,0,0)).project(cam)
 let dx=x-(center.x+1)*width*.5,dy=y-(1-center.y)*height*.5,r=Math.hypot(dx,dy)/max(1,abs(edge.x-center.x)*width*.5)
 return {r,angle:atan2(dx,-dy)}
 }
 EL.onpointerdown=e=>{
 if(e.button>0||pointer)return
 if(!$('settings').hidden||!$('music').hidden||!$('weather').hidden){setMenu();return}
 let {clientX:x,clientY:y}=e
 let hit=hitDevice(x,y)
 if(hit){
  let action=deviceAction(hit)
  pointer={x,y,mode:'player',action,move:0,id:e.pointerId,start:hit.v,page:pageStart,hit}
  if(['seek','volume','scroll'].includes(action))operate(action,hit)
  EL.setPointerCapture(e.pointerId);return
 }
 let a=open?onGlass(x,y):null
 pointer={x,y,mode:open&&a.r<1.25?'dial':open&&a.r<1.96?'stem':'look',angle:a?.angle,move:0,id:e.pointerId}
 EL.setPointerCapture(e.pointerId)}
 EL.onpointermove=e=>{
 if(!pointer||pointer.id!==e.pointerId)return
 let {clientX:x,clientY:y}=e,dx=x-pointer.x,dy=y-pointer.y
 pointer.x=x;pointer.y=y;pointer.move+=abs(dx)+abs(dy)
 if(pointer.mode==='player'){
  let hit=hitDevice(x,y)
  if(hit){
   pointer.hit=hit
   if(['seek','volume','scroll'].includes(pointer.action))operate(pointer.action,hit)
   else if(pointer.action==='list'&&pointer.move>6){
    takeControl();pageStart=sat(pointer.page+round((pointer.start-hit.v)/101),0,max(0,pocket.state().count-5))
   }
  }
  return
 }
 if(pointer.mode=='dial'){
 let a=onGlass(x,y);let rotation=mod(a.angle-pointer.angle+PI,TAU)-PI
 if(a.r>.108)adjustClock(rotation/TAU*(watchUnit==3600?43200:3600))
 pointer.angle=a.angle
 }else if(pointer.mode=='stem')adjustClock((dx-dy)*watchUnit*.045)
 else{requestedYaw+=dx/height*cfg.sense*1.552;requestedPitch=sat(requestedPitch+dy/height*cfg.sense*1.552,-1.409,1.32)}
 }
 EL.onpointerup=e=>{
  if(pointer?.mode==='player'){
   let {action,move}=pointer,hit=hitDevice(e.clientX,e.clientY)
   if(move<8&&hit&&deviceAction(hit)===action)operate(action,hit)
  }else if(pointer?.move<4&&hidden)toggleAll(false)
  pointer=null
 }
 EL.onlostpointercapture=EL.onpointercancel=()=>{pointer=null}
 EL.addEventListener('wheel',e=>{e.preventDefault()
 if(trackPanel&&hitDevice(e.clientX,e.clientY)){takeControl();scrollTracks(Math.sign(e.deltaY)*max(1,round(abs(e.deltaY)/92)));return}
 if(open)adjustClock(-Math.sign(e.deltaY)*watchUnit);else{cfg.fov=sat(cfg.fov+Math.sign(e.deltaY)*3,42,85);refresh()}},{passive:false})
 window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(k=='escape'){
 if(!$('weather').hidden||!$('music').hidden||!$('settings').hidden)setMenu()
 else if(showPlayer)showHandheld(false);else if(open)toggleWatch(false);else toggleAll(false);return}
 if(['INPUT','SELECT'].includes(e.target.tagName))return
 if(k.startsWith('arrow')){keys.add(k);e.preventDefault();return}
 if(e.repeat)return
 if(shortcuts[k])rotateTo(...shortcuts[k])
 if(k===musicKey){if(hidden)toggleAll(false);showHandheld(!showPlayer)}
 if(k=='w')toggleWatch(!open);if(k=='h')toggleAll(!hidden);if(k=='f')expand();if(k=='m')toggleSound()
 if(open&&['+','=','-','_'].includes(k))adjustClock((k=='-'||k=='_'?-1:1)*watchUnit)
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 window.addEventListener('blur',()=>{keys.clear();pointer=null})
 window.addEventListener('resize',()=>resizeNeeded=true)
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(audioOn&&ac){if(document.hidden)ac.suspend();else ac.resume()}})
}
let ac,mix,engine1,engine2,tyre,rainSound,wind,passBy,roadFilter,noiseSource,noiseData,lastSweep=0,lastHorn=0,sirenTime=0
function gainNode(dst,g){let v=ac.createGain();v.gain.value=g;v.connect(dst);return v}
function space(x,y,z,dst=mix){
 let p=ac.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=2.7;p.rolloffFactor=1.15;p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;p.connect(dst);return p}
function osc(hz,g,dst,kind='sine'){
 let o=ac.createOscillator();o.type=kind;o.frequency.value=hz;let a=gainNode(dst,g);o.connect(a);o.start();return {o,a}}
function hiss(hz,q,amp,dst,kind='lowpass'){
 let s=ac.createBufferSource();s.buffer=noiseData;s.loop=true
 let f=ac.createBiquadFilter();f.type=kind;f.frequency.value=hz;f.Q.value=q;let a=gainNode(dst,amp);s.connect(f);f.connect(a);s.start(0,Math.random()*5)
 return {s,f,a}}
function clickFX(hz,d=.075,amp=.07,out=mix){
 if(!audioOn)return
 let o=osc(hz,amp,out,'triangle'),t=ac.currentTime
 o.o.frequency.exponentialRampToValueAtTime(hz*.43,t+d);o.a.gain.exponentialRampToValueAtTime(.0001,t+d);o.o.stop(t+d+.02)
 o.o.onended=()=>{o.a.disconnect();o.o.disconnect()}
}
function toggleSound(){
 if(!ac){
 try{
 ac=new AudioContext()
 mix=gainNode(ac.destination,0)
 let engineDir=space(0,-.51,-1.46)
 noiseData=ac.createBuffer(1,ac.sampleRate*9,ac.sampleRate)
 let a=noiseData.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 engine1=osc(38,.027,engineDir,'triangle');engine2=osc(76,.011,engineDir)
 hiss(390,.4,.036,engineDir)
 tyre=hiss(426,.67,.03,space(0,-1,0))
 rainSound=hiss(2300,.74,.05,space(0,1,0),'bandpass');wind=hiss(680,.65,.04,mix)
 let whoosh=space(-3,0,0);passBy=hiss(481,.44,.02,whoosh);passBy.p=whoosh
 engineClip().then(buf=>ac.decodeAudioData(buf)).then(b=>{let s=ac.createBufferSource();s.buffer=b;s.loop=true;s.connect(gainNode(mix,9.6));s.start()}).catch(()=>{})
 }catch{say('Audio needs an open Chrome tab.');return}}
 audioOn=!audioOn
 if(audioOn)ac.resume().catch(()=>{})
 mix.gain.setTargetAtTime(audioOn?cfg.sound:0,ac.currentTime,.105)
 $('btnsound').innerHTML=icon(audioOn?'sound':'silent');$('btnsound').setAttribute('aria-pressed',audioOn)
}
function mixSound(){
 if(!audioOn||!ac)return
 let t=ac.currentTime,set=(a,v,s=.119)=>a.setTargetAtTime(v,t,s)
 let l=ac.listener,dir=cam.getWorldDirection(V()),up=vy.clone().applyQuaternion(cam.quaternion)
 for(let [j,k]of ['X','Y','Z'].entries()){set(l['forward'+k],dir.getComponent(j),.042);set(l['up'+k],up.getComponent(j),.042)}
 set(mix.gain,cfg.sound);let hz=31+1.45*S.v+1.41*S.acc+.228*sin(t*3.32)
 set(engine1.o.frequency,hz);set(engine2.o.frequency,hz*2.015);set(engine1.a.gain,.017+.009*max(0,S.acc));set(engine2.a.gain,.006+.006*max(0,S.acc))
 set(tyre.a.gain,(.131+.061*S.wet-.066*S.cover)*S.v/10);set(tyre.f.frequency,210+S.v*37);set(wind.a.gain,.006*S.v+.111*S.storm+.008*S.snow)
 set(rainSound.a.gain,.198*S.rain)
 if(lastSweep<.54&&S.wipe>=.54)clickFX(168,.228,.024)
 lastSweep=S.wipe
 let car=cars.filter(c=>c.l>1).sort((a,b)=>abs(a.pos-S.dist)-abs(b.pos-S.dist))[0]
 if(car){let z=S.dist-car.pos;set(passBy.p.positionZ,z);set(passBy.p.positionX,lanes[car.l]-lanex)
 set(passBy.f.frequency,713-163*Math.tanh(z/4))
 set(passBy.a.gain,abs(z)<16?(S.v+car.v)*.015:0)}
 if(S.shake>.0037&&S.t-lastHorn>.64){clickFX(126,.074,.045);lastHorn=S.t}
 if(S.t>sirenTime&&S.t>15){
 let p=space(-7,1,-6)
 clickFX(892,.401,.042,p);clickFX(713,.422,.04,p);setTimeout(()=>p.disconnect(),820)
 sirenTime=S.t+29+Math.random()*99
 }
}
let last=0,frameCount=0,frameMs=0
function animate(now){
 if(!last)last=now-16
 let elapsed=(now-last)/1000;last=now
 let dt=sat(elapsed,.001,.45)
 if(document.hidden){requestAnimationFrame(animate);return}
 step(dt)
 if(clockDelta!=0){let part=abs(clockDelta)<.16?clockDelta:clockDelta*(1-exp(-dt*2.43));S.clock=mod(S.clock+part,86400);clockDelta-=part}
 let speed=cfg.sense*dt*1.27
 requestedYaw+=speed*(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))
 requestedPitch=sat(requestedPitch+speed*(Number(keys.has('arrowup'))-Number(keys.has('arrowdown'))),-1.418,1.339)
 renderFrame(dt);mixSound()
 if(cfg.adaptive&&tick>5){
 frameMs+=min(.21,elapsed);if(++frameCount>=((frameMs/frameCount)>.1?8:39)){
 let mean=frameMs/frameCount,ratio=mean>.043?max(cfg.q==0?.54:.64,scale-(mean>.074?.18:.092)):mean<.022?min(1,scale+.044):scale
 if(ratio!=scale){scale=ratio;resizeNeeded=true}
 frameCount=frameMs=0}}
 requestAnimationFrame(animate)
}


// run
const reflection=new T.PerspectiveCamera
let yaw=0,pitch=-.16,requestedYaw=yaw,requestedPitch=pitch,watchT=0,open=false
function setSize(){
 width=innerWidth;height=innerHeight
 let ratio=min(devicePixelRatio,[.9,1,1.3,1.7][cfg.q],sqrt([690000,1250000,2120000,3950000][cfg.q]/(width*height)))*scale
 let w=round(width*ratio),h=round(height*ratio)
 R.setSize(w,h,false);frame.setSize(w,h);outer.setSize(w,h)
 let pr=[.25,.365,.5,.63][cfg.q]
 puddle.setSize(round(w*pr),round(h*pr))
 let vr=[.19,.25,.34,.5][cfg.q];fogTex.setSize(round(w*vr),round(h*vr))
 bloomRT.setSize(round(w*.25),round(h*.25))
 let size=[256,384,512,768][cfg.q];rear.setSize(size,round(size/3.17));sideRT.setSize(size*.5,round(size*.254))
 let res=[512,1024,1536,2048][cfg.q]
 if(res!==sun.shadow.mapSize.width){
 for(let [l,n]of [[sun,res],[key,res*.5]]){l.shadow.mapSize.set(n,n);l.shadow.map?.dispose();l.shadow.map=null}}
 uniform.resolution.value.set(w,h)
 resizeNeeded=false
}
function pose(dt){
 yaw=ease(yaw,requestedYaw,14,dt);pitch=ease(pitch,requestedPitch,14,dt)
 let amp=cfg.motion,v=S.v*.07,q=S.dist
 const glanceAmount=smooth(0,1,handheldT)
 cam.fov=lerp(lerp(cfg.fov,52,watchT),49,glanceAmount);cam.aspect=width/height;cam.updateProjectionMatrix()
 cam.position.copy(eye)
 cam.position.x+=.024*sin(-yaw)+amp*.003*sin(q*.785)
 cam.position.y+=amp*(sin(q*2.24)*.002*v+sin(S.t*2.18)*.0017+S.shake)
 cam.position.z+=amp*S.acc*.003
 let sway=v*.002*sin(q*.332)
 cam.rotation.set(sat(pitch-.173*glanceAmount,-1.474,1.34)+amp*(sway+S.acc*.004+.0012*cos(S.t*.758)),yaw+amp*sway,sway*amp,'YXZ')
 cam.updateMatrixWorld(true)
 wc.fov=cam.fov;wc.aspect=cam.aspect;wc.updateProjectionMatrix()
 wc.position.copy(cam.position);wc.position.x+=lanex;wc.rotation.copy(cam.rotation)
 wc.rotation.x-=amp*(S.acc*.005+.0035*sin(q*.713)*v)
 wc.rotation.z+=amp*.003*sin(q*.36)
 wc.updateMatrixWorld(true);planet.position.copy(wc.position)
 }
function renderFrame(dt,force=false){
 if(resizeNeeded)setSize()
 deviceMotion(dt);pose(dt);stream();atmosphere(dt);driving();updateMeter()
 if(typeof moveWatch=='function')moveWatch(dt)
 movePlayer()
 R.info.reset()
 let active=force||abs(requestedYaw-yaw)>.092||tick%[6,4,2,1][cfg.q]===0
 let shadow=force||!sun.shadow.map||tick%[10,5,3,2][cfg.q]==0
 R.shadowMap.needsUpdate=shadow
 let rearActive=force||tick%[9,6,4,3][cfg.q]==0
 let frames=[],streetItems=[...blocks.values()]
 function simple(){
 for(let o of [shower,flakes,shadowPool,...steam,...crowdPool.map(a=>a.body)])if(o.visible){frames.push(o);o.visible=false}
 for(let bl of streetItems)for(let o of [bl.fine,bl.propRoot])if(o.visible){o.visible=false;frames.push(o)}
 }
 if((active&&S.wet>.015)||rearActive){
 R.shadowMap.needsUpdate=false
 simple()
 if(rearActive){mirrorCam.position.set(lanex,1.28,1.5);mirrorCam.rotation.set(-.022,PI,0,'YXZ');renderStreets(rear,mirrorCam,true)
 if(abs(Math.atan2(sin(yaw),cos(yaw)))>.4||force){mirrorCam.position.x+=yaw>0?-1.08:1.08;mirrorCam.rotation.y=PI+(yaw>0?-.38:.38);renderStreets(sideRT,mirrorCam,true)}}
 if(active&&S.wet>.015){
 street.visible=false;reflection.copy(wc);reflection.position.y*=-1;reflection.rotation.x=-wc.rotation.x;reflection.rotation.z=-wc.rotation.z;reflection.updateMatrixWorld()
 mirrorVP.value.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse)
 renderStreets(puddle,reflection,true);street.visible=true
 }
 frames.forEach(o=>o.visible=true)
 }
 R.shadowMap.needsUpdate=shadow
 renderStreets(outer,wc,false,shadow)
 invView.value.multiplyMatrices(wc.matrixWorld,wc.projectionMatrixInverse);eyePos.value.copy(wc.position)
 sunShadow.value=sun.shadow.map?.texture||null;shadowSpace.value.copy(sun.shadow.matrix)
 R.setRenderTarget(fogTex);R.render(volMesh,postCam)
 R.setRenderTarget(frame);R.shadowMap.needsUpdate=force||tick%[6,4,2,1][cfg.q]==0
 R.render(cab,cam);renderPlayer()
 R.setRenderTarget(bloomRT);R.render(glowPass,postCam)
 expU.value=S.exposure;R.setRenderTarget(null);R.render(film,postCam);tick++
}
function step(t){let n=ceil(t*50);for(let i=0;i<n;i++)simulate(t/n)}
async function start(){
 prepareControls()
 await load()
 cab.environment=world.environment=tex.hansaplatz
 buildCabin();cityMaterials();makeTransit();makeSky();makeRoad();makeAir();makePost()
 if(typeof makeWatch=='function')makeWatch()
 makePlayer();stream(true);atmosphere(.1,true)
 if(typeof bind=='function')bind()
 renderFrame(.1,true)
 $('boot').classList.add('gone');$('controls').hidden=false
 requestAnimationFrame(animate)
}
start().catch(e=>{console.error(e.stack);window.failed=true;$('loadtext').textContent='Ride could not start. '+e.message})

})();
