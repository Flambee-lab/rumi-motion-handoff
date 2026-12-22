export function initOrb(canvas){
const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true})
if (!gl) throw Error('Rumi requires WebGL 2')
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
uniform vec4 style; // dots, return, flower, outer highlight
uniform vec3 opacity,extension,angles;
uniform float energy,depthFlower;
const float emergence=1.;
out vec4 outColor;
uniform vec4 track[108];
uniform vec3 heights;
uniform float power,time,zoom,glow;

uniform vec4 bodyCfg[3],lightCfg,opts;
uniform float drift,pressure,reflectionRadius;
float sq(float a){return a*a;}
void main(){
vec2 surfacePoint=p*190./140./zoom;
float r=length(surfacePoint);
if(r>2.12){outColor=vec4(0);return;}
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
 float radial=style.x+style.y;
 vec2 axis=vec2(cos(angles[i]),sin(angles[i]));
 vec2 d=surfacePoint-opts.x*h.xy;
 float axial=dot(d,axis);
 d-=axis*clamp(axial,-extension[i],extension[i]); vec4 cfg=bodyCfg[i];


 float radius=max(.0001,h.w*(1.+.048*h.z*(1.-radial)));
 // Inverse deformation in the plane of each projected encounter.
 // Relax through occlusion, where a contact normal is no longer stable.
 vec2 aspect=vec2(pow(heights[i],.36),1./heights[i]);
 vec2 local=d*aspect/radius;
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
  float distToPath=length((d+radius*deformation*(1.-smoothstep(0.,.48,u))-(b.xy-h.xy)*stretch)*mix(aspect,vec2(1.),age))/radius;
  float section=exp(-2.35*sq(distToPath/(width+haze)))*(1.-smoothstep(.76,1.24,distToPath/(width+haze)));
  float density=exp(-1.84*u)*(1.-smoothstep(.48,1.,age))*(1.-smoothstep(.68,1.,u));
  trail=max(trail,section*density*smoothstep(0.,.33,travel/radius));
 }
 // Morph each sphere's own material, without replacing the canvas.
 vec2 vdot=local-vec2(-.15,.17);
 float spec=exp(-5.*dot(vdot,vdot));
 vec3 tint=mix(pigment*(1.-.05*smoothstep(.55,1.,length(local))),vec3(1.),.23*spec);
 float blur=.435*style.x+.32*(1.-style.x);
 float disk=.93*opacity[i]*(1.-smoothstep(1.-blur,1.+blur,length(local)));
 float capsule=.124*(1.-smoothstep(.764,.948,dist))+.798*halo;
 head=mix(head,disk,radial);
 head=mix(head,capsule,style.z);
 if(depthFlower>0.){
  float z=h.z;
  float sharp=smoothstep(-1.,1.,z);
  float edge=.5-.18*tanh(axial*2.)+.28*sharp;
  float rPetal=length(d)/(.51+.024*z);
  float coreDepth=1.-smoothstep(.24+.18*sharp,.97,rPetal);
  float shoulderDepth=1.-smoothstep(.52+.42*edge,1.25-.22*edge,rPetal);
  float haloDepth=exp(-1.9*rPetal*rPetal)*(1.-smoothstep(1.,1.48,rPetal));
  float coverage=clamp((.23+.12*sharp)*shoulderDepth+(.24+.23*sharp)*coreDepth+.18*haloDepth,0.,1.);
  head=mix(head,coverage,depthFlower);
 }
 trail*=max(0.,1.-radial-style.z-depthFlower);
 colors[i]=mix(pigment,tint,radial);
 depth[i]=h.z;
 faces[i]=head*smoothstep(0.,.78,arrival[i]);
 tails[i]=smoothstep(.20,1.,arrival[i])*min(1.,trail*sqrt(amount)*.77*opts.y);
}
// Composite each wake with its own sphere, retaining near/far occlusion.
for(int i=0;i<3;i++){
 float a=1.-(1.-faces[i])*(1.-tails[i]);
 float visible=a;
 for(int j=0;j<3;j++){
  if(i==j)continue;
  float other=1.-(1.-faces[j])*(1.-tails[j]);
  float feather=mix(.15,.42,depthFlower);
  visible*=1.-(1.-style.z)*other*smoothstep(-feather,feather,depth[j]-depth[i]);
 }
 sum+=colors[i]*visible;weight+=visible;clear*=1.-a;
}
vec3 color=sum/max(.00001,weight);
color=mix(color,vec3(1.),style.z*(.18+.08*energy)*smoothstep(.93,2.65,weight));
float alpha=(1.-clear)*mix(1.-smoothstep(1.06,1.48,r),1.,style.z+style.x+style.y+depthFlower);
vec4 raw=vec4(color*alpha,alpha);
 vec2 plane=surfacePoint/reflectionRadius;
 vec2 center=lightCfg.xy*vec2(.62,.707);
 vec2 v=plane-(center+drift*vec2(.032*sin(.75*time),.02*cos(.7*time)));
 vec2 axes=vec2(.995,-.10);
 float q=length(vec2(dot(v,axes)/.353,dot(v,vec2(-axes.y,axes.x))/.19))/lightCfg.z;
 
 // Evaluate an elliptical light on a shared spherical surface. The highlight
 // follows the tangent and compresses radially toward the silhouette.
 vec3 normal=vec3(plane,sqrt(max(0.,1.-dot(plane,plane))));
 vec3 halfVector=vec3(center,sqrt(1.-dot(center,center)));
 vec3 tangent=normalize(vec3(-center.y,center.x,0.));
 vec3 bitangent=cross(halfVector,tangent);
 vec3 delta=normal-halfVector;
 vec2 projected=vec2(dot(delta,tangent)/.32,dot(delta,bitangent)/.205);
 q=mix(q,reflectionRadius*(length(projected)/lightCfg.z+2.8*pow(max(0.,1.-dot(normal,halfVector)),2.)),style.w);

 float shine=smoothstep(.22,.85,emergence)*exp(-pow(q,2./opts.z))*clamp(lightCfg.w+.055*drift*sin(.91*time)*lightCfg.w/.87,0.,1.)*(1.-smoothstep(1.23,1.55,length(plane)));
 shine*=mix(1.,.88*(1.-smoothstep(.84,1.,length(plane))),style.w);
 vec2 petalLight=mat2(.92,.39,-.39,.92)*(surfacePoint-vec2(-.32,-.45))/vec2(.31,.17);
 shine=mix(shine,(.56+.09*energy)*exp(-dot(petalLight,petalLight)),style.z);
 shine=mix(shine,(.10+.07*energy)*exp(-dot(petalLight,petalLight)),depthFlower);
 raw.rgb=min(vec3(raw.a),raw.rgb*(1.+glow*.22));
 outColor=mix(raw,vec4(1.),min(1.,shine*(1.+glow*.6)));
}`
const prog=gl.createProgram()
for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s)
if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
gl.attachShader(prog,s)}
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog)
const loc=n=>gl.getUniformLocation(prog,n),track=loc('track[0]'),power=loc('power'),time=loc('time')

gl.uniform3f(loc('heights'),1,1,1)
gl.uniform4fv(loc('bodyCfg[0]'),Array(3).fill([1.2,.3,.2,2.1]).flat())
gl.uniform4f(loc('opts'),.7,1.8,1.7,1)
gl.uniform1f(power,160/72)
const u=Object.fromEntries(['pressure','lightCfg','zoom','glow','reflectionRadius','style','opacity','extension','angles','energy','depthFlower'].map(k=>[k,loc(k)]))
return pose=>{
 gl.uniform1f(u.pressure,.40*(1-pose.style[0]-pose.style[1]-pose.style[2]-pose.depthFlower))
 gl.uniform4fv(u.lightCfg,pose.light)
 gl.uniform1f(u.zoom,pose.zoom)
 gl.uniform1f(u.glow,pose.glow)
 gl.uniform1f(u.reflectionRadius,pose.radius)
 gl.uniform4fv(u.style,pose.style)
 gl.uniform3fv(u.opacity,pose.opacity)
 gl.uniform3fv(u.extension,pose.ext)
 gl.uniform3fv(u.angles,pose.angles)
 gl.uniform1f(u.depthFlower,pose.depthFlower)
 gl.uniform1f(u.energy,pose.energy)
 gl.uniform4fv(track,pose.points)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
}
