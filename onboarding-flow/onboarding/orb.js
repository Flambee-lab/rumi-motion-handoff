function initOrb(canvas){
const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true})
const vert=`#version 300 es
out vec2 p;
void main(){
vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
gl_Position=vec4(uv*2.-1.,0.,1.);
p=(uv*2.-1.)*vec2(1.62,-1.62);
}`
const frag=`#version 300 es
precision highp float;
in vec2 p;
uniform float emergence,zoomRatio;
uniform bool voiceLight;
out vec4 outColor;
uniform vec4 track[108];
uniform float power;
uniform float liftWake;
uniform bool solo;
uniform vec4 bodyCfg[3],opts;
uniform float pressure;
float sq(float a){return a*a;}
void main(){
vec2 surfacePoint=p*190./140.;
surfacePoint/=zoomRatio;
// Extend the lower edge of the soft mask while the bodies rise.
vec2 maskPoint=surfacePoint;
maskPoint.y-=clamp(maskPoint.y,0.,1.45*liftWake);
float r=length(maskPoint);
if(r>1.56){outColor=vec4(0);return;}
vec3 sum=vec3(0);
float weight=0.,clear=1.;
// Pink, yellow, mint. Start 309 ms apart, each easing into its orbit over 1.10 s.
float arrival[3];
for(int i=0;i<3;i++){
 float start=.18*float(i);
 arrival[i]=smoothstep(start,start+.64,emergence);
}
vec3 colors[3];float faces[3],depth[3],tails[3];
for(int i=0;i<3;i++){
 int k=i*36;
 vec3 pigment=i==0?vec3(244,188,180)/255.:i==1?vec3(255,227,130)/255.:vec3(76,200,174)/255.;
 vec4 h=track[k];



 // Move each head and its full wake together, preserving relative offsets.
 vec2 d=surfacePoint-opts.x*h.xy; vec4 cfg=bodyCfg[i];


 float radius=h.w*(1.+.048*h.z)*mix(.32,1.,arrival[i]);
 // Inverse deformation in the plane of each projected encounter.
 // Relax through occlusion, where a contact normal is no longer stable.
 vec2 local=d/radius;
 vec2 deformation=vec2(0.);
 for(int j=0;j<3;j++){
   if(i==j) continue;
   vec4 other=track[36*j];
   vec2 delta=opts.x*(other.xy-h.xy);
   float distancePx=length(delta);
   vec2 normal=delta/max(distancePx,.0001);
   float sumR=radius*cfg.x+other.w*(1.+.048*other.z)*bodyCfg[j].x;
   float gap=distancePx/max(.01,sumR);
   float contact=smoothstep(.07,.39,gap)*(1.-smoothstep(.40,.78,gap));
   float squeeze=arrival[i]*arrival[j]*pressure*contact*(.34-.06*tanh(h.z-other.z));
   float along=dot(local,normal);
   vec2 side=local-normal*along;
   float facing=smoothstep(-.45,.67,along/cfg.x);
   deformation+=squeeze*(normal*cfg.x*facing*exp(-.8*dot(side,side))-.50*side*smoothstep(-.68,.25,along/cfg.x));
 }
 vec2 surface=local+deformation;
 float dist=length(surface);
 // Compact emitter and a wider, translucent halo in premultiplied alpha.
 float outer=.79-.035*h.z;
 float core=1.-smoothstep(outer-(outer-.28)*cfg.y,outer,dist/cfg.x);
 float halo=exp(-1.92*dist*dist)*(1.-smoothstep(1.03,1.48,dist));
 // Use a short motion average. Fade out the directional bias at turns.
 vec2 motion=h.xy-(track[k+1].xy*.45+track[k+2].xy*.35+track[k+3].xy*.20);
 float alignment=dot(surface/max(length(surface),.001),motion/sqrt(dot(motion,motion)+.00065));
 float leading=opts.w*smoothstep(.0,.86,alignment);
 float shoulder=(1.-smoothstep(.68,1.12,dist))*exp(-.48*dist*dist);
 halo=mix(halo,shoulder,leading*smoothstep(.28,.83,dist));
 float front=smoothstep(-.12,.86,h.z);
 float head=clamp(.62*core*cfg.z+.38*halo*cfg.w+.16*front*core*cfg.z*(1.-halo),0.,1.);
 float amount=power*72./250.;
 float horizon=10.+25.*amount;
 float travel=0.,trail=0.;
 // Sweep a narrowing cross section down the recorded curve. Distance
 // determines its taper, age washes it out even when the body stops.
 for(int j=1;j<36;j++){
  float age=float(j)/horizon;
  if(age>=1.)break;
  vec4 b=track[k+j];
  float stretch=1.+.56*amount;
  travel+=stretch*length(track[k+j-1].xy-b.xy);
  float u=travel/(radius*(1.25+1.81*amount));
  if(u>=1.)break;
  float width=.88-.74*pow(u,1.42);
  float haze=.29+.31*u+.12*age;
  float distToPath=length(d+radius*deformation*(1.-smoothstep(0.,.48,u))-(b.xy-h.xy)*stretch)/radius;
  float section=exp(-2.35*sq(distToPath/(width+haze)))*(1.-smoothstep(.76,1.24,distToPath/(width+haze)));
  float density=exp(-1.84*u)*(1.-smoothstep(.48,1.,age))*(1.-smoothstep(.68,1.,u));
  trail=max(trail,section*density*smoothstep(0.,.33,travel/radius));
 }
 // The lift is a short exposure of actual screen positions. Blend its
 // density, never the time or position of the underlying orbital samples.
 if(liftWake>0.){
   float wakeSum=0.;
   for(int j=1;j<=16;j++){
     float age=float(j)/16.;
     vec2 offset=track[k+j].zw;
     float width=mix(1.16,.86,age);
     vec2 delta=(d-offset)/(radius*width);
     wakeSum+=exp(-2.35*dot(delta,delta))*age*(1.-age);
   }
   trail=mix(trail,wakeSum/2.65625,.68*liftWake);
 }
 colors[i]=pigment;
 depth[i]=h.z;
 faces[i]=head*smoothstep(0.,.78,arrival[i]);
 tails[i]=smoothstep(.20,1.,arrival[i])*min(1.,trail*sqrt(amount)*.77*opts.y);
}
if(solo){
 float a=1.-(1.-faces[0])*(1.-tails[0]);
 a*=1.-smoothstep(1.25,1.55,r);
 outColor=vec4(colors[0]*a,a);return;
}
// Composite each wake with its own sphere, retaining near/far occlusion.
for(int i=0;i<3;i++){
 float a=1.-(1.-faces[i])*(1.-tails[i]);
 float visible=a;
 for(int j=0;j<3;j++){
  if(i==j)continue;
  float other=1.-(1.-faces[j])*(1.-tails[j]);
  visible*=1.-other*smoothstep(-.15,.15,depth[j]-depth[i]);
 }
 sum+=colors[i]*visible;weight+=visible;clear*=1.-a;
}
vec3 color=sum/max(.00001,weight);
float alpha=(1.-clear)*(1.-smoothstep(1.06,1.48,r));
outColor=vec4(color*alpha,alpha);
// V2 voice highlight, without the optional glass shell.
if(voiceLight){
 vec2 v=surfacePoint-vec2(-.5,-.675)*vec2(.62,.707);
 vec2 axes=vec2(.995,-.10);
 float q=length(vec2(dot(v,axes)/.353,dot(v,vec2(-axes.y,axes.x))/.19))/1.8;
 float shine=smoothstep(.22,.85,emergence)*exp(-pow(q,2./1.7))*(1.-smoothstep(1.23,1.55,r));
 outColor=mix(outColor,vec4(1.),shine);
}
}`
const prog=gl.createProgram()
for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s)
if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
gl.attachShader(prog,s)}
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog)
const loc=n=>gl.getUniformLocation(prog,n),track=loc('track[0]'),power=loc('power')
const {sin,cos,PI}=Math,data=new Float32Array(432)
function position(i,t){
 const ph=i*2*PI/3
 const a=ph-2.72+t*.625+.39*sin(1.24*t)+.16*sin(.91*t+ph)+.08*sin(1.66*t+2*ph)
 const radius=.497+.044*sin(.94*t+ph)+.021*cos(1.72*t-ph)
 // Project a gently tilting orbit. The near sphere hides the far one.
 const tilt=.75+.47*sin(.67*t-.7)+.095*cos(.89*t+ph)
 const axis=.48*sin(.54*t)+.25
 const x=radius*cos(a-axis),y=radius*sin(a-axis)*cos(tilt)
 const z=sin(a-axis)*sin(tilt)+.09*cos(1.26*t+ph)
 const perspective=1/(1-.075*z)
 return [(x*cos(axis)-y*sin(axis))*perspective,(x*sin(axis)+y*cos(axis))*perspective,z,.54+.018*sin(1.33*t+ph)]
}

const pressLoc=loc('pressure');const bodyLoc=loc('bodyCfg[0]'),optionsLoc=loc('opts'),soloLoc=loc('solo')
const zoomLoc=loc('zoomRatio');const emergenceLoc=loc('emergence')
const voiceLight=loc('voiceLight')
const liftLoc=loc('liftWake')
const offsets=new Float32Array(17)
return (t,voice=false,entry=null)=>{
 gl.uniform1i(voiceLight,voice)
 const zoom=voice?140:val.zoom
 const u=state
 // A fixed 320 ms history keeps the wake anchored as the avatar slows.
 const rising=entry!==null && entry>liftStart && welcomeOffset(entry-.32)>0
 let lift=0
 if(rising){
   const y=welcomeOffset(entry)
   const scale=3.24*190/(221*zoom)
   for(let j=1;j<=16;j++)offsets[j]=(welcomeOffset(entry-j*.02)-y)*scale
   lift=smoothProgress(offsets[16]/scale,0,20)
 }
 gl.uniform1f(liftLoc,lift)
 gl.uniform1f(zoomLoc,zoom/140);gl.uniform1f(emergenceLoc,u)
 gl.uniform1f(pressLoc,solo?0:val.press/100)
 gl.uniform4fv(bodyLoc,bodies.flat().map(x=>x/100))
 gl.uniform4f(optionsLoc,val.space/100,val.density/100,0,val.edge/100*wake)
 gl.uniform1i(soloLoc,solo)
 for(let i=0;i<3;i++){
   const phase=Math.max(0,Math.min(1,(u-.18*i)/.64))
   const progress=phase*phase*(3-2*phase)
   const reach=.46+.54*progress
   const orbitTime=t-.32*(1-progress)
   for(let j=0;j<36;j++){
     const pt=position(i,orbitTime-j*.098*progress)
     pt[0]*=reach;pt[1]*=reach
     // Only the head uses z and radius. Store recent displacements in
     // the remaining samples' unused channels, in projected units.
     if(rising && j>0 && j<=16){
       const past=position(i,orbitTime-j*.02*.96*progress)
       pt[2]=(past[0]*reach-data[i*144])*val.space/100
       pt[3]=(past[1]*reach-data[i*144+1])*val.space/100+offsets[j]
     }
     data.set(pt,i*144+j*4)
   }
 }
 gl.uniform4fv(track,data)
 gl.uniform1f(power,val.tail/72*wake)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
}
const val={press:40,zoom:105,space:70,tail:160,density:180,edge:100}
const bodies=Array.from({length:3},()=>[120,30,20,210])
const solo=false, wake=1
let state=0
