const mozerHalfSources=new WeakMap;function mozerUploadTexture(t){if((t.type===THREE.FloatType||t.type===THREE.HalfFloatType)&&t.magFilter!==THREE.NearestFilter){let e=mozerHalfSources.get(t),r=t.image.data;if(r instanceof Float32Array&&(!e||e.source!==r)&&(e={source:r,packed:new Uint16Array(r.length)}),e){for(let o=0;o<e.source.length;o++)e.packed[o]=THREE.DataUtils.toHalfFloat(Math.max(-65504,Math.min(65504,e.source[o])));t.type=THREE.HalfFloatType,t.image.data=e.packed,mozerHalfSources.set(t,e)}}t.needsUpdate=!0}class VolumeFluid{constructor(e=0,r=.26){this.h=.25,this.rest=2.6,this.radius=.855,this.spacing=.155,this.accumulator=0,this.clock=0,this.force=1,this.amplitude=1,this.viscosity=3.2,this.splash=1;const o=[];let n=-this.radius,l=this.radius;for(let u=0;u<20;u++){const m=(n+l)*.5,g=m+this.radius;g*g*(3*this.radius-g)/(4*this.radius**3)<r?n=m:l=m}const d=(n+l)*.5;for(let u=-.81;u<d;u+=this.spacing)for(let m=-.81;m<.82;m+=this.spacing)for(let g=-.81;g<.82;g+=this.spacing)g*g+u*u+m*m<this.radius*this.radius&&o.push(g+.002*Math.sin(u*37+e),u,m+.002*Math.cos(g*29+e));this.p=new Float32Array(o),this.old=this.p.slice(),this.v=new Float32Array(o.length),this.pred=this.p.slice(),this.delta=new Float32Array(o.length),this.count=o.length/3,this.lambda=new Float32Array(this.count),this.rho=new Float32Array(this.count),this.gridX=14,this.gridY=14,this.head=new Int32Array(14**3),this.next=new Int32Array(this.count),this.neighbors=new Int32Array(this.count*80),this.counts=new Uint8Array(this.count),this.field=new Float32Array(32**3),this.rebuildNeighbors(),this.reconstruct()}setAmplitude(e){this.amplitude=e}key(e,r,o){return Math.max(0,Math.min(13,Math.floor((e+1.25)/this.h)))+14*Math.max(0,Math.min(13,Math.floor((r+1.25)/this.h)))+196*Math.max(0,Math.min(13,Math.floor((o+1.25)/this.h)))}rebuildNeighbors(){const e=this.pred,r=this.count,o=this.h*this.h;this.head.fill(-1),this.counts.fill(0);for(let n=0;n<r;n++){const l=this.key(e[n*3],e[n*3+1],e[n*3+2]);this.next[n]=this.head[l],this.head[l]=n}for(let n=0;n<r;n++){const l=n*3,d=this.key(e[l],e[l+1],e[l+2]);let u=0;for(let m=-1;m<=1;m++)for(let g=-1;g<=1;g++)for(let w=-1;w<=1;w++){const p=d+w+this.gridX*g+this.gridX*this.gridY*m;if(!(p<0||p>=this.head.length)){for(let h=this.head[p];h>=0;h=this.next[h])if(n!==h){const b=h*3,z=e[l]-e[b],P=e[l+1]-e[b+1],A=e[l+2]-e[b+2];z*z+P*P+A*A<o&&u<80&&(this.neighbors[n*80+u++]=h)}}}this.counts[n]=u}}constrain(){const e=this.pred,r=this.count,o=this.h*this.h,n=this.rest;for(let l=0;l<r;l++){const d=l*3;let u=1,m=0,g=0,w=0,p=0;for(let h=0;h<this.counts[l];h++){const b=this.neighbors[l*80+h],z=b*3,P=e[d]-e[z],A=e[d+1]-e[z+1],k=e[d+2]-e[z+2],L=P*P+A*A+k*k;if(L>=o)continue;const C=1-L/o;u+=C*C*C;const j=-6*C*C/(o*n),f=P*j,E=A*j,D=k*j;m+=f,g+=E,w+=D,p+=f*f+E*E+D*D}this.rho[l]=u,this.lambda[l]=-Math.max(0,u/n-1)/(p+m*m+g*g+w*w+.8)}this.delta.fill(0);for(let l=0;l<r;l++){const d=l*3;let u=0,m=0,g=0;for(let p=0;p<this.counts[l];p++){const h=this.neighbors[l*80+p],b=h*3,z=e[d]-e[b],P=e[d+1]-e[b+1],A=e[d+2]-e[b+2],k=z*z+P*P+A*A;if(k>=o)continue;const L=1-k/o,C=L*L*L,f=(this.lambda[l]+this.lambda[h]-7e-4/(.5+this.splash)*Math.pow(C/.754,4))*-6*L*L/(o*n);u+=z*f,m+=P*f,g+=A*f}const w=Math.min(1,.035/Math.max(1e-5,Math.hypot(u,m,g)));this.delta[d]=u*w,this.delta[d+1]=m*w,this.delta[d+2]=g*w}for(let l=0;l<e.length;l+=3)e[l]+=this.delta[l],e[l+1]+=this.delta[l+1],e[l+2]+=this.delta[l+2],this.collide(e,l)}collide(e,r){const o=Math.hypot(e[r],e[r+1],e[r+2]);if(o>this.radius){const n=this.radius/o;e[r]*=n,e[r+1]*=n,e[r+2]*=n}}accelerate(e,r,o,n,l,d,u,m){r[o]+=(-u*e[o+1]-r[o])*m*n-l*n,r[o+1]+=((u*e[o]-r[o+1])*m-3)*n,r[o+2]+=-d*n}step(e,r=0,o=0,n=0){this.accumulator+=Math.min(.05,e);const l=1/60,d=this.p,u=this.v;for(;this.accumulator>=l;){this.accumulator-=l,this.clock+=l,this.old.set(d);const m=n*1.75*Math.min(1,this.clock/2.5),g=1.5*this.force*(1+.32*this.amplitude*Math.sin(this.clock*4));for(let h=0;h<d.length;h+=3){const b=Math.exp(-.055*this.viscosity*this.viscosity*l);u[h]*=b,u[h+1]*=b,u[h+2]*=b,this.accelerate(d,u,h,l,r,o,m,g),this.pred[h]=d[h]+u[h]*l,this.pred[h+1]=d[h+1]+u[h+1]*l,this.pred[h+2]=d[h+2]+u[h+2]*l}this.rebuildNeighbors();for(let h=0;h<3;h++)this.constrain();for(let h=0;h<d.length;h++)u[h]=(this.pred[h]-d[h])/l,d[h]=this.pred[h];this.delta.fill(0);const w=Math.min(.85,1-Math.exp(-this.viscosity*this.viscosity*l*2)),p=this.h*this.h;for(let h=0;h<this.count;h++){const b=h*3;let z=0,P=0,A=0,k=0;for(let C=0;C<this.counts[h];C++){const j=this.neighbors[h*80+C],f=j*3,E=(d[b]-d[f])**2+(d[b+1]-d[f+1])**2+(d[b+2]-d[f+2])**2;if(E>=p)continue;const D=(1-E/p)**3;if(k+=D,z+=(u[f]-u[b])*D,P+=(u[f+1]-u[b+1])*D,A+=(u[f+2]-u[b+2])*D,E>this.spacing*this.spacing){const O=10*l/(.08+this.splash*this.splash)*D;z+=(d[f]-d[b])*O/w,P+=(d[f+1]-d[b+1])*O/w,A+=(d[f+2]-d[b+2])*O/w}}const L=w/Math.max(1,k);this.delta[b]=z*L,this.delta[b+1]=P*L,this.delta[b+2]=A*L}for(let h=0;h<u.length;h++)u[h]+=this.delta[h]}}impulse(e,r,o=.32){for(let n=0;n<this.p.length;n+=3){const l=this.p[n]-e,d=this.p[n+2]-r,u=Math.exp(-(l*l+d*d)/.3);this.v[n+1]+=o*u,this.v[n]+=o*.2*u}}reconstruct(){const l=4.1850000000000005;this.field.fill(0);const d=this.clock>0?Math.min(1,this.accumulator/(1/60)):1;for(let u=0;u<this.p.length;u+=3){const m=this.old[u]+(this.p[u]-this.old[u])*d,g=this.old[u+1]+(this.p[u+1]-this.old[u+1])*d,w=this.old[u+2]+(this.p[u+2]-this.old[u+2])*d,p=(m+1)*15.5,h=(g+1)*15.5,b=(w+1)*15.5;for(let z=Math.max(0,Math.ceil(b-l));z<=Math.min(31,Math.floor(b+l));z++){const P=z/15.5-1-w;for(let A=Math.max(0,Math.ceil(h-l));A<=Math.min(31,Math.floor(h+l));A++){const k=A/15.5-1-g,L=.0729-P*P-k*k;if(L<=0)continue;const C=Math.sqrt(L)*15.5,j=32*A+1024*z;for(let f=Math.max(0,Math.ceil(p-C));f<=Math.min(31,Math.floor(p+C));f++){const E=f/15.5-1-m,D=(L-E*E)/.0729;this.field[f+j]+=D*D*D/2.5}}}}return this.field}mass(){return this.count*this.spacing**3}}class StreamFluid extends VolumeFluid{constructor(){super(0);const e=[];for(let r=-4.05;r<4.05;r+=this.spacing)for(let o=-.16;o<.17;o+=this.spacing)for(let n=-.2;n<.21;n+=this.spacing)e.push(r,o,n);this.p=new Float32Array(e),this.old=this.p.slice(),this.pred=this.p.slice(),this.v=new Float32Array(e.length),this.delta=new Float32Array(e.length),this.count=e.length/3,this.lambda=new Float32Array(this.count),this.rho=new Float32Array(this.count),this.gridX=38,this.gridY=12,this.head=new Int32Array(456*8),this.next=new Int32Array(this.count),this.neighbors=new Int32Array(this.count*80),this.counts=new Uint8Array(this.count),this.field=new Float32Array(4096*16),this.flowSpeed=1,this.turbulence=1,this.accumulator=0,this.clock=0;for(let r=0;r<this.v.length;r+=3)this.v[r]=.9;for(let r=0;r<this.p.length;r+=3){const o=this.p[r];this.p[r+1]+=.075*Math.sin(o*3.1),this.p[r+2]+=.08*Math.sin(o*2.4)}this.old.set(this.p),this.pred.set(this.p),this.rebuildNeighbors()}key(e,r,o){return!this.gridX||this.gridX===14?super.key(e,r,o):Math.max(0,Math.min(37,Math.floor((e+4.5)/this.h)))+38*Math.max(0,Math.min(11,Math.floor((r+.75)/this.h)))+456*Math.max(0,Math.min(7,Math.floor((o+1)/this.h)))}collide(e,r){if(this.gridX!==38)return super.collide(e,r);const o=-.24+.08*Math.exp(-(((e[r]+1.2)/.35)**2))+.1*Math.exp(-(((e[r]-2.2)/.4)**2));e[r+1]<o&&(e[r+1]=o),e[r+2]=Math.max(-.48,Math.min(.48,e[r+2]))}accelerate(e,r,o,n){const l=e[o],d=e[o+1],u=this.flowSpeed;r[o]+=(u*1.45-r[o])*this.force*1.8*n,r[o+1]-=2.2*n;const m=this.swirl||0;r[o+1]+=-e[o+2]*m*3*n,r[o+2]+=(e[o+1]+.12)*m*3*n;const g=Math.max(0,Math.min(1,(.24-d)/.24)),w=Math.exp(-(((l+1.1)/.36)**2))+Math.exp(-(((l-2)/.42)**2)),p=Math.max(0,Math.sin(this.clock*3.2+l*2));r[o+1]+=w*g*p*this.amplitude*this.force*u*10*n*this.turbulence,r[o+2]+=Math.sin(this.clock*2+l*3)*w*g*this.amplitude*u*2.4*n*this.turbulence,r[o]+=.28*Math.sin(this.clock*2.1+l*2.7)*this.turbulence*n,r[o+1]+=Math.sin(this.clock*3.6+l*4.1+e[o+2]*8)*g*this.splash*.22*n}step(e){super.step(e);for(let r=0;r<this.p.length;r+=3){const o=this.p[r]>4.15?-8.3:this.p[r]<-4.15?8.3:0;o&&(this.p[r]+=o,this.pred[r]+=o,this.old[r]+=o)}}reconstruct(){if(this.gridX!==38)return super.reconstruct();const e=128,r=32,o=16,n=.22,l=n*n,d=127/8.8,u=31/2.4,m=15/1.2;this.field.fill(0);const g=this.clock?Math.min(1,this.accumulator/(1/60)):1;for(let w=0;w<this.p.length;w+=3){const p=this.old[w]+(this.p[w]-this.old[w])*g,h=this.old[w+1]+(this.p[w+1]-this.old[w+1])*g,b=this.old[w+2]+(this.p[w+2]-this.old[w+2])*g,z=(p+4.4)*d,P=(h+.6)*u,A=(b+.6)*m;for(let k=Math.max(0,Math.ceil(A-n*m));k<=Math.min(o-1,Math.floor(A+n*m));k++){const L=k/m-.6-b;for(let C=Math.max(0,Math.ceil(P-n*u));C<=Math.min(r-1,Math.floor(P+n*u));C++){const j=C/u-.6-h,f=l-L*L-j*j;if(f<=0)continue;const E=Math.sqrt(f)*d,D=e*C+e*r*k;for(let O=Math.max(0,Math.ceil(z-E));O<=Math.min(e-1,Math.floor(z+E));O++){const X=O/d-4.4-p,ae=(f-X*X)/l;this.field[D+O]+=ae*ae*ae/2.5}}}}return this.field}}const oilOptics=`
// Convert display colors back to the radiance expected by finishGold.
vec3 displayRadiance(vec3 rgb){
 vec3 y=pow(clamp(rgb,vec3(0.),vec3(.99)),vec3(2.2));
 vec3 a=2.51-2.43*y,b=.03-.59*y,c=-.14*y;
 return (-b+sqrt(max(vec3(0.),b*b-4.*a*c)))/(2.*a*.9);
}
vec3 canvasRadiance(){return displayRadiance(sampleBackdrop(vUv));}
vec3 oilThroughBackground(float length,vec3 shell,vec3 background){
 float path=length*uDensity*.65;
 float clarity=clamp(uOilTransparency,0.,1.);
 // Midpoint exactly preserves the approved material. Upper half reduces
 // absorption; lower half reduces transmission, without changing canvas alpha.
 float absorptionScale=min(1.,2.*(1.-clarity));
 vec3 depthAbsorption=-log(max(uShadeColor,vec3(.002)));
 float deep=smoothstep(.6,2.6,path)*.18;
 vec3 transmitted=background*exp(-(uAbsorption*path+depthAbsorption*deep)*absorptionScale);
 vec3 body=displayRadiance(pow(clamp(uOilColor,vec3(.001),vec3(.99)),vec3(1./2.2)));
 float opaqueFraction=max(0.,1.-2.*clarity)*smoothstep(0.,.08,length);
 return mix(transmitted,body,opaqueFraction)*shell;
}
vec3 oilTransmission(vec3 ray,float length,vec3 shell){
 vec2 refractedUv=clamp(vUv+ray.xy*.028,vec2(0.),vec2(1.));
 vec3 background=displayRadiance(sampleBackdrop(refractedUv));
 return oilThroughBackground(length,shell,background);
}
vec3 oilInterfaceRadiance(vec3 background,float thickness,vec3 reflected,float fresnel,vec3 shell){
 vec3 transmitted=oilThroughBackground(thickness,shell,background);
 // Sum the first reflection from the two interfaces of a clear oil sheet.
 float interfaceReflection=1.-(1.-fresnel)*(1.-fresnel);
 interfaceReflection=.10+.90*interfaceReflection;
 vec3 reflectedLight=studio(reflected);
 if(uReflectionCeiling>0.){
  float peak=max(reflectedLight.r,max(reflectedLight.g,reflectedLight.b));
  float excess=max(0.,peak-uReflectionCeiling);
  float limited=min(peak,uReflectionCeiling)+excess/(1.+excess/.8);
  reflectedLight*=limited/max(peak,.00001);
 }
 return transmitted*(1.-interfaceReflection)+reflectedLight*interfaceReflection;
}
vec3 goldShellTransmission(float thickness,float facing){
 vec3 transmission=exp(log(max(uGlassColor,vec3(.03)))*thickness*.12);
 return transmission; // Clear center: shell color follows actual optical thickness only.
}
vec3 goldLight(){return mix(uHighlightColor,vec3(1.,.58,.105),.78);}
vec3 goldReflection(vec3 reflected){
 vec3 a=normalize(reflected+vec3(uGlassRoughness,0.,0.)),b=normalize(reflected-vec3(uGlassRoughness,0.,0.));
 return studio(reflected)*.5+studio(a)*.25+studio(b)*.25;
}
vec3 roughGold(vec3 col,vec3 normal){
 float frost=clamp(uGlassRoughness/.12,0.,1.);
 vec3 diffuse=uGlassColor*(.35+.55*max(0.,dot(normal,normalize(vec3(-.45,.7,1.)))))+uHighlightColor*.20;
 col=mix(col,diffuse,.10*frost);
 return col+uGlassColor*studio(normalize(normal+vec3(-.3,.4,0.)))*frost*.045;
}
vec3 finishGold(vec3 col,vec3 reflected){
 // Highlights come only from the reflected studio environment.
 vec3 radiance=max(vec3(0.),col*.9*uExposure-vec3(.025));
 float luminance=max(.00001,dot(radiance,vec3(.2126,.7152,.0722)));
 vec3 chromatic=radiance*(film(vec3(luminance)).x/luminance);
 vec3 mapped=film(radiance); // One filmic curve; no second chroma boost that clipped gold to lemon yellow.
 return pow(clamp(mapped,0.,1.),vec3(1./2.2));
}
`,liquidVertex=`
out vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,liquidFragment=`
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform vec2 uView;
uniform vec3 uCenter;
uniform mat3 uRigidInv;
uniform float uCoreRadius;
uniform vec3 uArmBends[4];
uniform vec4 uNodes[4];uniform float uArmScales[4];
uniform vec4 uRoots[5];
uniform vec4 uTips[5];
uniform vec4 uTwigRoots[10];
uniform vec4 uTwigTips[10];
uniform vec4 uDrops[8];
uniform vec3 uDropShapes[8];
uniform float uTime;
uniform float uFocus;
uniform float uScale;
uniform float uOnlyDrops;
uniform float uDropIndex;
uniform float uDrawDrops;
uniform vec3 uHoverColor,uVesselTint[5];uniform float uHoverIntensity,uHoverWeights[5],uVesselTintStrength;
uniform vec3 uShadeColor;
uniform vec3 uHighlightColor;
uniform float uGlassRoughness;

float join(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float tube(vec3 p,vec3 a,vec3 b,float ra,float rb){
 vec3 ba=b-a;float t=clamp(dot(p-a,ba)/max(dot(ba,ba),.0001),0.,1.);
 return length(p-a-ba*t)-mix(ra,rb,t);
}
float armParameter(vec3 p,int i){vec3 b=uNodes[i].xyz,v=uArmBends[i];float t=clamp(dot(p,b)/dot(b,b),0.,1.);for(int j=0;j<3;j++){vec3 q=b*t+v*sin(3.14159265*t),d=b+v*(3.14159265*cos(3.14159265*t));t=clamp(t-dot(q-p,d)/max(.001,dot(d,d)),0.,1.);}return t;}
vec3 armPoint(int i,float t){return uNodes[i].xyz*t+uArmBends[i]*sin(3.14159265*t);}
float armTube(vec3 p,int i){float t=armParameter(p,i);return length(p-armPoint(i,t))-mix(.12,.075,t)*uArmScales[i];}
vec3 local(vec3 p){return uRigidInv*(p-uCenter)/uScale;}

// Glass stays rigid; branch anchors respond slightly to the pointer on the CPU.
float field(vec3 world){
 vec3 p=local(world);float d=length(p)-uCoreRadius;
 for(int i=0;i<4;i++){
  vec4 b=uNodes[i];
  float stem=armTube(p,i);
  d=join(d,stem,.24);
  d=join(d,length(p-b.xyz)-b.w,.18);
 }
 for(int i=0;i<5;i++){
  vec4 a=uRoots[i],b=uTips[i];
  float bound=length(p-(a.xyz+b.xyz)*.5)-length(b.xyz-a.xyz)*.5-b.w;
  if(bound<d+.16){
   float stem=tube(p,a.xyz,b.xyz,a.w,.036);
   d=join(d,join(stem,length(p-b.xyz)-b.w,.09),.14);
  }
 }
 for(int i=0;i<10;i++){
  vec4 a=uTwigRoots[i],b=uTwigTips[i];
  float bound=length(p-(a.xyz+b.xyz)*.5)-length(b.xyz-a.xyz)*.5-b.w;
  if(bound<d+.065)d=join(d,join(tube(p,a.xyz,b.xyz,a.w,.015),length(p-b.xyz)-b.w,.045),.055);
 }
 if(uDrawDrops>.5)for(int i=0;i<8;i++)d=min(d,(length((p-uDrops[i].xyz)/uDropShapes[i])-uDrops[i].w)*min(uDropShapes[i].x,uDropShapes[i].y));
 return d*uScale;
}
vec3 normalAt(vec3 p){
 vec2 e=vec2(.001,-.001);
 return normalize(e.xyy*field(p+e.xyy)+e.yyx*field(p+e.yyx)+e.yxy*field(p+e.yxy)+e.xxx*field(p+e.xxx));
}
float spot(vec3 r,vec3 dir,float power){return pow(max(dot(r,normalize(dir)),0.),power);}
uniform vec3 uGlassReferenceColor,uReflectionColor,uReflectionReferenceColor;
uniform vec2 uBackdropUvScale,uBackdropUvOffset;
uniform sampler2D uStudioMap,uBackdropImage;uniform float uStudioStrength,uStudioSoftness,uReflectionCeiling,uOilTransparency;
uniform float uRoundGloss,uRoundGlossSize,uWallTint;
uniform vec3 uEdgeColor;uniform float uEdgeCenter,uEdgeSoftness;
uniform vec4 uGlassSpots[3];uniform vec3 uSpotPowers,uSpotSoftness;
uniform float uAmbient,uKey,uRim,uExposure;uniform vec3 uAmbientColor,uKeyColor,uRimColor;uniform mat3 uLightInv;
vec3 sampleBackdrop(vec2 uv){return texture(uBackdropImage,clamp(uv*uBackdropUvScale+uBackdropUvOffset,vec2(0.),vec2(1.))).rgb;}
vec3 studio(vec3 r){
 r=uLightInv*r;
 vec2 uv=vec2(atan(r.x,r.z)/6.2831853+.5,asin(clamp(r.y,-1.,1.))/3.14159265+.5);
 vec3 lighting=textureLod(uStudioMap,uv,uStudioSoftness+uGlassRoughness*12.).rgb;
 float peak=max(lighting.r,max(lighting.g,lighting.b));
 float low=min(lighting.r,min(lighting.g,lighting.b));
 float colored=smoothstep(.06,.30,(peak-low)/max(peak,.00001));
 vec3 colorRatio=clamp(uReflectionColor/max(uReflectionReferenceColor,vec3(.002)),vec3(.002),vec3(8.));
 // Recolor the hue captured in the reference map, preserving neutral white lights.
 lighting*=pow(colorRatio,vec3(colored));
 vec3 tint=mix(uKeyColor,uRimColor,smoothstep(-.25,.75,r.x));
 return lighting*tint*uStudioStrength*(.45+.45*uKey+.10*uRim)+lighting*uAmbientColor*uAmbient*.08;
}
vec3 film(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}

// One reconstructed 3D density field for the entire fluid, including spray.
uniform highp sampler3D uWaves;
uniform sampler2D uAirBubbles;
uniform float uAirCount,uAirSize;
uniform sampler2D uLogos;
uniform sampler2D uBackground;

uniform float uAmplitude;
uniform vec3 uAbsorption;
uniform vec3 uOilColor;
uniform float uDensity;
uniform vec3 uGlassColor;
${oilOptics}
float fluidDensity(vec3 point,float sectionId){
 vec3 grid=clamp((point+1.)*.5*31.,vec3(0.),vec3(31.));
 vec3 uv=vec3((grid.x+.5)/32.,(grid.y+.5)/32.,(sectionId*32.+grid.z+.5)/160.);
 return texture(uWaves,uv).r;
}
vec3 toWorld(vec3 v){return vec3(dot(uRigidInv[0],v),dot(uRigidInv[1],v),dot(uRigidInv[2],v));}
float surfaceField(vec3 point,float id,float radius){
 // Fluid occupies the INNER cavity, with a small separation from the glass.
 float cavityRadius=radius*.912;
 float fluidSurface=(.25-fluidDensity(point/cavityRadius,id))*cavityRadius*.24;
 return max(fluidSurface,length(point)-cavityRadius);
}
float cavityField(vec3 point,float id,float radius){return id<5.?surfaceField(point,id,radius):point.y+radius*.28;}
// Analytic glass intersections: no iterative surface search or epsilon speckles.
void sphereHit(vec3 ro,vec3 rd,vec4 ball,float id,inout float best,inout vec4 selected,inout float selectedId,inout vec3 hitNormal,inout float coverage){
 vec3 oc=ro-ball.xyz;float b=dot(oc,rd),disc=b*b-dot(oc,oc)+ball.w*ball.w;
 float aa=max(.000001,fwidth(disc));
 if(disc>=0.){
  float t=-b-sqrt(disc);
  if(t>0.&&t<best){best=t;selected=ball;selectedId=id;hitNormal=normalize(oc+rd*t);coverage=smoothstep(0.,aa,disc);}
 }
}
void stemHit(vec3 ro,vec3 rd,vec3 a,vec3 b,float ra,float rb,inout float best,inout vec4 selected,inout float selectedId,inout vec3 hitNormal,inout float coverage){
 vec3 axis=b-a;float len=length(axis);axis/=len;vec3 oc=ro-a;
 float z=dot(oc,axis),dz=dot(rd,axis),slope=(rb-ra)/len;
 vec3 op=oc-axis*z,dp=rd-axis*dz;float r=ra+slope*z;
 float qa=dot(dp,dp)-slope*slope*dz*dz,qb=dot(op,dp)-r*slope*dz,qc=dot(op,op)-r*r;
 float disc=qb*qb-qa*qc,aa=max(.000001,fwidth(disc));
 if(disc>=0.&&abs(qa)>.00001){
  float t=(-qb-sqrt(disc))/qa,y=z+dz*t;
  if(t>0.&&t<best&&y>0.&&y<len){
   best=t;selected=vec4(a+axis*y,ra+slope*y);selectedId=20.;
   hitNormal=normalize(op+dp*t-axis*(ra+slope*y)*slope);coverage=smoothstep(0.,aa,disc);
  }
 }
}

void junctionBounds(vec3 ro,vec3 rd,vec3 point,float radius,inout float begin,inout float end){
 vec3 offset=ro-point;float along=-dot(offset,rd),disc=along*along-dot(offset,offset)+radius*radius;
 if(disc>0.){float lo=along-sqrt(disc),hi=along+sqrt(disc);if(lo<begin){begin=lo;end=hi;}}
}

void fluidDropHit(vec3 ro,vec3 rd,vec4 ball,vec3 shape,float id,inout float best,inout vec4 selected,inout float selectedId,inout vec3 hitNormal,inout float coverage){
 vec3 oc=(ro-ball.xyz)/shape,ray=rd/shape;
 float a=dot(ray,ray),b=dot(oc,ray),disc=b*b-a*(dot(oc,oc)-ball.w*ball.w);
 if(disc>=0.){
  float t=(-b-sqrt(disc))/a;
  if(t>0.&&t<best){best=t;selected=ball;selectedId=id;hitNormal=normalize((oc+ray*t)/shape);coverage=smoothstep(0.,max(.000001,fwidth(disc)),disc);}
 }
}

void main(){
 vec2 xy=(vUv-.5)*uView;
 vec3 ro=vec3(xy.x,xy.y+.63,3.5),eyeRay=normalize(vec3(0.,-.18,-1.));
 vec3 origin=local(ro),direction=uRigidInv*eyeRay;
 float distance=100.,id=0.,coverage=1.;vec4 section=vec4(0.,0.,0.,uCoreRadius);vec3 localNormal=vec3(0.,0.,1.);
 if(uDrawDrops>.5)for(int i=0;i<8;i++)fluidDropHit(origin,direction,uDrops[i],uDropShapes[i],float(i+12),distance,section,id,localNormal,coverage);
 if(uOnlyDrops<.5){
 // Reject rays outside the rigid vessel envelope before testing junctions.
 vec3 envelope=vec3(5.5,5.5,2.2),reciprocal=1./(direction+vec3(.000001));
 vec3 a=(-envelope-origin)*reciprocal,b=(envelope-origin)*reciprocal;
 vec3 nearBox=min(a,b),farBox=max(a,b);
 if(min(farBox.x,min(farBox.y,farBox.z))<max(0.,max(nearBox.x,max(nearBox.y,nearBox.z))))discard;
 sphereHit(origin,direction,section,0.,distance,section,id,localNormal,coverage);
 for(int i=0;i<4;i++)sphereHit(origin,direction,uNodes[i],float(i+1),distance,section,id,localNormal,coverage);
 for(int i=0;i<5;i++)sphereHit(origin,direction,uTips[i],float(i+5),distance,section,id,localNormal,coverage);
 for(int i=0;i<10;i++){
  sphereHit(origin,direction,uTwigTips[i],10.,distance,section,id,localNormal,coverage);
  stemHit(origin,direction,uTwigRoots[i].xyz,uTwigTips[i].xyz,uTwigRoots[i].w,.015,distance,section,id,localNormal,coverage);
 }
 for(int i=0;i<4;i++){
 if(length(uArmBends[i])<.001)stemHit(origin,direction,vec3(0.),uNodes[i].xyz,.12*uArmScales[i],.075*uArmScales[i],distance,section,id,localNormal,coverage);
 else{
  vec3 padding=abs(uArmBends[i])+vec3(.14),lo=min(vec3(0.),uNodes[i].xyz)-padding,hi=max(vec3(0.),uNodes[i].xyz)+padding;
  vec3 inv=1./(direction+vec3(.000001)),a=(lo-origin)*inv,b=(hi-origin)*inv,mn=min(a,b),mx=max(a,b);
  float t=max(0.,max(mn.x,max(mn.y,mn.z))),end=min(distance,min(mx.x,min(mx.y,mx.z)));
  if(t<end)for(int j=0;j<${MOZER_PROFILE.armSteps};j++){
   vec3 q=origin+direction*t;float sd=armTube(q,i);
   if(sd<.00035){float at=armParameter(q,i),r=mix(.12,.075,at)*uArmScales[i];distance=t;section=vec4(armPoint(i,at),r);id=20.;float e=.0008;localNormal=normalize(vec3(armTube(q+vec3(e,0.,0.),i)-armTube(q-vec3(e,0.,0.),i),armTube(q+vec3(0.,e,0.),i)-armTube(q-vec3(0.,e,0.),i),armTube(q+vec3(0.,0.,e),i)-armTube(q-vec3(0.,0.,e),i)));coverage=1.;break;}
   t+=max(.00025,sd*.8);if(t>end)break;
  }
 }
}
 for(int i=0;i<5;i++)stemHit(origin,direction,uRoots[i].xyz,uTips[i].xyz,uRoots[i].w,.036,distance,section,id,localNormal,coverage);
 // Refine only the small neck regions with a smooth implicit union. The rest
 // of the scene retains fast exact sphere/cone intersections.
 float neckBegin=100.,neckEnd=0.;
 for(int i=0;i<4;i++){
  vec3 axis=normalize(uNodes[i].xyz);
  junctionBounds(origin,direction,axis*(uCoreRadius-.06),.35,neckBegin,neckEnd);
  junctionBounds(origin,direction,uNodes[i].xyz-axis*(uNodes[i].w*.90),.30,neckBegin,neckEnd);
 }
 for(int i=0;i<5;i++){
  junctionBounds(origin,direction,normalize(uRoots[i].xyz)*(uCoreRadius-.02),.24,neckBegin,neckEnd);
  junctionBounds(origin,direction,uTips[i].xyz-normalize(uTips[i].xyz-uRoots[i].xyz)*uTips[i].w,.18,neckBegin,neckEnd);

 }
 for(int i=0;i<10;i++)junctionBounds(origin,direction,uTwigRoots[i].xyz,.095,neckBegin,neckEnd);
 if(neckBegin<distance&&neckEnd>0.){
  float at=max(0.,neckBegin);bool found=false;
  for(int j=0;j<${MOZER_PROFILE.junctionSteps};j++){
   vec3 world=ro+eyeRay*(at*uScale);float sd=field(world)/uScale;
   if(sd<.00035){found=true;break;}
   at+=max(.00025,sd*.85);if(at>min(neckEnd,distance))break;
  }
  if(found&&at<distance){
   distance=at;vec3 point=origin+direction*at;
   localNormal=uRigidInv*normalAt(ro+eyeRay*(at*uScale));coverage=1.;
   float nearest=length(point)-uCoreRadius;section=vec4(0.,0.,0.,uCoreRadius);id=0.;
   for(int i=0;i<4;i++){float d=length(point-uNodes[i].xyz)-uNodes[i].w;if(d<nearest){nearest=d;section=uNodes[i];id=float(i+1);}}
   for(int i=0;i<5;i++){float d=length(point-uTips[i].xyz)-uTips[i].w;if(d<nearest){nearest=d;section=uTips[i];id=float(i+5);}}
   for(int i=0;i<9;i++){
    vec3 a,b;float ra,rb;
    if(i<4){a=vec3(0.);b=uNodes[i].xyz;ra=.12*uArmScales[i];rb=.075*uArmScales[i];}else{a=uRoots[i-4].xyz;b=uTips[i-4].xyz;ra=uRoots[i-4].w;rb=.036;}
    vec3 axis=b-a;float t=clamp(dot(point-a,axis)/dot(axis,axis),0.,1.),r=mix(ra,rb,t),d=i<4?armTube(point,i):length(point-a-axis*t)-r;
    if(d<nearest){nearest=d;section=vec4(i<4?armPoint(i,armParameter(point,i)):a+axis*t,r);id=20.;}
   }
  }
 }
 }
 if(distance>90.)discard;
 if(uOnlyDrops>.5 && abs(id-(uDropIndex+12.))>.1)discard;
 vec3 lp=origin+direction*distance,p=ro+eyeRay*(distance*uScale),n=toWorld(localNormal),view=-eyeRay;
 float facing=max(dot(n,view),0.),glassF=.042+.958*pow(1.-facing,5.);
 vec3 micro=vec3(sin(lp.y*37.+lp.z*29.),sin(lp.z*41.+lp.x*23.),sin(lp.x*43.+lp.y*31.));
 vec3 opticalNormal=normalize(n+toWorld(micro)*uGlassRoughness*.15);
 vec3 glassReflection=reflect(-view,opticalNormal),ray=refract(-view,opticalNormal,1./1.50),lr=uRigidInv*ray;
 vec3 oc=lp-section.xyz;
 float travel=max(.001,-2.*dot(oc,lr));
 vec3 exitPoint=p+ray*travel*uScale;
 float radius=section.w*.925,along=-dot(oc,lr),disc=along*along-dot(oc,oc)+radius*radius;
 float enter=disc>0.?max(0.,along-sqrt(max(disc,0.))):0.;
 float leave=disc>0.?min(travel,along+sqrt(max(disc,0.))):0.;
 float innerLength=max(0.,leave-enter),waterLength=innerLength;
 vec3 waveNormal=vec3(0.,1.,0.);float surfaceHit=-1.;
 float conduit=id>19.?1.:0.,tubeRadius=section.w;
 float shellTravel=max(.005,travel-innerLength),totalInternal=0.;
 if(id<12.&&innerLength>.001&&conduit<.5&&totalInternal<.5){
  // Second dielectric boundary: glass -> air or glass -> liquid.
  // Without this boundary a hollow vessel would render like one solid sphere.
  vec3 innerPoint=oc+lr*enter,innerNormal=normalize(innerPoint);
  float submerged=1.-step(0.,cavityField(innerPoint,id,section.w));
  vec3 cavityRay=refract(lr,innerNormal,mix(1.50,1.50/1.47,submerged));
  if(length(cavityRay)<.01){totalInternal=1.;}
  else{
   lr=normalize(cavityRay);oc=innerPoint+lr*.001;
   enter=0.;leave=max(0.,-2.*dot(oc,lr));innerLength=leave;
  }
 }
 if(id<5.&&innerLength>.001&&conduit<.5&&totalInternal<.5){
  // Intersect the refracted eye ray with the simulated, non-planar free surface.
  // The submerged part is a real bounded 3D volume, not a color overlay.
  waterLength=0.;
  float previousT=enter,previousF=surfaceField(oc+lr*enter,id,section.w);
  for(int s=0;s<${MOZER_PROFILE.fluidSamples};s++){
   float nextT=enter+innerLength*(float(s)+1.)/${MOZER_PROFILE.fluidSamples}.;
   float nextF=surfaceField(oc+lr*nextT,id,section.w);
   if(previousF*nextF<0.){
    float lo=previousT,hi=nextT,loF=previousF;
    for(int b=0;b<5;b++){
     float mid=(lo+hi)*.5,mf=surfaceField(oc+lr*mid,id,section.w);
     if(mf*loF>0.){lo=mid;loF=mf;}else hi=mid;
    }
    float hit=(lo+hi)*.5;
    if(surfaceHit<0.)surfaceHit=hit;
    waterLength+=previousF<0.?hit-previousT:nextT-hit;
   }else if(nextF<0.)waterLength+=nextT-previousT;
   previousT=nextT;previousF=nextF;
  }
  if(surfaceHit>=0.){
   vec3 hitPoint=oc+lr*surfaceHit;
   float e=.085*section.w;
   waveNormal=normalize(vec3(
    surfaceField(hitPoint+vec3(e,0.,0.),id,section.w)-surfaceField(hitPoint-vec3(e,0.,0.),id,section.w),
    surfaceField(hitPoint+vec3(0.,e,0.),id,section.w)-surfaceField(hitPoint-vec3(0.,e,0.),id,section.w),
    surfaceField(hitPoint+vec3(0.,0.,e),id,section.w)-surfaceField(hitPoint-vec3(0.,0.,e),id,section.w))+vec3(.000001));
  }
 }
 if(id>=5.&&id<12.&&conduit<.5){
  float level=-section.w*.28;
  float crossing=(level-oc.y)/(abs(lr.y)>.00001?lr.y:.00001);
  if(abs(lr.y)<.00001)waterLength=oc.y<level?innerLength:0.;
  else if(lr.y<0.)waterLength=max(0.,leave-max(enter,crossing));
  else waterLength=max(0.,min(leave,crossing)-enter);
 }
 if(conduit>.5)waterLength=max(0.,travel-tubeRadius*.15);

 vec3 behindNormal=toWorld(normalize(lp-section.xyz+(uRigidInv*ray)*travel));
 vec3 backgroundRay=refract(ray,-behindNormal,1.50);
 if(id<12.&&innerLength>.001&&conduit<.5&&totalInternal<.5){
  vec3 innerExit=oc+lr*leave,innerExitN=normalize(innerExit);
  float submerged=1.-step(0.,cavityField(innerExit,id,section.w));
  vec3 throughGlass=refract(lr,-innerExitN,mix(1.,1.47,submerged)/1.50);
  float b=dot(innerExit,throughGlass);
  float endDistance=-b+sqrt(max(0.,b*b-dot(innerExit,innerExit)+section.w*section.w));
  vec3 outerExit=innerExit+throughGlass*endDistance;
  vec3 outerExitN=normalize(outerExit);
  exitPoint=toWorld(section.xyz+outerExit)*uScale+uCenter;
  vec3 outsideRay=refract(throughGlass,-outerExitN,1.50);
  if(length(outsideRay)>.01)backgroundRay=toWorld(outsideRay);
  else backgroundRay=toWorld(reflect(throughGlass,-outerExitN));
 }
 if(length(backgroundRay)<.1)backgroundRay=reflect(ray,-behindNormal);
 // Clear glass and a pale golden liquid: light is absorbed along the actual water path.
 // Follow the exiting refracted ray to the rear scene plane. Sampling
 // the glass exit itself omits the remaining air path and loses the stream.
 float rearDistance=max(0.,(-1.65-exitPoint.z)/min(-.05,backgroundRay.z));
 vec3 rearPoint=exitPoint+backgroundRay*rearDistance;
 vec2 backdropUv=vec2(rearPoint.x,rearPoint.y-.18*rearPoint.z)/uView+.5;
 vec4 backdrop=texture(uBackground,backdropUv);
 vec2 blur=vec2(uGlassRoughness*.018);
 vec4 softBackdrop=(texture(uBackground,backdropUv+vec2(blur.x,0.))+texture(uBackground,backdropUv-vec2(blur.x,0.))+texture(uBackground,backdropUv+vec2(0.,blur.y))+texture(uBackground,backdropUv-vec2(0.,blur.y)))*.25;
 backdrop=mix(backdrop,softBackdrop,clamp(uGlassRoughness/.12,0.,1.));
 vec3 sceneBackdrop=sampleBackdrop(backdropUv);
 vec3 rearDisplay=mix(sceneBackdrop,backdrop.rgb/max(backdrop.a,.001),backdrop.a);
 vec3 background=displayRadiance(rearDisplay);
 float path=(waterLength/max(section.w,.05))*mix(1.,1.3,conduit)*uDensity*.65*(id>=12.&&id<20.?1.6:1.);
 vec3 transmitted=oilThroughBackground((waterLength/max(section.w,.05))*mix(1.,1.3,conduit)*(id>=12.&&id<20.?1.6:1.),vec3(1.),background);
 // Clear oil is colored by wavelength-dependent absorption, not diffuse body paint.
 // Optical thickness of the actual shell increases strongly near grazing rays.
 float shellPath=shellTravel;
 vec3 wallTransmission=goldShellTransmission(shellPath,facing);
 if(id<4.5)wallTransmission*=mix(vec3(1.),uVesselTint[int(id+.1)],uVesselTintStrength);
 transmitted*=wallTransmission;
 float centerReflection=1.;
 float coatF=.08+.18*uVesselTintStrength;
 float wallReflection=coatF+(1.-coatF)*pow(1.-facing,4.);
 vec3 broad=normalize(glassReflection+vec3(uGlassRoughness,0.,0.));
 vec3 broad2=normalize(glassReflection-vec3(uGlassRoughness,0.,0.));
 vec3 bronzeReflection=goldReflection(glassReflection);
 vec3 col=transmitted*(1.-wallReflection)+bronzeReflection*wallReflection;
 // Back-wall refraction gives the edge its thickness, without painted circular highlights.
 float backF=.042+.958*pow(1.-abs(dot(behindNormal,ray)),5.);
 // Fresnel reflection from the real inner/back wall, attenuated by the oil path.
 col+=studio(reflect(ray,-behindNormal))*uGlassColor*backF*.24*exp(-uAbsorption*path);
 if(totalInternal>.5){
  vec3 cavityReflection=reflect(uRigidInv*ray,normalize(oc));
  col=studio(toWorld(cavityReflection))*exp(-uAbsorption*shellPath*.35);
  col=col*(1.-glassF)+studio(glassReflection)*glassF;
 }
 if(surfaceHit>=0.&&totalInternal<.5){
  vec3 wn=toWorld(waveNormal),fluidRay=toWorld(lr);
  if(dot(wn,-fluidRay)<0.)wn=-wn;
  float incidence=abs(dot(wn,-fluidRay));
  float waterF=.036+.964*pow(1.-incidence,5.);
  float oilToAir=surfaceField(oc,id,section.w)<0.?1.47:1./1.47;
  vec3 reflected=reflect(fluidRay,wn),refracted=refract(fluidRay,wn,oilToAir);
  if(length(refracted)<.01)waterF=1.;
  // The reflected light crosses the oil bank twice before reaching the eye.
  float reflectionPath=surfaceField(oc,id,section.w)<0.?surfaceHit*2.:0.;
  vec3 waterReflection=studio(reflected)*exp(-uAbsorption*reflectionPath);
  // Refract the rear scene through the actual free surface before applying front glass.
  vec2 liquidUv=clamp(backdropUv+(refracted.xy-fluidRay.xy)*waterLength*.32/uView,vec2(0.),vec2(1.));
  vec4 liquidRear=texture(uBackground,liquidUv);
  vec3 liquidBackdrop=sampleBackdrop(liquidUv);
  vec3 liquidBackground=displayRadiance(mix(liquidBackdrop,liquidRear.rgb/max(liquidRear.a,.001),liquidRear.a));
  vec3 surfaceOil=oilInterfaceRadiance(liquidBackground,waterLength/max(section.w,.05),reflected,waterF,vec3(1.));
  // Interior first, then both glass interfaces. Never replace an already shaded shell.
  col=surfaceOil*wallTransmission*(1.-wallReflection)+bronzeReflection*wallReflection;
  col+=studio(reflect(ray,-behindNormal))*uGlassColor*backF*.24*exp(-uAbsorption*path);
  // Concentration of refracted rays follows the computed surface slope.
  float slope=length(waveNormal.xz);
  float caustic=pow(max(0.,dot(reflect(fluidRay,wn),normalize(vec3(-.55,.8,1.)))),55.);
  
 }
 // Roughness scatters the transmitted view as well as widening reflections.
 // Even on a uniform white backdrop the tinted diffuse shell stays visible.
 // Surface roughness only broadens reflections; no diffuse fog is added.
 // A thin reflective gold shoulder gives the rim real studio contrast, not a flat color band.
 float coating=0.;
 col=mix(col,goldReflection(glassReflection),coating);

 if(id<4.5){
  // Surface gradient: zero coverage in the center, smoothly rising toward the rim.
  float radial=sqrt(max(0.,1.-facing*facing));
  float edge=smoothstep(uEdgeCenter,1.,radial);
  edge=pow(edge,mix(3.8,.45,clamp(uEdgeSoftness,0.,1.)));
  float coverage=clamp(edge*uWallTint,0.,.92);
  // Map the selected gradient color to radiance directly: never multiply it by a gray backdrop.
  vec3 tintRadiance=displayRadiance(pow(clamp(uEdgeColor,vec3(.001),vec3(.99)),vec3(1./2.2)));
  vec3 tinted=tintRadiance*(.86+.14*max(0.,n.y));
  col=mix(col,tinted,coverage*.72);
  // Three soft elliptical studio highlights, positioned on the visible spherical surface.
  vec2 surface=vec2(dot(n,vec3(1.,0.,0.)),dot(n,normalize(vec3(0.,1.,-.18))));
  float highlights=0.;
  for(int i=0;i<3;i++){
   vec4 spotShape=uGlassSpots[i];
   vec2 q=(surface-spotShape.xy)/max(vec2(.025),spotShape.zw*uRoundGlossSize);
   float d=dot(q,q);
   float feather=mix(2.8,.55,clamp(uSpotSoftness[i],0.,1.));
   highlights+=exp(-pow(d,feather))*uSpotPowers[i];
  }
  // Removed view-space elliptical overlays: reflected environment supplies the highlights.

 }

 // The reference environment already carries its gold material color.
 // Apply the selected glass color as a relative optical filter, preserving
 // the approved default while making color edits visible across the shell.
 if(id<12.||id>19.){
  vec3 glassFilter=clamp(uGlassColor/max(uGlassReferenceColor,vec3(.002)),vec3(.002),vec3(4.));
  float wallWeight=.32+.88*pow(1.-facing,1.4);
  col*=pow(glassFilter,vec3(wallWeight));
 }
 // Resolve submerged air interfaces after the oil surface lighting, before the ink.
 if(id<4.5&&waterLength>.015&&conduit<.5&&totalInternal<.5){
  for(int bi=0;bi<32;bi++){
   if(float(bi)>=uAirCount)break;
   vec4 bubble=texture(uAirBubbles,vec2((float(bi)+.5)/32.,(id+.5)/5.));
   if(bubble.w<=0.)continue;
   vec3 bc=bubble.xyz*section.w*.912;float br=bubble.w*section.w*.912*uAirSize;
   vec3 bo=oc-bc;float bt=-dot(bo,lr),disc=bt*bt-dot(bo,bo)+br*br;
   if(disc>0.&&bt>enter&&bt<leave){
    float hit=bt-sqrt(disc);vec3 bn=normalize(bo+lr*hit);
    float rim=pow(1.-abs(dot(bn,lr)),2.2);
    float aa=max(.000001,fwidth(disc));float cover=smoothstep(0.,aa*1.5,disc);
    vec3 bubbleReflection=studio(toWorld(reflect(lr,bn)));
    float glint=pow(max(0.,dot(bn,normalize(vec3(-.45,.75,.5)))),16.);
    vec3 airColor=col*(1.14-.72*rim)+bubbleReflection*rim*.38+uHighlightColor*glint*1.15;
    airColor*=exp(-uAbsorption*max(0.,hit-enter)*.16);
    col=mix(col,airColor,cover*.90);
   }
  }
 }

 if(id<4.5){
  float lightAmount=uHoverWeights[int(id+.1)]*uHoverIntensity;
  col+=uHoverColor*lightAmount*(.12+.85*pow(1.-facing,2.)+.4*spot(glassReflection,vec3(-.25,.55,1.),22.));
 }
 // A curved ink print in vessel-local spherical coordinates. It follows
 // rotations, growing radii, self-occlusion and the glass lighting.
 if(id<4.5){
  vec3 decalNormal=normalize(lp-section.xyz);
  vec3 worldDecalNormal=toWorld(decalNormal);
  vec3 cameraDecalNormal=vec3(worldDecalNormal.x,dot(worldDecalNormal,normalize(vec3(0.,1.,-.18))),dot(worldDecalNormal,normalize(vec3(0.,.18,1.))));
  // Reorient the curved print towards the viewer as this flask is selected.
  decalNormal=normalize(mix(decalNormal,cameraDecalNormal,uHoverWeights[int(id+.1)]));
  vec2 decalUv=vec2(atan(decalNormal.x,decalNormal.z),asin(clamp(decalNormal.y,-1.,1.)))/2.2+.5;
  if(decalNormal.z>0.&&all(greaterThan(decalUv,vec2(0.)))&&all(lessThan(decalUv,vec2(1.)))){
   vec4 ink=texture(uLogos,vec2(decalUv.x,(4.-id+decalUv.y)/5.));
   vec3 inkColor=pow(ink.rgb,vec3(2.2));
   if(id<.5)inkColor=vec3(.001);
   vec3 printLight=inkColor*(.65+.35*facing)+bronzeReflection*wallReflection*.015;
   col=mix(col,printLight,ink.a);
  }
 }
 col=finishGold(col,glassReflection);
 outColor=vec4(col,coverage);
}
`;function createDropFragment(t){let e=t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\/\/[^\n]*/g,"");function r(o){let n;for(;(n=e.indexOf(o))>=0;){const l=e.indexOf("{",n),d=e.indexOf(";",n);if(d>=0&&(l<0||d<l)){e=e.slice(0,n)+e.slice(d+1);continue}let u=1,m=l+1;for(;u&&m<e.length;)e[m]==="{"?u++:e[m]==="}"&&u--,m++;if(u)throw Error("Unbalanced GLSL "+o);e=e.slice(0,n)+e.slice(m)}}for(const o of["if(uOnlyDrops<.5)","if(id<12.&&innerLength","if(id<5.&&innerLength","if(id>=5.&&id<12.&&conduit<.5)","if(totalInternal>.5)","if(surfaceHit>=0.&&totalInternal<.5)","if(id<4.5&&waterLength","if(id<4.5)","if(id<12.||id>19.)"])r(o);for(const o of["join","tube","armParameter","armPoint","armTube","field","normalAt","fluidDensity","surfaceField","cavityField","sphereHit","stemHit","junctionBounds"]){const n=e.match(new RegExp("(?:float|vec3|void) "+o+"\\("));n&&r(n[0])}return e}const dropFragment=createDropFragment(liquidFragment);function createBackgroundFlow(t){const e=new t.Scene;function r(){return new RenderFluid("stream")}let o=r(),n=0;const l=new t.Data3DTexture(o.field,128,32,16);l.format=t.RedFormat,l.type=t.FloatType,l.unpackAlignment=1,l.minFilter=l.magFilter=t.LinearFilter,l.generateMipmaps=!1,mozerUploadTexture(l);const d=new Float32Array(512),u=new t.DataTexture(d,128,1,t.RGBAFormat,t.FloatType);u.minFilter=u.magFilter=t.NearestFilter,u.needsUpdate=!0;function m(){for(let B=0;B<128;B++)d[B*4]=3,d[B*4+1]=-3;const W=o.clock?Math.min(1,o.accumulator/(1/60)):1;for(let B=0;B<o.p.length;B+=3){const se=o.old[B]+(o.p[B]-o.old[B])*W,F=o.old[B+1]+(o.p[B+1]-o.old[B+1])*W,ze=Math.max(0,Math.floor((se-.3+4.4)/8.8*128)),Oe=Math.min(127,Math.ceil((se+.3+4.4)/8.8*128));for(let re=ze;re<=Oe;re++)d[re*4]=Math.min(d[re*4],F-.3),d[re*4+1]=Math.max(d[re*4+1],F+.3)}u.needsUpdate=!0}m();const g=new Float32Array(1024*4);for(let W=0;W<1024;W++){const B=(W+.5)/1024*1.08-.04;g[W*4]=-.02+Math.pow(Math.max(0,(B-.48)/.52),1.65)*.3+.11*Math.sin(B*6.283185+.5)+.035*Math.sin(B*12.56637-1)}const w=new t.DataTexture(g,1024,1,t.RGBAFormat,t.FloatType);w.minFilter=w.magFilter=t.LinearFilter,mozerUploadTexture(w);const p={uCurve:{value:w},...makeSceneLightingUniforms(t),uReflectionCeiling:{value:2.8},uFlowOffset:{value:new t.Vector2},uFlowInv:{value:new t.Matrix3},uFlowScale:{value:new t.Vector3(1,1,1)},uBounds:{value:u},uView:{value:new t.Vector2},uField:{value:l},uOilColor:{value:new t.Color},uShadeColor:{value:new t.Color},uHighlightColor:{value:new t.Color},uAbsorption:{value:new t.Vector3},uDensity:{value:2.1},uGlassColor:{value:new t.Color},uGlassRoughness:{value:.03}},b=`precision highp float;precision highp sampler3D;in vec2 vUv;out vec4 outColor;
 uniform vec2 uView,uFlowOffset;uniform vec3 uFlowScale;uniform mat3 uFlowInv;uniform sampler3D uField;uniform sampler2D uBounds,uCurve;uniform vec3 uOilColor,uShadeColor,uHighlightColor,uAbsorption;uniform float uDensity,uGlassRoughness;uniform vec3 uGlassColor;
 ${liquidFragment.slice(liquidFragment.indexOf("float spot("),liquidFragment.indexOf("// One reconstructed"))}
 ${oilOptics}
 float density(vec3 p){vec3 uv=vec3((p.x+4.4)/8.8,(p.y+.6)/2.4,(p.z+.6)/1.2);if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return 0.;return texture(uField,uv).r;}

 const vec2 flowDesign=vec2(13.1612903226,6.8);
 vec3 gridPoint(vec3 localPoint){
  float t=localPoint.x/(flowDesign.x*1.22)+.5;
  float centerY=texture(uCurve,vec2((t+.04)/1.08,.5)).r*flowDesign.y;
  return vec3((t-.5)*8.3,(localPoint.y-centerY)/(flowDesign.y*.17),localPoint.z/(flowDesign.y*.17));
 }
 float spatialDensity(vec3 localPoint){
  vec3 p=gridPoint(localPoint);
  if(p.x< -4.4||p.x>4.4||p.y< -.6||p.y>1.8||abs(p.z)>.6)return 0.;
  vec2 extent=texture(uBounds,vec2((p.x+4.4)/8.8,.5)).rg;
  if(p.y<extent.x||p.y>extent.y)return 0.;
  return density(p);
 }
 void main(){
  vec2 screen=(vUv-.5)*uView-uFlowOffset;
  vec3 ro=(uFlowInv*vec3(screen,flowDesign.y*2.))/uFlowScale;
  vec3 rd=(uFlowInv*vec3(0.,0.,-1.))/uFlowScale;
  vec3 bounds=vec3(flowDesign.x*.65,flowDesign.y*.85,flowDesign.y*.102);
  vec3 inv=1./(rd+vec3(.000001));
  vec3 ta=(-bounds-ro)*inv,tb=(bounds-ro)*inv;
  vec3 nearT=min(ta,tb),farT=max(ta,tb);
  float begin=max(0.,max(nearT.x,max(nearT.y,nearT.z))),end=min(farT.x,min(farT.y,farT.z));
  if(end<=begin)discard;
  float first=-1.,path=0.,peak=0.,stride=(end-begin)/${MOZER_PROFILE.flowSamples}.;vec3 hit=ro,lastInside=ro;
  for(int i=0;i<${MOZER_PROFILE.flowSamples};i++){
   float at=begin+(float(i)+.5)*stride;vec3 p=ro+rd*at;float d=spatialDensity(p);
   peak=max(peak,d);path+=smoothstep(.22,.28,d)*stride;if(d>.22)lastInside=p;
   if(d>.22&&first<0.){
    float lo=max(begin,at-stride),hi=at;
    for(int j=0;j<5;j++){float mid=(lo+hi)*.5;if(spatialDensity(ro+rd*mid)>.22)hi=mid;else lo=mid;}
    first=(lo+hi)*.5;hit=ro+rd*first;
   }
  }
  float edgeWidth=max(.008,fwidth(peak)*.85),edgeCoverage=smoothstep(.25-edgeWidth,.25+edgeWidth,peak);
  if(first<0.||edgeCoverage<.005)discard;
  float e=.065;
  vec3 localNormal=-normalize(vec3(spatialDensity(hit+vec3(e,0.,0.))-spatialDensity(hit-vec3(e,0.,0.)),spatialDensity(hit+vec3(0.,e,0.))-spatialDensity(hit-vec3(0.,e,0.)),spatialDensity(hit+vec3(0.,0.,e))-spatialDensity(hit-vec3(0.,0.,e)))+vec3(0.,0.,.000001));
  vec3 n=normalize(transpose(uFlowInv)*(localNormal/uFlowScale));
  vec3 view=vec3(0.,0.,1.);if(dot(n,view)<0.)n=-n;float f=.036+.964*pow(1.-abs(dot(n,view)),5.);
  vec3 ray=refract(-view,n,1./1.47),reflection=reflect(-view,n);
  float facing=max(dot(n,view),0.);
  // Shared oil optics. A rear point on the original camera ray is NOT
  // an exit of the refracted ray; using it fabricated total internal reflection.
  // Use the same traced-thickness/front-interface approximation as the vessel fluid.
  vec3 background=oilTransmission(ray,0.,vec3(1.));
  vec3 col=oilInterfaceRadiance(background,path/max(.1,flowDesign.y*.17*uFlowScale.z)*1.35,reflection,f,vec3(1.));
  float slope=length(n.xy);
  
  // Polished oil has no diffuse/frosted material layer.
  outColor=vec4(finishGold(col,reflection),edgeCoverage);
 }`,z=new t.ShaderMaterial({uniforms:p,vertexShader:liquidVertex,fragmentShader:b,glslVersion:t.GLSL3,transparent:!0,depthWrite:!1}),P=new t.Mesh(new t.PlaneGeometry(1,1),z);P.frustumCulled=!1,e.add(P);const A=new Float32Array(288),k=new Float32Array(96);for(let W=0;W<96;W++)k[W]=W*.71;const L=new t.BufferGeometry;L.setAttribute("position",new t.BufferAttribute(A,3)),L.setAttribute("seed",new t.BufferAttribute(k,1));const C={uLightColor:{value:new t.Color},uTime:{value:0},uPixelScale:{value:1},uBrightness:{value:1},uLayer:{value:0},uBokeh:{value:.65},uGlow:{value:.6}},j=new t.ShaderMaterial({uniforms:C,transparent:!0,depthWrite:!1,vertexShader:`attribute float seed;uniform float uTime,uPixelScale,uBrightness,uLayer,uBokeh;varying float intensity;varying float blur;
 void main(){blur=uBokeh*(.35+.65*fract(seed*1.73));float front=step(.66,fract(seed/.71*.61803398875));intensity=(uLayer<.5?1.-front:front)*uBrightness*(.35+.65*pow(.5+.5*sin(uTime*.65+seed*3.),3.));gl_PointSize=(16.+22.*(.5+.5*sin(seed*7.)))*(1.+blur*1.6)*uPixelScale;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:"uniform vec3 uLightColor;uniform float uGlow;varying float intensity;varying float blur;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;float halo=exp(-d*4.)*.18;float core=exp(-d*28.)*.75;float rays=(exp(-abs(p.x)*45.-abs(p.y)*6.)+exp(-abs(p.y)*45.-abs(p.x)*6.))*.30;float soft=exp(-d*mix(24.,5.,blur))*.4;float glow=exp(-d*3.)*uGlow*.17;float alpha=mix(halo+core+rays,soft,blur)+glow;gl_FragColor=vec4(uLightColor,min(.8,intensity*alpha)*(1.-smoothstep(.72,1.,d)));}"}),f=j.clone();f.uniforms={...C,uLayer:{value:1}},f.depthTest=!1;const E=new t.Points(L,f);E.frustumCulled=!1,E.renderOrder=12;const D=new t.Points(L,j);D.frustumCulled=!1,e.add(D);let O=0,X=performance.now(),ae=-1;const q=new t.Matrix4;function Te(W,B,se,F){p.uView.value.set(B,se),p.uFlowOffset.value.set(B*F.waveX/100,se*F.waveY/100),q.makeRotationFromEuler(new t.Euler(F.waveTiltX*Math.PI/180,F.waveTiltY*Math.PI/180,F.waveAngle*Math.PI/180)),p.uFlowInv.value.setFromMatrix4(q).invert(),p.uFlowScale.value.set(F.waveWidth,F.waveHeight,F.waveDepth),updateSceneLighting(p,F),L.setDrawRange(0,F.particleCount),C.uLightColor.value.set(F.particleColor),P.scale.set(B,se,1),p.uOilColor.value.set(F.oil),p.uShadeColor.value.set(F.shade),p.uHighlightColor.value.set(F.highlight),p.uDensity.value=F.density,p.uGlassColor.value.set(F.glass),p.uGlassRoughness.value=F.roughness;const ze=p.uOilColor.value,Oe=Math.max(ze.r,ze.g,ze.b,.001);setOilAbsorption(p.uAbsorption.value,ze),o.flowSpeed=F.speed,o.force=F.waveForce,o.amplitude=F.waveAmplitude,o.splash=F.waveSplash,o.viscosity=F.waveViscosity,o.turbulence=F.waveTurbulence,o.swirl=F.waveSwirl,W>n&&o.step(Math.min(.05,(W-n)*F.waveSpeed)),ae!==o.version&&(l.image.data=o.reconstruct(),mozerUploadTexture(l),m(),ae=o.version),n=W;const re=performance.now();F.paused||(O+=Math.min(.1,(re-X)/1e3)*F.particleSpeed),X=re,C.uTime.value=O,C.uPixelScale.value=F.particleSize,C.uBrightness.value=F.particleBrightness,C.uBokeh.value=F.cinemaBokeh??.65,C.uGlow.value=F.cinemaGlow??.6;for(let le=0;le<96;le++){const we=k[le],Ue=(le*.61803398875%1-.5)*B,lt=((le*.41421356+.15)%1-.5)*se,ie=B+1,he=se+1,Ce=O*(.22+.12*Math.sin(we*2)),fe=O*(.1+.06*Math.cos(we*3));A[le*3]=((Ue+Ce+F.particleAmplitude*.25*Math.sin(O*.8+we)+ie*.5)%ie+ie)%ie-ie*.5,A[le*3+1]=((lt+fe+F.particleAmplitude*.2*Math.cos(O*.65+we*2)+he*.5)%he+he)%he-he*.5,A[le*3+2]=-4}L.attributes.position.needsUpdate=!0}return{scene:e,frontParticles:E,update:Te,reset(){o.dispose(),o=r(),n=0,l.image.data=o.reconstruct(),mozerUploadTexture(l)},ready:()=>o.p.length>0,particleCount:()=>o.count}}function createBackgroundFlowUnused(t){const e=new t.Scene;function r(){const f=new StreamFluid;f.flowSpeed=fluidDefaults.speed,f.force=fluidDefaults.force,f.amplitude=fluidDefaults.amplitude,f.viscosity=fluidDefaults.viscosity,f.splash=fluidDefaults.splash,f.turbulence=.1;for(let E=0;E<360;E++)f.step(1/60);return f.reconstruct(),f}let o=r(),n=0;const l=new t.Data3DTexture(o.field,128,32,16);l.format=t.RedFormat,l.type=t.FloatType,l.unpackAlignment=1,l.minFilter=l.magFilter=t.LinearFilter,l.generateMipmaps=!1,mozerUploadTexture(l);const d=new Float32Array(512),u=new t.DataTexture(d,128,1,t.RGBAFormat,t.FloatType);u.minFilter=u.magFilter=t.NearestFilter,u.needsUpdate=!0;function m(){for(let E=0;E<128;E++)d[E*4]=3,d[E*4+1]=-3;const f=o.clock?Math.min(1,o.accumulator/(1/60)):1;for(let E=0;E<o.p.length;E+=3){const D=o.old[E]+(o.p[E]-o.old[E])*f,O=o.old[E+1]+(o.p[E+1]-o.old[E+1])*f,X=Math.max(0,Math.floor((D-.3+4.4)/8.8*128)),ae=Math.min(127,Math.ceil((D+.3+4.4)/8.8*128));for(let q=X;q<=ae;q++)d[q*4]=Math.min(d[q*4],O-.3),d[q*4+1]=Math.max(d[q*4+1],O+.3)}u.needsUpdate=!0}m();const g={uBounds:{value:u},uView:{value:new t.Vector2},uField:{value:l},uOilColor:{value:new t.Color},uShadeColor:{value:new t.Color},uHighlightColor:{value:new t.Color},uAbsorption:{value:new t.Vector3},uDensity:{value:2.1},uGlassColor:{value:new t.Color},uGlassRoughness:{value:.03}},p=`precision highp float;precision highp sampler3D;in vec2 vUv;out vec4 outColor;
 uniform vec2 uView;uniform sampler3D uField;uniform sampler2D uBounds;uniform vec3 uOilColor,uShadeColor,uHighlightColor,uAbsorption;uniform float uDensity,uGlassRoughness;uniform vec3 uGlassColor;
 ${liquidFragment.slice(liquidFragment.indexOf("float spot("),liquidFragment.indexOf("// One reconstructed"))}
 ${oilOptics}
 float density(vec3 p){vec3 uv=vec3((p.x+4.4)/8.8,(p.y+.6)/2.4,(p.z+.6)/1.2);if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return 0.;return texture(uField,uv).r;}
 void main(){
  vec2 world=(vUv-.5)*uView;float t=world.x/(uView.x*1.22)+.5;
  float centerY=-uView.y*.02+pow(max(0.,(t-.48)/.52),1.65)*uView.y*.30+uView.y*.11*sin(t*6.283185+.5)+uView.y*.035*sin(t*12.56637-1.);
  vec3 p=vec3((t-.5)*8.3,(world.y-centerY)/(uView.y*.17),.60);
  if(p.x< -4.4||p.x>4.4||p.y< -.6||p.y>1.8)discard;
  vec2 extent=texture(uBounds,vec2((p.x+4.4)/8.8,.5)).rg;if(p.y<extent.x||p.y>extent.y)discard;
  float first=-1.,path=0.,peak=0.;vec3 hit=p;
  for(int i=0;i<32;i++){
   p.z=.60-(float(i)+.5)*1.20/32.;float d=density(p);
   peak=max(peak,d);path+=smoothstep(.22,.28,d)*1.20/32.;
   if(d>.22){if(first<0.){
    float lo=p.z,hi=p.z+1.2/32.;
    for(int j=0;j<5;j++){float mid=(lo+hi)*.5;if(density(vec3(p.xy,mid))>.22)lo=mid;else hi=mid;}
    hit=vec3(p.xy,(lo+hi)*.5);first=hit.z;
   }}
  }
  float edgeWidth=max(.008,fwidth(peak)*.85);
  float edgeCoverage=smoothstep(.25-edgeWidth,.25+edgeWidth,peak);
  if(first<0.||edgeCoverage<.005)discard;
  vec3 e=vec3(.055,.060,.060);
  vec3 n=-normalize(vec3(density(hit+vec3(e.x,0.,0.))-density(hit-vec3(e.x,0.,0.)),density(hit+vec3(0.,e.y,0.))-density(hit-vec3(0.,e.y,0.)),density(hit+vec3(0.,0.,e.z))-density(hit-vec3(0.,0.,e.z)))+vec3(0.,0.,.000001));
  vec3 view=vec3(0.,0.,1.);float f=.02+.98*pow(1.-max(dot(n,view),0.),5.);
  vec3 ray=refract(-view,n,1./1.47),reflection=reflect(-view,n);
  float facing=max(dot(n,view),0.);
  vec3 shell=goldShellTransmission(.06,facing);
  vec3 col=oilTransmission(ray,path*uView.y*.17,shell)*(1.-f)+studio(reflection)*f;
  float glassF=.042+.958*pow(1.-facing,5.);
  col+=goldReflection(reflection)*(glassF+.12*pow(1.-facing,1.5)+.025);
  float slope=length(n.xy);
  
  // Polished oil has no diffuse/frosted material layer.
  outColor=vec4(finishGold(col,reflection),edgeCoverage);
 }`,h=new t.ShaderMaterial({uniforms:g,vertexShader:liquidVertex,fragmentShader:p,glslVersion:t.GLSL3,transparent:!0,depthWrite:!1}),b=new t.Mesh(new t.PlaneGeometry(1,1),h);b.frustumCulled=!1,e.add(b);const z=new Float32Array(96),P=new Float32Array(32);for(let f=0;f<32;f++)P[f]=f*.71;const A=new t.BufferGeometry;A.setAttribute("position",new t.BufferAttribute(z,3)),A.setAttribute("seed",new t.BufferAttribute(P,1));const k={uTime:{value:0},uPixelScale:{value:1}},L=new t.ShaderMaterial({uniforms:k,transparent:!0,depthWrite:!1,vertexShader:`attribute float seed;uniform float uTime,uPixelScale;varying float intensity;
 void main(){intensity=.35+.65*pow(.5+.5*sin(uTime*.65+seed*3.),3.);gl_PointSize=(16.+22.*(.5+.5*sin(seed*7.)))*uPixelScale;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:"varying float intensity;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;float halo=exp(-d*4.)*.18;float core=exp(-d*28.)*.75;float rays=(exp(-abs(p.x)*45.-abs(p.y)*6.)+exp(-abs(p.y)*45.-abs(p.x)*6.))*.30;gl_FragColor=vec4(vec3(1.,.79,.28),intensity*(halo+core+rays));}"}),C=new t.Points(A,L);C.frustumCulled=!1,e.add(C);function j(f,E,D,O){g.uView.value.set(E,D),b.scale.set(E,D,1),g.uOilColor.value.set(O.oil),g.uShadeColor.value.set(O.shade),g.uHighlightColor.value.set(O.highlight),g.uDensity.value=O.density,g.uGlassColor.value.set(O.glass),g.uGlassRoughness.value=O.roughness;const X=g.uOilColor.value,ae=Math.max(X.r,X.g,X.b,.001);setOilAbsorption(g.uAbsorption.value,X),o.flowSpeed=O.speed,o.force=O.force,o.amplitude=O.amplitude,o.splash=O.splash,o.viscosity=O.viscosity,o.turbulence=.1,f>n&&(o.step(Math.min(.05,(f-n)*.35)),l.image.data=o.reconstruct(),mozerUploadTexture(l),m()),n=f,k.uTime.value=f;for(let q=0;q<32;q++){const Te=P[q],W=(q*.61803398875%1-.5)*E,B=((q*.41421356+.15)%1-.5)*D;z[q*3]=W+.05*Math.sin(f*.19+Te),z[q*3+1]=B+.09*Math.sin(f*.26+Te*2),z[q*3+2]=-4}A.attributes.position.needsUpdate=!0}return{scene:e,update:j,reset(){o=r(),n=0,l.image.data=o.reconstruct(),mozerUploadTexture(l)},particleCount:()=>o.count}}const fluidDefaults={...MOZER_DEFAULTS},fluidSettings={...fluidDefaults,paused:!1};MOZER_PROFILE.mobile&&Object.assign(fluidSettings,{particleCount:Math.min(MOZER_PROFILE.particles,fluidSettings.particleCount),airBubbleCount:Math.min(MOZER_PROFILE.airBubbles,fluidSettings.airBubbleCount),dofStrength:0,dofBackground:0,renderScale:Math.min(MOZER_PROFILE.maxDpr,fluidSettings.renderScale)});const controls=document.createElement("div");controls.innerHTML='<button id="fluid-reset"></button><button id="fluid-stir"></button><button id="fluid-pour"></button>';const MOZER_ASSET_PROMISES=[],MOZER_BACKDROP_SCALE={value:new THREE.Vector2(1,1)},MOZER_BACKDROP_OFFSET={value:new THREE.Vector2(0,0)},MOZER_BACKDROP={value:null};let mozerBackdropURL="",mozerBackdropLoading=null;function loadMozerBackdrop(t){return t===mozerBackdropURL?mozerBackdropLoading||Promise.resolve():(mozerBackdropURL=t,mozerBackdropLoading=new Promise(e=>{const r=new THREE.TextureLoader;r.setCrossOrigin("anonymous"),r.load(t,o=>{const n=MOZER_BACKDROP.value;MOZER_BACKDROP.value=o,updateMozerBackdrop(),n&&n.dispose(),e()},void 0,()=>{console.warn("Background optical reference unavailable"),e()})}),mozerBackdropLoading)}function mozerBackdropUniform(){if(!MOZER_BACKDROP.value){const t=new THREE.DataTexture(new Uint8Array([235,230,220,255]),1,1);t.needsUpdate=!0,MOZER_BACKDROP.value=t,MOZER_ASSET_PROMISES.push(new Promise(e=>setTimeout(()=>{loadMozerBackdrop(MOZER_HOST.background?.url||new URL("background-reference.jpg",MOZER_ASSET_ROOT).href).then(e)},180)))}return MOZER_BACKDROP}function updateMozerBackdrop(){const t=MOZER_HOST.background;if(t?.url&&t.url!==mozerBackdropURL){loadMozerBackdrop(t.url);return}const e=MOZER_BACKDROP.value?.image,r=e?.naturalWidth||e?.width,o=e?.naturalHeight||e?.height;if(!r||!o)return;const n=MOZER_HOST.displayWidth||innerWidth*MOZER_HOST.scale,l=MOZER_HOST.displayHeight||innerHeight*MOZER_HOST.scale,d=t?.width||n,u=t?.height||l,m=t?.position||[.5,.5],g=t?.size==="contain"?Math.min(d/r,u/o):Math.max(d/r,u/o);let w=r*g,p=o*g;const h=(t?.size||"cover").split(/\s+/);h[0]?.endsWith("%")&&(w=d*parseFloat(h[0])/100,p=w*o/r);const b=(t?.x||0)+(d-w)*m[0],z=(t?.y||0)+(u-p)*m[1];MOZER_BACKDROP_SCALE.value.set(n/w,l/p),MOZER_BACKDROP_OFFSET.value.set(-b/w,1-(l-z)/p)}let studioEnvironmentTexture;function makeStudioEnvironment(t){if(studioEnvironmentTexture)return studioEnvironmentTexture;const e=new t.DataTexture(new Float32Array([1,.8,.5,1]),1,1,t.RGBAFormat,t.FloatType);e.wrapS=t.RepeatWrapping,e.minFilter=t.LinearMipmapLinearFilter,e.magFilter=t.LinearFilter,e.generateMipmaps=!0,mozerUploadTexture(e);const r="studio.bin",o=256,n=128;return MOZER_ASSET_PROMISES.push(fetch(new URL(r,MOZER_ASSET_ROOT)).then(l=>{if(!l.ok)throw Error("Studio map "+l.status);return l.arrayBuffer()}).then(l=>{e.image={data:new Float32Array(l),width:o,height:n},mozerUploadTexture(e)}).catch(l=>console.warn("Studio fallback",l))),studioEnvironmentTexture=e,e}function setOilAbsorption(t,e){t.set(-Math.log(Math.max(.002,e.r)),-Math.log(Math.max(.002,e.g)),-Math.log(Math.max(.002,e.b)))}function makeSceneLightingUniforms(t){return{uBackdropUvScale:MOZER_BACKDROP_SCALE,uBackdropUvOffset:MOZER_BACKDROP_OFFSET,uReflectionColor:{value:new t.Color("#d4ac69")},uReflectionReferenceColor:{value:new t.Color("#d4ac69")},uGlassReferenceColor:{value:new t.Color("#dfbd79")},uOilTransparency:{value:.5},uReflectionCeiling:{value:0},uBackdropImage:mozerBackdropUniform(t),uStudioMap:{value:makeStudioEnvironment(t)},uEdgeColor:{value:new t.Color("#dbad52")},uEdgeCenter:{value:.35},uEdgeSoftness:{value:.75},uGlassSpots:{value:Array.from({length:3},()=>new t.Vector4)},uSpotSoftness:{value:new t.Vector3(.75,.85,.85)},uSpotPowers:{value:new t.Vector3},uRoundGloss:{value:1},uRoundGlossSize:{value:1},uWallTint:{value:.65},uStudioStrength:{value:1},uStudioSoftness:{value:1},uAmbient:{value:.8},uKey:{value:1},uRim:{value:1},uExposure:{value:1},uAmbientColor:{value:new t.Color},uKeyColor:{value:new t.Color},uRimColor:{value:new t.Color},uLightInv:{value:new t.Matrix3}}}function updateSceneLighting(t,e){t.uReflectionColor.value.set(e.reflectionColor??"#d4ac69"),t.uOilTransparency.value=(e.oilTransparency??50)/100,t.uEdgeColor.value.set(e.edgeColor??"#dbad52"),t.uEdgeCenter.value=e.edgeCenter??.35,t.uEdgeSoftness.value=e.edgeSoftness??.75;for(let o=0;o<3;o++)t.uGlassSpots.value[o].set(e["glossX"+o]??0,e["glossY"+o]??.6,e["glossWidth"+o]??.3,e["glossHeight"+o]??.2);t.uSpotSoftness.value.set(e.glossSoftness0??.75,e.glossSoftness1??.85,e.glossSoftness2??.85),t.uSpotPowers.value.set(e.glossPower0??.9,e.glossPower1??.55,e.glossPower2??.45),t.uRoundGloss.value=e.roundGloss??1,t.uRoundGlossSize.value=e.roundGlossSize??1,t.uWallTint.value=e.wallTint??.65,t.uStudioStrength.value=e.studioStrength??1,t.uStudioSoftness.value=e.studioSoftness??1,t.uAmbient.value=e.lightAmbient,t.uKey.value=e.lightKey,t.uRim.value=e.lightRim,t.uExposure.value=e.lightExposure,t.uAmbientColor.value.set(e.lightAmbientColor),t.uKeyColor.value.set(e.lightKeyColor),t.uRimColor.value.set(e.lightRimColor);const r=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e.lightPitch*Math.PI/180,e.lightYaw*Math.PI/180,0));t.uLightInv.value.setFromMatrix4(r).invert()}const fluidWorkerURL=new URL("fluid-worker.js?v=brand-links1",MOZER_ASSET_ROOT).href,fluidWorkers=Array.from({length:Math.max(1,Math.min(MOZER_PROFILE.workers,(navigator.hardwareConcurrency||4)-1))},()=>new Worker(fluidWorkerURL)),workerFluids=new Map;let fluidWorkerId=0;for(const t of fluidWorkers)t.onmessage=({data:e})=>{const r=workerFluids.get(e.id);r&&(Object.assign(r,e),r.version++,r.busy=!1)};let fluidWorkerError="";for(const t of fluidWorkers)t.onerror=e=>{fluidWorkerError=e.message||"worker failed",window.dispatchEvent(new Event("mozer-fluid-error")),console.error("Fluid worker",e.message)},t.onmessageerror=()=>{fluidWorkerError="worker message decode failed",window.dispatchEvent(new Event("mozer-fluid-error"))};async function waitForFluid(){const t=performance.now();for(;[...workerFluids.values()].some(e=>!e.version);){if(fluidWorkerError)throw Error(fluidWorkerError);if(performance.now()-t>1e4)throw Error("Fluid worker timeout");await new Promise(e=>setTimeout(e,40))}}class RenderFluid{constructor(e="volume",r=0){this.fillAmount=(fluidSettings.fillAmount??26)/100,this.version=0,this.id=++fluidWorkerId,this.worker=fluidWorkers[e==="stream"||fluidWorkers.length===1?0:1+Math.round(r/.7)%(fluidWorkers.length-1)],this.field=new Float32Array(e==="stream"?4096*16:32**3),this.p=new Float32Array(0),this.old=this.p,this.clock=0,this.accumulator=0,this.count=e==="stream"?477:191,this.busy=!0,this.pending=0,Object.assign(this,{flowSpeed:fluidDefaults.speed,force:e==="stream"?fluidDefaults.waveForce:fluidDefaults.force,amplitude:e==="stream"?fluidDefaults.waveAmplitude:fluidDefaults.amplitude,viscosity:e==="stream"?fluidDefaults.waveViscosity:fluidDefaults.viscosity,splash:e==="stream"?fluidDefaults.waveSplash:fluidDefaults.splash,turbulence:fluidDefaults.waveTurbulence,swirl:fluidDefaults.waveSwirl}),workerFluids.set(this.id,this),this.worker.postMessage({id:this.id,op:"init",kind:e,seed:r,settings:this.settings()})}settings(){const{flowSpeed:e,force:r,amplitude:o,viscosity:n,splash:l,turbulence:d,swirl:u,fillAmount:m}=this;return{flowSpeed:e,force:r,amplitude:o,viscosity:n,splash:l,turbulence:d,swirl:u,fillAmount:m}}setAmplitude(e){this.amplitude=e}step(e,...r){if(this.pending=Math.min(.1,this.pending+e),this.busy)return;this.busy=!0;const o=Math.min(.05,this.pending);this.pending-=o,this.worker.postMessage({id:this.id,op:"step",settings:this.settings(),args:[o,...r]})}reconstruct(){return this.field}impulse(...e){this.worker.postMessage({id:this.id,op:"impulse",args:e})}dispose(){workerFluids.delete(this.id),this.worker.postMessage({id:this.id,op:"dispose"})}}mozerReport("scriptsAndUI");const fpsIndicator=document.createElement("span");fpsIndicator.id="mozer-fps",fpsIndicator.style.cssText="position:fixed;top:10px;right:10px;z-index:2147483647;padding:5px 8px;border-radius:5px;background:rgba(0,0,0,.65);color:#fff;font:12px/1.3 monospace;pointer-events:none;",fpsIndicator.textContent="ready1 · загрузка…";const stage=document.querySelector("#stage"),labels=document.querySelector("#labels"),coreLabel=document.querySelector("#core-label"),brands=[{id:"michi",url:"https://michioil.com/",name:"MICHI",html:'<img class="logo logo-mozer" alt="MOZER" draggable="false" src="assets/mozer-v2/logos/logo-0.svg" />',x:-2.3,y:1.65},{id:"mozer",url:"https://mozer-oil.ru/",name:"MOZER",html:'<img class="logo logo-michi" alt="MICHI" draggable="false" src="assets/mozer-v2/logos/logo-1.svg" />',x:2.3,y:1.65},{id:"wezer",url:"https://mozergroup.ru/brendy/wezer",name:"WEZER",html:'<img class="logo logo-wezer" alt="WEZER" draggable="false" src="assets/mozer-v2/logos/logo-2.svg" />',x:-2.3,y:-1.65},{id:"unix",url:"https://mozergroup.ru/brendy/unix",name:"UNIX",html:'<img class="logo logo-unix" alt="UNIX" draggable="false" src="assets/mozer-v2/logos/logo-3.svg" />',x:2.3,y:-1.65}],motionPreference=matchMedia("(prefers-reduced-motion: reduce)");let reducedMotion=!1,systemReducedMotion=motionPreference.matches;motionPreference.addEventListener("change",t=>{systemReducedMotion=t.matches});let renderer;try{renderer=new THREE.WebGLRenderer({antialias:!1,alpha:!0,powerPreference:"high-performance"})}catch(t){stage.classList.add("no-webgl"),stage.setAttribute("aria-label","Для анимации требуется браузер с поддержкой WebGL"),console.error("WebGL unavailable",t)}if(renderer){let m=function(i){if(!o||d%12||n.length>8)return;const a=r.createQuery();r.beginQuery(o.TIME_ELAPSED_EXT,a),u={q:a,label:i}},g=function(){u&&(r.endQuery(o.TIME_ELAPSED_EXT),n.push(u),u=null)},w=function(){for(;n.length&&r.getQueryParameter(n[0].q,r.QUERY_RESULT_AVAILABLE);){const{q:i,label:a}=n.shift();if(!r.getParameter(o.GPU_DISJOINT_EXT)){const s=r.getQueryParameter(i,r.QUERY_RESULT)/1e6;l[a].push(s),l[a].length>36&&l[a].shift(),stage.dataset[a+"GpuMs"]=s.toFixed(2)}r.deleteQuery(i)}},B=function(i,a,s){if(MOZER_PROFILE.lite){if(f===30&&!W){const v=Number(stage.dataset.cpuMs||0),S=we(l.main.slice(-12),.8),M=we(l.background.slice(-12),.8),x=!l.main.length||S+M<14;i>=28&&a<38&&v<8&&x&&(f=60,O=!0,W=!0,X=30,D=s)}else f===60&&s-D>=900&&(i<50||a>29?(f=30,X=18,O=!1,D=s):O=!1);stage.dataset.targetFps=String(f),stage.dataset.paceTrial=String(O)}},se=function(i,a,s){const v=Math.abs(p-i)>.001||Math.abs(h-a)>.001;return v&&(p=i,h=a,C=!0),z=s,P=s,v},F=function(){return MOZER_RENDER_QUALITY.plan({width:$,height:J,scale:MOZER_HOST.scale,dpr:MOZER_HOST.deviceDpr||devicePixelRatio||1,profile:MOZER_PROFILE,renderScale:fluidSettings.renderScale,autoQuality:!!fluidSettings.autoQuality})},ze=function(){return F().maximum},Oe=function(){const i=F();return MOZER_PROFILE.lite&&renderer.capabilities.maxTextureSize<=8192?Math.max(i.minimum,Math.min(i.initial,Math.sqrt(8e5/($*J))/i.maximum)):i.initial},re=function(){return F().minimum},le=function(){const i=F(),a=MOZER_RENDER_QUALITY.sizes({width:$,height:J,plan:i,mainFactor:p,rearFactor:h}),s=[$,J,a.ratio,a.rearWidth,a.rearHeight].join(":");s!==j&&(j=s,renderer.setPixelRatio(a.ratio),renderer.setSize($,J),he.setSize(a.rearWidth,a.rearHeight),MOZER_PROFILE.postProcess&&Ce.setSize(a.width,a.height),Ge=-1/0,stage.dataset.pixelRatio=a.ratio.toFixed(2),stage.dataset.visiblePixelRatio=a.visibleDpr.toFixed(2),stage.dataset.canvasPixels=a.width+"x"+a.height,stage.dataset.backgroundPixels=a.rearWidth+"x"+a.rearHeight,stage.dataset.renderScale=p.toFixed(2),stage.dataset.rearScale=h.toFixed(2))},we=function(i,a){if(!i.length)return 0;const s=i.slice().sort((v,S)=>v-S);return s[Math.min(s.length-1,Math.floor(s.length*a))]},lt=function(i,a){MOZER_PROFILE.lite&&fluidSettings.autoQuality&&i>240&&i<900?++Ue>=3&&a-z>1700&&(se(Math.max(re(),p*.68),Math.max(.85,h*.9),a),Ue=0):Ue=0,d++,w();const s=l.main.at(-1)||0,v=l.background.at(-1)||0;if(i>250&&(!MOZER_PROFILE.lite||i>=900)&&Number(stage.dataset.cpuMs||0)<80&&s+v<100){k=[],b=a,z=a,stage.dataset.performanceState="background-throttle",fpsIndicator.textContent="— FPS";return}if(stage.dataset.performanceState="measuring",A!==fluidSettings.renderScale&&(A=fluidSettings.renderScale,p=Oe(),h=1,C=!0),!fluidSettings.autoQuality&&(p<1||h!==1)&&(p=1,h=1,C=!0),i>0&&i<1500&&k.push(i),a-b<1e3||k.length<8)return;const S=k.reduce((T,I)=>T+I,0)/k.length,M=we(k,.95),x=Math.round(1e3/S);L.push({fps:x,p95:Number(M.toFixed(1)),scale:p,focus:Number(stage.dataset.focus)}),L.length>20&&L.shift(),stage.dataset.performanceHistory=JSON.stringify(L),stage.dataset.backgroundHz=String(X),stage.dataset.fps=String(x),stage.dataset.frameP95=M.toFixed(1),stage.dataset.quality=p.toFixed(2),stage.dataset.framesOver25=String(k.filter(T=>T>25).length),fluidSettings.autoQuality&&a-z>2200&&!(MOZER_PROFILE.lite&&f===60&&(x<50||M>29))&&(x<f-3||M>1500/f&&k.filter(T=>T>1500/f).length>k.length*.1?(se(Math.max(re(),p*(MOZER_PROFILE.lite&&x<20?.74:.9)),Math.max(.85,h*.94),a),X=Math.max(Math.min(MOZER_PROFILE.lite?18:MOZER_PROFILE.backgroundHz,MOZER_PROFILE.mobile?15:20),X-5)):x>=f-1&&M<1150/f&&a-P>8e3&&p<1&&s*.5+v*.25<7&&(p=Math.min(1,p+.03),h=Math.min(1,h+.03),C=!0,z=a,P=a)),B(x,M,a),Te=Math.round(ae*1e3/Math.max(1,a-q)),ae=0,q=a,stage.dataset.fluidHz=String(Te),fpsIndicator.textContent="ready1 · "+x+" FPS / "+f+" · жидкость "+Te+" Гц"+(O?" · проба 60":""),k=[],b=a},Ht=function(i){fe.uView.value.set(V,U),fe.uPixel.value.set(1/Ce.width,1/Ce.height),Et.scale.set(V,U,1);let a=-100;for(let s=0;s<5;s++){const v=s?y.uNodes.value[s-1]:null;Ie.set(v?v.x:0,v?v.y:0,v?v.z:0).applyMatrix4(be).multiplyScalar(Y).add(ne);const S=(v?v.w:y.uCoreRadius.value)*Y;fe.uForms.value[s].set(Ie.x,Ie.y-.18*Ie.z,Ie.z,S),a=Math.max(a,Ie.z+S*.65)}nt+=(a+(fluidSettings.dofFocus||0)-nt)*(1-Math.exp(-i*4)),fe.uFocusDepth.value=nt,fe.uStrength.value=fluidSettings.dofStrength??4,fe.uBackgroundBlur.value=fluidSettings.dofBackground??1.8,stage.dataset.dofFocus=nt.toFixed(3),stage.dataset.dofDepths=fe.uForms.value.map(s=>s.z.toFixed(2)).join(",")},ct=function(){const i=Array.from({length:MOZER_PROFILE.volumes},(a,s)=>new RenderFluid("volume",s*.7));return Array.from({length:5},(a,s)=>i[Math.min(s,i.length-1)])},Nt=function(i,a){const s=i.p,v=s.length/3;if(v){if(!Ze[a]){const S=Array.from({length:v},(M,x)=>x).sort((M,x)=>s[M*3]**2+s[M*3+1]**2+s[M*3+2]**2-s[x*3]**2-s[x*3+1]**2-s[x*3+2]**2);Ze[a]=Array.from({length:32},(M,x)=>S[Math.min(v-1,x*4+3)])}for(let S=0;S<Math.min(32,fluidSettings.airBubbleCount??16);S++){const M=Ze[a][S]*3;let x=0,T=0,I=0,G=0;for(let _=0;_<s.length;_+=3){const K=(s[_]-s[M])**2+(s[_+1]-s[M+1])**2+(s[_+2]-s[M+2])**2;if(K>.065)continue;const ee=Math.exp(-K/.022);x+=s[_]*ee,T+=s[_+1]*ee,I+=s[_+2]*ee,G+=ee}const Z=(a*32+S)*4;Ae[Z]=x/G,Ae[Z+1]=T/G,Ae[Z+2]=I/G,Ae[Z+3]=.023+.012*(.5+.5*Math.sin(S*5.3+a))}Pe.needsUpdate=!0}},qt=function(){let i=1/0,a=1/0,s=-1/0,v=-1/0;function S(Z,_,K,ee){Xe.set(Z,_,K).applyMatrix4(be).multiplyScalar(Y).add(ne);const ge=(ee+.16)*Y,Se=Xe.y-.18*Xe.z;i=Math.min(i,Xe.x-ge),s=Math.max(s,Xe.x+ge),a=Math.min(a,Se-ge*1.017),v=Math.max(v,Se+ge*1.017)}S(0,0,0,y.uCoreRadius.value);for(const Z of["uNodes","uRoots","uTips","uTwigRoots","uTwigTips"])for(const _ of y[Z].value)S(_.x,_.y,_.z,Math.max(_.w,.12));const M=Math.max(0,Math.floor((i/V+.5)*$)-3),x=Math.max(0,Math.floor((a/U+.5)*J)-3),T=Math.min($,Math.ceil((s/V+.5)*$)+3),I=Math.min(J,Math.ceil((v/U+.5)*J)+3);pt={x:M,y:x,w:Math.max(1,T-M),h:Math.max(1,I-x)},stage.dataset.shadedArea=(pt.w*pt.h/($*J)).toFixed(3);let G=0;yo.forEach((Z,_)=>{const K=y.uDrops.value[_],ee=y.uDropShapes.value[_],ge=2*K.w*ee.x+.025,Se=2*K.w*Math.hypot(ee.y,.18*ee.z)+.025;Z.position.set(K.x,K.y-.18*K.z,0),Z.scale.set(ge,Se,1),G+=ge*Se}),stage.dataset.dropShadedArea=(G/(V*U)).toFixed(4)},kt=function(){le()},xt=function(){$=stage.clientWidth,J=stage.clientHeight;const i=MOZER_HOST.screen?MOZER_HOST.screen<640:$<600,a=MOZER_HOST.displayWidth&&MOZER_HOST.displayHeight?MOZER_HOST.displayWidth/MOZER_HOST.displayHeight:$/J;U=i?10.2:6.8,V=U*a,i&&V<4.5&&(V=4.5,U=V/a),!i&&V<8.4&&(V=8.4,U=V/a),e.left=-V/2,e.right=V/2,e.top=U/2,e.bottom=-U/2,e.updateProjectionMatrix(),p=Oe(),kt(),We.scale.set(V,U,1),Y=fluidSettings.moleculeScale*mozerLayout().scale,updateMozerBackdrop(),st.scale.set(V,U,1),y.uView.value.set(V,U);const s=1,v=1;Re.forEach((T,I)=>{T.anchor=new THREE.Vector3(T.x*s,T.y*v,0),T.base.copy(T.anchor),T.pos.copy(T.base),y.uNodes.value[I].set(T.pos.x,T.pos.y,0,.58)});const S=[0,1.18,2.02,3.14,4.86],M=[0,1,3,4,6];S.forEach((T,I)=>{const G=Math.cos(T),Z=Math.sin(T),_=1.48+M[I]%3*.16;y.uRoots.value[I].set(G*.88,Z*.88,-.12,.069),y.uTips.value[I].set(G*_,Z*_,-.12,.13+M[I]%3*.02)}),[[-3.4,.3,.15],[3.4,-.3,.18],[-1.6,2.85,.12],[.7,2.7,.18],[-.9,-2.8,.14],[1.4,-2.82,.16],[-2.9,-1,.08],[2.9,1,.1]].forEach(([T,I,G],Z)=>y.uDrops.value[Z].set(T*(i?.53:1),I*(i?1.4:1),-.2,G)),$t.forEach((T,I)=>T.copy(y.uDrops.value[I])),Qt.forEach((T,I)=>T.copy(y.uRoots.value[I])),Jt.forEach((T,I)=>T.copy(y.uTips.value[I]))},Ot=function(i){if(i.pointerType==="touch")return;yt=!0;const a=stage.getBoundingClientRect();Ye=(i.clientX-a.left)/$*2-1,Ke=1-(i.clientY-a.top)/J*2;const s=Ye*V/2,v=Ke*U/2,S=new THREE.Vector3,M=new THREE.Vector3;M.copy(ne),M.y-=.18*M.z;let x=-1,T=.24;Re.forEach((I,G)=>{S.copy(I.pos).applyMatrix4(be).multiplyScalar(Y).add(ne),S.y-=.18*S.z;const Z=S.x-M.x,_=S.y-M.y,K=Math.max(.35,Math.min(1,((s-M.x)*Z+(v-M.y)*_)/(Z*Z+_*_))),ee=Math.hypot(s-M.x-K*Z,v-M.y-K*_),ge=Math.hypot(s-S.x,v-S.y)-y.uNodes.value[G].w*Y,Se=Math.min(ee,ge);Se<T&&(x=G,T=Se)}),x<0&&Math.hypot(s-M.x,v-M.y)<y.uCoreRadius.value*Y&&(x=4),ue=x},At=function(i){if(reducedMotion||i.target.closest("a"))return;const a=stage.getBoundingClientRect();N.set(((i.clientX-a.left)/$-.5)*V,(.5-(i.clientY-a.top)/J)*U,0),N.sub(ne).applyMatrix4(_e).divideScalar(Y);let s=0,v=y.uCoreRadius.value,S=0,M=0,x=Math.hypot(N.x,N.y)/v;Re.forEach((T,I)=>{const G=Math.hypot(N.x-T.pos.x,N.y-T.pos.y)/.58;G<x&&(x=G,s=I+1,v=.58,S=T.pos.x,M=T.pos.y)}),x<1&&ce[s].impulse(Math.max(-.7,Math.min(.7,(N.x-S)/v)),.35,.65)},Pt=function(i,a,s){const v=s*2*J/U*Y;i.dataset.size!==String(v)&&(i.style.width=i.style.height=v+"px",i.dataset.size=String(v));const S=(a.x/V+.5)*$-v/2,M=(.5-(a.y-.18*a.z)/U)*J-v/2;i.style.transform=`translate(${S}px,${M}px) perspective(900px) rotateX(${-je.x}rad) rotateY(${je.y}rad) rotateZ(${-je.z}rad)`},Ve=function(i){if(ve=0,document.hidden||!tt)return;if(f<60||MOZER_PROFILE.lite){const c=1e3/f,R=i-Lt;if(R<c-.5){ve=requestAnimationFrame(Ve);return}Lt+=Math.floor((R+.5)/c)*c}else Lt=i;const a=mozerLayout();fluidSettings.coreSize=a.molecule.coreSize;for(let c=0;c<4;c++)fluidSettings["sphereSize"+c]=a.molecule.sphereSizes[c];if(fluidSettings.waveX=a.wave.x-50,fluidSettings.waveY=50-a.wave.y,fluidSettings.waveWidth=MOZER_DEFAULTS.waveWidth*a.wave.scale,fluidSettings.waveHeight=MOZER_DEFAULTS.waveHeight*a.wave.scale,fluidSettings.waveDepth=MOZER_DEFAULTS.waveDepth*a.wave.scale,fluidSettings.waveTiltX=a.wave.rotationX,fluidSettings.waveTiltY=a.wave.rotationY,fluidSettings.waveAngle=a.wave.rotationZ,stage.dataset.layoutScreen=MOZER_HOST.screen||mozerScreen(innerWidth),stage._layoutState!==a&&(stage._layoutState=a,stage.dataset.layoutState=JSON.stringify(a)),window.mozerStartup.phases.firstFrameStart||mozerReport("firstFrameStart"),document.hidden)return;C&&(C=!1,le());const s=performance.now();let v=0,S=0;const M=i-Me,x=Math.max(0,Math.min(M/1e3,.05));Me=i;const T=1-Math.exp(-4.5*x);gt+=((yt?1:0)-gt)*(1-Math.exp(-2.4*x)),Le+=(Ye*gt*(systemReducedMotion?.25:1)-Le)*T,De+=(Ke*gt*(systemReducedMotion?.25:1)-De)*T,!reducedMotion&&!fluidSettings.paused&&(ke+=x*fluidSettings.timeScale,Yt+=x*fluidSettings.timeScale);const I=1+(fluidSettings.cinemaBreath||0)*Math.sin(ke*.55);y.uExposure.value=fluidSettings.lightExposure*I,y.uGlassRoughness.value=fluidSettings.roughness,y.uCoreRadius.value=1.1*(fluidSettings.coreSize??1),y.uAirCount.value=fluidSettings.airBubbleCount??16,y.uAirSize.value=fluidSettings.airBubbleSize??1,y.uAmplitude.value=1,y.uDensity.value=fluidSettings.density,y.uOilColor.value.set(fluidSettings.oil),He.uOilColor.value.set(fluidSettings.dropColor||"#c7b075"),He.uGlassColor.value.copy(He.uOilColor.value);const G=He.uOilColor.value,Z=Math.max(G.r,G.g,G.b,.001);setOilAbsorption(He.uAbsorption.value,G),stage.dataset.dropColor=fluidSettings.dropColor||"#c7b075",Je.set(fluidSettings.oil);const _=Math.max(Je.r,Je.g,Je.b,.001);setOilAbsorption(y.uAbsorption.value,Je),y.uGlassColor.value.set(fluidSettings.glass),y.uShadeColor.value.set(fluidSettings.shade),y.uHighlightColor.value.set(fluidSettings.highlight);const K=ue>=0&&ue<4?Re[ue].base:null,ee=1-Math.exp(-x/Math.max(.05,fluidSettings.hoverFade));mt+=((K?K.y*.17:0)-mt)*ee,vt+=((K?-K.x*.17:0)-vt)*ee,me.forEach((c,R)=>me[R]+=((ue===R?1:0)-c)*ee);const ge=Math.max(...me);y.uFocus.value=ue+1,y.uHoverWeights.value[0]=me[4];for(let c=0;c<4;c++)y.uHoverWeights.value[c+1]=me[c];y.uHoverColor.value.set(fluidSettings.hoverColor),y.uHoverIntensity.value=fluidSettings.hoverIntensity,y.uVesselTintStrength.value=fluidSettings.moleculeTintStrength,["coreTint","mozerTint","michiTint","wezerTint","unixTint"].forEach((c,R)=>y.uVesselTint.value[R].set(fluidSettings[c])),updateSceneLighting(y,fluidSettings),stage.dataset.focus=String(ue),stage.dataset.turn=mt.toFixed(3)+","+vt.toFixed(3),Y+=(1*fluidSettings.moleculeScale*a.scale-Y)*(1-Math.exp(-3.6*x)),y.uScale.value=Y,ot+=((reducedMotion?0:MOZER_HOST.scroll)-ot)*(1-Math.exp(-4*x));const ro=ot*a.molecule.scrollTiltX*Math.PI/180,lo=ot*a.molecule.scrollTiltY*Math.PI/180,no=ot*a.molecule.scrollTiltZ*Math.PI/180;je.set(-De*.115+mt+fluidSettings.moleculeTiltX*Math.PI/180+ro,Le*.145+vt+fluidSettings.moleculeTiltY*Math.PI/180+lo,-Le*.047+De*.012+fluidSettings.moleculeTiltZ*Math.PI/180+no),stage.dataset.scrollTurn=[ro,lo,no].map(c=>(c*180/Math.PI).toFixed(2)).join(","),be.makeRotationFromEuler(je),_e.copy(be).invert(),y.uRigidInv.value.setFromMatrix4(_e),ne.set(V*a.x/100+Le*.075,U*a.y/100+De*.055,0),y.uCenter.value.copy(ne),y.uTime.value=ke,$t.forEach((c,R)=>{const Q=y.uDrops.value[R],oe=ke*.36+R*1.71,H=(Be,de)=>((Be+de/2)%de+de)%de-de/2,te=R%2?1:-1;Q.copy(c),Q.x=H(c.x+te*ke*(.19+.025*(R%4))+.1*Math.sin(oe),V+.75),Q.y=H(c.y+ke*(.095+.012*(R%3))+.12*Math.sin(oe*.8),U+.75),Q.z=-.45;const xe=1+.025*Math.sin(oe*.9);y.uDropShapes.value[R].set(1/Math.sqrt(xe),xe,1/Math.sqrt(xe))}),x>1e-4&&(Ct.copy(ne).sub(Wt).divideScalar(x),Xt.copy(Ct).sub(jt).divideScalar(x).applyMatrix4(_e),Wt.copy(ne),jt.copy(Ct)),zt.set(0,-4,0).applyMatrix4(_e);const so=fluidSettings.fillAmount??26;if(so!==ut&&(ut=so,Vt=i),Ft!==ut&&i-Vt>180&&(Ft=ut,new Set(ce).forEach(c=>c.dispose()),ce.splice(0,5,...ct()),Ze.fill(null),Ae.fill(0),Pe.needsUpdate=!0,Tt.fill(0),qe.fill(-1),mozerUploadTexture(pe)),Qe+=x,Qe>=1/E){const c=performance.now(),R=1/E;Qe=Math.min(1/E,Qe-R);let Q=!1;const oe=Ut!==fluidSettings.airBubbleCount;ce.forEach((H,te)=>{H.setAmplitude(fluidSettings.amplitude),H.force=fluidSettings.force,H.viscosity=fluidSettings.viscosity,H.splash=fluidSettings.splash,(te===0||H!==ce[te-1])&&!reducedMotion&&!fluidSettings.paused&&H.step(R*fluidSettings.timeScale,zt.x-Math.max(-2,Math.min(2,Xt.x)),zt.z,1.75*fluidSettings.speed),(qe[te]!==H.version||oe)&&Nt(H,te),qe[te]!==H.version&&(Tt.set(H.reconstruct(),te*32*32*32),qe[te]=H.version,Q=!0)}),Q&&(mozerUploadTexture(pe),ae++),Ut=fluidSettings.airBubbleCount,v=performance.now()-c}stage.dataset.streamParticles=String(ie.particleCount()),stage.dataset.streamReady=String(ie.ready()),stage.dataset.particles=String(ce.reduce((c,R)=>c+R.count,0)),et.set(Le*V*.5,De*U*.5,0).sub(ne).applyMatrix4(_e).divideScalar(Y);const co=(systemReducedMotion?.25:1)*Math.min(1,Math.hypot(Le,De)*2.8),uo=fluidSettings.armElasticity??1,ye=fluidSettings.armResponse??5,It=fluidSettings.armDamping??.85;Re.forEach((c,R)=>{c.elasticOffset||(c.elasticOffset=new THREE.Vector3,c.elasticVelocity=new THREE.Vector3);let Q=me[4];for(let Fe=0;Fe<4;Fe++)Fe!==R&&(Q=Math.max(Q,me[Fe]));const oe=c.anchor||c.base,H=fluidSettings["armLength"+R]??[.8,1.13,.98,.72][R],te=oe.length(),xe=1.1*(fluidSettings.coreSize??1)+.58*(fluidSettings["sphereSize"+R]??1);c.base.copy(oe).multiplyScalar((xe+(te-1.68)*H)/te);const Be=a.molecule.sphereOffsets[R];c.base.x+=Be[0]*.06,c.base.y-=Be[1]*.06,c.base.length()<xe+.08&&c.base.setLength(xe+.08);const de=c.base.length(),Ee=co*Math.max(-1,Math.min(1,et.dot(c.base)/(de*Math.max(et.length(),.5)))),bt=uo*(.13*(fluidSettings.armExtension??1)*me[R]-.1*(fluidSettings.armContraction??1)*Q+.045*Ee);N.copy(c.base).multiplyScalar(bt),N.z=.12*uo*me[R];const it=Math.max(1,Math.ceil(x*120)),Ne=x/it;for(let Fe=0;Fe<it;Fe++)c.elasticVelocity.x+=(ye*ye*(N.x-c.elasticOffset.x)-2*ye*It*c.elasticVelocity.x)*Ne,c.elasticVelocity.y+=(ye*ye*(N.y-c.elasticOffset.y)-2*ye*It*c.elasticVelocity.y)*Ne,c.elasticVelocity.z+=(ye*ye*(N.z-c.elasticOffset.z)-2*ye*It*c.elasticVelocity.z)*Ne,c.elasticOffset.addScaledVector(c.elasticVelocity,Ne);c.pos.copy(c.base).add(c.elasticOffset);const Mt=y.uArmBends.value[R];N.copy(et).addScaledVector(c.base,-et.dot(c.base)/(de*de)),N.multiplyScalar(.045*co*(fluidSettings.armBend??1)),N.clampLength(0,.2),Mt.lerp(N,1-Math.exp(-ye*x));const at=c.pos.length()/de,rt=(fluidSettings.armThickness??.65)*(1-.1*Q)/Math.sqrt(Math.max(.75,at));y.uArmScales.value[R]=rt;const Rt=N.copy(c.pos).applyMatrix4(be).z;c.radius=.58*(fluidSettings["sphereSize"+R]??1)*(1+.12*me[R]-.1*Q+.045*Rt),y.uNodes.value[R].set(c.pos.x,c.pos.y,c.pos.z,c.radius)}),stage.dataset.armStretch=Re.map(c=>(c.pos.length()/c.base.length()).toFixed(3)).join(","),stage.dataset.armScales=Array.from(y.uArmScales.value).map(c=>c.toFixed(3)).join(",");let bo=0;const ho=[1,3,1,3,2];for(let c=0;c<5;c++){const R=Qt[c],Q=Jt[c],oe=y.uRoots.value[c],H=y.uTips.value[c];oe.copy(R),H.copy(Q);const te=fluidSettings.coreSize??1,xe=Math.hypot(R.x,R.y),Be=1.1*(te-1);oe.x=R.x*te,oe.y=R.y*te,H.x+=R.x/xe*Be,H.y+=R.y/xe*Be;const de=Math.atan2(H.y,H.x);for(let Ee=0;Ee<ho[c];Ee++){const bt=bo++,it=ho[c],Ne=it===1?.3:(Ee/(it-1)-.5)*2.05,Mt=de+Ne+.13*Math.sin(c*1.7+Ee),at=.48+.055*((c+Ee)%3),rt=[.62,-.6,.1][(c+Ee)%3],Rt=Math.sqrt(1-rt*rt),Fe=y.uTwigRoots.value[bt],Mo=y.uTwigTips.value[bt];Fe.set(H.x,H.y,H.z,.026);const po=H.z+rt*at;Mo.set(H.x+Math.cos(Mt)*at*Rt,H.y+Math.sin(Mt)*at*Rt,po,(.075+.012*((c+Ee)%3))*(1+po*.18))}}if(N.set(0,.18,y.uCoreRadius.value*.927).applyMatrix4(be).multiplyScalar(Y).add(ne),Pt(coreLabel,N,y.uCoreRadius.value*.955),Re.forEach(c=>{N.copy(c.pos).applyMatrix4(be).multiplyScalar(Y).add(ne),Pt(c.a,N,c.radius)}),parent!==window&&(i-Dt>33||!Dt)){Dt=i;const c=Re.map((R,Q)=>{N.copy(R.pos).applyMatrix4(be).multiplyScalar(Y).add(ne);const oe=R.radius*Y;return{index:Q,x:N.x/V+.5,y:.5-(N.y-.18*N.z)/U,w:oe*2/V,h:oe*2/U}});parent.postMessage({type:"mozer-v2:brand-links",regions:c},"*")}qt();const fo=fluidSettings.oil+fluidSettings.highlight+fluidSettings.shade+fluidSettings.glass+fluidSettings.roughness;if(i-Ge>1e3/X||fo!==_t){const c=performance.now();ie.update(ke,V,U,fluidSettings),renderer.setRenderTarget(he),m("background"),renderer.render(ie.scene,e),g(),renderer.setRenderTarget(null),S=performance.now()-c,Ge=i,_t=fo}stage.dataset.frontParticles=String(Math.floor(fluidSettings.particleCount/3)),y.uExposure.value=fluidSettings.lightExposure*I,stage.dataset.cinemaBreath=String(fluidSettings.cinemaBreath||0),m("main"),MOZER_PROFILE.postProcess&&((fluidSettings.dofStrength||0)>0||(fluidSettings.dofBackground||0)>0)?(Ht(x),renderer.setRenderTarget(Ce),renderer.render(t,e),renderer.setRenderTarget(null),renderer.render(St,e)):(renderer.setRenderTarget(null),renderer.render(t,e)),g(),stage.dataset.cpuMs=(performance.now()-s).toFixed(2),stage.dataset.fluidMs=v.toFixed(2),stage.dataset.solverClock=ce[0].clock.toFixed(2),stage.dataset.simulationClock=ke.toFixed(2),stage.dataset.solverPending=ce[0].pending.toFixed(2),stage.dataset.solverMs=ce.reduce((c,R)=>c+(R.solverMs||0),0).toFixed(2),stage.dataset.backgroundMs=S.toFixed(2),window.mozerStartup.phases.firstFrame||(mozerReport("firstFrame"),stage.dataset.firstFrameCpuMs=(performance.now()-s).toFixed(1)),lt(M,i),(!reducedMotion||i<wt)&&(ve=requestAnimationFrame(Ve))},Bt=function(){const i=MOZER_RESPONSIVE.get().sceneSettings;Object.assign(fluidSettings,i),MOZER_PROFILE.mobile&&Object.assign(fluidSettings,{particleCount:Math.min(MOZER_PROFILE.particles,i.particleCount),airBubbleCount:Math.min(MOZER_PROFILE.airBubbles,i.airBubbleCount),dofStrength:0,dofBackground:0,renderScale:Math.min(MOZER_PROFILE.maxDpr,i.renderScale)}),renderer.domElement.style.filter=i.cinemaContrast===1&&i.cinemaSaturation===1&&i.cinemaWarmth===0&&i.cinemaExposure===1?"none":"contrast("+i.cinemaContrast+") saturate("+i.cinemaSaturation+") sepia("+i.cinemaWarmth+") brightness("+i.cinemaExposure+")",document.documentElement.style.setProperty("--mozer-vignette",i.cinemaVignette),stage.dataset.materialState=JSON.stringify(i),kt(),Ge=-1/0};var startGpuPass=m,endGpuPass=g,pollGpu=w,choosePace=B,requestQuality=se,qualityPlan=F,maximumPixelRatio=ze,startingQuality=Oe,minimumQuality=re,applyRenderResolution=le,percentile=we,recordFrame=lt,updateDepthOfField=Ht,createBasins=ct,updateAir=Nt,updateRenderBounds=qt,resolution=kt,resize=xt,handleScenePointerMove=Ot,handleScenePointerDown=At,place=Pt,frame=Ve,applyMozerMaterials=Bt;mozerReport("renderer"),stage.dataset.parallelCompile=String(!!renderer.getContext().getExtension("KHR_parallel_shader_compile")),stage.prepend(renderer.domElement),renderer.domElement.setAttribute("aria-hidden","true");const t=new THREE.Scene,e=new THREE.OrthographicCamera(-6,6,4,-4,.1,100);e.position.set(0,0,20);const r=renderer.getContext(),o=r.getExtension("EXT_disjoint_timer_query_webgl2"),n=[],l={main:[],background:[]};let d=0,u=null,p=1,h=1,b=performance.now(),z=b,P=b,A=fluidSettings.renderScale,k=[],L=[],C=!1,j="",f=MOZER_PROFILE.fps,E=MOZER_PROFILE.lite?30:MOZER_PROFILE.physicsHz,D=performance.now(),O=!1,X=MOZER_PROFILE.lite?24:MOZER_PROFILE.backgroundHz,ae=0,q=performance.now(),Te=0,W=!1,Ue=0;controls.addEventListener("fluid-reset",()=>{p=Oe(),h=1,z=P=performance.now(),k=[],le()});const ie=createBackgroundFlow(THREE);t.add(ie.frontParticles);const he=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!1,samples:0}),Ce=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!1}),fe={uMap:{value:Ce.texture},uPixel:{value:new THREE.Vector2},uView:{value:new THREE.Vector2},uForms:{value:Array.from({length:5},()=>new THREE.Vector4)},uFocusDepth:{value:1},uStrength:{value:4},uBackgroundBlur:{value:1.8}},St=new THREE.Scene,Et=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:fe,transparent:!0,depthTest:!1,depthWrite:!1,vertexShader:liquidVertex,fragmentShader:`varying vec2 vUv;uniform sampler2D uMap;uniform vec2 uPixel,uView;uniform vec4 uForms[5];uniform float uFocusDepth,uStrength,uBackgroundBlur;
 void main(){vec2 p=(vUv-.5)*uView;float nearest=-100.;float mask=0.;
 for(int i=0;i<5;i++){vec4 f=uForms[i];float r=length(p-f.xy)/f.w;if(r<1.08){float z=f.z+f.w*.65;if(z>nearest){nearest=z;mask=1.-smoothstep(.95,1.08,r);}}}
 float far=clamp((uFocusDepth-nearest)/1.2,0.,1.);float radius=mix(uBackgroundBlur,far*uStrength,mask);vec2 d=uPixel*radius;
 vec4 c=texture2D(uMap,vUv)*.20;
 c+=(texture2D(uMap,vUv+vec2(d.x,0.))+texture2D(uMap,vUv-vec2(d.x,0.))+texture2D(uMap,vUv+vec2(0.,d.y))+texture2D(uMap,vUv-vec2(0.,d.y)))*.12;
 c+=(texture2D(uMap,vUv+d*.707)+texture2D(uMap,vUv-d*.707)+texture2D(uMap,vUv+vec2(d.x,-d.y)*.707)+texture2D(uMap,vUv+vec2(-d.x,d.y)*.707))*.08;
 if(c.a>.0001)c.rgb/=c.a;gl_FragColor=c; }`}));Et.frustumCulled=!1,St.add(Et);let nt=1;const Ie=new THREE.Vector3,st=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{uMap:{value:he.texture}},transparent:!0,depthWrite:!1,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 vUv;uniform sampler2D uMap;void main(){vec4 color=texture2D(uMap,vUv);if(color.a>.0001)color.rgb/=color.a;gl_FragColor=color;}"}));st.renderOrder=-10,st.frustumCulled=!1,t.add(st);let Ge=-1/0,_t="";const ce=ct();let Ft=fluidSettings.fillAmount??26,ut=Ft,Vt=0;const Ae=new Float32Array(640),Ze=Array.from({length:5},()=>null),Pe=new THREE.DataTexture(Ae,32,5,THREE.RGBAFormat,THREE.FloatType);Pe.minFilter=Pe.magFilter=THREE.NearestFilter,Pe.generateMipmaps=!1;const Tt=new Float32Array(1024*32*5),qe=new Int32Array(5).fill(-1);let Ut=-1;const pe=new THREE.Data3DTexture(Tt,32,32,160);pe.format=THREE.RedFormat,pe.type=THREE.FloatType,pe.unpackAlignment=1,pe.minFilter=pe.magFilter=THREE.LinearFilter,pe.generateMipmaps=!1,mozerUploadTexture(pe);const dt=MOZER_PROFILE.lite&&renderer.capabilities.maxTextureSize>=3840?768:512,ht=document.createElement("canvas");ht.width=dt,ht.height=5*dt;const Gt=ht.getContext("2d");dt>512&&(Gt.imageSmoothingQuality="high");const ft=new THREE.CanvasTexture(ht);ft.minFilter=THREE.LinearMipmapLinearFilter,ft.magFilter=THREE.LinearFilter;const y={...makeSceneLightingUniforms(THREE),uHoverColor:{value:new THREE.Color},uHoverIntensity:{value:2},uHoverWeights:{value:new Float32Array(5)},uVesselTint:{value:Array.from({length:5},()=>new THREE.Color(1,1,1))},uVesselTintStrength:{value:.45},uDropIndex:{value:-1},uOnlyDrops:{value:0},uDrawDrops:{value:0},uBackground:{value:he.texture},uAirCount:{value:16},uAirSize:{value:1},uAirBubbles:{value:Pe},uLogos:{value:ft},uView:{value:new THREE.Vector2(12,8)},uCenter:{value:new THREE.Vector3},uRigidInv:{value:new THREE.Matrix3},uCoreRadius:{value:1.1},uArmBends:{value:Array.from({length:4},()=>new THREE.Vector3)},uArmScales:{value:new Float32Array([1,1,1,1])},uNodes:{value:brands.map(()=>new THREE.Vector4)},uRoots:{value:Array.from({length:5},()=>new THREE.Vector4)},uTips:{value:Array.from({length:5},()=>new THREE.Vector4)},uTwigRoots:{value:Array.from({length:10},()=>new THREE.Vector4)},uTwigTips:{value:Array.from({length:10},()=>new THREE.Vector4)},uDrops:{value:Array.from({length:8},()=>new THREE.Vector4)},uDropShapes:{value:Array.from({length:8},()=>new THREE.Vector3(1,1,1))},uTime:{value:0},uFocus:{value:-1},uScale:{value:1},uWaves:{value:pe},uAmplitude:{value:1},uGlassRoughness:{value:.035},uDensity:{value:1},uOilColor:{value:new THREE.Color},uAbsorption:{value:new THREE.Vector3},uGlassColor:{value:new THREE.Color},uShadeColor:{value:new THREE.Color},uHighlightColor:{value:new THREE.Color}},mo=new THREE.ShaderMaterial({uniforms:y,vertexShader:liquidVertex,fragmentShader:liquidFragment,glslVersion:THREE.GLSL3,transparent:!0,depthWrite:!1}),We=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mo);We.frustumCulled=!1,t.add(We);const Zt=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1);Zt.needsUpdate=!0;const He={...y,uOilColor:{value:new THREE.Color},uAbsorption:{value:new THREE.Vector3},uGlassColor:{value:new THREE.Color},uOnlyDrops:{value:1},uDrawDrops:{value:1},uRigidInv:{value:new THREE.Matrix3},uCenter:{value:new THREE.Vector3},uScale:{value:1},uBackground:{value:Zt}},vo=new THREE.PlaneGeometry(1,1),go="uniform vec2 uView;varying vec2 vUv;void main(){vec4 world=modelMatrix*vec4(position,1.);vUv=world.xy/uView+.5;gl_Position=projectionMatrix*viewMatrix*world;}",yo=Array.from({length:MOZER_PROFILE.drops},(i,a)=>{const s=new THREE.Mesh(vo,new THREE.ShaderMaterial({uniforms:{...He,uDropIndex:{value:a}},vertexShader:go,fragmentShader:dropFragment,glslVersion:THREE.GLSL3,transparent:!0,depthWrite:!1}));return s.frustumCulled=!1,s.renderOrder=2,ie.scene.add(s),s}),be=new THREE.Matrix4,_e=new THREE.Matrix4,je=new THREE.Euler,N=new THREE.Vector3,ne=new THREE.Vector3,Xe=new THREE.Vector3;let pt={x:0,y:0,w:1,h:1};We.onBeforeRender=()=>{const i=pt;renderer.setScissor(i.x,i.y,i.w,i.h),renderer.setScissorTest(!0)},We.onAfterRender=()=>renderer.setScissorTest(!1);const zt=new THREE.Vector3,Wt=new THREE.Vector3,jt=new THREE.Vector3,Ct=new THREE.Vector3,Xt=new THREE.Vector3;let $=1,J=1,V=12,U=8,ue=-1,mt=0,vt=0;const me=new Float32Array(5);let gt=0,Ye=0,Ke=0,Le=0,De=0,Y=.98,yt=!1,ke=0,Me=performance.now(),Ro=16.7,So=Me,Eo=0,ve=0,Yt=0,Qe=0,$e=!1;const Je=new THREE.Color;controls.addEventListener("fluid-reset",()=>{Ze.fill(null),Ae.fill(0),Pe.needsUpdate=!0,qe.fill(-1),new Set(ce).forEach(i=>i.dispose()),ce.splice(0,5,...ct()),Yt=0,ie.reset()}),controls.querySelector("#fluid-stir").addEventListener("click",()=>{ce.forEach((i,a)=>i.impulse(Math.sin(a),.35,2.5))});const Re=brands.map((i,a)=>{const s=document.createElement("a");s.className="brand",s.href=i.url,s.target="_blank",s.rel="noopener noreferrer",s.setAttribute("aria-label",i.name),s.innerHTML=i.html,labels.append(s);const v=()=>{ue=a},S=()=>{ue===a&&(ue=-1)};return s.addEventListener("pointerenter",v),s.addEventListener("pointerleave",S),s.addEventListener("focus",v),s.addEventListener("blur",S),{...i,a:s,pos:new THREE.Vector3,base:new THREE.Vector3}});coreLabel.querySelector("img").src="assets/mozer-v2/logos/logo-4.png";const Kt=[coreLabel.querySelector("img"),...Re.map(i=>i.a.querySelector("img"))],xo=[.84,.67,.69,.8,.77];Kt.forEach((i,a)=>{const s=()=>{const v=dt,S=v*xo[a],M=Math.min(v*.74,S*i.naturalHeight/i.naturalWidth);Gt.drawImage(i,(v-S)/2,a*v+(v-M)/2,S,M),ft.needsUpdate=!0,i.style.visibility="hidden",Kt.every(x=>x.style.visibility==="hidden")&&(stage.dataset.decals="surface")};i.complete&&i.naturalWidth?s():i.addEventListener("load",s,{once:!0})});const Qt=Array.from({length:5},()=>new THREE.Vector4),$t=Array.from({length:8},()=>new THREE.Vector4),Jt=Array.from({length:5},()=>new THREE.Vector4),et=new THREE.Vector3;new ResizeObserver(xt).observe(stage),xt(),stage.addEventListener("pointermove",Ot),stage.addEventListener("pointerleave",()=>{Ye=0,Ke=0,yt=!1,ue=-1}),stage.addEventListener("pointerdown",At),window.addEventListener("message",i=>{const a=i.data;if(i.source!==parent||a?.type!=="mozer-v2:pointer")return;if(!a.inside){Ye=0,Ke=0,yt=!1,ue=-1;return}if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||a.x<0||a.x>1||a.y<0||a.y>1)return;const s=stage.getBoundingClientRect(),v={pointerType:"mouse",clientX:s.left+a.x*$,clientY:s.top+a.y*J,target:stage};Ot(v),a.kind==="down"&&At(v)});let tt=!0,Lt=0,wt=0,ot=0,Dt=0;document.addEventListener("visibilitychange",()=>{cancelAnimationFrame(ve),!document.hidden&&$e&&tt&&(Me=performance.now(),wt=Me+500,ve=requestAnimationFrame(Ve))}),window.addEventListener("mozer-fluid-error",()=>{fpsIndicator.textContent="ready1 · ошибка физики",stage.dataset.fluidError=fluidWorkerError}),mozerReport("sceneBuilt");async function wo(){$e=!1,stage.dataset.startupState="compiling",fpsIndicator.textContent="Загрузка…",await new Promise(i=>requestAnimationFrame(()=>setTimeout(i,0)));try{await Promise.all(MOZER_ASSET_PROMISES),await waitForFluid(),Qe=1/E,updateMozerBackdrop(),mozerReport("compileStart"),renderer.setRenderTarget(he);const i=renderer.compileAsync(ie.scene,e);renderer.setRenderTarget(MOZER_PROFILE.postProcess?Ce:null);const a=renderer.compileAsync(t,e);renderer.setRenderTarget(null);const s=MOZER_PROFILE.postProcess?renderer.compileAsync(St,e):Promise.resolve();await Promise.all([i,a,s]),mozerReport("compileReady"),$e=!0,stage.dataset.startupState="ready",Me=performance.now(),b=Me,k=[],wt=performance.now()+500,!document.hidden&&tt&&(ve=requestAnimationFrame(Ve))}catch(i){renderer.setRenderTarget(null),stage.dataset.startupState="error",fpsIndicator.textContent="ready1 · ошибка запуска жидкости",console.error("Scene startup",i)}}window.addEventListener("pagehide",i=>{i.persisted||($e=!1,cancelAnimationFrame(ve),fluidWorkers.forEach(a=>a.terminate()),renderer.dispose(),renderer.forceContextLoss())},{once:!0}),stage.dataset.texturePrecision="float16-linear",stage.dataset.deviceProfile=MOZER_PROFILE.mobile?"mobile":MOZER_PROFILE.lite?"desktop-lite":"desktop",stage.dataset.targetFps=MOZER_PROFILE.fps,stage.dataset.volumeSimulations=MOZER_PROFILE.volumes,window.addEventListener("mozer-responsive-change",Bt),Bt();let eo=innerWidth,to=innerHeight,oo=MOZER_HOST.scale,io=0,ao=MOZER_HOST.deviceDpr||devicePixelRatio;window.addEventListener("mozer-layout",()=>{tt=MOZER_HOST.active,cancelAnimationFrame(ve),ve=0,updateMozerBackdrop(),Ge=-1/0;const i=MOZER_HOST.displayWidth/Math.max(1,MOZER_HOST.displayHeight),a=MOZER_HOST.deviceDpr||devicePixelRatio;(a!==ao||innerWidth!==eo||innerHeight!==to||MOZER_HOST.scale!==oo||Math.abs(i-io)>1e-4)&&(xt(),ao=a,eo=innerWidth,to=innerHeight,oo=MOZER_HOST.scale,io=i),$e&&tt&&!document.hidden&&(Me=performance.now(),wt=Me+500,ve=requestAnimationFrame(Ve))}),setTimeout(wo,0)}
