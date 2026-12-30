// Gate scene: a 3D spaceplane over a dithered sky. Rendered small, then drawn as pixels.
import * as THREE from './three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- geometry helpers ---------- */
// keys: [[z, v1, v2, ...], ...] sampled with a smooth curve
function track(keys, n) {
  const dims = keys[0].length, out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n * (keys.length - 1), k = Math.min(keys.length - 2, Math.floor(u)), t = u - k, row = [];
    const p0 = keys[Math.max(0, k - 1)], p1 = keys[k], p2 = keys[k + 1], p3 = keys[Math.min(keys.length - 1, k + 2)];
    for (let d = 0; d < dims; d++) {
      const m1 = (p2[d] - p0[d]) / 2, m2 = (p3[d] - p1[d]) / 2, t2 = t * t, t3 = t2 * t;
      row.push((2 * t3 - 3 * t2 + 1) * p1[d] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[d] + (t3 - t2) * m2);
    }
    out.push(row);
  }
  return out;
}
function loft(rings, paint, flip) {
  const n = rings[0].length, pos = [], col = [], idx = [], c = new THREE.Color();
  const push = (p, i, j) => { pos.push(p.x, p.y, p.z); c.set(paint(p, i / (rings.length - 1), j / n)); col.push(c.r, c.g, c.b); };
  rings.forEach((r, i) => r.forEach((p, j) => push(p, i, j)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, d = a + n, e = b + n;
    flip ? idx.push(a, b, d, b, e, d) : idx.push(a, d, b, b, d, e);
  }
  [0, rings.length - 1].forEach((i, k) => { // caps
    const m = rings[i].reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / n), o = pos.length / 3;
    push(m, i, 0); rings[i].forEach((p, j) => push(p, i, j));
    for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % n; (k ^ !!flip) ? idx.push(o, b, a) : idx.push(o, a, b); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// body: rows [z, halfWidth, halfHeight, centreY], rounded-box cross section
function body(keys, x, power, paint) {
  return loft(track(keys, 72).map(([z, w, h, y]) => Array.from({ length: 48 }, (_, j) => {
    const a = j / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / power;
    return V(x + Math.sign(c) * Math.pow(Math.abs(c), e) * Math.max(w, .004), y + Math.sign(s) * Math.pow(Math.abs(s), e) * Math.max(h, .004), z);
  })), paint);
}
// foil: rows [span, leadingZ, trailingZ, thickness, lift]; dir maps span+thickness to space
function foil(keys, side, place, paint) {
  const rows = track(keys, 40);
  return loft(rows.map(([s, le, te, th, up]) => Array.from({ length: 40 }, (_, j) => {
    const a = j / 40 * Math.PI * 2, u = .5 - .5 * Math.cos(a), sg = a <= Math.PI ? 1 : -1;
    const t = th * (1.48 * Math.sqrt(u) - .63 * u - 1.76 * u * u + 1.42 * u ** 3 - .51 * u ** 4) * sg;
    return place(s, lerp(le, te, u), t, up, side);
  })), paint, side > 0);
}

/* ---------- the plane, nose at -Z ---------- */
export function buildPlane() {
  const g = new THREE.Group(), WHITE = '#F3F6FF', COBALT = '#0043C4', PALE = '#B9C8EE', NAVY = '#0B1738', GREY = '#8E9CC0';
  const paintMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .55, side: THREE.DoubleSide });
  const add = (geo, mat = paintMat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  // fuselage: dark belly, cobalt spine line behind the cockpit
  add(body([[-4.1, .01, .01, -.1], [-3.8, .1, .08, -.09], [-3.2, .22, .19, -.05], [-2.4, .35, .32, .02], [-1.4, .45, .44, .07], [-.2, .5, .46, .07], [1, .52, .4, .06], [2.1, .46, .3, .06], [2.7, .36, .2, .06]], 0, 2.3,
    p => p.z < -3.55 ? NAVY : p.y < -.17 ? NAVY : p.y > .3 && p.z > -.7 && Math.abs(p.x) < .17 ? COBALT : WHITE));

  // engine pods, blended under the wing root
  for (const s of [-1, 1]) {
    add(body([[-.75, .23, .2, -.12], [-.2, .3, .27, -.13], [.8, .34, .31, -.1], [1.9, .32, .3, -.05], [2.85, .25, .25, -.02]], s * .68, 3, p => p.z < -.7 ? '#060A18' : p.y < -.24 ? NAVY : WHITE));
    const lip = new THREE.Mesh(new THREE.BoxGeometry(.4, .34, .05), new THREE.MeshStandardMaterial({ color: '#04070F', roughness: 1 })); lip.position.set(s * .68, -.12, -.76); g.add(lip);
    const noz = add(new THREE.CylinderGeometry(.27, .22, .42, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#56617F', metalness: .85, roughness: .35, side: THREE.DoubleSide }));
    noz.rotation.x = -Math.PI / 2; noz.position.set(s * .68, -.02, 2.98);
  }

  // cranked delta wing with a rolled-up tip
  const wingPlace = (s, z, t, up, side) => V(side * s, up + t, z);
  const wingPaint = p => { const x = Math.abs(p.x), k = p.z - x * .72; return x > 1.18 && x < 2.75 && k > .12 && k < .62 && p.y > .02 ? PALE : x > 3.05 ? COBALT : p.z > 2.2 + (x - 1) * .06 && x > 1.05 ? COBALT : WHITE; };
  // fins, canted outward
  const finPlace = (s, z, t, up, side) => V(side * (.62 + s * .36 + t), .16 + s, z);
  for (const s of [-1, 1]) {
    add(foil([[.3, -2.5, 2.35, .16, .02], [.75, -1.2, 2.45, .2, .02], [1.3, .05, 2.5, .15, .02], [2.2, 1.05, 2.56, .1, .05], [3, 1.85, 2.68, .065, .11], [3.35, 2.25, 2.86, .045, .3], [3.5, 2.62, 3.08, .03, .62]], s, wingPlace, wingPaint));
    add(foil([[0, .95, 2.55, .1, 0], [.5, 1.5, 2.75, .075, 0], [1.05, 2.12, 2.95, .05, 0], [1.3, 2.5, 3.05, .03, 0]], s, finPlace, p => p.y > .62 ? COBALT : WHITE));
  }

  // canopy
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0A5AD6', roughness: .08, metalness: .92, clearcoat: 1, envMapIntensity: 1.1 });
  const can = add(new THREE.SphereGeometry(1, 40, 28), glass); can.scale.set(.27, .3, .92); can.position.set(0, .3, -1.95); can.rotation.x = -.1;

  // exhaust
  const flames = [];
  for (const s of [-1, 1]) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(.2, 24), new THREE.MeshBasicMaterial({ color: '#CFE4FF', side: THREE.DoubleSide })); disc.position.set(s * .68, -.02, 3.02); g.add(disc);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.19, 1, 24, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#BFE0FF', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
    f.rotation.x = Math.PI / 2; f.position.set(s * .68, -.02, 3.1); g.add(f); flames.push(f);
  }
  return { g, flames };
}

const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// one fragment per cell: r = near cloud, g = far cloud, b = star, a = dissolve noise
const CELLS = `precision highp float;varying vec2 vUv;uniform vec2 grid;uniform float t,climb,streak,unit;uniform vec4 holes[6];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
// a few cumulus puffs: round tops, flat base, ragged edge. o = centre, r = size
float puff(vec2 p,vec2 o,float r,float rag){vec2 d=(p-o)/r;float v=1.-length(d*vec2(.9,1.25));
v=max(v,.82-length((d-vec2(.72,-.12))*vec2(1.1,1.5)));v=max(v,.78-length((d+vec2(.78,.16))*vec2(1.,1.6)));
v=max(v,.72-length((d-vec2(.3,.42))*vec2(1.4,1.4)));v=max(v,.45-length((d-vec2(1.35,-.26))*vec2(.9,1.9)));
return v*1.25+rag-1.1*smoothstep(-.18,-.62,d.y);}
void main(){vec2 c=floor(vUv*grid),p=c*unit;float sy=mix(1.9,.55,streak);
vec2 a=vec2(p.x*1.15-t*.018,p.y*sy*1.25+climb*1.5),b=vec2(p.x*2.1-t*.009+7.,p.y*sy*2.4+climb*.7);
float near=fbm(a+.55*fbm(a*1.7+t*.01)),far=fbm(b+.4*fbm(b*1.4));
vec2 sz=grid*unit;float tall=step(sz.x,sz.y),rag=(fbm(p*6.+vec2(-t*.02,climb*2.))-.5)*1.15,k=mix(1.,.62,tall);
#define AT(ax,ay) vec2((mod(ax+t*.0022+.25,1.5)-.25)*sz.x,(ay)*sz.y-climb*.8)
float cu=puff(p,AT(mix(.82,.56,tall),mix(.56,.37,tall)),.17*k,rag);cu=max(cu,puff(p,AT(mix(.6,.49,tall),mix(.88,.735,tall)),.105*k,rag));cu=max(cu,puff(p,AT(.03,mix(.36,.43,tall)),.13*k,rag));
if(cu>0.)near=max(near,.45+.30*min(cu,1.));
// shots: a ring of vapour, then a hole that slowly closes. h = x, y, ring age, hole strength
for(int i=0;i<6;i++){vec4 h=holes[i];if(h.w<=0.&&h.z>=1.)continue;float d=length(p-h.xy)+(n(p*24.+float(i)*7.)-.5)*.06;
float o=h.w*smoothstep(.15,.08,d);near=mix(near,.12,o);far=mix(far,.2,o);
float v=(1.-h.z)*smoothstep(.04,0.,abs(d-.02-.17*sqrt(h.z)));if(v>.03)near=max(near,.5+.3*v);}
vec2 sc=c+floor(vec2(0.,climb*14.));float st=step(.9965,hs(sc))*(.35+.65*hs(sc+9.));
gl_FragColor=vec4(near,far,st*(.75+.25*sin(t*1.5+hs(sc)*40.)),hs(c+31.));}`;
const DRAW = `precision highp float;varying vec2 vUv;uniform sampler2D cells,ship;uniform vec2 grid;uniform float gone,cover,white,edge,night,unit;uniform vec4 moon;uniform vec3 met;
float bay(vec2 c){vec2 m=mod(c,4.);float x=m.x,y=m.y;float a=mod(x,2.),b=mod(y,2.),d=floor(x/2.),e=floor(y/2.);
return (4.*mod(2.*a+3.*b-4.*a*b+0.,4.)+mod(2.*d+3.*e-4.*d*e,4.)+.5)/16.;}
float sq(vec2 f,float s){vec2 d=abs(f-.5);return step(max(d.x,d.y),s*.5);}
void main(){vec2 g=vUv*grid,c=floor(g),f=fract(g),uv=(c+.5)/grid;vec4 k=texture2D(cells,uv);float y=uv.y*mix(1.,.42,edge);
if(k.a<gone){gl_FragColor=vec4(0.);return;}
vec3 day=mix(vec3(.50,.71,1.),vec3(.18,.43,.96),smoothstep(0.,.5,y));day=mix(day,vec3(.07,.24,.76),smoothstep(.4,1.05,y));
vec3 dusk=mix(vec3(.17,.26,.58),vec3(.075,.125,.36),smoothstep(0.,.5,y));dusk=mix(dusk,vec3(.028,.05,.175),smoothstep(.4,1.05,y));
float b=bay(c),fade=1.;vec3 paper=mix(vec3(.9647,.9765,1.),vec3(.0471,.0824,.2118),night);
vec3 col=mix(day,dusk,night);
if(night>.01){col+=vec3(.78,.86,1.)*k.b*sq(f,.62)*smoothstep(.3,1.,night);
vec2 q=(c+.5-moon.xy*grid)*unit;float R=moon.z,d=length(q)/R;
col+=vec3(.20,.27,.52)*floor(clamp(1.-(d-1.)/1.5,0.,1.)*4.+b)/4.*.55*step(1.,d)*night;
if(d<1.){float cr=0.;cr=max(cr,step(length(q/R-vec2(-.34,.28)),.24));cr=max(cr,step(length(q/R-vec2(.30,-.10)),.17));cr=max(cr,step(length(q/R-vec2(-.18,-.46)),.15));cr=max(cr,step(length(q/R-vec2(.36,.47)),.11));
float sh=floor(clamp((dot(q/R,vec2(-.55,.6))+.75)*.9,0.,1.)*3.+b)/3.;vec3 m=mix(vec3(.66,.72,.90),vec3(.98,.97,.90),sh);m=mix(m,m*vec3(.82,.85,.92),cr);col=mix(col,m,sq(f,.94)*moon.w);}
if(met.z>0.&&met.z<1.){vec2 dir=normalize(vec2(-.86,-.5)),h=(met.xy*grid)*unit+dir*met.z*.62,v=(c+.5)*unit-h;float a=dot(v,-dir),w=abs(dot(v,vec2(-dir.y,dir.x)));
float tail=.24*smoothstep(0.,.25,met.z);if(a>-.004&&a<tail&&w<unit*.75)col=mix(col,vec3(.94,.96,1.),(1.-a/tail)*(1.-smoothstep(.7,1.,met.z))*sq(f,.8)*night);}}
col+=.035*sq(f,.42);
float far=smoothstep(.5,.8,k.g+cover*.6-.10*smoothstep(.45,.8,y))*fade;float fs=floor(far*3.+b)/3.;col=mix(col,mix(vec3(.72,.85,1.),vec3(.24,.33,.66),night),sq(f,.25+.4*fs)*step(.01,fs)*.5);
float near=smoothstep(.47,.72,k.r+cover+.13*(1.-smoothstep(0.,.5,y))-.10*smoothstep(.5,.85,y))*fade;float ns=floor(near*4.+b)/4.;
float up=smoothstep(.47,.72,texture2D(cells,uv+vec2(-2.,6.)/grid).r+cover)*fade;float under=clamp(up*1.15-near*.35,0.,1.);
vec3 cl=mix(mix(vec3(.80,.90,1.),vec3(1.),ns),vec3(.70,.83,1.),under*.75),cn=mix(mix(vec3(.27,.35,.66),vec3(.58,.67,.92),ns),vec3(.17,.24,.52),under*.85)*mix(.62,1.,smoothstep(.04,.42,uv.y));
col=mix(col,mix(cl,cn,night),sq(f,.3+.56*ns)*step(.01,ns)*(.45+.5*ns));
vec4 s=texture2D(ship,uv);if(s.a>.02){vec3 p=s.rgb/max(s.a,.001);float e=dot(p,vec3(.25,.5,.25)),m=e*(1.+e*.32)/(1.+e*1.0);p*=1.32*m/max(e,.001);p=pow(clamp(p,0.,1.),vec3(.4545));float bl=max(0.,p.b-max(p.r,p.g)-.06);p.r-=bl*.55;p.g+=bl*.10;float l=dot(p,vec3(.3,.59,.11));
col=mix(col,p*mix(.80,.9,l),smoothstep(.1,.5,s.a));col=mix(col,min(p*1.06,1.),sq(f,.78)*smoothstep(.1,.5,s.a));}
float w=max(white*(1.55+.6*k.r)-.45,edge*smoothstep(.74,1.,uv.y+.10*(k.r-.4)));
if(b<w)col=mix(col,paper,max(sq(f,.86),step(.55,w-b)));
if(w>=1.)col=paper;
gl_FragColor=vec4(col,1.);}`;

export function createSky(canvas, { reduce = false, on = () => {} } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 200); cam.position.z = 20;
  // reflections: bright sky above, soft blue haze below, one strip light
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.10,.22,.62),vec3(.55,.72,1.),smoothstep(-.5,.25,n.y));c=mix(c,vec3(.95,.98,1.1),smoothstep(.25,.9,n.y));c+=5.*smoothstep(.93,.97,dot(n,normalize(vec3(-.5,.7,.5))));gl_FragColor=vec4(c,1.);}' })));
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(env, .02).texture; pm.dispose();

  const sun = new THREE.DirectionalLight('#FFF7EC', 2.5); sun.position.set(-5, 9, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const hemi = new THREE.HemisphereLight('#BFD6FF', '#2A55D8', .8), DAY = new THREE.Color('#FFF7EC'), MOON = new THREE.Color('#C9D8FF'); scene.add(sun, hemi);

  // shots: tracer bolts that curve from the nose to the target, then a puff of pixels
  const lit = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), bolts = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .95), lit); m.visible = false; scene.add(m); return { m, on: false }; });
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lit, 84), bit = Array.from({ length: 84 }, () => ({ life: 0 })); bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  let nextBit = 0, nextHole = 0; const holes = Array.from({ length: 6 }, () => ({ age: 99 })), obj = new THREE.Object3D();

  const { g: ship, flames } = buildPlane(), rig = new THREE.Group(); ship.position.z = .3; rig.add(ship); scene.add(rig);
  // wing lights, only at night
  const lamps = [['#FF5A5A', -1], ['#5CFFA0', 1]].map(([c, d]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: c })); m.position.set(d * 3.5, .6, 2.85); m.visible = false; ship.add(m); return m; });
  let dark = 0, metAt = 3, met = -1;

  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), post = new THREE.Scene(); quad.frustumCulled = false; post.add(quad);
  const shipRT = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cellRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const cellsMat = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: CELLS, blending: THREE.NoBlending, depthTest: false, uniforms: { grid: { value: new THREE.Vector2() }, t: { value: 0 }, climb: { value: 0 }, streak: { value: 0 }, unit: { value: 0 }, holes: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) } } });
  const drawMat = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: DRAW, blending: THREE.NoBlending, depthTest: false, uniforms: { cells: { value: cellRT.texture }, ship: { value: shipRT.texture }, grid: { value: new THREE.Vector2() }, white: { value: 0 }, edge: { value: 0 }, gone: { value: 0 }, cover: { value: 0 }, night: { value: 0 }, unit: { value: 0 }, moon: { value: new THREE.Vector4(.8, .8, .085, 1) }, met: { value: new THREE.Vector3(0, 0, -1) } } });
  drawMat.premultipliedAlpha = true;

  let cellPx = 5, W = 0, H = 0, small = false, vw = 1, vh = 1;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    small = W <= 820; const dpr = Math.min(devicePixelRatio || 1, 2), cell = W < 560 ? 3 : small ? 4 : 5;
    cellPx = cell; const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    r.setPixelRatio(1); r.setSize(cols * cell * dpr, rows * cell * dpr, false);
    canvas.style.width = cols * cell + 'px'; canvas.style.height = rows * cell + 'px';
    const q = 3; shipRT.setSize(cols * q, rows * q); cellRT.setSize(cols, rows);
    cam.aspect = cols / rows; cam.updateProjectionMatrix(); vh = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z; vw = vh * cam.aspect;
    cellsMat.uniforms.grid.value.set(cols, rows); drawMat.uniforms.grid.value.set(cols, rows);
    cellsMat.uniforms.unit.value = drawMat.uniforms.unit.value = 1 / Math.min(rows, 170);
  }

  // poses. Rest: three-quarter view, nose toward the panel. Away: seen from behind, climbing.
  const q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), rad = Math.PI / 180;
  const REST = q(24 * rad, -72 * rad, -38 * rad), AWAY = q(38 * rad, 0, -8 * rad);
  const s = { time: 0, climb: 0, mx: 0, my: 0, tx: 0, ty: 0, boost: 0, wantBoost: 0, go: -1, roll: 1, foot: false, aim: 0, wantAim: 0, hold: 0, kick: 0, queue: [], paused: reduce, raf: 0, last: 0, done: null };
  const tmp = new THREE.Quaternion();

  function draw() {
    const p = s.go < 0 ? 0 : s.go, turn = smooth(0, .42, p), fly = smooth(.2, .8, p), b = Math.max(s.boost, smooth(0, .15, p));
    ship.rotation.z = s.roll < 1 ? smooth(0, 1, s.roll) * Math.PI * 2 : 0;
    const span = s.foot ? (small ? Math.min(vw * .8, vh * .5) : Math.min(vw * .38, vh * .7)) : small ? Math.min(vw * .88, vh * .6) : Math.min(vw * .47, vh * .77), base = span / 7.4;
    const homeX = s.foot ? (small ? vw * .04 : vw * .245) : small ? vw * .05 : -vw * .125, homeY = s.foot ? (small ? vh * .27 : vh * .0) : small ? vh * .13 : vh * .1, bob = Math.sin(s.time * .9) * .09;
    rig.position.set(lerp(homeX, 0, smooth(.05, .5, p)) + s.mx * (s.foot ? (s.mx > 0 ? .9 : .45) : .22) * (1 - turn), lerp(homeY + bob - s.my * (s.foot ? .75 : .16), vh * .06, turn) + Math.pow(fly, 2) * vh * .22 - Math.sin(clamp(p / .3) * Math.PI) * vh * .035, 0);
    rig.scale.setScalar(base * lerp(1, .02, Math.pow(fly, .8)));
    tmp.copy(REST).slerp(AWAY, turn); rig.quaternion.copy(tmp);
    rig.quaternion.premultiply(q((s.my * .10 + b * -.05 * (1 - turn)) , s.mx * .16 * (1 - turn), (Math.sin(s.time * .7) * .025 - s.mx * .05) * (1 - turn)));
    if (s.aim) rig.quaternion.premultiply(q(0, 0, s.aim * (1 - turn)));
    if (s.kick > .001) { const n = nose(); rig.position.x -= Math.cos(n.a) * s.kick * .22; rig.position.y -= Math.sin(n.a) * s.kick * .22; }
    flames.forEach((f, i) => { const k = .45 + b * 1.15 + turn * 1.3 + Math.sin(s.time * 31 + i * 2) * .05; f.scale.set(1, k, 1); f.material.opacity = .55 + .4 * b; });
    const u = cellsMat.uniforms; u.t.value = s.time; u.climb.value = s.climb; u.streak.value = smooth(.15, .6, p);
    const nu = drawMat.uniforms; nu.night.value = dark; nu.moon.value.set(s.foot ? (small ? .82 : .5) : small ? .84 : .8, (s.foot ? (small ? -2 : .67) : small ? .73 : .8) - (1 - dark) * .55 - s.climb * .35, s.foot ? .07 : .085, Math.min(1, dark * 1.6)); nu.met.value.z = met;
    sun.intensity = lerp(2.5, 1.35, dark); sun.color.lerpColors(DAY, MOON, dark); hemi.intensity = lerp(.8, .5, dark); scene.environmentIntensity = lerp(1, .42, dark); lamps.forEach((m, i) => { m.visible = dark > .5 && (s.paused || (s.time * .8 + i * .5) % 1 < .62); });
    const d = drawMat.uniforms; d.white.value = smooth(.4, .78, p); d.edge.value = s.foot ? 1 : 0; d.gone.value = p >= 1 ? 2 : smooth(.8, 1, p) * 1.01; d.cover.value = .12 * Math.sin(smooth(.15, .7, p) * Math.PI) ;
    r.setRenderTarget(shipRT); r.setClearColor(0, 0); r.clear(); r.render(scene, cam);
    quad.material = cellsMat; r.setRenderTarget(cellRT); r.render(post, flat);
    quad.material = drawMat; r.setRenderTarget(null); r.render(post, flat);
  }
  /* ----- playing with the plane ----- */
  const world = (x, y) => { const g = cellsMat.uniforms.grid.value; return V((x / (g.x * cellPx) - .5) * vw, (.5 - y / (g.y * cellPx)) * vh, 0); };
  function nose() { rig.updateMatrixWorld(true); const a = ship.localToWorld(V(0, -.1, -4.1)), b = ship.localToWorld(V(0, 0, 3)); return { a: Math.atan2(a.y - b.y, a.x - b.x), tip: a, tail: b }; }
  function over(x, y) { const p = world(x, y), n = nose(), a = n.tip.setZ(0), b = n.tail.setZ(0), ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq()); return a.add(ab.multiplyScalar(t)).distanceTo(p) < rig.scale.x * (.45 + 1.5 * t); }
  function hit(to) {
    on('hit', clamp(to.x / vw + .5) * 2 - 1);
    const u = cellsMat.uniforms, g = u.grid.value, h = holes[nextHole]; h.age = 0; h.i = nextHole; nextHole = (nextHole + 1) % 6;
    u.holes.value[h.i].set((to.x / vw + .5) * g.x * u.unit.value, (to.y / vh + .5) * g.y * u.unit.value, 0, 0);
    for (let i = 0; i < 14; i++) { const b = bit[nextBit], a = Math.random() * 6.283, v = 1 + Math.random() * 2.6; nextBit = (nextBit + 1) % 84; Object.assign(b, { x: to.x, y: to.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, size: .07 + Math.random() * .11 }); }
  }
  function play(dt) {
    s.aim += (s.wantAim - s.aim) * (1 - Math.exp(-dt * 9)); s.kick *= Math.exp(-dt * 11);
    if (s.hold > 0 && (s.hold -= dt) <= 0) s.wantAim = 0; if (!s.wantAim && Math.abs(s.aim) < .0005) s.aim = 0;
    s.queue = s.queue.filter(o => {
      if ((o.wait -= dt) > 0) return true;
      const n = nose(), free = bolts.filter(b => !b.on).slice(0, 2), d = Math.hypot(o.to.x - n.tip.x, o.to.y - n.tip.y); s.kick = 1; on('shot', clamp(n.tip.x / vw + .5) * 2 - 1);
      free.forEach((b, i) => { const k = (i ? 1 : -1) * .16, off = V(-Math.sin(n.a) * k, Math.cos(n.a) * k, 0), from = n.tip.clone().add(off); Object.assign(b, { on: true, t: -i * .05, time: clamp(d / 20, .24, .55), from, mid: from.clone().add(V(Math.cos(n.a), Math.sin(n.a), 0).multiplyScalar(d * .45)), to: o.to, last: i === free.length - 1 }); });
      return false;
    });
    bolts.forEach(b => {
      if (!b.on) return; b.t += dt / b.time; b.m.visible = b.t > 0 && b.t < 1;
      if (b.t >= 1) { b.on = false; if (b.last) hit(b.to); return; } if (b.t <= 0) return;
      const at = t => V(0, 0, 0).addScaledVector(b.from, (1 - t) * (1 - t)).addScaledVector(b.mid, 2 * t * (1 - t)).addScaledVector(b.to, t * t), p = at(b.t); b.m.position.copy(p); b.m.lookAt(at(Math.min(1, b.t + .03))); b.m.scale.setScalar(small ? .75 : 1);
    });
    let any = false; bit.forEach((b, i) => { if (b.life > 0) { any = true; b.life -= dt * 1.5; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 2.2 * dt; b.vy = b.vy * (1 - 2.2 * dt) - .9 * dt; } const k = b.life > 0 ? b.size * Math.min(1, b.life * 2) : 0; obj.position.set(b.x || 0, b.y || 0, .5); obj.scale.setScalar(k); obj.updateMatrix(); bits.setMatrixAt(i, obj.matrix); }); bits.visible = any; if (any) bits.instanceMatrix.needsUpdate = true;
    holes.forEach(h => { if (h.age > 8) return; h.age += dt; const v = cellsMat.uniforms.holes.value[h.i]; v.z = Math.min(1, h.age / .8); v.w = h.age > 8 ? 0 : smooth(0, .18, h.age) * (1 - smooth(2.5, 7.5, h.age)); });
  }
  function calm() { s.queue = []; s.aim = s.wantAim = s.hold = s.kick = 0; bolts.forEach(b => { b.on = b.m.visible = false; }); bit.forEach(b => { b.life = 0; }); bits.visible = false; holes.forEach(h => { h.age = 99; }); cellsMat.uniforms.holes.value.forEach(v => { v.z = 1; v.w = 0; }); }

  function step(dt) {
    s.time += dt; play(dt);
    if (dark > .9) { if (met >= 0) { met += dt / .9; if (met >= 1) { met = -1; metAt = s.time + 5 + Math.random() * 7; } } else if (s.time > metAt && s.go < 0) { met = .001; drawMat.uniforms.met.value.set(.35 + Math.random() * .6, .78 + Math.random() * .2, 0); } } if (s.roll < 1) s.roll = Math.min(1, s.roll + dt / 1.1); const k = 1 - Math.exp(-dt * 4);
    s.mx += (s.tx - s.mx) * k; s.my += (s.ty - s.my) * k; s.boost += (s.wantBoost - s.boost) * k;
    if (s.go >= 0) { s.go = Math.min(1, s.go + dt / 2.2); s.climb += dt * 3.4 * smooth(.08, .45, s.go) * (1 - .8 * smooth(.6, 1, s.go)); }
    if (s.go >= .8 && s.reveal) { const f = s.reveal; s.reveal = null; f(); }
    draw(); if (s.go >= 1 && s.done) { const f = s.done; s.done = null; stop(); f(); }
  }
  function loop(now) { s.raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - (s.last || now)) / 1000); s.last = now; step(dt); }
  function start() { if (!s.raf) { s.last = 0; s.raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(s.raf); s.raf = 0; }
  size(); draw(); if (!s.paused) start();
  const onSize = () => { if (!canvas.isConnected) return; canvas.style.width = canvas.style.height = ''; size(); draw(); };
  addEventListener('resize', onSize);
  return {
    point(x, y) { if (!s.paused) { s.tx = x; s.ty = y; } },
    night(v) { dark = v; if (!s.raf) draw(); },
    boost(on) { s.wantBoost = on ? 1 : 0; },
    pause(on) { s.paused = on; on ? stop() : start(); },
    // x and y are pixels from the canvas corner; without them it fires straight ahead
    fire(x, y) {
      if (s.paused || s.go >= 0 || s.queue.length > 2) return false; const n = nose(), to = x == null ? n.tip.clone().add(V(Math.cos(n.a), Math.sin(n.a), 0).multiplyScalar(vw * .28)).setZ(0) : world(x, y);
      const want = Math.atan2(to.y - rig.position.y, to.x - rig.position.x) - (n.a - s.aim); s.wantAim = clamp(Math.atan2(Math.sin(want), Math.cos(want)), -.8, .8); s.hold = .9; s.queue.push({ to, wait: .1 }); return true;
    },
    over(x, y) { return over(x, y); },
    launch(onReveal) { s.wantAim = 0; s.go = 0; s.reveal = onReveal; s.tx = s.ty = 0; start(); return new Promise(f => s.done = f); },
    // move the same canvas between the gate and the footer
    place(el, foot) { el.prepend(canvas); s.foot = foot; calm(); Object.assign(s, { go: -1, climb: 0, boost: 0, wantBoost: 0, tx: 0, ty: 0 }); onSize(); },
    roll() { if (s.roll >= 1) { s.roll = 0; if (s.paused) { s.roll = 1; } else on('roll', 0); } },
    skip() { if (s.go >= 0) s.go = 1; },
    reset() { Object.assign(s, { go: -1, climb: 0, boost: 0, wantBoost: 0 }); size(); draw(); if (!s.paused) start(); }
  };
}
