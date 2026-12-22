// Rumi Backgrounds V5.1 — Selección actual
// Frozen standalone release. Keep future studies in separate versions.
;(() => {
'use strict'

;
// V5. Distances from each edge in percent, softness, and suggested coverage.
const RumiZones=(()=>{
  const profiles={
    Ambient:[25,30,13,14,30,40],
    Parent:[23,15,16,14,25,35],
    Child:[19,16,10,13,15,25],
    Chat:[9,33,6,11,30,40],
    Expressive:[42,34,31,21,65,85]
  }
  function settings(name){
    const [top,bottom,sides,feather]=profiles[name]
    return {top,bottom,sides,feather}
  }
  const routes={
    Ambient:[
      [[390,-20],[224,20],[2,74],[-15,172],[25,75],[230,43],[390,155],[424,215]],
      [[400,130],[441,334],[336,768],[125,845],[-28,593],[-36,266],[113,15],[293,102]],
      [[10,830],[196,765],[386,820],[440,615],[311,764],[82,873],[-32,650],[-31,605]]
    ],
    Parent:[
      [[390,-20],[314,67],[109,21],[35,95],[101,-19],[316,59]],
      [[400,130],[420,306],[399,606],[467,317],[314,18],[119,69]],
      [[10,830],[-5,674],[31,358],[-47,544],[46,789],[211,898]]
    ],
    Child:[
      [[390,-20],[327,22],[211,-30],[363,-3],[417,123]],
      [[400,130],[472,229],[404,55],[288,-24],[414,15]],
      [[10,830],[-35,739],[9,806],[116,887],[37,878]]
    ],
    Chat:[
      [[90,40],[240,-50],[395,0],[227,4]],
      [[70,800],[219,738],[339,840],[145,849]],
      [[270,820],[402,712],[263,814],[75,748]],
      [[370,750],[161,846],[20,713],[231,732]],
      [[150,840],[42,786],[155,807],[317,851]],
      [[200,650],[110,610],[215,629],[301,654]]
    ],
    Expressive:[
      [[340,90],[391,315],[181,536],[-12,286],[107,41]],
      [[340,60],[406,236],[271,376],[79,168],[175,-32]],
      [[10,340],[150,130],[376,226],[289,518],[49,645]],
      [[340,400],[298,633],[87,422],[159,186],[397,152]],
      [[100,710],[21,542],[147,675],[375,764],[281,571]],
      [[120,-10],[317,53],[231,188],[21,96]]
    ]
  }
  function smooth(x){
    x=Math.max(0,Math.min(1,x))
    return x*x*(3-2*x)
  }
  // A cached translucent wash in the exact paper colour. The diagnostic
  // and the rendered mask use the same field, including the soft corners.
  function mask(canvas,c,paper,heat=false){
    const w=canvas.width=134,h=canvas.height=292
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h)
    const {top,bottom,sides,feather}=c
    const edge=(d,limit)=>limit?smooth(.5+(limit-d)/(2*feather)):0
    const sideGain={Ambient:.62,Parent:.76,Child:.45,Chat:.29,Expressive:.95}[c.name]
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i+.5)*100/w,y=(j+.5)*100/h
      const vertical=1-(1-edge(y,top))*(1-edge(100-y,bottom))
      const side=sideGain*edge(Math.min(x,100-x),sides)
      const pass=1-(1-vertical)*(1-side)
      const a=(i+j*w)*4
      if(heat){
        img.data[a]=30+222*pass
        img.data[a+1]=77+111*pass
        img.data[a+2]=90+15*pass
        img.data[a+3]=231
      }else{
        img.data.set(paper,a)
        img.data[a+3]=255*(1-pass)
      }
    }
    ctx.putImageData(img,0,0)
  }
  const chat001=Object.freeze({
    name:'Chat',mode:'Zonas',
    top:1,bottom:9,sides:20,feather:16,
    range:100,travelSpeed:80,depth:42,interaction:34,protect:55,
    colorSpeed:100,colorAmount:30,colorBlend:65,
    breath:55,drift:25,shape:6,flow:45,volume:42,
    intensity:100,softness:100,grain:.9
  })
  return {profiles,settings,routes,mask,chat001}
})()

;
// One pass at logical phone resolution. The shared engine supplies the same
// animated ellipses, in Figma paint order, as the CSS renderer.
const RumiGlowShader = function(canvas, rows, base, name) {
  const count=rows.length
  const ambient=count===3
  const depths=ambient?[.65,-.8,.35]:[.35,1,-.72,.8,-1,-.4]
  canvas.width=402
  canvas.height=874
  canvas.style.cssText='display:block;width:100%;height:100%'
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'})
  if(!gl)throw Error('WebGL 2 unavailable')
  const program=gl.createProgram()
  function attach(type,src){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\n'+src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`)
  attach(gl.FRAGMENT_SHADER,`
    #define N ${count}
    #define AMBIENT ${ambient?1:0}
    precision highp float;
    uniform vec4 bounds[N], pigment[N], pose[N];
    uniform vec2 stops[N];
    uniform vec3 paper;
    uniform float t, flow, volume, diffusion;
    uniform float strength[N];
    uniform vec3 core[N], veil[N];
    uniform float chroma, protection;
    uniform float softness[N];
    out vec4 color;

    // Match the radial alpha stops, including the translucent teal core.
    float falloff(float r,vec2 stop,float blur){
      float m=stop.x, w=(1.-m)*diffusion*blur;
      float a=max(.0001,m-.5*w);
      if(r<a)return mix(stop.y,.84,r/a);
      if(r<m)return mix(.84,.50,(r-a)/(m-a));
      float u=(r-m)/w;
      return max(0.,u<.5?.50-.68*u:.32*(1.-u));
    }

    void main(){
      vec2 pixel=vec2(gl_FragCoord.x,874.-gl_FragCoord.y);
      vec2 q=(pixel-vec2(201.,437.))/300.;
      #if AMBIENT
      // A closed path with zero displacement and velocity at the seam.
      // Keep the reading area still and the three corner cores anchored.
      float phase=t*.5235987756;
      float enter=.5-.5*cos(phase);
      vec2 cycle=vec2(sin(phase),cos(phase));
      vec2 tide=sin(vec2(3.6*q.y+.7*q.x,3.2*q.x-.9*q.y)+1.1*cycle);
      vec2 eddy=cos(vec2(3.1*q.x+1.7*q.y,3.9*q.y-1.2*q.x)+.72*tide-cycle.yx);
      float edge=smoothstep(.16,1.03,abs(q.y));
      vec2 stream=flow*enter*edge*(40.*tide+18.*eddy);
      vec2 curl=flow*enter*edge*vec2(-eddy.y,eddy.x)*26.;
      #else
      float enter=smoothstep(0.,3.6,t);
      // Long cross currents bend the boundaries. A second, displaced field
      // moves the near and far pigments in different directions.
      vec2 tide=sin(vec2(2.7*q.y+.82*q.x,2.5*q.x-.67*q.y)+vec2(.32,-.26)*t);
      vec2 eddy=cos(vec2(3.4*q.x+1.8*q.y,3.1*q.y-1.4*q.x)+.88*tide+vec2(-.19,.23)*t);
      vec2 stream=flow*enter*(44.*tide+23.*eddy);
      vec2 curl=flow*enter*vec2(-eddy.y,eddy.x)*31.;
      #endif
      vec3 rgb=paper;
      for(int i=0;i<N;i++){
        vec4 b=bounds[i], p=pose[i];
        float z=pigment[i].a;
        vec2 d=pixel-b.xy-p.xy;
        vec2 offset=stream*(.76+.32*z)+curl*z;
        #if AMBIENT
        offset*=smoothstep(.02,.63,length(d/b.zw));
        #endif
        d+=offset;
        d.x-=d.y*tan(radians(p.w*26.));
        vec2 uv=d/(b.zw*vec2(p.z+p.w,p.z-p.w));
        float r=length(uv);
        float blur=1.;
        // Broaden the falloff on the far plane and near reading areas.
        blur+=softness[i]*.38;
        float mask=falloff(r,stops[i],blur);
        // Broad directional light on a soft dome, with a translucent rim.
        float height=max(0.,1.-r*r);
        float light=dot(uv,vec2(-.68,-.73))*height;
        float depth=enter*volume;
        float opacity=mask*strength[i];
        vec3 hue=pigment[i].rgb;
        float rim=smoothstep(.22,.83,r);
        // The new pigment spreads outwards, following the distorted contour.
        float outer=smoothstep(.08,.84,r+.13*uv.x-.09*uv.y);
        hue=mix(hue,mix(core[i],veil[i],outer),chroma);
        hue+=depth*(vec3(.135*light)+(.16*rim-.045*height)*(paper-hue));
        opacity*=1.+depth*(.18*height-.14*rim);
        rgb=mix(rgb,hue,clamp(opacity,0.,1.));
      }
      #if AMBIENT
      float reading=1.-smoothstep(.05,1.,length((pixel-vec2(201.,462.))/vec2(310.,222.)));
      rgb=mix(rgb,paper,reading*protection);
      #endif
      color=vec4(rgb,1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=name=>gl.getUniformLocation(program,name)
  gl.uniform3fv(loc('paper'),base.slice(1).match(/../g).map(x=>parseInt(x,16)/255))
  gl.uniform4fv(loc('bounds'),rows.flatMap(([x,y,w,h])=>[x,y,w/2,h/2]))
  gl.uniform2fv(loc('stops'),rows.flatMap(row=>[row[6],row[7]??1]))
  gl.uniform4fv(loc('pigment'),rows.flatMap((row,i)=>[
    ...row[5].split(',').map(Number).map(v=>v/255),depths[i]
  ]))
  // Keep the palette fixed. Each corner borrows from its two neighbours at
  // a different rate. Stagger the outside of the wash behind its centre.
  const palette=rows.map(row=>row[5].split(',').map(v=>v/255))
  const core=new Float32Array(count*3), veil=new Float32Array(count*3)
  // Keep the white light fixed and retain the teal accent in the six-layer designs.
  const cycles=ambient?[[0,1,2],[1,2,0],[2,0,1]]:name==='Chat'
    ? [[0,3,0],[1,2,3],[2,3,1],[3,1,2],[4,1,4],[5,5,5]]
    : [[0,3,2],[1,0,1],[2,0,3],[3,2,0],[4,2,4],[5,5,5]]
  let colorTime=0, previous=0
  function colors(t,c){
    const amount=['Cromático','Espacial','Zonas'].includes(c.mode)?(c.colorAmount??90)/100:0
    gl.uniform1f(u.chroma,amount)
    if(!amount)return
    const speed=(c.colorSpeed??100)/100
    colorTime=t<previous||t-previous>1?t*speed:colorTime+(t-previous)*speed
    previous=t
    const spread=(c.colorBlend??65)/100
    for(let i=0;i<count;i++){
      const phase=colorTime*(1+[0,.067,-.053,.032,-.047,0][i])/71
      const drift=.044*Math.sin(colorTime*.129+i*2.1)*Math.min(1,colorTime/10)
      for(const target of [core,veil]){
        const lag=target===core?0:spread*(.09+.035*Math.sin(colorTime*.177+i))
        const step=3*Math.max(0,phase+drift-lag)
        const n=Math.floor(step), f=step-n
        const blend=f*f*(3-2*f)
        const a=palette[cycles[i][n%3]], b=palette[cycles[i][(n+1)%3]]
        for(let k=0;k<3;k++){
          const value=a[k]+blend*(b[k]-a[k])
          // Retain a mint undertone in the upper wash.
          target[3*i+k]=i===0 ? .18*palette[0][k]+.82*value:value
        }
      }
    }
    gl.uniform3fv(u.core,core)
    gl.uniform3fv(u.veil,veil)
  }
  const softness=new Float32Array(count)
  const pose=new Float32Array(count*4), strength=new Float32Array(count)
  const u=Object.fromEntries(['softness','protection','core','veil','chroma','pose','strength','diffusion','flow','volume','t'].map(k=>[k,loc(k)]))
  return {
    layer(i,x,y,scale,warp,a,point){
      softness[i]=point?point.focus-point.z*.7:0
      const j=i*4
      pose[j]=x;pose[j+1]=y;pose[j+2]=scale;pose[j+3]=warp
      strength[i]=a
    },
    draw(t,c){
      colors(t,c)
      gl.uniform1fv(u.softness,softness)
      if(ambient){
        const protect=['Espacial','Zonas'].includes(c.mode)?Math.min(1,t/5)*(c.range??100)*(c.protect??65)/10000:0
        gl.uniform1f(u.protection,.48*protect)
      }
      gl.uniform4fv(u.pose,pose)
      gl.uniform1fv(u.strength,strength)
      gl.uniform1f(u.t,ambient?t%12:t)
      gl.uniform1f(u.flow,(c.flow??70)/100)
      gl.uniform1f(u.volume,(c.volume??75)/100)
      gl.uniform1f(u.diffusion,c.softness/100)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose(){
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

;
// Classic script so the lab can also run directly from file://.
// Screen Background, Figma instances 157:11629–11649. Center, full extent,
// opacity, RGB, position of the 50% stop, optional center alpha.
const RumiBackground = (() => {
  const corner = [
    [390,-20,560,540,.65,'168,232,213',320/560],
    [400,130,420,400,.35,'255,233,166',200/420,.86],
    [10,830,600,520,.35,'246,207,200',340/600]
  ]
  const variants = {
    Ambient:['#f6f6f2',corner],
    Parent:['#f6f6f2',corner],
    Child:['#f6f6f2',corner.map((row,i)=>row.map((v,k)=>k===4?(i ? .2 : .4):v))],
    Chat:['#f8f6f2',[
      [90,40,680,620,.45,'248,217,210',420/680],
      [70,800,580,500,.85,'143,227,203',380/580],
      [270,820,500,460,.75,'255,227,138',.6],
      [370,750,520,500,.70,'246,195,186',300/520],
      [150,840,380,320,.50,'76,200,171',220/380],
      [200,650,660,320,.55,'255,255,255',.5625]
    ]],
    Expressive:['#f7f6f1',[
      [340,90,600,640,.85,'143,227,203',380/600],
      [340,60,360,380,.45,'76,200,171',.5,.91],
      [10,340,600,620,.80,'246,195,186',.6],
      [340,400,540,520,.65,'255,227,138',300/540],
      [100,710,620,560,.45,'191,239,221',360/620],
      [120,-10,520,500,.70,'255,255,255',320/520]
    ]]
  }
  // Only Ambient has specified timing. Other reference compositions are still.
  const reference = name => ({name,mode:name==='Ambient'?'Ambient 12 s':'Estático',
    intensity:100,softness:100,grain:0,breath:100,drift:0,shape:0})
  function organic(name) {
    const [breath,drift,shape] = {
      Ambient:[80,23,7],Parent:[42,14,4],Child:[24,7,2],Chat:[55,25,6],Expressive:[82,36,10]
    }[name]
    return {...reference(name),mode:'Orgánico',breath,drift,shape,grain:.9}
  }
  let tile
  function noise(){
    if(tile) return tile
    const c=document.createElement('canvas')
    c.width=c.height=128
    const ctx=c.getContext('2d'), img=ctx.createImageData(128,128)
    let seed=19
    for(let i=0;i<img.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      img.data.fill(seed>>>24,i,i+3)
      img.data[i+3]=255
    }
    ctx.putImageData(img,0,0)
    return tile='url('+c.toDataURL()+')'
  }
  const supportsShader=name=>name==='Ambient'||name==='Expressive'
  const wantsShader=c=>c.mode==="Zonas"||supportsShader(c.name)&&(c.mode==='Shader'||(c.name==='Ambient'&&['Cromático','Espacial'].includes(c.mode)))
  function dispose(s){
    s.plane.remove()
    s.gpu?.dispose()
  }
  function surface(root,config){
    const [base,rows]=variants[config.name]
    const plane=document.createElement('div')
    plane.style.cssText='position:absolute;inset:0;overflow:hidden;background:'+base
    const layers=rows.map(([x,y,w,h,a,color,m,alpha=1])=>{
      const el=document.createElement('div')
      el.style.cssText='position:absolute;left:'+(x-w/2)/4.02+'%;top:'+(y-h/2)/8.74+
        '%;width:'+w/4.02+'%;height:'+h/8.74+'%'
      plane.append(el)
      return {el,a,color,m,alpha}
    })
    root.append(plane)
    const s={plane,layers,config}
    if(wantsShader(config)){
      const canvas=document.createElement('canvas')
      function fallback(){
        canvas.remove()
        s.gpu=null
        plane.dataset.fallback='css'
        s.lastTime=null
        for(const {el} of layers)el.hidden=false
        paint(s,s.time??0,false)
      }
      try{
        s.gpu=RumiGlowShader(canvas,rows,base,config.name)
        for(const {el} of layers)el.hidden=true
        plane.append(canvas)
        canvas.addEventListener('webglcontextlost',()=>{
          if(plane.parentNode)fallback()
        })
      }catch(error){
        console.warn(error)
        fallback()
      }
    }
    return s
  }
  function styleSurface(s,c){
    s.config={...c}
    s.lastTime=null
    if(c.mode==='Zonas'){
      if(!s.mask){
        s.mask=document.createElement('canvas')
        s.mask.style.cssText='position:absolute;inset:0;width:100%;height:100%'
        s.plane.append(s.mask)
        s.paper=variants[c.name][0].slice(1).match(/../g).map(v=>parseInt(v,16))
      }
      RumiZones.mask(s.mask,c,s.paper)
    }else if(s.mask){s.mask.remove();s.mask=null}
    for(const layer of s.layers){
      const {el,color,m,alpha}=layer
      const spread=(1-m)*c.softness/100
      const extent=Math.max(1,m+spread)
      layer.extent=extent
      const stop=(a,p)=>'rgba('+color+','+a+') '+100*p/extent+'%'
      el.style.background='radial-gradient(ellipse 50% 50%,'+
        [stop(alpha,0),stop(.84,Math.max(0,m-spread/2)),stop(.5,m),stop(.16,m+spread/2),stop(0,m+spread)].join(',')+')'
    }
  }
  const {sin,cos,PI}=Math
  // Closed Catmull-Rom paths in phone coordinates. Independent periods keep
  // meetings from recurring on the same breath or colour transition.
  const routes=[
    [[390,-20],[421,211],[283,448],[362,725],[168,894],[-46,655],[79,379],[18,80]],
    [[400,130],[159,41],[-47,228],[102,534],[311,666],[445,847],[460,571],[286,339]],
    [[10,830],[-32,555],[149,341],[91,65],[346,-46],[430,223],[246,523],[282,805]]
  ]
  function travel(surface,t,c){
    const speed=(c.travelSpeed??100)/100
    const delta=t-(surface.prevTravel??0)
    const clock=delta<0||delta>1?t*speed:(surface.travelTime??0)+delta*speed
    surface.prevTravel=t
    surface.travelTime=clock
    const range=(c.range??100)/100
    const enter=Math.min(1,clock/5)
    const fade=enter*enter*(3-2*enter)*range
    const paths=c.mode==="Zonas"?RumiZones.routes[c.name]:routes
    const points=paths.map((path,i)=>{
      const phase=clock/[84,97,76,89,71,101][i]*path.length
      const k=Math.floor(phase), f=phase-k
      function axis(j){
        const at=n=>path[(k+n+path.length)%path.length][j]
        const a=at(-1),b=at(0),d=at(1),e=at(2)
        const v=b+.5*f*((d-a)+f*((2*a-5*b+4*d-e)+f*(3*(b-d)+e-a)))
        return path[0][j]+range*(v-path[0][j])
      }
      const z=fade*(c.depth??60)/100*sin(clock*.146+i*2.64)
      return {x:axis(0),y:axis(1),z}
    })
    return points.map(({x,y,z},i)=>{
      let dx=x-paths[i][0][0],dy=y-paths[i][0][1]
      for(const other of points){
        const a=other.x-x,b=other.y-y
        const pull=fade*(c.interaction??55)/100*.42*Math.exp(-(a*a+b*b)/90000)
        dx+=a*pull
        dy+=b*pull
      }
      const focus=fade*(c.protect??65)/100*Math.exp(-(((y-460)/185)**2+((x-201)/280)**2))
      return {dx,dy,z,focus}
    })
  }
  function paint(surface,time,still){
    const {layers,config:c}=surface
    const t=still||c.mode==='Estático'?0:time
    if(surface.lastTime===t)return
    surface.lastTime=t
    surface.time=t
    if(surface.mask)surface.mask.style.opacity=String(Math.min(1,t/3))
    const path=['Espacial','Zonas'].includes(c.mode)?travel(surface,t,c):null
    const rate={Ambient:1,Parent:.77,Child:.55,Chat:.84,Expressive:.94}[c.name]
    layers.forEach(({el,a,extent},i)=>{
      let x=0,y=0,scale=1,warp=0,opacity=a
      if(c.mode==='Ambient 12 s'||(c.name==='Ambient'&&wantsShader(c))){
        const u=t%12, peak=[6,4,8,5,7,6][i]
        const wave=(1-cos(PI*(u<peak?u/peak:(12-u)/(12-peak))))*.5*c.breath/100
        if(wantsShader(c)){
          const phase=u*PI/6+i*2.1
          x=wave*c.drift*cos(phase)
          y=wave*c.drift*sin(phase)*.65
          warp=wave*c.shape/100*sin(phase+.7)
        }
        scale+=wave*[.20,.24,.22][i%3]
        opacity+=wave*(c.name==='Ambient'?[.3,.25,.25][i]:a*.16)
      }else if(t){
        // Slow common tide with independent local phases. All offsets vanish at rest.
        const v=t*rate, p=i*2.39, phase=v*(.39+.063*sin(p+1))
        const depth=c.name==='Chat'&&i===0 ? .24 :.79+.21*cos(p)
        const swell=(.68*(1-cos(phase))+.32*(cos(p*.05)-cos(v*.233+p*.05)))*.5
        const gain=depth*c.breath/100*swell
        scale+=gain*.21
        opacity+=gain*a*.27
        x=depth*c.drift*(.42*sin(v*.24)+.56*sin(phase)*cos(p)+.25*(cos(v*.177)-1)*sin(p))
        y=depth*c.drift*(.57*sin(phase*.79)*sin(p+1)+.28*sin(v*.317))
        warp=depth*c.shape/100*(.64*sin(phase*.89)+.36*sin(v*.207)*cos(p))
      }
      if(path){
        const {dx,dy,z,focus}=path[i]
        x+=dx
        y+=dy
        scale*=1+.23*z+.13*focus
        opacity*=(1+.19*z)*(1-.78*focus)
      }
      if(surface.mask){
        const ramp=Math.min(1,t/6)
        const gain={Ambient:.075,Parent:.21,Child:.38,Chat:0,Expressive:.075}[c.name]
        scale*=1+gain*ramp*ramp*(3-2*ramp)
      }
      const strength=Math.min(1,opacity*c.intensity/100)
      if(surface.gpu)return surface.gpu.layer(i,x,y,scale,warp,strength,path?.[i])
      el.style.opacity=strength
      el.style.transform='translate3d('+x+'px,'+y+'px,0) skewX('+warp*26+'deg) scale('+((scale+warp)*extent)+','+((scale-warp)*extent)+')'
    })
    surface.gpu?.draw(t,c)
  }
  // Host is a positioned 402 × 874 box. The caller owns the shared clock (seconds).
  function mount(root,initial){
    const grain=document.createElement('div')
    grain.style.cssText='position:absolute;inset:0;pointer-events:none;background-image:'+noise()
    let stack=[],elapsed=0,duration=0,fromGrain=0
    function set(c,fade=0){
      const last=stack.at(-1)
      if(!last||fade>0||last.config.name!==c.name||wantsShader(last.config)!==wantsShader(c)){
        if(!fade){stack.forEach(dispose);stack=[]}
        const s=surface(root,c)
        stack.push(s)
        root.append(grain)
        elapsed=0
        duration=last?fade:0
        fromGrain=Number(grain.style.opacity)
        s.plane.style.opacity=duration?0:1
      }
      styleSurface(stack.at(-1),c)
    }
    function render(time,delta=0,reduced=false){
      elapsed+=delta
      const f=duration&&!reduced?Math.min(1,elapsed/duration):1
      const mix=f*f*(3-2*f), current=stack.at(-1)
      current.plane.style.opacity=mix
      if(f===1&&stack.length>1) stack.splice(0,stack.length-1).forEach(dispose)
      grain.style.opacity=fromGrain*(1-mix)+mix*current.config.grain/100
      for(const s of stack)paint(s,time,reduced)
      return f<1
    }
    set(initial)
    render(0)
    return {set,render,get scene(){return stack.at(-1)},destroy(){stack.forEach(dispose);grain.remove()}}
  }
  return {names:Object.keys(variants),mount,reference,organic,supportsShader}
})()

// Only the selected configurations are public. All settings are immutable.
const zone = (name, overrides) => Object.freeze({
  ...RumiBackground.organic(name),mode:'Zonas',...RumiZones.settings(name),
  range:100,depth:42,interaction:34,protect:55,colorSpeed:100,colorBlend:65,
  flow:45,volume:42,...overrides
})
const configs=Object.freeze({
  Ambient:zone('Ambient',{breath:100,drift:0,shape:0,grain:0,flow:62,volume:50,
    travelSpeed:100,depth:60,interaction:55,protect:65,colorAmount:90}),
  Parent:zone('Parent',{travelSpeed:76,colorAmount:74,intensity:125}),
  Child:zone('Child',{travelSpeed:52,colorAmount:58}),
  Chat:RumiZones.chat001,
  Expressive:zone('Expressive',{travelSpeed:90,colorAmount:42,protect:15})
})
const names=Object.freeze(Object.keys(configs))

// The host supplies a continuous clock, in seconds, even when switching screens.
function mount(root, initial='Ambient'){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let name=initial, view=null, time=0, reduced=false, destroyed=false
  function check(n){
    if(!names.includes(n))throw new RangeError('Unknown Rumi background: '+n)
  }
  check(name)
  function draw(delta=0){
    return view?.render(time,delta,reduced||motion.matches)??false
  }
  function preferenceChanged(){draw()}
  function setEnabled(enabled){
    if(destroyed||!!view===!!enabled)return
    if(enabled){
      view=RumiBackground.mount(root,configs[name])
      draw()
    }else{
      view.destroy()
      view=null
    }
  }
  setEnabled(true)
  motion.addEventListener('change',preferenceChanged)
  return Object.freeze({
    setEnabled,
    set(next,fade=1.35){
      check(next)
      if(destroyed||next===name)return
      name=next
      view?.set(configs[name],Math.max(0,fade))
      draw()
    },
    render(seconds,delta=0,reduceMotion=false){
      time=seconds
      reduced=reduceMotion
      return draw(delta)
    },
    destroy(){
      motion.removeEventListener('change',preferenceChanged)
      setEnabled(false)
      destroyed=true
    }
  })
}
const registry=window.RumiBackgrounds ??= Object.create(null)
registry['5.1']=Object.freeze({version:'5.1',label:'V5.1 — Selección actual',names,configs,mount})
})()
