// Sun, moon, sky dome, clouds, water, lava and weather.
import * as THREE from 'three';
import { SIZE, HALF, BIOMES, LAKES, LAVA } from './worldData.js';
import * as T from './terrain.js';
import { cloud } from './textures.js';
import { glowNight } from './kit.js';
import { shared } from './rig.js';
import { clamp, lerp, smooth, weighted } from './util.js';

const C = (h) => new THREE.Color(h);
export class Sky {
  constructor(scene) {
    this.scene = scene; this.hour = 9; this.weather = 'clear'; this.mix = { rain: 0, snow: 0, ash: 0, sand: 0, fog: 0, storm: 0, sun: 0 }; this.next = 60; this.flash = 0; this.fogC = C('#bfe3f2'); this.topC = C('#4fa3e0'); this.fogB = C('#bfe3f2'); this.topB = C('#4fa3e0');
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.045; scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight('#cfe8ff', '#6a7a50', 1.3); scene.add(this.hemi); scene.fog = new THREE.Fog('#bfe3f2', 60, 300);
    this.u = { top: { value: C('#4fa3e0') }, bot: { value: C('#bfe3f2') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: C('#fff') }, night: { value: 0 }, t: shared.time, cl: { value: cloud() }, cover: { value: 0.4 }, fl: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,bot,sun,sc; uniform float night,t,cover,fl; uniform sampler2D cl; float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
 void main(){ vec3 n=normalize(d); float h=clamp(n.y,0.,1.); vec3 c=mix(bot,top,pow(h,.55)); float s=max(dot(n,sun),0.); c+=sc*(pow(s,900.)*3.+pow(s,60.)*.35+pow(s,7.)*.16)*(1.-night); vec3 mo=normalize(vec3(-sun.x,abs(sun.y)+.25,-sun.z)); float m=dot(n,mo); float disc=smoothstep(.9988,.9991,m); float cres=smoothstep(.9990,.9984,dot(n,normalize(mo+vec3(.018,.012,0.)))); c+=night*(disc*cres*vec3(1.,.96,.82)*1.6+pow(max(m,0.),90.)*.22*vec3(.6,.7,1.));
 vec3 g=floor(n*170.); float st=step(.9965,h3(g)); vec3 f=fract(n*170.)-.5; c+=night*st*smoothstep(.42,.05,length(f))*(.6+.4*sin(t*3.+g.x))*smoothstep(.02,.25,n.y);
 if(n.y>.015){ vec2 uv=n.xz/(n.y+.16)*.16; float a=texture2D(cl,uv+t*.0011).r, b=texture2D(cl,uv*2.3-t*.0017).r; float q=smoothstep(.62-cover*.45,.95-cover*.3,a*.68+b*.38); float e=texture2D(cl,uv+t*.0011+sun.xz*.02).r; vec3 cc=mix(mix(vec3(1.),bot,.25)*(.82+.3*(a-e+.3)),bot*.55,clamp(cover-.55,0.,1.)*1.3); cc=mix(cc,vec3(.10,.13,.24)+bot*.5,night); c=mix(c,cc+sc*pow(s,8.)*.35*(1.-night),q*smoothstep(.015,.2,n.y)*.92); }
 c+=fl*.6; gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.wu = { t: shared.time, hm: { value: T.maps.height }, sky: { value: C('#bfe3f2') }, top: { value: C('#4fa3e0') }, sun: this.u.sun, sc: { value: C('#fff') }, lum: { value: 1 }, fogC: { value: scene.fog.color }, fogN: { value: 60 }, fogF: { value: 300 }, shallow: { value: C('#58d2cc') }, deep: { value: C('#12609c') } };
    this.waterMat = new THREE.ShaderMaterial({ transparent: true, uniforms: this.wu, vertexShader: 'varying vec3 w; uniform float t; void main(){ vec4 p=modelMatrix*vec4(position,1.); p.y+=sin(p.x*.12+t*.9)*.05+sin(p.z*.16-t*.7)*.05; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 w; uniform float t,lum,fogN,fogF; uniform sampler2D hm; uniform vec3 sky,top,sun,sc,fogC,shallow,deep; vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
 float vor(vec2 p,float k){ vec2 i=floor(p),f=fract(p); float a=8.,b=8.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h2(i+g); o=.5+.42*sin(k+6.283*o); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
 void main(){ vec2 uv=(w.xz+512.)/1024.*(512./513.)+.5/513.; float dep=w.y-texture2D(hm,uv).r; if(abs(w.x)>511.||abs(w.z)>511.)dep=9.; vec3 V=normalize(cameraPosition-w); float dist=length(cameraPosition-w);
 vec2 p=w.xz; vec2 g=vec2(cos(p.x*.55+t*1.2+sin(p.y*.3))*.5+cos(p.x*1.7-p.y*.9+t*2.)*.3+cos(p.x*3.1+p.y*2.3+t*2.7)*.2, cos(p.y*.6-t*1.1+sin(p.x*.35))*.5+cos(p.y*1.9+p.x*1.1-t*1.8)*.3+cos(p.y*3.3-p.x*2.1-t*2.5)*.2); vec3 N=normalize(vec3(-g.x*.13,1.,-g.y*.13)); float fr=pow(1.-max(dot(N,V),0.),4.)*.72+.05; vec3 R=reflect(-V,N); vec3 refl=mix(sky,top,clamp(R.y,0.,1.)); float k=1.-exp(-max(dep,0.)*.55); vec3 c=mix(shallow,deep,k)*lum; float ca=1.-smoothstep(.0,.17,vor(p*.42+g*.09,t*.8)); c+=ca*(1.-k)*.32*lum*(1.-smoothstep(30.,90.,dist)); c=mix(c,refl,fr); float sp=pow(max(dot(normalize(sun+V),N),0.),180.); c+=sc*sp*1.4;
 float foam=smoothstep(.42+.16*sin(t*1.1+p.x*.3+p.y*.25),.06,dep+g.x*.05); float fl=smoothstep(.09,.0,vor(p*1.1,t*.6)-.02)*smoothstep(1.1,.3,dep)*.55; c=mix(c,vec3(1.)*lum,clamp(foam+fl,0.,1.)*.85); float a=mix(.62,.95,k); a=max(a,foam); a*=smoothstep(-.02,.1,dep); float f=smoothstep(fogN,fogF,dist); c=mix(c,fogC,f); gl_FragColor=vec4(c,mix(a,1.,f*.9));
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 60, 60), this.waterMat); sea.rotation.x = -Math.PI / 2; sea.renderOrder = 1; scene.add(sea); this.sea = sea;
    for (const l of LAKES) { if (l.y > 0 || l.ice) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r + 9, 40), l.ice ? new THREE.MeshStandardMaterial({ color: '#bfe4f6', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.93 }) : this.waterMat); m.rotation.x = -Math.PI / 2; m.position.set(l.at[0], l.y + (l.ice ? 0.03 : 0), l.at[1]); m.renderOrder = 1; m.receiveShadow = !!l.ice; scene.add(m); } }
    this.lava = new THREE.ShaderMaterial({ uniforms: { t: shared.time, fogC: this.wu.fogC, fogN: this.wu.fogN, fogF: this.wu.fogF, cl: { value: cloud() } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying vec3 w; uniform float t,fogN,fogF; uniform vec3 fogC; uniform sampler2D cl; void main(){ vec2 p=w.xz*.05; float a=texture2D(cl,p+t*.006).r,b=texture2D(cl,p*2.1-t*.009+a*.2).r; float q=smoothstep(.32,.72,a*.6+b*.5); vec3 c=mix(vec3(2.6,1.1,.16),vec3(1.5,.18,.02),q); c=mix(c,vec3(.12,.04,.04),smoothstep(.62,.85,q*a*1.6)); c=mix(c,fogC,smoothstep(fogN,fogF,length(cameraPosition-w))); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` });
    for (const l of LAVA) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r + 6, 36), this.lava); m.rotation.x = -Math.PI / 2; m.position.set(l.at[0], l.y, l.at[1]); scene.add(m); const pl = new THREE.PointLight('#ff6a1a', 260, 46, 1.7); pl.position.set(l.at[0], l.y + 5, l.at[1]); pl.visible = false; scene.add(pl); l.light = pl; }
    const n = 1400, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.pu = { t: shared.time, c: { value: new THREE.Vector3() }, a: { value: 0 }, kind: { value: 0 }, col: { value: C('#fff') }, px: { value: 1 } };
    this.precip = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.pu, vertexShader: `uniform float t,kind,px; uniform vec3 c; varying float v; void main(){ vec3 p=position; float sp=kind<.5?26.:kind<1.5?2.4:1.6; vec3 b=vec3(36.,20.,36.); vec3 q=p*b; q.y-=t*sp*(.8+.4*p.x); if(kind>.5){ q.x+=sin(t*.9+p.z*40.)*1.2+(kind>1.5?t*3.:0.); q.z+=cos(t*.7+p.x*40.)*1.2; } else q.x+=t*3.; q=mod(q-c+b*.5,b)-b*.5+c; q.y+=3.; vec4 m=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; v=smoothstep(18.,12.,length(m.xyz)); gl_PointSize=px*(kind<.5?340.:kind<1.5?95.:70.)/-m.z*(.6+.6*p.z); }`,
      fragmentShader: 'uniform float a,kind; uniform vec3 col; varying float v; void main(){ vec2 p=gl_PointCoord-.5; float d=kind<.5?smoothstep(.022,.0,abs(p.x+p.y*.1))*smoothstep(.5,.1,abs(p.y))*.55:smoothstep(.5,.1,length(p)); if(d*a*v<.01)discard; gl_FragColor=vec4(col,d*a*v); }' })); this.precip.frustumCulled = false; this.precip.renderOrder = 5; scene.add(this.precip);
  }
  setWeather(w) { this.weather = w; this.next = 90 + Math.random() * 120; }
  get isNight() { return this.hour < 5.5 || this.hour > 19.3; }
  // region tint drifts smoothly as you cross borders
  update(dt, p, biome, far, time = true) {
    if (time) this.hour = (this.hour + dt * 24 / 900) % 24; const B = BIOMES[biome]; this.next -= dt; if (this.next < 0 || (this.lastB && this.lastB !== biome && !(this.weather in B.weather))) this.setWeather(weighted(Object.entries(B.weather).map(([k, w]) => ({ k, w }))).k); this.lastB = biome;
    const W = this.weather, tgt = { rain: W === 'rain' || W === 'storm' ? 1 : 0, storm: W === 'storm' ? 1 : 0, snow: W === 'snow' ? 1 : 0, ash: W === 'ash' ? 1 : 0, sand: W === 'sand' ? 1 : 0, fog: W === 'fog' ? 1 : 0, sun: W === 'sun' ? 1 : 0 }, k = 1 - Math.exp(-dt * 0.55), M = this.mix; for (const q in M) M[q] += (tgt[q] - M[q]) * k;
    const ck = 1 - Math.exp(-dt * 0.9); this.fogB.lerp(C(B.fog), ck); this.topB.lerp(C(B.sky), ck);
    const a = (this.hour - 6) / 24 * Math.PI * 2, el = Math.sin(a), day = smooth(-0.12, 0.22, el), dusk = smooth(0.42, 0.06, Math.abs(el - 0.03)) * (1 - 0.7 * Math.max(M.rain, M.fog)), night = 1 - day; const dir = this.u.sun.value.set(Math.cos(a) * 0.85, el, 0.42).normalize(), over = Math.max(M.rain * 0.8, M.snow * 0.45, M.fog * 0.5, M.ash * 0.45); this.night = night;
    const top = this.u.top.value.copy(this.topB).lerp(C('#6a7a8c'), over * 0.75).lerp(C('#4a5aa8'), dusk * 0.4).multiplyScalar(lerp(1, 0.055, night)); if (night > 0) top.lerp(C('#0c1636'), night * 0.8); const bot = this.u.bot.value.copy(this.fogB).lerp(C('#a2aeb6'), over * 0.6).lerp(C('#ffa86a'), dusk * 0.62).multiplyScalar(lerp(1, 0.12, night)); bot.lerp(C('#24345e'), night * 0.75);
    if (M.storm > 0.5 && Math.random() < dt * 0.13) { this.flash = 1; this.onThunder && this.onThunder(); } this.flash = Math.max(0, this.flash - dt * 3.5); const fl = this.flash > 0.5 || (this.flash > 0.2 && this.flash < 0.35) ? this.flash : 0; this.u.fl.value = fl;
    this.scene.fog.color.copy(bot); const fk = lerp(1, 0.4, Math.max(M.fog, M.ash * 0.45, M.snow * 0.45, M.sand * 0.6, M.rain * 0.3)); this.scene.fog.near = far * 0.28 * fk * fk; this.scene.fog.far = far * lerp(0.98, 0.5, 1 - fk); this.wu.fogN.value = this.scene.fog.near; this.wu.fogF.value = this.scene.fog.far;
    const lightDir = night > 0.6 ? this.tmp ||= new THREE.Vector3(-0.5, 0.8, 0.35).normalize() : dir; const L = this.sun; L.color.copy(C('#fff1d8')).lerp(C('#ff9a4e'), dusk * 0.75); if (night > 0.6) L.color.set('#8aa6ff'); L.intensity = (night > 0.6 ? 1.5 * smooth(0.6, 1, night) : 3.3 * smooth(0.0, 0.3, el + 0.03) * lerp(1, 0.4, over) * (1 + M.sun * 0.15)) + fl * 3; this.ld = lightDir; L.position.set(p.x + lightDir.x * 60, p.y + Math.max(0.16, lightDir.y) * 60, p.z + lightDir.z * 60); L.target.position.copy(p); L.target.updateMatrixWorld();
    this.hemi.color.copy(top).lerp(bot, 0.55).lerp(C('#fff'), 0.3 * day); this.hemi.groundColor.set(B.g2).multiplyScalar(lerp(0.75, 0.3, night)); this.hemi.intensity = lerp(1.35, 1.9, night) + fl; if (night > 0.3) this.hemi.color.lerp(C('#6a86d8'), night * 0.6);
    this.u.sc.value.copy(L.color); this.u.night.value = night * (1 - over * 0.8); this.u.cover.value = lerp(0.34, 0.95, Math.max(over, M.sand * 0.4)) - M.sun * 0.2; this.wu.sky.value.copy(bot); this.wu.top.value.copy(top); this.wu.sc.value.copy(L.color).multiplyScalar(night > 0.6 ? 0.4 : 1 - over); this.wu.lum.value = lerp(1, 0.16, night) * lerp(1, 0.7, over); glowNight.value = smooth(0.35, 0.8, night + over * 0.3);
    T.terrainUniforms.wet.value = M.rain; T.terrainUniforms.snow.value = biome === 'snow' || biome === 'summit' ? 0 : M.snow * 0.8; shared.rim.value.copy(bot).lerp(C('#fff'), 0.3).multiplyScalar(lerp(1, 0.6, night) * 0.8);
    this.dome.position.copy(p); this.sea.position.set(0, 0, 0); this.pu.c.value.copy(p); const kind = M.rain > 0.05 ? 0 : M.snow > 0.05 ? 1 : 2, am = kind === 0 ? M.rain * 0.7 : kind === 1 ? M.snow * 0.95 : Math.max(M.ash * 0.8, M.sand * 0.6); this.pu.kind.value = kind; this.pu.a.value = am; this.pu.col.value.set(kind === 0 ? '#cfe4ff' : kind === 1 ? '#ffffff' : M.sand > 0.1 ? '#e8c890' : '#5a4a48').multiplyScalar(lerp(1, 0.45, night)); this.precip.visible = am > 0.02;
    for (const l of LAVA) l.light.visible = Math.hypot(l.at[0] - p.x, l.at[1] - p.z) < 75;
  }
}
