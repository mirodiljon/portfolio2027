/*
  3D sahnalar. three.js r159 (UMD) yuklangandan keyin Sahna.boshla(THREE) chaqiriladi.
  1-qism: render. Kadr keng yorqinlik oralig‘ida chiziladi, keyin AO (tirqish soyasi), poldagi aks,
  bloom (nur yoyilishi) va rang o‘tkazish qo‘shiladi.
  O‘lchov birligi: 1 = 1 sm.
*/
'use strict';
window.Sahna = (() => {
  let T;                       // THREE
  const M = {};                // materiallar
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = () => document.documentElement.dataset.mode !== 'light';
  const small = () => innerWidth < 700;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ease = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
  const TAU = Math.PI * 2, Q = Math.PI / 2;

  /* ---------- Shader bo‘laklari ---------- */
  // Yorqinlik 8 bitli kadrga siqib yoziladi (enc) va oxirgi bosqichda ochiladi (dec): qirralar silliq chiqadi
  const ENC = 'vec3 enc(vec3 c){c=max(c,vec3(0.));return sqrt(c/(1.+max(c.r,max(c.g,c.b))));}\n';
  const DEC = 'vec3 dec(vec3 c){c*=c;return c/max(1.-max(c.r,max(c.g,c.b)),.015);}\n';
  const IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
  function chunks() {
    const C = T.ShaderChunk, n = small() ? 9 : 20, b = small() ? 6 : 12;
    C.colorspace_pars_fragment += '\n' + ENC + DEC + IGN;
    C.colorspace_fragment = 'gl_FragColor.rgb=enc(gl_FragColor.rgb)+(ign(gl_FragCoord.xy)-.5)/255.;';
    // tuman balandlik bo‘yicha: faqat poldagi aksni so‘ndirish uchun ishlatiladi
    C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=abs(dot(viewMatrix[1].xyz,mvPosition.xyz)+cameraPosition.y);\n#endif';
    C.fog_fragment = '#ifdef USE_FOG\n{float f=smoothstep(fogNear,fogFar,vFogDepth);gl_FragColor.rgb*=1.-f;gl_FragColor.a*=1.-f;}\n#endif';
    // soya: jism polga yaqin joyda o‘tkir, uzoqlashgan sari yumshoq
    C.shadowmap_pars_fragment = C.shadowmap_pars_fragment
      .replace('float getShadow(', `
      vec2 spin(int i,float n,float f){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996323+f;return r*vec2(cos(t),sin(t));}
      float soft(sampler2D m,vec2 sz,float L,vec3 c){
        float f=ign(gl_FragCoord.xy)*6.2831853,b=0.,k=0.,w=max(L*.07,2./sz.x);
        for(int i=0;i<${b};i++){float d=unpackRGBAToDepth(texture2D(m,c.xy+spin(i,${b}.,f)*w));if(d<c.z){b+=d;k+=1.;}}
        if(k<.5)return 1.;
        float p=clamp((c.z-b/k)*L,1.3/sz.x,.05),s=0.;
        for(int i=0;i<${n};i++)s+=step(c.z,unpackRGBAToDepth(texture2D(m,c.xy+spin(i,${n}.,f)*p)));
        return s/${n}.;
      }
      float getShadow(`)
      .replace('#if defined( SHADOWMAP_TYPE_PCF )', '#if defined( SHADOWMAP_TYPE_PCF )\nshadow=soft(shadowMap,shadowMapSize,shadowRadius,shadowCoord.xyz);\n#elif defined( ESKI )');
  }

  /* ---------- Studiya: metallar aks ettiradigan chiroqlar ---------- */
  function studio(r, night) {
    const s = new T.Scene(), V = 'varying vec3 d;varying vec2 q;void main(){d=position;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const col = (c, k) => new T.Color(c).multiplyScalar(k);
    const dome = (a, b, c) => s.add(new T.Mesh(new T.SphereGeometry(40, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: a }, b: { value: b }, c: { value: c } }, vertexShader: V, fragmentShader: 'varying vec3 d;uniform vec3 a,b,c;void main(){float y=normalize(d).y;gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.45)),1.);}' })));
    const lamp = (w, h, x, y, z, c, k, e = .22) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: col(c, k) }, e: { value: new T.Vector2(e, e * w / h) } }, vertexShader: V, fragmentShader: 'varying vec2 q;uniform vec3 c;uniform vec2 e;void main(){vec2 u=smoothstep(vec2(0.),min(e,.5),q)*smoothstep(vec2(0.),min(e,.5),1.-q);gl_FragColor=vec4(c,u.x*u.y);}' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    if (night) {
      dome(col('#33424f', .62), col('#2c3843', .7), col('#0c1218', .6));
      lamp(17, 9, -5, 17, 5, '#f6faff', 11);           // asosiy softbox, tepada
      lamp(13, 8, 10, 10, 14, '#dbe9f3', 3.4, .45);    // oldingi yumshoq panel: pichoq va old yuzlar uchun
      lamp(9, 6, -14, 7, 12, '#cfe2ee', 2.4, .45);
      lamp(10, 4.6, -1, 10.5, 16, '#e6f1f8', 4.6, .42);
      lamp(22, 9, -5, -7.5, 17, '#cfe0ea', 2.7, .48);    // poldan qaytgan yorug‘lik
      lamp(5, 9, 13, -6, 13, '#8fe2ff', 2.6, .45);
      lamp(2.4, 22, -18, 5, 1, '#d9f1ff', 12, .3);     // chap tik chiroq
      lamp(1.6, 20, 16, 6, -9, '#7fe4ff', 17, .3);     // orqa o‘ng: muz-ko‘k
      lamp(22, 1.3, -3, 8, -17, '#dff3ff', 14, .3);    // orqa gorizontal chiziqlar
      lamp(22, .8, -3, 11.5, -17, '#dff3ff', 8, .3);
      lamp(13, 7, 3, 16.5, -14, '#e4f1f9', 3.6, .46);    // orqa-tepa panel: yotiq yuzlarga yumshoq aks
      lamp(1.4, 10, 17, 2, 7, '#ff6a26', 8, .3);       // iliq kontur
    } else {
      dome(col('#ffffff', 1.05), col('#e6edf2', .85), col('#b9c4cc', .62));
      lamp(16, 8, -5, 17, 6, '#ffffff', 5);
      lamp(2.4, 20, -18, 5, 2, '#ffffff', 5, .3);
      lamp(1.6, 18, 16, 6, -9, '#d4f3ff', 6, .3);
      lamp(18, 1.2, -3, 8, -17, '#ffffff', 5, .3);
      for (const [w, h, x, y, z] of [[3.4, 26, -14, 4, 11], [3.4, 26, 14, 4, 12], [26, 2.6, 0, 1.6, -19], [26, 2.4, 0, 2, 19]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: V, fragmentShader: 'void main(){gl_FragColor=vec4(.05,.06,.075,1.);}' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    }
    const p = new T.PMREMGenerator(r), t = p.fromScene(s, 0, .1, 100).texture; p.dispose(); return t;
  }
  const env = r => { const k = dark() ? 'n' : 'd'; return r.env[k] ||= studio(r, k === 'n'); };

  /* ---------- Kadrdan keyingi ishlov ---------- */
  let FX = null;
  // kanvas chetiga yaqinlashganda pol nuri so‘nadi: s — chap, o‘ng, yuqori, past (ulush)
  const SOFT = 'float soft(vec2 u,vec4 s){vec4 k=clamp(vec4(u.x,1.-u.x,1.-u.y,u.y)/max(s,vec4(1e-4)),0.,1.);k=k*k*(3.-2.*k);return k.x*k.y*k.z*k.w;}';
  function effects() {
    const V = 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', v2 = () => ({ value: new T.Vector2() }), v4 = () => ({ value: new T.Vector4() }), t = () => ({ value: null }), n = k => ({ value: k });
    const mk = (uniforms, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader: 'varying vec2 q;\n' + fragmentShader, depthTest: false, depthWrite: false, blending: T.NoBlending, ...o });
    const VIEW = 'uniform sampler2D tD;uniform vec4 pj;uniform vec2 nf;float far(vec2 u){return nf.x*nf.y/(nf.y-(nf.y-nf.x)*texture2D(tD,u).r);}vec3 at(vec2 u){float z=far(u);return vec3((u*2.-1.+pj.zw)*pj.xy*z,-z);}\n';
    FX = {
      ao: mk({ tD: t(), pj: v4(), nf: v2(), px: v2(), R: n(1), pr: v2() }, VIEW + `uniform vec2 px,pr;uniform float R;
        void main(){
          float d0=texture2D(tD,q).r;if(d0>=.99999){gl_FragColor=vec4(1.);return;}
          vec3 P=at(q),a=at(q+vec2(px.x,0.))-P,b=P-at(q-vec2(px.x,0.)),c=at(q+vec2(0.,px.y))-P,d=P-at(q-vec2(0.,px.y));
          vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
          vec2 g=mod(floor(gl_FragCoord.xy),4.);float f=(g.x*4.+g.y)/16.*6.2831853+g.y*1.3,S=0.,R2=R*R;vec2 rs=min(pr*R/-P.z,vec2(.14));
          for(int i=0;i<11;i++){float k=(float(i)+.5)/11.,t=k*19.+f;vec3 v=at(q+vec2(cos(t),sin(t))*k*rs)-P;float vv=dot(v,v),h=max(R2-vv,0.)/R2;S+=h*h*h*max((dot(v,N)-.0025*-P.z)/(sqrt(vv)+.02*R),0.);}
          gl_FragColor=vec4(vec3(clamp(1.-S*2.3/11.,0.,1.)),1.);
        }`),
      blur: mk({ tA: t(), tD: t(), pj: v4(), nf: v2(), px: v2(), R: n(1) }, VIEW + `uniform sampler2D tA;uniform vec2 px;uniform float R;
        void main(){float z=far(q),s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 u=q+(vec2(float(i),float(j))-1.5)*px;float k=max(0.,1.-abs(far(u)-z)/(R*.6))+.001;s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(s/w);}`),
      pick: mk({ tS: t(), px: v2(), th: n(1) }, `uniform sampler2D tS;uniform vec2 px;uniform float th;
        vec3 one(vec2 u){vec4 s=texture2D(tS,u);if(s.a<.004)return vec3(0.);vec3 c=dec(min(s.rgb/s.a,vec3(1.)))*s.a;float b=max(c.r,max(c.g,c.b)),k=clamp(b-th+.4,0.,.8);k=k*k/1.6;return min(c*max(k,b-th)/max(b,1e-3),vec3(12.));}
        void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec3 c=one(q+(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)*px);float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`),
      down: mk({ tS: t(), px: v2() }, 'uniform sampler2D tS;uniform vec2 px;void main(){vec3 s=texture2D(tS,q).rgb*4.;for(int i=0;i<4;i++)s+=texture2D(tS,q+(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)*px).rgb;gl_FragColor=vec4(s/8.,1.);}'),
      up: mk({ tS: t(), px: v2(), k: n(1) }, `uniform sampler2D tS;uniform vec2 px;uniform float k;void main(){vec3 s=texture2D(tS,q+vec2(-2.,0.)*px).rgb+texture2D(tS,q+vec2(2.,0.)*px).rgb+texture2D(tS,q+vec2(0.,-2.)*px).rgb+texture2D(tS,q+vec2(0.,2.)*px).rgb;
        s+=2.*(texture2D(tS,q+px).rgb+texture2D(tS,q-px).rgb+texture2D(tS,q+vec2(px.x,-px.y)).rgb+texture2D(tS,q+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(s/12.*k,1.);}`, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true }),
      out: mk({ tS: t(), tA: t(), tB: t(), tR: t(), tD: t(), pj: v4(), nf: v2(), up: v4(), ka: n(1), kb: n(1), kr: n(0), ex: n(1), lite: n(0), sf: v4() }, VIEW + `
        uniform sampler2D tS,tA,tB,tR;uniform vec4 up,sf;uniform float ka,kb,kr,ex,lite;
        ${SOFT}
        vec3 film(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
        vec3 rgb(vec3 c){return mix(1.055*pow(c,vec3(.41666))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
        void main(){
          vec4 s=texture2D(tS,q);float a=s.a,ao=mix(1.,texture2D(tA,q).r,ka);vec3 c=a>.003?dec(min(s.rgb/a,vec3(1.))):vec3(0.);
          float l=max(c.r,max(c.g,c.b));ao=mix(ao,1.,smoothstep(1.2,3.,l));c*=ao;a=1.-(1.-a)*mix(1.,ao,.8*soft(q,sf));
          if(kr>0.){vec3 P=at(q);float y=dot(up,vec4(P,1.)),m=(1.-smoothstep(.02,.09,abs(y)))*soft(q,sf);if(m>0.){float h=textureLod(tR,q,4.).a;vec4 r=textureLod(tR,q,mix(4.6,1.1,smoothstep(.05,.95,h)));vec3 k=dec(min(r.rgb/max(r.a,.02),vec3(1.)))*r.a*r.a;float fr=.26+.74*pow(1.-clamp(dot(normalize(-P),up.xyz),0.,1.),2.6);c=(c*s.a+k*fr*kr*m)/max(a,.0001);a=max(a,clamp(max(k.r,max(k.g,k.b))*fr*kr*m*2.2,0.,1.)*m);c=min(c,vec3(24.));}}
          vec3 o=rgb(film(c*ex))*a,b=rgb(film(texture2D(tB,q).rgb*kb));o=1.-(1.-o)*(1.-b*mix(1.,.55,lite));
          a=max(a,max(o.r,max(o.g,o.b)));gl_FragColor=vec4(clamp(o+(ign(gl_FragCoord.xy)-.5)/255.*a,0.,1.),clamp(a,0.,1.));
        }`)
    };
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    FX.tri = new T.Mesh(g, FX.out); FX.tri.frustumCulled = false; FX.scene = new T.Scene(); FX.scene.add(FX.tri); FX.cam = new T.Camera();
    FX.one = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); FX.one.needsUpdate = true; FX.nul = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); FX.nul.needsUpdate = true;
  }
  const pass = (r, m, to) => { FX.tri.material = m; r.setRenderTarget(to); r.render(FX.scene, FX.cam); };

  function renderer(canvas) {
    const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, stencil: false, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setClearColor(0x000000, 0); r.autoClear = false;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.env = {}; r.sets = new Map(); FX || effects();
    return r;
  }
  // bir xil o‘lchamli sahnalar bitta kadr to‘plamidan foydalanadi, eskisi xotiradan chiqariladi
  function targets(r, W, H) {
    const k = W + 'x' + H; let s = r.sets.get(k); if (s) { r.sets.delete(k); r.sets.set(k, s); return s; }
    const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { depthBuffer: false, ...o }), hw = W / 2, hh = H / 2;
    s = { main: rt(W, H, { depthBuffer: true, samples: Math.min(4, r.capabilities.maxSamples || 4), depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }), ao: rt(hw, hh), ab: rt(hw, hh), mips: [] };
    for (let i = 1; i < 7 && Math.min(W, H) >> i > 5; i++) s.mips.push(rt(W >> i, H >> i, { type: T.HalfFloatType }));
    s.free = () => { for (const q of [s.main, s.ao, s.ab, s.mir, ...s.mips]) q && q.dispose(); };
    r.sets.set(k, s); for (const [n, q] of r.sets) if (r.sets.size > 3 && n !== k) { q.free(); r.sets.delete(n); }
    return s;
  }
  const FLIP = { m: null };
  function shoot(r, v, W, H) {
    const s = targets(r, W, H), c = v.cam, P = c.projectionMatrix.elements, F = FX, U = F.out.uniforms, night = dark(), rich = slow < 2;
    r.setRenderTarget(s.main); r.clear(); r.render(v.scene, c); r.shadowMap.needsUpdate = false;
    // polda aks: sahna ag‘darilib yana bir marta, kichikroq kadrga chiziladi
    const mir = v.mirror && rich;
    if (mir) {
      if (!s.mir) s.mir = new T.WebGLRenderTarget(W >> 1, H >> 1, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
      FLIP.m ||= new T.Matrix4().makeScale(1, -1, 1); const f = v.scene.fog, sun = v.sun, hid = (v.noMirror || []).filter(o => o.visible);
      for (const o of hid) o.visible = false; v.scene.scale.y = -1; f.near = 0; f.far = v.mirror; sun && sun.shadow.matrix.multiply(FLIP.m);
      r.setRenderTarget(s.mir); r.clear(); r.render(v.scene, c);
      for (const o of hid) o.visible = true; v.scene.scale.y = 1; f.near = 1e8; f.far = 1e9; sun && sun.shadow.matrix.multiply(FLIP.m); v.scene.updateMatrixWorld();
    }
    const set = m => { const u = m.uniforms; u.tD.value = s.main.depthTexture; u.pj.value.set(1 / P[0], 1 / P[5], P[8], P[9]); u.nf.value.set(c.near, c.far); return u; };
    if (rich && v.ao) {
      const R = v.ao, u = set(F.ao); u.px.value.set(1 / W, 1 / H).multiplyScalar(1.5); u.R.value = R; u.pr.value.set(P[0] / 2, P[5] / 2); pass(r, F.ao, s.ao);
      const w = set(F.blur); w.tA.value = s.ao.texture; w.px.value.set(2 / W, 2 / H); w.R.value = R; pass(r, F.blur, s.ab);
    }
    const m = s.mips; F.pick.uniforms.tS.value = s.main.texture; F.pick.uniforms.px.value.set(.75 / W, .75 / H); F.pick.uniforms.th.value = night ? 1 : 1.6; pass(r, F.pick, m[0]);
    for (let i = 1; i < m.length; i++) { const u = F.down.uniforms; u.tS.value = m[i - 1].texture; u.px.value.set(.5 / m[i].width, .5 / m[i].height); pass(r, F.down, m[i]); }
    for (let i = m.length - 1; i > 0; i--) { const u = F.up.uniforms; u.tS.value = m[i].texture; u.px.value.set(.5 / m[i].width, .5 / m[i].height); u.k.value = .82; pass(r, F.up, m[i - 1]); }
    set(F.out); U.tS.value = s.main.texture; U.tA.value = rich && v.ao ? s.ab.texture : F.one; U.tB.value = m[0].texture; U.tR.value = mir ? s.mir.texture : F.nul;
    const e = c.matrixWorld.elements; U.up.value.set(e[1], e[5], e[9], e[13]); U.kr.value = mir ? (night ? .85 : .5) : 0; U.kb.value = (v.bloom ?? 1) * (night ? .085 : .04); U.ex.value = (v.ex || 1) * (night ? 1.18 : .92); U.lite.value = night ? 0 : 1; U.ka.value = night ? .95 : .85; U.sf.value.copy(v.soft);
    r.setRenderTarget(null); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setScissorTest(true); FX.tri.material = F.out; r.render(FX.scene, FX.cam); r.setScissorTest(false);
  }

  /* ---------- Yorug‘lik va pol ---------- */
  // size: soya qamraydigan yarim kenglik (sm), (x, z): markazi
  function aimSun(v, size, x = 0, z = 0) {
    const d = v.sun, l = v.sunDir, k = d.shadow.camera; d.position.set(x + size * l[0], size * l[1], z + size * l[2]); d.target.position.set(x, 0, z);
    Object.assign(k, { left: -size, right: size, top: size, bottom: -size, near: size * .1, far: size * 3 }); k.updateProjectionMatrix();
    d.shadow.radius = .23; d.shadow.bias = -.0004; d.shadow.normalBias = size / d.shadow.mapSize.x * 1.7; v.rim.position.set(x + size * .7, size * .5, z - size * .9); v.fresh = true;
  }
  function lights(v, size = 60, key = 3, dir = [-.5, .95, .5], map = 0) {
    const d = v.sun = new T.DirectionalLight('#fff6ea', key), b = v.rim = new T.DirectionalLight('#8fe6ff', 1), n = map || (small() ? 1024 : 2048);
    d.castShadow = true; d.shadow.mapSize.set(n, n); v.scene.add(d, d.target, b); v.key = key; v.sunDir = dir; aimSun(v, size); return d;
  }
  // Pol: yorug‘lik dog‘i, soyalar, o‘lchov to‘ri va robot chiroqlarining nuri. Chetlari sahifa rangiga singib ketadi
  function floor(v, o = {}) {
    const V4 = () => ({ value: new T.Vector4(0, 0, 0, 1) });
    const U = v.pool = { fa: { value: new T.Color() }, fl: { value: new T.Color() }, fr: { value: new T.Vector4(o.x || 0, o.z || 0, o.rx || 30, o.rz || o.rx || 30) }, fs: { value: .85 }, fg: { value: new T.Vector2(o.grid || 0, o.gridK ?? 1) }, fk: { value: o.k ?? 1 }, tN: { value: noise2D() }, ice: { value: new T.Color() }, h1: V4(), hk: { value: new T.Vector4(0, 0, 0, 40) }, sf: { value: v.soft }, sz: { value: v.px }, ...o.uni };
    const m = new T.ShadowMaterial({ transparent: true, fog: false });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW;void main() {vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vW;uniform vec3 fa,fl,ice;uniform vec4 fr,h1,hk,sf;uniform float fs,fk;uniform vec2 fg,sz;${SOFT}uniform sampler2D tN;${o.pars || ''}
        void main() {`).replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `
        vec2 p=(vW.xz-fr.xy)/fr.zw;float d=dot(p,p),pool=exp(-d*2.2)*fk,sh=(1.-getShadowMask())*fs,edge=exp(-d*1.1),n=texture2D(tN,vW.xz*.021).b,L=0.;
        vec3 c=fa*(.84+.32*n)*pool*(1.-sh),g0=vec3(0.);float a=1.-(1.-min(pool,1.))*(1.-sh*.75*edge);
        if(fg.x>0.){vec2 g=vW.xz/fg.x,w=fwidth(g),e=abs(fract(g-.5)-.5)/w;vec2 G=g/5.,e5=abs(fract(G-.5)-.5)/fwidth(G);L=max((1.-min(min(e.x,e.y),1.))*.42*clamp(.35/max(w.x,w.y)-.6,0.,1.),1.-min(min(e5.x,e5.y),1.));}
        // robotning old nuri va datchik to‘lqini; hk: old kuch, to‘lqin kuchi, vaqt, to‘siqgacha masofa
        if(hk.x+hk.y>0.){vec4 h=h1;float k=hk.x;vec2 q=vW.xz-h.xy;float r=length(q)+.001,co=dot(q/r,h.zw);
          g0+=ice*k*smoothstep(.35,.98,co)*exp(-r/11.)*smoothstep(0.,1.6,r)*(.8+.4*n)*(1.-sh*.6);
          float w=fract(r/6.-hk.z),ring=smoothstep(0.,.06,w)*(1.-smoothstep(.08,.3,w));g0+=ice*hk.y*ring*smoothstep(.93,.965,co)*smoothstep(1.,4.,r)*(1.-smoothstep(hk.w-2.,hk.w,r))*exp(-r/22.)*(.12+L*2.6);}
        float l=L*edge*fg.y*(1.-sh*.7);c+=fl*l;a=max(a,l*.55);c+=g0;a=max(a,min(max(g0.r,max(g0.g,g0.b))*1.4,.92));
        ${o.body || ''}
        gl_FragColor=vec4(c/max(a,.001),a*soft(gl_FragCoord.xy/sz,sf));`);
    };
    m.customProgramCacheKey = () => 'pol' + (o.key || '');
    const f = new T.Mesh(new T.PlaneGeometry(o.size || 600, o.size || 600), m); f.rotation.x = -Q; f.receiveShadow = true; f.renderOrder = -5; f.frustumCulled = false; v.scene.add(f); v.ground = f; (v.noMirror ||= []).push(f);
    return f;
  }

  /* ---------- Ko‘rinishlar: har bir 3D sahna faqat ekranda turganda chiziladi ---------- */
  const views = new Set();
  let raf = 0, last = 0, lab = null;
  // qurilma sekin bo‘lsa sifat pog‘onama-pog‘ona tushadi: 0 to‘liq, 1 o‘rtacha, 2 tejamkor
  let slow = 0, frames = 0, span = 0, bad = 0;
  const dprMax = () => { const d = devicePixelRatio || 1; return small() ? Math.min(d, [2.2, 1.6, 1.2][slow]) : Math.min(Math.max(d, 1.3), [1.8, 1.3, 1][slow]); };
  function pace(gap) {
    if (gap > 900) { frames = span = 0; return; }
    frames++; span += gap; if (span < 1200) return;
    bad = span / frames > 36 ? bad + 1 : 0; frames = span = 0;
    if (bad > 1 && slow < 2) { slow++; bad = 0; for (const v of views) if (v.built && (v.on || v.r)) v.refresh(); }
  }

  function tick(now) {
    raf = 0; let any = false; if (!calm.matches) pace(now - last);
    const dt = clamp((now - last) / 1000, .001, .05); last = now; let one = false;
    for (const v of views) if (v.on && v.ready) {
      // tinch turgan sahna faqat bir marta chiziladi, bir kadrda bittadan ko‘p emas
      if (v.rest) { if (!v.dirty) continue; any = true; if (one) continue; one = true; }
      any = true; const still = calm.matches || v.rest; if (still && !v.dirty) continue;
      // har bir sahnaning o‘z soati bor: to‘xtab turib, davom etganda model sakrab ketmaydi
      if (!still) v.time += dt; const moved = v.update ? v.update(still ? 0 : dt, v.time) : false;
      if (moved || v.dirty) { v.dirty = false; paint(v); }
    }
    if (any) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  function paint(v) {
    const r = v.r || lab, W = v.px.x, H = v.px.y, k = v.canvas; if (W < 8 || H < 8) return; if (!v.drawn) { v.drawn = true; k.classList.add('drawn'); }
    r.shadowMap.needsUpdate = !!v.fresh || !v.still && (slow < 2 || (v.n = !v.n)); v.fresh = false;   // soya faqat harakat bo‘lsa yangilanadi
    if (v.r) { shoot(r, v, W, H); return; }
    // bitta umumiy WebGL konteksti: sahna chiziladi, so‘ng kerakli kanvasga ko‘chiriladi
    const c = lab.domElement; if (c.width < W || c.height < H) lab.setSize(Math.max(c.width, W), Math.max(c.height, H), false);
    // kanvas o‘lchami faqat yangi kadr tayyor bo‘lganda o‘zgaradi: orada bo‘sh joy ko‘rinib qolmaydi
    shoot(lab, v, W, H); if (k.width !== W || k.height !== H) { k.width = W; k.height = H; } else v.ctx.clearRect(0, 0, W, H); v.ctx.drawImage(c, 0, c.height - H, W, H, 0, 0, W, H);
    if (v.hem || v.foot) hem(v.ctx, v.hem, v.foot, ...v.vis);
  }

  // karusel plastinasida sahnaning chap cheti matn tomonga, pastki cheti tugmalar tomonga asta so‘nadi
  function hem(x, l, b, W, H) {
    x.globalCompositeOperation = 'destination-out';
    for (const [k, line, box] of [[l, [0, 0, W * l, 0], [0, 0, W * l, H]], [b, [0, H, 0, H - H * b], [0, H - H * b, W, H * b]]]) {
      if (!k) continue; const g = x.createLinearGradient(...line); for (const [s, a] of [[0, 1], [.25, .86], [.5, .5], [.75, .14], [1, 0]]) g.addColorStop(s, `rgba(0,0,0,${a})`);
      x.fillStyle = g; x.fillRect(...box);
    }
    if (b) x.fillRect(0, H, W, 99);
    x.globalCompositeOperation = 'source-over';
  }

  // el ichida kanvas ochadi. build(v) sahnani birinchi ko‘ringanda quradi
  function view(el, build, own = false) {
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); el.prepend(canvas);
    const v = { el, canvas, on: false, dirty: true, rest: false, time: 0, scene: new T.Scene(), cam: new T.PerspectiveCamera(26, 1, 1, 600), built: false, ready: false, w: 0, h: 0, ao: 1.2, soft: new T.Vector4(), px: new T.Vector2(1, 1) };
    v.scene.fog = new T.Fog(0x000000, 1e8, 1e9);
    if (own) v.r = renderer(canvas);
    else { if (!lab) { lab = renderer(document.createElement('canvas')); lab.setSize(16, 16, false); } v.ctx = canvas.getContext('2d'); }
    const size = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      // o‘lcham 16 pikselga yaxlitlanadi: qo‘shni sahnalar bitta kadr to‘plamini ishlatadi
      const d = dprMax(), W = Math.ceil(w * d / 16) * 16, H = Math.ceil(h * d / 16) * 16; v.w = W / d; v.h = H / d; v.dpr = d; canvas.style.width = v.w + 'px'; canvas.style.height = v.h + 'px'; v.px.set(W, H); v.vis = [w * d, h * d];
      // sahifa chetiga tegmagan tomonda pol so‘nib boradi, kesik chiziq ko‘rinmaydi. Karusel plastinasida faqat matn tomoni so‘nadi
      const b = el.getBoundingClientRect(), card = el.closest('.card'), box = card || el.matches('.arena'); v.soft.set(card ? (card.clientWidth - w > 40 ? .13 : 0) : box || b.left < 3 ? 0 : .13, box || b.right > innerWidth - 18 ? 0 : .13, own ? 0 : .2, own || el.matches('.arena') ? 0 : .24); const part = card && card.clientWidth - w > 40; v.hem = card && innerWidth > 1023 && v.fade ? v.fade[+!part] : 0; v.foot = card && v.toe && (part || innerWidth < 1024) ? v.toe : 0;
      if (v.r) v.r.setSize(W, H, false); else if (!v.on && v.drawn && Math.abs(canvas.width / canvas.height - W / H) > .03) v.drawn = false;
      if (v.built) { v.cam.aspect = v.w / v.h; v.fit && v.fit(w, h); v.cam.updateProjectionMatrix(); v.dirty = v.fresh = true; if (v.on) wake(); }
    };
    v.refresh = () => { if (v.built) size(); };
    const ro = new ResizeObserver(size); ro.observe(el);
    const start = () => {
      v.built = true; build(v); size(); skin(v); const r = v.r || lab, go = () => { v.ready = true; v.dirty = v.fresh = true; el.classList.add('live'); v.onReady && v.onReady(); if (v.on) wake(); };
      // shaderlar orqa fonda tayyorlanadi, sahifa qotib qolmaydi
      try { r.setRenderTarget(targets(r, v.px.x, v.px.y).main); const p = r.compileAsync(v.scene, v.cam); r.setRenderTarget(null); Promise.race([p, new Promise(k => setTimeout(k, 4000))]).then(go, go); } catch { go(); }
    };
    let near = false, mode = null;
    // ekrandan chiqqan sahna xotirani bo‘shatadi. Karuselda uning o‘rnida kichik surati qoladi
    const drop = () => {
      const s = mode === null || !v.drawn ? 0 : Math.min(1, 640 / canvas.width);
      if (!s) canvas.width = canvas.height = 1;
      else if (s < 1) { const k = document.createElement('canvas'); k.width = canvas.width * s; k.height = canvas.height * s; k.getContext('2d').drawImage(canvas, 0, 0, k.width, k.height); canvas.width = k.width; canvas.height = k.height; v.ctx.drawImage(k, 0, 0); }
      v.scene.traverse(o => { const h = o.isDirectionalLight && o.shadow; if (h && h.map) { h.map.dispose(); h.map = null; } });
    };
    const turn = on => {
      v.on = on;
      if (on && !v.built) start();
      else if (on && !own) size();
      else if (!on && v.built && !own) drop();
      if (on) { v.dirty = v.fresh = true; wake(); }
    };
    const seen = es => { near = es[es.length - 1].isIntersecting; if (mode === null) turn(near); };
    // karuseldagi sahnani karusel boshqaradi: 2 harakatda, 1 bitta kadrda tinch, 0 o‘chiq, null odatdagidek (ekranga chiqsa yonadi)
    v.stage = m => { if (m === mode) return; mode = m; v.rest = m === 1; const on = m === null ? near : m > 0; if (on !== v.on) turn(on); else if (on) wake(); };
    // bo‘sh vaqtda oldindan tayyorlash: birinchi chaqiruvda quriladi, keyingisida bitta surati olinadi. Hammasi bitgan bo‘lsa true
    v.prepare = () => { if (!v.built) start(); else if (v.ready && !v.drawn && !v.on) { size(); v.update && v.update(0, v.time); paint(v); drop(); } return !!v.drawn; };
    // sahifa boshqa sayt ichida ochilganda chegara faqat root ko‘rsatilsa ishlaydi
    let io; try { io = new IntersectionObserver(seen, { root: document, rootMargin: '160px' }); } catch { io = new IntersectionObserver(seen, { rootMargin: '160px' }); }
    io.observe(el);
    views.add(v);
    return v;
  }
  const poke = v => { v.dirty = v.fresh = true; if (v.on) wake(); };
  const skin = v => {
    const n = dark(); v.scene.environment = env(v.r || lab);
    if (v.sun) { v.sun.intensity = v.key * (n ? 1 : .8); v.rim.intensity = n ? .32 : .25; }
    if (v.pool) { v.pool.fa.value.set(n ? '#46545f' : '#ffffff').multiplyScalar(n ? .8 : .95); v.pool.fl.value.set(n ? '#6fdcff' : '#3f6f86').multiplyScalar(n ? .16 : .5); v.pool.fs.value = n ? .93 : .5; v.pool.ice.value.set(n ? '#6fdcff' : '#0b9ec4').multiplyScalar(n ? 1.1 : .55); }
    v.theme && v.theme(n);
  };
  const retheme = () => { tint(); for (const v of views) if (v.built) { skin(v); poke(v); if (!v.on) v.drawn = false; } };

  // sahnadagi nuqtani ekran pikseliga o‘tkazish
  const _p = {};
  const toPx = (v, p) => { const q = (_p.a ||= new T.Vector3()).copy(p).project(v.cam); return [(q.x + 1) / 2 * v.w, (1 - q.y) / 2 * v.h]; };
  // ekran nuqtasidan gorizontal tekislikka (y balandlikda)
  function toFloor(v, x, y, up = 0) {
    const o = (_p.o ||= new T.Vector3()).setFromMatrixPosition(v.cam.matrixWorld), d = (_p.d ||= new T.Vector3()).set(x / v.w * 2 - 1, 1 - y / v.h * 2, .5).unproject(v.cam).sub(o).normalize(), k = (up - o.y) / d.y;
    return { x: o.x + d.x * k, z: o.z + d.z * k };
  }

  /* ================= 2-qism: materiallar va detal yig‘uvchi ================= */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  const rng = (s = 7) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tile = (d, w, h, srgb) => { const t = new T.DataTexture(d, w, h || w); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  // bitta shovqin teksturasi: rg = mayda donadorlik normali, b = dog‘lar, a = cho‘tka izi
  let NOISE = null;
  function noise2D() {
    if (NOISE) return NOISE; const N = 256, R = rng(11), h = new Float32Array(N * N), b = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) h[i] = R();
    const sm = k => { const o = h.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += o[(y + j + N) % N * N + (x + i + N) % N]; h[y * N + x] = lerp(o[y * N + x], s / 9, k); } }; sm(.75);
    for (let o = 4, a = .5; o <= 32; o *= 2, a *= .55) { const g = Array.from({ length: o * o }, R), q = u => u * u * (3 - 2 * u); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * o, w = y / N * o, i = u | 0, j = w | 0, fu = q(u - i), fw = q(w - j), G = (m, n) => g[n % o * o + m % o]; b[y * N + x] += a * lerp(lerp(G(i, j), G(i + 1, j), fu), lerp(G(i, j + 1), G(i + 1, j + 1), fu), fw); } }
    const line = Array.from({ length: N }, R).map((v, i, A) => (A[(i + N - 1) % N] + v * 2 + A[(i + 1) % N]) / 4), mean = line.reduce((p, q) => p + q) / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, c = (a, e) => h[(e + N) % N * N + (a + N) % N]; d[i * 4] = clamp(128 + (c(x + 1, y) - c(x - 1, y)) * 210, 0, 255); d[i * 4 + 1] = clamp(128 + (c(x, y + 1) - c(x, y - 1)) * 210, 0, 255); d[i * 4 + 2] = clamp((b[i] - .15) * 235, 0, 255); d[i * 4 + 3] = clamp(128 + (line[x] - mean) * 330, 0, 255); }
    return NOISE = tile(d, N);
  }
  // karbon to‘qimasi (2×2 tvil): normal va rang
  let CARBON = null;
  function carbon() {
    if (CARBON) return CARBON; const N = 256, C = N / 4, n = new Uint8Array(N * N * 4), c = new Uint8Array(N * N * 4), R = rng(5), fib = Array.from({ length: N }, () => R() - .5);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = x / C | 0, j = y / C | 0, up = (i + j) % 4 < 2, u = x / C - i, v = y / C - j, run = up ? ((i + j) % 4 + (0)) : ((i + j) % 4 - 2), t = up ? (v + ((i + j) % 2 ? 1 : 0)) / 2 : (u + ((i + j) % 2 ? 1 : 0)) / 2;
      const across = ((up ? u : v) - .5) * 1.15 + fib[up ? x : y] * .22, along = (t - .5) * .95, nx = up ? across : along, ny = up ? along : across, l = Math.hypot(nx, ny, 1), k = (y * N + x) * 4, g = (up ? 26 : 15) + fib[up ? x : y] * 9 + (Math.min(up ? Math.min(u, 1 - u) : Math.min(v, 1 - v), .12) - .12) * 90;
      n[k] = 128 + nx / l * 127; n[k + 1] = 128 + ny / l * 127; n[k + 2] = 128 + 127 / l; n[k + 3] = 255; c[k] = clamp(g, 2, 255); c[k + 1] = clamp(g * 1.05, 2, 255); c[k + 2] = clamp(g * 1.14, 2, 255); c[k + 3] = 255;
    }
    return CARBON = { n: tile(n, N), c: tile(c, N, N, true) };
  }

  // Bo‘yoqlar: c rang, m metall, r g‘adir-budurlik, g donadorlik, b cho‘tka izi
  const F = {
    abs: { c: '#15181b', r: .5, g: .5 }, ti: { c: '#c3c9ce', m: 1, r: .33, g: .22, b: .34 }, grey: { c: '#8d969d', r: .46, g: .4 }, white: { c: '#e2e7ea', r: .38, g: .25 }, chip: { c: '#17191c', r: .6, g: .7 }, res: { c: '#111315', r: .42 }, cap: { c: '#b19468', r: .5, g: .3 },
    tin: { c: '#cfd4d8', m: 1, r: .28, g: .5 }, steel: { c: '#c3c9ce', m: 1, r: .27, g: .15, b: .5 }, dsteel: { c: '#666d74', m: 1, r: .34, g: .3, b: .4 }, alu: { c: '#cdd2d7', m: 1, r: .38, g: .8 }, cut: { c: '#e4e8eb', m: 1, r: .18, b: .35 }, can: { c: '#d6dade', m: 1, r: .22, g: .12 },
    ano: { c: '#23272c', m: .85, r: .36, g: .7 }, blk: { c: '#0e1012', m: .4, r: .44, g: .6 }, org: { c: '#ff6d12', m: .55, r: .36, g: .5 }, ice: { c: '#5fc6e6', m: .92, r: .3, g: .5 },
    gold: { c: '#f3bb60', m: 1, r: .24 }, brass: { c: '#d9ab52', m: 1, r: .28, b: .5 }, cop: { c: '#d78553', m: 1, r: .36, b: .6 }, rub: { c: '#0f1113', r: .86, g: 1 }, fr4: { c: '#2b2a1c', r: .7, g: .4 }, black: { c: '#030405', r: .95 }, blue: { c: '#0f4f8f', r: .42, g: .3 }, red: { c: '#c3201c', r: .42, g: .3 }
  };
  const dye = c => ({ c, r: .42, g: .25 });

  // nur qo‘shiladigan (additive) qatlamlar uchun aralashtirish
  let ADD = null;
  // datchik panjarasi: to‘qilgan sim
  function net() {
    const N = 128, n = 4, c = cv(N, N), x = c.getContext('2d'), g = N / n; x.lineWidth = g * .3;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const up of [0, 1]) { const h = (i + j) % 2 === up, L = up ? '#e6eaed' : '#7c858c'; x.fillStyle = L; h ? x.fillRect(i * g, j * g + g * .34, g, g * .32) : x.fillRect(i * g + g * .34, j * g, g * .32, g); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t;
  }

  function materials() {
    ADD = { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
    // mayda detallar bitta meshda: rang va sirt xossalari har bir nuqtada saqlanadi
    M.v = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); const U = { tN: { value: noise2D() } };
    M.v.onBeforeCompile = s => {
      s.uniforms.tN = U.tN;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP;attribute float aB;varying vec4 vP;varying float vB;varying vec3 vO,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP;vB=aB;vO=position;vQ=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tN;uniform mat3 normalMatrix;varying vec4 vP;varying float vB;varying vec3 vO,vQ;')
        .replace('#include <roughnessmap_fragment>', 'vec3 aq=abs(vQ);bool ty=aq.y>max(aq.x,aq.z),tx=aq.x>aq.z;vec2 uq=ty?vO.xz:tx?vO.zy:vO.xy;vec4 n0=texture2D(tN,uq*1.15);float roughnessFactor=clamp(vP.y*(.86+.28*texture2D(tN,uq*.17+.31).b),.045,1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vP.x;')
        .replace('#include <normal_fragment_maps>', `vec3 t1=(!ty&&tx)?vec3(0.,0.,1.):vec3(1.,0.,0.),t2=ty?vec3(0.,0.,1.):vec3(0.,1.,0.);vec2 gr=(n0.rg-.5)*vP.z*.42;normal=normalize(normal+normalMatrix*(t1*gr.x+t2*gr.y));
          if(vP.w!=0.){float bb=vP.w<0.?length(vO.xz):vB;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 gd=(dFdx(bb)*r1+dFdy(bb)*r2)/(abs(dt)<1e-9?1e-9:dt);float gl=length(gd);if(gl>.001)normal=normalize(normal-gd/gl*(texture2D(tN,vec2(bb*.62,(uq.x+uq.y)*.5)).a+texture2D(tN,vec2(bb*2.3,(uq.x-uq.y)*1.9)).a-1.004)*abs(vP.w)*.5);}`);
    };
    const c = carbon();
    M.cf = new T.MeshPhysicalMaterial({ map: c.c, normalMap: c.n, normalScale: new T.Vector2(.55, .55), roughness: .5, metalness: .4, clearcoat: .5, clearcoatRoughness: .14 });
    const glow = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color().setRGB(r, g, b) });
    Object.assign(M, { gl: glow(.9, 3.4, 4.4), hot: glow(5, 1.05, .1), org: glow(4.4, 1.5, .12), wht: glow(3.6, 4, 4.4), red: glow(4, .12, .08), grn: glow(.25, 3.4, .7), glow: glow(.5, 1.7, 2.2) });
    M.dim = new T.MeshStandardMaterial({ color: '#8b979f', roughness: .3 });
    // qoplam: alfa rang yorqinligiga mos bo‘lishi kerak, aks holda shaffof joy qorayadi
    const cover = (m, k) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `gl_FragColor.a=${k};`); }; m.customProgramCacheKey = () => k; return m; }, PEAK = 'max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))';
    M.smoke = cover(new T.MeshStandardMaterial({ color: '#0a0e12', roughness: .06, metalness: 0, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide }), `max(opacity,min(${PEAK}*1.2,1.))`);
    M.glass = cover(new T.MeshStandardMaterial({ color: '#000000', roughness: .04, metalness: 0, transparent: true, depthWrite: false, ...ADD }), `min(${PEAK}*1.5,1.)`);
    M.net = new T.MeshStandardMaterial({ map: net(), transparent: true, depthWrite: false, metalness: .9, roughness: .35 });
    M.dish = new T.MeshStandardMaterial({ color: '#05070a', roughness: .06, metalness: .2 });
    // konsept loyihalar uchun gologramma: qirrasi yorug‘, ichi shaffof
    M.holo = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, ...ADD, uniforms: { c: { value: new T.Color() }, t: { value: 0 }, k: { value: 1 }, lite: { value: 0 } },
      vertexShader: 'varying vec3 n,e,w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n,e,w;uniform vec3 c;uniform float t,k,lite;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.4),g=clamp(length(fwidth(n))*1.5-.08,0.,1.),l=.5+.5*sin(w.y*34.-t*3.),s=smoothstep(.965,1.,sin(w.y*.55-t*1.1));float a=(.05+f*.3+g*1.05+s*.2)*(.78+.22*l)*k;if(lite>.5){a=min(a*.95,.9);gl_FragColor=vec4(enc(c)*a,a);}else{vec3 o=enc(c*a);gl_FragColor=vec4(o,min(max(o.r,max(o.g,o.b))*1.5,1.));}}'
    });
    M.mask = new T.MeshBasicMaterial({ colorWrite: false, transparent: true });    // gologrammaning faqat eng oldingi yuzi ko‘rinadi
    M.line = new T.LineBasicMaterial({ color: '#7fe4ff', transparent: true, opacity: .9, depthWrite: false });
    M.dark = new T.MeshStandardMaterial({ color: '#0c0f12', roughness: .5 });
    M.seal = new T.MeshStandardMaterial({ color: '#05070a', roughness: .05, metalness: .1 });
    tint();
  }
  // faqat nur beradigan qatlam: rang c, kuchi k; body — uv (q) bo‘yicha qoplama f ni hisoblaydi
  const rays = (body = '', o = {}) => new T.ShaderMaterial({
    ...ADD, transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color(o.c || '#6fdcff') }, k: { value: o.k ?? 1 }, t: { value: 0 }, lite: LITE, ...o.uni },
    vertexShader: 'varying vec2 q;varying vec3 n,e,w;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;w=position;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 q;varying vec3 n,e,w;uniform vec3 c;uniform float k,t,lite;${o.pars || ''}void main(){float f=1.;${body}vec3 rr=enc(c*f*k);float al=min(max(rr.r,max(rr.g,rr.b))*1.5,1.);if(lite>.5)rr*=mix(.42,.8,clamp(1.-rr.b/max(rr.r,.001),0.,1.));gl_FragColor=vec4(rr,al);}`
  });
  const LITE = { value: 0 };
  const tint = () => { const n = dark(), h = M.holo; M.glass.envMapIntensity = n ? 1 : .32; h.uniforms.c.value.set(n ? '#58cdf2' : '#0a6d8f').multiplyScalar(n ? 1.15 : .8); h.uniforms.lite.value = LITE.value = n ? 0 : 1; h.blendDst = h.blendDstAlpha = n ? T.OneFactor : T.OneMinusSrcAlphaFactor; M.line.color.set(n ? '#7fe4ff' : '#04607f').multiplyScalar(n ? 1.7 : 1); };

  /* ---------- Geometriya: qirralari silliqlangan jismlar ---------- */
  // {p: nuqtalar, n: normallar, i: indekslar, b: cho‘tka koordinatasi}
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  function boxG(w, h, d, b = .03) {
    const x = w / 2, y = h / 2, z = d / 2, p = [], n = [], B = [], I = []; b = Math.max(0, Math.min(b, x * .8, y * .8, z * .8));
    const A = [[0, 1, 2, x, y, z], [1, 2, 0, y, z, x], [2, 0, 1, z, x, y]], id = {};
    for (const [a, u, v, da, du, dv] of A) for (const s of [-1, 1]) { const k = p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0], m = [0, 0, 0]; q[a] = s * da; q[u] = i * (du - b); q[v] = j * (dv - b); m[a] = s; id[[a, s * 1, a === 0 ? s : u === 0 ? i : j, a === 1 ? s : u === 1 ? i : j, a === 2 ? s : u === 2 ? i : j]] = p.length / 3; p.push(...q); n.push(...m); B.push(q[a === 2 ? 1 : 2]); } s > 0 ? I.push(k, k + 1, k + 2, k, k + 2, k + 3) : I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    if (!b) return { p, n, i: I, b: B };
    const g = (a, s) => id[[a, s[a], ...s]], tri = (a, c, e, s) => { const P = k => V3(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), m = P(c).sub(P(a)).cross(P(e).sub(P(a))); m.dot(V3(...s)) > 0 ? I.push(a, c, e) : I.push(a, e, c); };
    for (const [a, u, v] of A) for (const i of [-1, 1]) for (const j of [-1, 1]) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[a] = -1; s1[a] = 1; s0[u] = s1[u] = i; s0[v] = s1[v] = j; const o = [0, 0, 0]; o[u] = i; o[v] = j; tri(g(u, s0), g(v, s0), g(u, s1), o); tri(g(v, s0), g(v, s1), g(u, s1), o); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const s = [i, j, k]; tri(g(0, s), g(1, s), g(2, s), s); }
    return { p, n, i: I, b: B };
  }
  // aylanma jism: pts = [[r, y], ...] pastdan yuqoriga tashqi tomondan; har bir burchak b ga silliqlanadi
  function turnG(pts, seg = 28, b = .03, arc = TAU, from = 0) {
    const L = [], n0 = pts.length, D = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]);
    pts.forEach((q, i) => { if (!i || i === n0 - 1 || b <= 0) { L.push(q); return; } const a = pts[i - 1], c = pts[i + 1], d = Math.min(b, D(a, q) * .45), e = Math.min(b, D(q, c) * .45); L.push([q[0] + (a[0] - q[0]) * d / D(a, q), q[1] + (a[1] - q[1]) * d / D(a, q)], [q[0] + (c[0] - q[0]) * e / D(q, c), q[1] + (c[1] - q[1]) * e / D(q, c)]); });
    const p = [], n = [], B = [], I = [], nor = i => { const a = L[i], c = L[i + 1], l = D(a, c) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; };
    const rows = []; for (let i = 0; i < L.length - 1; i++) { const bevel = b > 0 && i % 2 === 1, m = nor(i), a = bevel && i > 0 ? nor(i - 1) : m, c = bevel && i + 2 < L.length ? nor(i + 1) : m; rows.push([L[i], a, L[i + 1], c]); }
    for (const [a, na, c, nc] of rows) { const k = p.length / 3; for (let s = 0; s <= seg; s++) { const t = from + s / seg * arc, C = Math.sin(t), S = Math.cos(t); for (const [q, m] of [[a, na], [c, nc]]) { p.push(q[0] * C, q[1], q[0] * S); n.push(m[0] * C, m[1], m[0] * S); B.push(Math.abs(m[1]) > .6 ? q[0] : q[1]); } if (s < seg) { const j = k + s * 2; if (a[0] > 1e-5) I.push(j, j + 2, j + 1); if (c[0] > 1e-5 || a[0] > 1e-5) I.push(j + 1, j + 2, j + 3); } } }
    return { p, n, i: I, b: B };
  }
  const cylG = (r, h, seg, b = .03, r2 = r) => turnG([[0, 0], [r, 0], [r2, h], [0, h]], seg, b);
  // yassi detal: kontur (teshiklari bilan) h balandlikka ko‘tariladi, qirrasi b
  function slabG(shape, h, b = .035, seg = 10) {
    const { shape: S, holes } = shape.extractPoints(seg), p = [], n = [], B = [], I = [], clean = a => a.filter((q, i) => q.distanceTo(a[(i + 1) % a.length]) > 1e-4); let out = clean(S); if (T.ShapeUtils.isClockWise(out)) out.reverse(); const C = [out, ...holes.map(a => { a = clean(a); if (!T.ShapeUtils.isClockWise(a)) a.reverse(); return a; })];
    const inset = C.map(a => a.map((q, i) => { const m = a.length, u = a[(i + m - 1) % m], w = a[(i + 1) % m], d1 = [q.x - u.x, q.y - u.y], d2 = [w.x - q.x, w.y - q.y], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], s = b / Math.max(k, .45); return new T.Vector2(q.x + (n1[0] + n2[0]) * s, q.y + (n1[1] + n2[1]) * s); }));
    const F3 = T.ShapeUtils.triangulateShape(inset[0], inset.slice(1)), all = inset.flat();
    for (const [y, s] of [[h, 1], [0, -1]]) { const k = p.length / 3; for (const q of all) { p.push(q.x, y, -q.y); n.push(0, s, 0); B.push(q.y); } for (const f of F3) s > 0 ? I.push(k + f[0], k + f[1], k + f[2]) : I.push(k + f[0], k + f[2], k + f[1]); }
    C.forEach((a, ci) => { const m = a.length, N = a.map((q, i) => { const w = a[(i + 1) % m], l = q.distanceTo(w); return [(w.y - q.y) / l, -(w.x - q.x) / l]; });
      for (let i = 0; i < m; i++) { const j = (i + 1) % m, e = N[i], sm = o => { const c = e[0] * o[0] + e[1] * o[1]; if (c < .78) return e; const x = e[0] + o[0], y = e[1] + o[1], l = Math.hypot(x, y); return [x / l, y / l]; }, na = sm(N[(i + m - 1) % m]), nb = sm(N[j]), k = p.length / 3;
        for (const [q, w, u] of [[a[i], inset[ci][i], na], [a[j], inset[ci][j], nb]]) for (const [y, v, f] of [[0, w, -1], [b, q, 0], [h - b, q, 0], [h, w, 1]]) { p.push(v.x, y, -v.y); n.push(f ? 0 : u[0], f, f ? 0 : -u[1]); B.push(y); }
        for (let r = 0; r < 3; r++) I.push(k + r, k + 4 + r, k + 5 + r, k + r, k + 5 + r, k + 1 + r); } });
    return { p, n, i: I, b: B };
  }
  const fromBuf = g => { const p = [...g.attributes.position.array], n = [...g.attributes.normal.array], i = g.index ? [...g.index.array] : p.length ? Array.from({ length: p.length / 3 }, (_, k) => k) : []; return { p, n, i, b: new Array(p.length / 3).fill(0) }; };

  // konturlar
  function rrect(w, d, r = .1, cut = false) {
    const s = new T.Shape(), x = w / 2, y = d / 2; r = Math.min(r, x, y) || .001; s.moveTo(-x + r, -y); s.lineTo(x - r, -y);
    cut ? s.lineTo(x, -y + r) : s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); cut ? s.lineTo(x - r, y) : s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); cut ? s.lineTo(-x, y - r) : s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); cut ? s.lineTo(-x + r, -y) : s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
  }
  const poly = (pts, closed = true) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); closed && s.closePath(); return s; };
  const holed = (s, ...list) => { for (const h of list) { const p = new T.Path(); if (h.length === 3) p.absarc(h[0], h[1], h[2], 0, TAU, true); else if (h.length === 5) { const [x, y, w, d, r] = h, q = rrect(w, d, r).getPoints(5).map(a => new T.Vector2(a.x + x, a.y + y)); p.setFromPoints(q.reverse()); } else p.setFromPoints(h[0].map(a => new T.Vector2(...a))); s.holes.push(p); } return s; };
  const arc = (x, y, r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  const hexa = r => Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6) * r, Math.sin(i * TAU / 6) * r]);

  /* ---------- Yig‘uvchi: yuzlab mayda detal bir nechta meshga birlashadi ---------- */
  const COL = {}, lin = c => COL[c] ||= (() => { const q = new T.Color(c); return [q.r, q.g, q.b]; })();
  let ATLAS = null;
  function atlas() {
    if (ATLAS) return ATLAS; const c = cv(2048, 1024), x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    ATLAS = { c, x, t, px: 2, py: 2, row: 0, m: new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
    return ATLAS;
  }
  function kit() {
    const G = {}, X = [new T.Matrix4()], q = new T.Vector3(), N3 = new T.Matrix3(), E = new T.Euler(), qt = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3();
    const top = () => X[X.length - 1], mat = (x = 0, y = 0, z = 0, r) => { const m = new T.Matrix4(); E.set(...(r || [0, 0, 0])); m.compose(P.set(x, y, z), qt.setFromEuler(E), S.set(1, 1, 1)); return m; };
    const put = (g, f, m) => {
      const key = f.mat || 'v', b = G[key] ||= { p: [], n: [], c: [], a: [], b: [], u: [], i: [] }, k = b.p.length / 3, W = top().clone(); if (m) W.multiply(m); N3.getNormalMatrix(W); const c = f.c ? lin(f.c) : null, flip = W.determinant() < 0;
      for (let i = 0; i < g.p.length; i += 3) {
        q.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(W); b.p.push(q.x, q.y, q.z); q.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(N3).normalize(); b.n.push(q.x, q.y, q.z);
        if (key === 'v') { b.c.push(...c); b.a.push(f.m || 0, f.r, f.g || 0, f.b || 0); b.b.push(g.b[i / 3]); }
        else if (g.u) b.u.push(g.u[i / 3 * 2], g.u[i / 3 * 2 + 1]);
        else { const a = Math.abs(g.n[i]), e = Math.abs(g.n[i + 1]), d = Math.abs(g.n[i + 2]), s = f.s || 1; e >= a && e >= d ? b.u.push(g.p[i] * s, g.p[i + 2] * s) : a > d ? b.u.push(g.p[i + 2] * s, g.p[i + 1] * s) : b.u.push(g.p[i] * s, g.p[i + 1] * s); }
      }
      for (let i = 0; i < g.i.length; i += 3) flip ? b.i.push(k + g.i[i], k + g.i[i + 2], k + g.i[i + 1]) : b.i.push(k + g.i[i], k + g.i[i + 1], k + g.i[i + 2]);
      return self;
    };
    const AX = { y: [0, 0, 0], x: [0, 0, -Q], X: [0, 0, Q], z: [Q, 0, 0], Z: [-Q, 0, 0], Y: [Math.PI, 0, 0] };
    const self = {
      put: (g, f, x, y, z, r) => put(g, f, mat(x, y, z, r)),
      // markazi (x, y, z) da turgan quti
      box: (w, h, d, f, x, y, z, b, r) => put(boxG(w, h, d, b), f, mat(x, y, z, r)),
      // asosi (x, y, z) da, o‘qi ax yo‘nalishida
      cyl: (r, h, f, x, y, z, ax = 'y', seg = 24, b = .03, r2) => put(cylG(r, h, seg, b, r2), f, mat(x, y, z, AX[ax])),
      turn: (pts, f, x, y, z, ax = 'y', seg = 28, b = .03) => put(turnG(pts, seg, b), f, mat(x, y, z, AX[ax])),
      slab: (s, h, f, x, y, z, r, b, seg) => put(slabG(s, h, b, seg), f, mat(x, y, z, r)),
      // (z, y) profili x o‘qi bo‘ylab tortiladi
      prof(pts, len, f, x, y, z, rot, b = .03, holes = []) {
        const g = slabG(holed(poly(pts.map(([a, c]) => [-a, c])), ...holes.map(([a, c, r]) => [-a, c, r])), len, b), t = (q, o) => { for (let i = 0; i < q.length; i += 3) { const [a, e, c] = [q[i], q[i + 1], q[i + 2]]; q[i] = e - o; q[i + 1] = -c; q[i + 2] = -a; } }; t(g.p, len / 2); t(g.n, 0); return put(g, f, mat(x, y, z, rot));
      },
      tube: (pts, r, f, seg = 24, n = 8) => put(fromBuf(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a => V3(...a)), false, 'centripetal'), seg, r, n)), f),
      ball: (r, f, x, y, z, s = 16) => put(fromBuf(new T.SphereGeometry(r, s, s >> 1)), f, mat(x, y, z)),
      buf: (g, f, x, y, z, r) => put(fromBuf(g), f, mat(x, y, z, r)),
      in: (x, y, z, r, fn) => { X.push(top().clone().multiply(mat(x, y, z, r))); fn(self); X.pop(); return self; },
      flip: (sx, fn) => { X.push(top().clone().multiply(new T.Matrix4().makeScale(sx, 1, 1))); fn(self); X.pop(); return self; },
      // yuzaga lazer yoki bosma yozuv: draw(x, w, h) santimetrda chizadi; tekislik +y ga qaraydi
      ink(w, h, draw, x, y, z, r, px = 110) {
        const A = atlas(), W = Math.ceil(w * px), H = Math.ceil(h * px); if (A.px + W + 4 > 2048) { A.px = 2; A.py += A.row + 4; A.row = 0; } if (A.py + H > 1024) return self;
        const u = A.px, v = A.py; A.px += W + 4; A.row = Math.max(A.row, H); A.x.save(); A.x.beginPath(); A.x.rect(u, v, W, H); A.x.clip(); A.x.translate(u, v); A.x.scale(px, px); draw(A.x, w, h); A.x.restore(); A.t.needsUpdate = true;
        const a = u / 2048, b = 1 - v / 1024, c = (u + W) / 2048, d = 1 - (v + H) / 1024;
        return put({ p: [-w / 2, 0, -h / 2, w / 2, 0, -h / 2, w / 2, 0, h / 2, -w / 2, 0, h / 2], n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], i: [0, 2, 1, 0, 3, 2], u: [a, b, c, b, c, d, a, d] }, { mat: 'ink' }, mat(x, y, z, r));
      },
      done(shadow = true) {
        const g = new T.Group();
        for (const key in G) {
          const b = G[key], o = new T.BufferGeometry(), f = (n, a, s) => o.setAttribute(n, new T.Float32BufferAttribute(a, s)); f('position', b.p, 3); f('normal', b.n, 3); if (key === 'v') { f('color', b.c, 3); f('aP', b.a, 4); f('aB', b.b, 1); } else f('uv', b.u, 2);
          o.setIndex(b.i); const m = new T.Mesh(o, key === 'ink' ? atlas().m : M[key]), solid = key === 'v' || key === 'cf' || key === 'dish' || key === 'dark'; m.castShadow = shadow && solid; m.receiveShadow = solid || key === 'ink'; if (key === 'ink') m.renderOrder = 2; if (key === 'smoke' || key === 'glass') m.renderOrder = 3; m.name = key; g.add(m);
        }
        return g;
      }
    };
    return self;
  }
  // bir martalik kit: make(k => {...}) guruh qaytaradi
  const make = (fn, shadow) => { const k = kit(); fn(k); return k.done(shadow); };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const group = (...c) => { const g = new T.Group(); c.length && g.add(...c); return g; };
  // tayyor modelni bir nechta joyda ishlatish: geometriya umumiy
  const once = {}, shared = (key, fn) => (once[key] ||= fn()).clone();

  /* ---------- Bosma plata: rang, metall va relyef bitta chizishda ---------- */
  const text = (x, s, a, b, size, o = {}) => { x.save(); x.translate(a, b); o.rot && x.rotate(o.rot); x.scale(.01, .01); x.font = o.f ? `${o.w} ${size * 100}px ${o.f}` : `${o.w || 600} ${size * 100}px "Geist Mono", ui-monospace, monospace`; x.textAlign = o.al || 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore(); };
  const LOGO = '"Science Gothic", "Arial Black", sans-serif';
  const way = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); };
  const trimHex = (h, k) => { const c = new T.Color(h), q = { h: 0, s: 0, l: 0 }; c.getHSL(q); c.setHSL(q.h, q.s, clamp(q.l * k, 0, 1)); return '#' + c.getHexString(); };
  function pcbSkin(w, d, px, mask, draw) {
    const A = cv(w * px, d * px), B = cv(w * px, d * px), a = A.getContext('2d'), b = B.getContext('2d'); for (const x of [a, b]) { x.scale(px, px); x.lineJoin = x.lineCap = 'round'; }
    const late = [], hi = trimHex(mask, 2.3), O = (h, r, m) => `rgb(${h},${r},${m})`; a.fillStyle = mask; a.fillRect(0, 0, w, d); b.fillStyle = O(110, 96, 0); b.fillRect(0, 0, w, d);
    const both = (ca, cb, f) => { for (const [x, c] of [[a, ca], [b, cb]]) { x.fillStyle = x.strokeStyle = c; f(x); } }, GOLD = ['#e9b257', O(150, 66, 255)], TIN = ['#cdd2d6', O(175, 70, 255)];
    const p = {
      w, d,
      // mis yo‘lak niqob ostida: biroz ochroq va bo‘rtib turadi
      tr: (pts, t = .028) => both(hi, O(140, 88, 0), x => { x.lineWidth = t; way(x, pts); x.stroke(); }),
      bus: (pts, n, s, t) => { for (let i = 0; i < n; i++) p.tr(pts.map(q => [q[0] + s[0] * i, q[1] + s[1] * i]), t); },
      pour: (pts) => both(hi, O(138, 88, 0), x => { way(x, pts); x.closePath(); x.fill(); }),
      pad: (x0, y0, W, H, tin) => both(...(tin ? TIN : GOLD), x => x.fillRect(x0 - W / 2, y0 - H / 2, W, H)),
      ring: (x0, y0, R, r, tin) => { both(...(tin ? TIN : GOLD), x => { x.beginPath(); x.arc(x0, y0, R, 0, 7); x.fill(); }); both('#040506', O(20, 240, 0), x => { x.beginPath(); x.arc(x0, y0, r, 0, 7); x.fill(); }); },
      via: (x0, y0) => { both(hi, O(150, 88, 0), x => { x.beginPath(); x.arc(x0, y0, .034, 0, 7); x.fill(); }); both(trimHex(mask, .5), O(80, 100, 0), x => { x.beginPath(); x.arc(x0, y0, .014, 0, 7); x.fill(); }); },
      silk: (s, x0, y0, size, o) => late.push(() => both('#e9eef0', O(130, 150, 0), x => text(x, s, x0, y0, size, o))),
      line: (pts, t = .018) => both('#dfe5e8', O(130, 150, 0), x => { x.lineWidth = t; way(x, pts); x.stroke(); }),
      rect: (x0, y0, W, H, t) => p.line([[x0, y0], [x0 + W, y0], [x0 + W, y0 + H], [x0, y0 + H], [x0, y0]], t),
      raw: (ca, h, r, m, f) => both(ca, O(h, r, m), f)
    };
    draw(p); for (const f of late) f(); const tx = (c, s) => { const t = new T.CanvasTexture(c); t.anisotropy = 8; if (s) t.colorSpace = T.SRGBColorSpace; return t; }, ta = tx(A, true), tb = tx(B);
    return new T.MeshStandardMaterial({ map: ta, roughnessMap: tb, metalnessMap: tb, bumpMap: tb, bumpScale: 1.6, roughness: 1, metalness: 1 });
  }
  // plata tanasi (yon tomoni tekstolit) va ustki tasviri
  function pcb(k, w, d, r, mask, px, draw, holes = [], h = .16) {
    k.slab(holed(rrect(w, d, r), ...holes), h, { c: trimHex(mask, .8), r: .5, g: .4 }, 0, 0, 0, null, .012, 6);
    const skin = pcbSkin(w, d, px, mask, draw), g = new T.ShapeGeometry(holed(rrect(w - .024, d - .024, r), ...holes), 8), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / d + .5);
    g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, skin); o.position.y = h + .002; o.receiveShadow = true; return o;
  }

  /* ================= 3-qism: mexanika va elektronika detallari (o‘lchamlari asl detaldan) ================= */
  const dk = { c: '#050607', r: .8 };

  // vint: tugmasimon kallak, olti qirrali chuqurcha
  const screw = (k, x, y, z, r = .27, f = F.dsteel, rot = null) => k.in(x, y, z, rot, k => {
    k.turn([[r, 0], [r, r * .3], [r * .84, r * .56], [r * .52, r * .68], [r * .5, r * .2]], f, 0, 0, 0, 'y', 18, .015);
    k.put(turnG([[r * .6, r * .69], [r * .57, r * .2], [0, r * .2]], 6, 0), dk, 0, 0, 0);
  });
  const slot = (k, x, y, z, r = .16, a = .5, f = F.steel) => k.in(x, y, z, [0, a, 0], k => { k.cyl(r, .06, f, 0, 0, 0, 'y', 16, .015); k.box(r * 1.7, .02, r * .3, dk, 0, .054, 0, 0); });
  const post = (k, x, y, z, h, f = F.org, r = .27) => k.slab(poly(hexa(r)), h, f, x, y, z, null, .03);
  const nut = (k, x, y, z, r = .3, h = .22, f = F.steel) => k.slab(holed(poly(hexa(r)), [0, 0, r * .52]), h, f, x, y, z, null, .025);

  // shtirli qator, qadami 2.54 mm
  function pins(k, n, x, y, z, o = {}) {
    const p = .254, up = o.up ?? .58, R = o.rows || 1, dn = o.dn || 0;
    k.in(x, y, z, o.ax === 'z' ? [0, Q, 0] : null, k => {
      k.box(n * p - .01, .25, .25 * R, F.blk, 0, .125, 0, .03);
      for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * p, c = (j - (R - 1) / 2) * p; k.box(.064, up, .064, F.gold, a, .25 + up / 2, c, .014); if (dn) k.box(.064, dn, .064, F.gold, a, -dn / 2, c, .014); }
    });
  }
  // uyali qator
  function socket(k, n, x, y, z, o = {}) {
    const p = .254, h = o.h || .85;
    k.in(x, y, z, o.ax === 'z' ? [0, Q, 0] : null, k => { k.box(n * p + .04, h, .25, F.blk, 0, h / 2, 0, .02); if (!o.full) for (let i = 0; i < n; i++) k.box(.11, .01, .11, dk, (i - (n - 1) / 2) * p, h, 0, 0); });
  }
  // mikrosxema: korpus, qanotsimon oyoqlar, lazer yozuv
  function chip(k, w, d, x, y, z, o = {}) {
    const h = o.h || .12;
    k.in(x, y, z, o.rot ? [0, o.rot, 0] : null, k => {
      k.box(w, h, d, F.chip, 0, h / 2 + .02, 0, .02);
      const legs = (n, len, off, ry) => k.in(0, 0, 0, [0, ry, 0], k => { const p = len / n, t = p * .44; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * p; k.box(t, .022, .1, F.tin, u, .014, off + .1, 0); k.box(t, .062, .022, F.tin, u, .048, off + .048, 0); k.box(t, .02, .06, F.tin, u, .078, off + .02, 0); } });
      if (o.n) { legs(o.n, w * .92, d / 2, 0); legs(o.n, w * .92, d / 2, Math.PI); }
      if (o.m) { legs(o.m, d * .92, w / 2, Q); legs(o.m, d * .92, w / 2, -Q); }
      k.cyl(Math.min(w, d) * .06, .003, { c: '#070808', r: .9 }, -w * .36, h + .02, d * .34, 'y', 12, 0);
      if (o.t) { const L = [].concat(o.t), s = o.s || Math.min(w / Math.max(...L.map(a => a.length)) * 1.35, d / (L.length + .8)) * .92; k.ink(w * .9, d * .8, (c, a, b) => { c.fillStyle = '#9fa8ae'; L.forEach((q, i) => text(c, q, a / 2, b / 2 + (i - (L.length - 1) / 2) * s * 1.16, s, { w: 500 })); }, 0, h + .022, 0, null, o.px || 150); }
    });
  }
  // SMD qarshilik va kondensator
  const smd = (k, x, y, z, t = 'r', rot = 0, s = 1) => k.in(x, y, z, rot ? [0, Q, 0] : null, k => { const w = .16 * s, d = .085 * s, h = (t === 'r' ? .045 : .08) * s; k.box(w * .6, h, d, t === 'r' ? F.res : F.cap, 0, h / 2, 0, .006); for (const q of [-1, 1]) k.box(w * .24, h + .008, d + .008, F.tin, q * w * .4, h / 2, 0, .01); });
  const lamp = (k, x, y, z, mat = 'gl', rot = 0, s = 1) => k.in(x, y, z, rot ? [0, Q, 0] : null, k => { k.box(.17 * s, .03 * s, .09 * s, F.white, 0, .015 * s, 0, .004); k.box(.09 * s, .035 * s, .08 * s, { mat }, 0, .045 * s, 0, .01); for (const q of [-1, 1]) k.box(.035 * s, .036 * s, .092 * s, F.tin, q * .07 * s, .018 * s, 0, .004); });
  // elektrolit kondensator
  function can(k, x, y, z, r = .5, h = 1, t = '220') {
    k.box(r * 2.08, .1, r * 2.08, F.blk, x, y + .05, z, .03);
    k.turn([[0, .08], [r * .9, .08], [r * .9, .16], [r * .82, .2], [r, .28], [r, h - .06], [r * .93, h], [0, h]], F.can, x, y, z, 'y', 30, .03);
    k.ink(r * 1.86, r * 1.86, (c, a) => { c.beginPath(); c.arc(a / 2, a / 2, a / 2, 0, 7); c.clip(); c.fillStyle = '#101316'; c.fillRect(0, 0, a * .3, a); c.fillStyle = '#3a4046'; text(c, t, a * .62, a * .4, a * .24); text(c, '35V', a * .62, a * .66, a * .19); }, x, y + h + .003, z, null, 90);
  }
  // USB uyasi: ochiq tomoni +z
  function usb(k, x, y, z, w = .78, h = .39, d = .92, rot = null) {
    k.in(x, y, z, rot, k => {
      k.slab(holed(rrect(w, h, .09), [0, 0, w - .07, h - .07, .06]), d, F.can, 0, h / 2, -d / 2, [Q, 0, 0], .012, 5);
      k.box(w - .08, h - .08, .05, F.blk, 0, h / 2, -d / 2 + .1, 0); k.box(w * .6, h * .2, d * .7, F.blk, 0, h * .56, .02, .01);
      for (let i = 0; i < 5; i++) k.box(.03, .012, d * .5, F.gold, (i - 2) * w * .11, h * .45, .04, 0);
      for (const s of [-1, 1]) { k.box(.05, .1, .16, F.can, s * w / 2, .05, -d * .28, .01); k.box(.09, .004, .22, dk, s * w * .22, h + .001, -.08, 0); }
    });
  }
  const tact = (k, x, y, z, rot = 0, c = F.blk) => k.in(x, y, z, rot ? [0, Q, 0] : null, k => { k.box(.42, .15, .3, F.can, 0, .08, 0, .02); k.box(.36, .02, .26, F.blk, 0, .16, 0, .01); k.slab(rrect(.2, .12, .05), .07, c, 0, .16, 0, null, .012); for (const q of [-1, 1]) k.box(.09, .02, .14, F.tin, q * .24, .015, 0, 0); });
  const quartz = (k, x, y, z, rot = 0) => k.in(x, y, z, rot ? [0, Q, 0] : null, k => { k.slab(rrect(1.08, .44, .22), .04, F.can, 0, 0, 0, null, .01); k.slab(rrect(.98, .35, .175), .33, F.can, 0, .03, 0, null, .035); k.ink(.7, .2, (c, a, b) => { c.fillStyle = '#5c646b'; text(c, '16.000', a / 2, b / 2, .15); }, 0, .364, 0, null, 120); });
  // vintli klemma: teshiklari +z tomonda
  function term(k, n, x, y, z, rot = 0, f = F.ice) {
    const p = .508; k.in(x, y, z, [0, rot, 0], k => {
      k.prof([[-.38, 0], [.4, 0], [.4, .62], [.3, .98], [-.26, .98], [-.38, .8]], n * p, f, 0, 0, 0);
      for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * p; k.box(.34, .4, .01, dk, u, .3, .4, 0); k.box(.32, .07, .02, F.tin, u, .19, .4, .005); k.cyl(.19, .004, dk, u, .98, .02, 'y', 18, 0); slot(k, u, .93, .02, .165, .4 + i * .9); }
    });
  }
  const wire = (k, pts, f, r = .065) => k.tube(pts, r, f, Math.max(14, pts.length * 7), 8);
  // Dyupon ulagich: uchi pastga, simi tepaga chiqadi
  const dupont = (k, x, y, z, n = 1, rot = null, f = F.blk) => k.in(x, y, z, rot, k => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * .254; k.box(.246, 1.36, .246, f, u, .68, 0, .025); k.box(.1, .34, .012, dk, u, .82, .121, 0); k.box(.07, .28, .012, F.gold, u, .82, .125, 0); } });
  // egri bo‘yicha parallel simlar: a nuqtadan da yo‘nalishda chiqib, b nuqtaga db tomondan kiradi
  function loom(k, a, da, b, db, cols, sa, sb, r = .062, sag = 0) {
    cols.forEach((f, i) => { const m = i - (cols.length - 1) / 2, A = V3(...a).addScaledVector(V3(...sa), m), B = V3(...b).addScaledVector(V3(...sb), m), P = [A, A.clone().add(V3(...da)), B.clone().add(V3(...db)), B], c = new T.CubicBezierCurve3(...P), pts = c.getPoints(16).map((q, j) => [q.x, q.y - Math.sin(j / 16 * Math.PI) * (sag + (i % 2) * .05), q.z + Math.sin(j / 16 * Math.PI) * (i % 3 - 1) * .03]); k.tube(pts, r, f, 34, 7); });
  }
  const WB = { c: '#121416', r: .42 }, WG = { c: '#8a949b', r: .42 }, WO = { c: '#ff5a10', r: .4 }, WI = { c: '#69cfee', r: .4 }, WW = { c: '#dfe5e8', r: .42 };

  /* ---------- Platalar ---------- */
  const MASK = '#0c1013';
  const board0 = (w, d, r, px, draw, holes, fn, mask = MASK) => { const k = kit(), s = pcb(k, w, d, r, mask, px, draw, holes); fn(k); const g = k.done(); g.add(s); return g; };
  const LN = ['TX1', 'RX0', 'RST', 'GND', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12'], RN = ['VIN', 'GND', 'RST', '5V', 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'REF', '3V3', 'D13'];

  // Arduino Nano: 18 × 45 mm, USB orqada (−z)
  function nano() {
    const R = rng(3);
    return board0(1.85, 4.5, .08, 210, p => {
      for (const s of [0, 1]) for (let i = 0; i < 15; i++) { const x = s ? 1.85 - .16 : .16, y = .47 + i * .254; p.ring(x, y, .088, .048); p.silk((s ? RN : LN)[i], s ? x - .2 : x + .2, y, .078, { al: s ? 'right' : 'left', w: 500 }); }
      for (let i = 0; i < 15; i++) { const y = .47 + i * .254, m = .93 + (i % 4 - 1.5) * .08; p.tr([[.2, y], [.52, y], [m - .14, y + (2.25 - y) * .3], [m - .14, 2.2]], .022); p.tr([[1.65, y], [1.33, y], [m + .14, y + (2.25 - y) * .3], [m + .14, 2.3]], .022); }
      for (let i = 0; i < 26; i++) p.via(.42 + R() * 1.0, .9 + R() * 3.1);
      for (let i = 0; i < 6; i++) p.ring(.67 + (i % 3) * .254, 4.13 + (i / 3 | 0) * .2, .075, .04);
      p.silk('NANO', .93, 3.62, .15, { w: 700 });
    }, [[-.77, 2.1, .07], [.77, 2.1, .07], [-.77, -2.1, .07], [.77, -2.1, .07]], k => {
      const y = .165; chip(k, .7, .7, 0, y, .18, { n: 8, m: 8, rot: Math.PI / 4, t: ['ATMEGA', '328P', 'AU 2231'], px: 170 });
      usb(k, 0, y - .02, -1.88, .77, .39, .92, [0, Math.PI, 0]); tact(k, 0, y, 1.06, 0, F.white);
      k.slab(rrect(.5, .2, .1), .16, F.can, .42, y, -.55, [0, .3, 0], .02); smd(k, -.35, y, -.6, 'c'); smd(k, -.35, y, -.78, 'c'); smd(k, -.42, y, .78, 'r', 1); smd(k, .42, y, .78, 'r', 1); smd(k, .58, y, .3, 'c', 1, .8); smd(k, -.6, y, .1, 'r', 1, .8);
      lamp(k, -.32, y, 1.32, 'gl', 1, .8); lamp(k, -.12, y, 1.32, 'org', 1, .8); lamp(k, .12, y, 1.32, 'gl', 1, .8); lamp(k, .32, y, 1.32, 'dim', 1, .8);
      for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { k.box(.064, .26, .064, F.gold, s * .765, y + .02, -1.78 + i * .254, .012); k.cyl(.08, .05, F.tin, s * .765, y - .004, -1.78 + i * .254, 'y', 10, .02, .04); }
      for (let i = 0; i < 6; i++) k.box(.064, .5, .064, F.gold, -.254 + (i % 3) * .254, y + .24, 1.88 + (i / 3 | 0) * .2, .012);
      k.box(.76, .16, .44, F.blk, 0, y + .08, 1.98, .02);
    });
  }
  // Nano o‘tqazilgan ulash platasi: chetida simlar uchun shtirlar
  function nanoBay() {
    const b = board0(3.5, 5.0, .18, 120, p => {
      for (const s of [0, 1]) for (let i = 0; i < 15; i++) { const y = .72 + i * .254; for (const q of [.24, .494]) p.ring(s ? 3.5 - q : q, y, .085, .045); p.tr(s ? [[3.0, y], [2.52, y]] : [[.5, y], [.98, y]], .05); p.silk(s ? 'V' : 'G', s ? 2.8 : .7, .47, .13); }
      p.rect(.1, .55, .54, 3.95, .015); p.rect(2.86, .55, .54, 3.95, .015); p.silk('I/O', 1.75, 4.8, .16, { w: 700 });
    }, [[-1.45, 2.25, .15], [1.45, 2.25, .15], [-1.45, -2.25, .15], [1.45, -2.25, .15]], k => {
      for (const s of [-1, 1]) { socket(k, 15, s * .765, .16, -.0, { ax: 'z', full: 1 }); for (const q of [1.256, 1.51]) pins(k, 15, s * q, .16, 0, { ax: 'z', up: .6 }); }
      for (const x of [-1.45, 1.45]) for (const z of [-2.25, 2.25]) screw(k, x, .16, z, .2);
    });
    const n = nano(); n.position.set(0, 1.02, 0); b.add(n); b.userData.nano = n; return b;
  }
  // L298N motor drayveri: 43 × 43 mm, radiator orqada
  function l298() {
    const R = rng(8);
    return board0(4.3, 4.3, .12, 150, p => {
      p.pour([[.1, 1.5], [1.05, 1.5], [1.5, 1.0], [1.5, .4], [.1, .4]]); p.pour([[4.2, 1.5], [3.25, 1.5], [2.8, 1.0], [2.8, .4], [4.2, .4]]); p.pour([[.5, 4.2], [.5, 3.2], [1.6, 2.6], [2.4, 2.6], [2.4, 4.2]]);
      for (let i = 0; i < 6; i++) p.tr([[2.72 + i * .254, 3.9], [2.72 + i * .254, 3.3], [1.5 + i * .22, 2.1], [1.5 + i * .22, 1.4]], .045);
      for (let i = 0; i < 40; i++) p.via(.3 + R() * 3.7, .5 + R() * 3.4);
      ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].forEach((s, i) => p.silk(s, 2.72 + i * .254, 3.42, .085, { rot: -Q })); ['+12V', 'GND', '+5V'].forEach((s, i) => p.silk(s, .52 + i * .508, 3.02, .1)); p.silk('OUT1', .98, 1.75, .11, { rot: -Q }); p.silk('OUT2', .98, 2.35, .11, { rot: -Q }); p.silk('OUT3', 3.32, 2.35, .11, { rot: Q }); p.silk('OUT4', 3.32, 1.75, .11, { rot: Q }); p.silk('L298N', 2.15, 2.62, .17, { w: 700 });
    }, [[-1.85, 1.85, .15], [1.85, 1.85, .15], [-1.85, -1.85, .15], [1.85, -1.85, .15]], k => {
      const y = .165;
      // radiator va mikrosxema
      k.box(2.3, 2.5, .22, F.ano, 0, y + 1.25, -1.66, .02); for (let i = 0; i < 9; i++) k.box(.075, 2.5, .62, F.ano, -1.1 + i * .275, y + 1.25, -1.86 + .02 - .22, .015);
      k.box(1.95, .28, .3, F.tin, 0, y + 1.98, -1.42, .02); k.box(1.98, 1.42, .42, F.chip, 0, y + 1.08, -1.34, .03); screw(k, 0, y + 2.05, -1.28, .2, F.steel, [Q, 0, 0]);
      k.ink(1.7, .9, (c, a, b) => { c.fillStyle = '#a4adb3'; text(c, 'L298N', a / 2, b * .3, .3, { w: 700 }); text(c, 'DUAL H-BRIDGE', a / 2, b * .68, .15, { w: 500 }); }, 0, y + 1.1, -1.128, [Q, 0, 0], 110);
      for (let i = 0; i < 15; i++) { const x = (i - 7) * .127, o = i % 2; k.box(.07, .3, .05, F.tin, x, y + .3, -1.34, 0); k.box(.07, .05, o ? .36 : .1, F.tin, x, y + .17, o ? -1.17 : -1.3, 0); k.box(.07, .18, .05, F.tin, x, y + .08, o ? -1.0 : -1.27, 0); }
      term(k, 2, -1.74, y, -.12, -Q); term(k, 2, 1.74, y, -.12, Q); term(k, 3, -1.12, y, 1.72, 0);
      can(k, -.86, y, .62, .4, .98); can(k, .98, y, .3, .4, .98); pins(k, 6, 1.2, y, 1.86, { up: .6 }); for (const x of [.565, 1.835]) k.box(.24, .56, .5, F.org, x, y + .62, 1.78, .03);
      k.box(.62, .2, .56, F.chip, .02, y + .12, 1.0, .02); k.box(.56, .03, .2, F.tin, .02, y + .02, .66, 0); for (const x of [-.2, .22]) k.box(.09, .03, .22, F.tin, x + .01, y + .02, 1.34, 0);
      for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const x = -.5 + i * .34, z = -.62 + s * .5; if (i < 2 || !s) { k.box(.24, .2, .42, F.chip, x, y + .11, z, .02); k.box(.242, .202, .06, { c: '#767e84', r: .6 }, x, y + .11, z - .13, .01); k.box(.14, .05, .54, F.tin, x, y + .03, z, 0); } }
      lamp(k, 1.62, y, 1.3, 'hot', 0, 1.2); for (let i = 0; i < 4; i++) smd(k, 1.05 + i * .17, y, 1.3, 'r', 1);
    });
  }
  // HC-SR04: plata yotiq quriladi, chaqiruvchi uni tik qo‘yadi. Datchiklar +y ga qaraydi
  function hcsr04() {
    const g = board0(4.5, 2.0, .1, 170, p => {
      for (let i = 0; i < 4; i++) p.ring(1.87 + i * .254, 1.86, .085, .045); ['Vcc', 'Trig', 'Echo', 'Gnd'].forEach((s, i) => p.silk(s, 1.87 + i * .254, 1.66, .085, { rot: -Q })); p.silk('T', .22, .3, .2, { w: 700 }); p.silk('R', 4.28, .3, .2, { w: 700 }); p.silk('HC-SR04', 2.25, 1.05, .15, { w: 700 });
      for (let i = 0; i < 6; i++) { p.tr([[1.87 + i * .1, 1.8], [1.87 + i * .1, 1.3], [1.4 + i * .06, .6]], .025); p.tr([[2.2 + i * .1, 1.8], [2.3 + i * .1, 1.3], [2.9 + i * .06, .6]], .025); p.via(1.95 + i * .13, .85); }
    }, [[-2.1, .85, .09], [2.1, .85, .09], [-2.1, -.85, .09], [2.1, -.85, .09]], k => {
      for (const s of [-1, 1]) {
        k.turn([[.82, 0], [.82, .1], [.79, .12], [.79, 1.12], [.76, 1.2], [.67, 1.2], [.66, 1.08]], F.can, s * 1.3, .16, 0, 'y', 48, .025);
        k.cyl(.67, .02, dk, s * 1.3, 1.0, 0, 'y', 32, 0); k.turn([[.36, 0], [.3, .05], [.12, .16], [.06, .1], [0, .1]], F.alu, s * 1.3, 1.02, 0, 'y', 28, .02); k.put(turnG([[.665, 0], [0, 0]], 40, 0), { mat: 'net', s: 2.6 }, s * 1.3, 1.24, 0);
      }
      k.in(0, .16, -.62, null, k => { k.slab(rrect(1.0, .4, .2), .3, F.can, 0, 0, 0, null, .04); k.ink(.6, .16, (c, a, b) => { c.fillStyle = '#5c646b'; text(c, '4.000', a / 2, b / 2, .13); }, 0, .304, 0, null, 120); });
      // orqa tomoni: uchta mikrosxema
      k.in(0, 0, 0, [Math.PI, 0, 0], k => { for (const x of [-1.35, 0, 1.35]) { k.box(.86, .14, .4, F.chip, x, .09, 0, .02); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(.045, .06, .12, F.tin, x + (i - 3) * .127, .03, s * .25, 0); } for (let i = 0; i < 12; i++) smd(k, -2 + i * .36, 0, i % 2 ? .62 : -.62, i % 3 ? 'r' : 'c', i % 2); });
      k.box(1.02, .25, .25, F.blk, 0, -.12, .86, .02); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .254; k.cyl(.075, .05, F.tin, x, .16, .86, 'y', 10, .02, .03); k.box(.064, .064, .72, F.gold, x, -.12, 1.3, .012); }
    });
    return g;
  }
  // potensiometr: metall korpus, naqshli alyuminiy tutqich
  function pot() {
    const k = kit(); k.box(1.25, .5, 1.1, F.can, 0, .27, 0, .04); k.box(1.0, .18, 1.12, F.blk, 0, .1, 0, .02); k.cyl(.36, .3, F.brass, 0, .5, 0, 'y', 24, .03); nut(k, 0, .56, 0, .52, .16); for (let i = 0; i < 3; i++) k.box(.1, .04, .5, F.tin, (i - 1) * .36, .06, .68, .01);
    const s = new T.Shape(), n = 40; for (let i = 0; i <= n * 2; i++) { const a = i / n / 2 * TAU, r = i % 2 ? .74 : .69; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); }
    k.slab(s, .85, F.org, 0, .84, 0, null, .03); k.turn([[.69, 0], [.69, .06], [.6, .12], [0, .1]], F.org, 0, 1.68, 0, 'y', 40, .02); k.box(.07, .02, .5, F.white, 0, 1.78, .32, 0); k.turn([[.74, 0], [.76, .02], [.76, .1], [.7, .12]], F.cut, 0, .82, 0, 'y', 40, .01);
    return k.done();
  }
  // TT motor-reduktor: vali tashqariga (s = 1 bo‘lsa +x), z = 0.9 da
  const motor = s => {
    const k = kit();
    k.flip(s, k => {
      const side = [[-1.62, -.95], [-1.45, -1.12], ...arc(.9, 0, 1.12, -Q, Q, 16), [-1.45, 1.12], [-1.62, .95]], H3 = [[-1.15, .8, .12], [-1.15, -.8, .12], [1.7, 0, .12]];
      for (const x of [-.475, .475]) k.prof(side, .93, F.ano, x, 0, 0, null, .07, H3);
      k.prof([[-.9, -.62], ...arc(.62, 0, .62, -Q, Q, 12), [-.9, .62]], .05, F.blk, .955, 0, 0, null, .02);
      for (const [z, y] of H3) screw(k, .92, y, z, .17, F.steel, [0, 0, -Q]);
      k.cyl(.46, .16, F.ano, .94, 0, .9, 'x', 28, .03); k.cyl(.27, 2.0, F.steel, .94, 0, .9, 'x', 24, .03); k.box(.9, .1, .56, F.cut, 2.4, .235, .9, .01);
      // motor stakani
      const a = Math.asin(.76), cup = r => poly([...arc(0, 0, r, -a, a, 12), ...arc(0, 0, r, Math.PI - a, Math.PI + a, 12)]);
      k.slab(cup(.9), .2, F.blk, 0, 0, -1.56, [-Q, 0, 0], .02); k.slab(cup(1), 1.62, F.can, 0, 0, -1.72, [-Q, 0, 0], .06); k.slab(cup(.97), .36, F.blk, 0, 0, -3.34, [-Q, 0, 0], .05); k.cyl(.3, .14, F.brass, 0, 0, -3.7, 'Z', 20, .03);
      for (const q of [-.55, .55]) { k.box(.2, .03, .34, F.cop, q, .3, -3.84, .008); k.ball(.07, F.tin, q, .32, -3.86, 8); }
      for (const q of [-.42, 0, .42]) k.box(.1, .02, .5, dk, q, .762, -2.6, 0);
    });
    return k.done();
  };
  // 68 mm g‘ildirak: protektorli shina va frezalangan disk
  const WHEEL = k => k.in(0, 0, 0, [0, 0, -Q], k => {
    k.turn([[2.66, -1.14], [2.86, -1.27], [3.1, -1.3], [3.26, -1.14], [3.285, -.92], [3.285, .92], [3.26, 1.14], [3.1, 1.3], [2.86, 1.27], [2.66, 1.14]], F.rub, 0, 0, 0, 'y', 72, .05);
    const N = 38; for (let i = 0; i < N; i++) for (const j of [-1, 1]) k.in(0, 0, 0, [0, (i + (j > 0 ? .5 : 0)) / N * TAU, 0], k => { k.box(.34, 1.02, .17, F.rub, 0, j * .54, 3.31, .035, [0, 0, j * .32]); k.box(.3, .2, .1, F.rub, 0, j * 1.22, 3.17, .03); });
    k.turn([[2.6, -1.2], [2.74, -1.2], [2.74, -1.08], [2.6, -.98], [2.6, .98], [2.74, 1.08], [2.74, 1.2], [2.62, 1.22], [2.45, 1.06], [2.4, .5], [2.4, -1.15]], F.ano, 0, 0, 0, 'y', 72, .03);
    k.turn([[2.745, 1.1], [2.745, 1.215], [2.6, 1.235], [2.56, 1.19]], F.cut, 0, 0, 0, 'y', 72, .015);
    const face = e => { const c = new T.Shape(); c.absarc(0, 0, 2.42 - e, 0, TAU); return holed(c, ...Array.from({ length: 6 }, (_, i) => { const m = i * TAU / 6, d = .37 + e * .55, i0 = 1.02 - e, o0 = 2.12 + e; return [[...arc(0, 0, o0, m - d, m + d, 10), ...arc(0, 0, i0, m + d * .52 + e * .2, m - d * .52 - e * .2, 5)]]; })); };
    k.slab(face(0), .34, F.cut, 0, .58, 0, null, .06, 48); k.slab(face(.05), .02, F.ano, 0, .905, 0, null, .008, 48); k.slab(face(0), .1, F.blk, 0, -.6, 0, null, .02, 48);
    k.turn([[.82, .5], [.82, 1.08], [.74, 1.18], [.36, 1.22], [.34, 1.0], [0, 1.0]], F.org, 0, 0, 0, 'y', 40, .04); screw(k, 0, 1.0, 0, .25, F.steel);
    for (let i = 0; i < 6; i++) { const a = (i + .5) * TAU / 6; screw(k, Math.sin(a + Q) * 2.2, .92, Math.cos(a + Q) * 2.2, .11, F.steel); screw(k, Math.sin(a + Q) * .6, 1.16, Math.cos(a + Q) * .6, .07, F.dsteel); }
    k.cyl(.5, 1.2, F.blk, 0, -1.2, 0, 'y', 24, .03);
  });
  function wheel(s) { const g = group(), spin = group(), m = shared('wheel', () => make(WHEEL)); m.rotation.y = s < 0 ? Math.PI : 0; spin.add(m); g.add(spin); g.userData.spin = spin; return g; }

  // LED panel: har bir diod alohida yonadi. u.x yorug‘ dog‘ning joyi (−1..1)
  function ledBar(w, h, nx, ny, color = '#66dcff') {
    const m = new T.ShaderMaterial({
      uniforms: { n: { value: new T.Vector2(nx, ny) }, x: { value: 0 }, k: { value: 1 }, w: { value: .42 }, c: { value: new T.Color(color) }, f: { value: 0 } },
      vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 q;uniform vec2 n;uniform float x,k,w,f;uniform vec3 c;
        void main(){vec2 g=q*n,i=floor(g),p=fract(g)-.5;p*=vec2(1.,1.);float s=((i.x+.5)/n.x*2.-1.),d=(s-x)/w,b=.05+3.6*exp(-d*d*2.2);b=mix(b,3.,f);float r=length(p*vec2(1.05,1.05)),px=fwidth(g.x),L=1.-smoothstep(.36-px,.36+px,r),core=exp(-r*r*16.);vec3 o=c*b*k*L*(.55+core*1.6)+vec3(core*b*k*.5);gl_FragColor=vec4(enc(o+vec3(.006)),1.);}`
    });
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.userData.u = m.uniforms; return o;
  }

  /* ---------- ESP32 DevKit: 28 × 51.5 mm, 36 oyoqli ---------- */
  const E_L = ['3V3', 'EN', 'SP', 'SN', 'G34', 'G35', 'G32', 'G33', 'G25', 'G26', 'G27', 'G14', 'G12', 'GND', 'G13', 'SD2', 'SD3', 'CMD'], E_R = ['GND', 'G23', 'G22', 'TX0', 'RX0', 'G21', 'GND', 'G19', 'G18', 'G5', 'G17', 'G16', 'G4', 'G0', 'G2', 'G15', 'SD1', 'SD0'];
  // plata yotiq, USB +z tomonda, antenna −z. hi = yaqindan ko‘riladigan aniq variant
  function esp32(hi = 0) {
    const W = 2.8, D = 5.15, R = rng(21), px = hi || 150, y0 = .35, py = i => y0 + i * .254;
    const g = board0(W, D, .12, px, p => {
      for (const s of [0, 1]) for (let i = 0; i < 18; i++) { const x = s ? W - .13 : .13, y = py(i); p.ring(x, y, .09, .05); p.silk((s ? E_R : E_L)[i], s ? x - .15 : x + .15, y, .085, { al: s ? 'right' : 'left', w: 600 }); }
      for (let i = 0; i < 13; i++) { const y = py(i + 1), t = .024, e = 2.75 + (i % 6) * .05; p.tr([[.2, y], [.42, y], [.5, y + .08], [.5 + i * .012, e]], t); p.tr([[W - .2, y], [W - .42, y], [W - .5, y + .08], [W - .5 - i * .012, e]], t); }
      for (let i = 0; i < 9; i++) p.tr([[.72 + i * .045, 2.75], [.72 + i * .045, 3.05 + i * .03], [1.0 + i * .06, 3.35], [1.0 + i * .06, 3.6]], .02);
      p.pour([[1.85, 2.85], [2.35, 2.85], [2.35, 3.9], [2.05, 4.2], [1.85, 4.2]]); p.pour([[.5, 3.7], [.95, 3.9], [.95, 4.95], [.5, 4.95]]);
      for (let i = 0; i < 70; i++) p.via(.48 + R() * 1.84, 2.82 + R() * 2.2);
      p.silk('EN', .72, 4.42, .1); p.silk('BOOT', 2.07, 4.42, .1); p.silk('ESP32 DEVKIT', 1.4, 2.84, .095, { w: 700 }); p.rect(1.03, 3.38, .62, .62, .012);
    }, [[-1.2, 2.42, .1], [1.2, 2.42, .1], [-1.2, -2.42, .1], [1.2, -2.42, .1]], k => {
      const y = .165; k.in(0, y, -1.18, null, k => wroom(k, hi));
      chip(k, .5, .5, -.06, y, 1.1, { t: ['CP2102', 'GMR'], h: .08, px: hi ? 260 : 120 }); for (let q = 0; q < 4; q++) k.in(-.06, y, 1.1, [0, q * Q, 0], k => { for (let i = 0; i < 7; i++) k.box(.025, .025, .05, F.tin, (i - 3) * .062, .014, .262, 0); });
      k.box(.34, .16, .62, F.chip, .72, y + .1, .78, .02); k.ink(.5, .26, (c, a, b) => { c.fillStyle = '#9fa8ae'; text(c, 'AMS1117', a / 2, b * .32, .105, { w: 500 }); text(c, '3.3', a / 2, b * .74, .1, { w: 500 }); }, .72, y + .183, .78, [0, Q, 0], hi ? 260 : 120); for (const q of [-.22, 0, .22]) k.box(.1, .03, .09, F.tin, .5, y + .02, .78 + q, 0); k.box(.1, .03, .34, F.tin, .95, y + .02, .78, 0);
      for (const x of [-.3, .02]) { k.box(.14, .1, .28, F.chip, x, y + .06, 1.72, .01); k.box(.05, .03, .06, F.tin, x + .1, y + .02, 1.72, 0); for (const q of [-.09, .09]) k.box(.05, .03, .05, F.tin, x - .1, y + .02, 1.72 + q, 0); }
      tact(k, -.68, y, 2.12, 1); tact(k, .68, y, 2.12, 1); usb(k, 0, y - .01, 2.32, .75, .27, .56);
      for (const [x, z, t, r] of [[.38, .5, 'c', 0], [.38, 1.28, 'c', 0], [1.0, 1.3, 'c', 1], [.86, 1.55, 'r', 0], [.86, 1.7, 'r', 0], [-.62, .58, 'c', 1], [-.44, .58, 'r', 1], [-.62, 1.0, 'r', 1], [-.62, 1.3, 'r', 1], [-.46, 1.42, 'c', 0], [.3, 1.62, 'r', 1], [.46, 1.62, 'r', 1], [-.86, 1.5, 'r', 0], [-.3, .56, 'c', 0], [0, .52, 'r', 0], [-.86, 1.66, 'c', 0]]) smd(k, x, y, z, t, r, .85);
      k.box(.34, .19, .18, { c: '#c77c1a', r: .45 }, .4, y + .1, .22 + .16 - .02, .02); lamp(k, -.95, y, .7, 'hot', 1); lamp(k, 1.02, y, 1.78, 'gl', 1);
      for (const s of [-1, 1]) { for (let i = 0; i < 18; i++) { k.cyl(.085, .055, F.tin, s * 1.27, y - .004, -2.225 + i * .254, 'y', 10, .02, .042); k.box(.064, .12, .064, F.gold, s * 1.27, y + .05, -2.225 + i * .254, .012); } k.box(.25, .25, 18 * .254, F.blk, s * 1.27, -.125, -.066, .02); for (let i = 0; i < 18; i++) k.box(.064, .6, .064, F.gold, s * 1.27, -.54, -2.225 + i * .254, .012); }
    });
    return g;
  }
  // ESP32-WROOM moduli: antennali plata va lazer yozuvli ekran
  function wroom(k, hi) {
    const u = hi || 120; k.box(1.8, .08, 2.55, { c: '#0b0d0f', r: .5, g: .3 }, 0, .04, 0, .01);
    k.ink(1.78, .62, (c, a, b) => { c.strokeStyle = '#d9a552'; c.lineWidth = .05; c.lineJoin = 'miter'; way(c, [[.16, b], [.16, .08], [.34, .08], [.34, .44], [.54, .44], [.54, .08], [.74, .08], [.74, .44], [.94, .44], [.94, .08], [1.14, .08], [1.14, .44], [1.34, .44], [1.34, .08], [1.66, .08], [1.66, .5]]); c.stroke(); way(c, [[.34, b], [.34, .3]]); c.stroke(); }, 0, .083, -.95, null, u);
    k.slab(rrect(1.6, 1.62, .06), .24, F.can, 0, .08, .32, null, .035); k.slab(rrect(1.5, 1.52, .05), .012, F.alu, 0, .312, .32, null, .008);
    k.ink(1.44, 1.46, (c, a, b) => { c.fillStyle = '#4c545b'; text(c, 'ESP32', .1, .22, .21, { al: 'left', w: 700 }); text(c, 'WROOM-32', .1, .44, .15, { al: 'left', w: 600 }); text(c, '2.4 GHz  Wi-Fi + BT', .1, .72, .088, { al: 'left', w: 500 }); text(c, 'XTENSA LX6 × 2', .1, .85, .088, { al: 'left', w: 500 }); const r = rng(4); for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) if (r() > .5 || (i % 13 === 0 && j % 2 === 0) || j === 13 || i === 0) c.fillRect(.98 + i * .026, .98 + j * .026, .026, .026); c.lineWidth = .012; c.strokeStyle = '#59626a'; c.strokeRect(.1, 1.02, .72, .32); text(c, 'IC 211', .46, 1.18, .12, { w: 600 }); }, 0, .3245, .32, null, u);
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) k.box(.09, .085, .06, F.gold, s * .87, .042, -.48 + i * .127, .008); for (let i = 0; i < 10; i++) k.box(.06, .085, .09, F.gold, (i - 4.5) * .127, .042, 1.24, .008);
  }

  // ESP32-CAM: 27 × 40.5 mm, OV2640 kamera
  function espcam() {
    const R = rng(33), g = board0(2.7, 4.05, .08, 150, p => {
      for (const s of [0, 1]) for (let i = 0; i < 8; i++) { p.ring(s ? 2.57 : .13, .5 + i * .254, .088, .048); p.silk((s ? ['5V', 'GND', 'IO12', 'IO13', 'IO15', 'IO14', 'IO2', 'IO4'] : ['3V3', 'IO16', 'IO0', 'GND', 'VCC', 'RX', 'TX', 'GND'])[i], s ? 2.42 : .28, .5 + i * .254, .075, { al: s ? 'right' : 'left', w: 500 }); }
      for (let i = 0; i < 44; i++) p.via(.4 + R() * 1.9, .3 + R() * 3.4); for (let i = 0; i < 8; i++) p.tr([[.55 + i * .06, .3], [.55 + i * .06, 1.2 + i * .05], [.9 + i * .06, 1.6]], .022); p.silk('ESP32-CAM', 1.35, 3.86, .13, { w: 700 });
    }, [], k => {
      const y = .165; k.box(1.5, .2, 1.55, F.can, 0, y + .1, .95, .02); k.box(1.2, .012, 1.1, F.blk, 0, y + .2, 1.0, .004); k.box(1.62, .1, .42, F.blk, 0, y + .06, -1.1, .02); k.box(1.4, .03, .3, { c: '#d8d2c0', r: .5 }, 0, y + .12, -1.1, .01);
      k.box(.9, .015, .9, { c: '#c98a3a', r: .4 }, 0, y + .14, -.86, 0); k.box(.86, .42, .86, F.blk, 0, y + .34, -.55, .03); k.turn([[.4, 0], [.4, .22], [.36, .26], [.26, .26], [.22, .16]], F.ano, 0, y + .55, -.55, 'y', 32, .02); k.put(turnG([[.23, 0], [.2, .06], [.12, .1], [0, .115]], 28, 0), { mat: 'dish' }, 0, y + .66, -.55);
      k.box(.36, .1, .36, F.white, .95, y + .05, 1.55, .02); k.cyl(.13, .02, { mat: 'wht' }, .95, y + .1, 1.55, 'y', 20, 0); for (let i = 0; i < 9; i++) smd(k, -.9 + (i % 3) * .24, y, -1.72 + (i / 3 | 0) * .13, i % 2 ? 'c' : 'r', 0, .8);
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { k.cyl(.085, .055, F.tin, s * 1.22, y - .004, -1.525 + i * .254, 'y', 10, .02, .042); k.box(.064, .7, .064, F.gold, s * 1.22, -.4, -1.525 + i * .254, .012); }
    }); g.userData.lens = V3(0, .165 + .7, -.55); return g;
  }
  // MAX4466 mikrofon kuchaytirgichi
  function max4466() {
    return board0(1.45, 2.05, .1, 190, p => {
      for (let i = 0; i < 3; i++) { p.ring(.47 + i * .254, 1.88, .09, .05); p.silk(['VCC', 'GND', 'OUT'][i], .47 + i * .254, 1.62, .085, { rot: -Q }); } p.silk('MAX4466', .725, 1.32, .12, { w: 700 }); for (let i = 0; i < 5; i++) p.tr([[.4 + i * .1, 1.8], [.4 + i * .1, 1.4], [.5 + i * .08, 1.1]], .025);
    }, [], k => { const y = .165; k.turn([[.485, 0], [.485, .42], [.45, .48], [.36, .48], [.35, .45]], F.can, 0, y, -.46, 'y', 36, .025); k.cyl(.36, .015, { c: '#1a1d20', r: 1, g: 1 }, 0, y + .45, -.46, 'y', 28, 0); k.box(.3, .16, .3, F.org, .45, y + .09, .3, .02); slot(k, .45, y + .16, .3, .1); chip(k, .2, .16, -.35, y, .22, { n: 3, h: .09 }); smd(k, -.1, y, .16, 'r', 1, .8); smd(k, .08, y, .16, 'c', 1, .8); for (let i = 0; i < 3; i++) { k.box(.064, .7, .064, F.gold, (i - 1) * .254, -.3, .855, .012); k.cyl(.085, .055, F.tin, (i - 1) * .254, y - .004, .855, 'y', 10, .02, .042); } });
  }

  /* ================= 4-qism: sumo robot ================= */
  // Datchik: tik plata, qora qavs ustida
  function sonar() {
    const g = group(), h = hcsr04(), k = kit(); h.rotation.x = Q; g.add(h);
    k.box(3.0, 2.0, .16, F.ano, 0, -.1, -.34, .03); k.box(3.0, .16, 1.3, F.ano, 0, -1.42, -.85, .03); for (const x of [-1.05, 1.05]) screw(k, x, -1.34, -.95, .2, F.steel); for (const x of [-2.1, 2.1]) screw(k, x, .85, .165, .15, F.steel, [Q, 0, 0]);
    g.add(k.done()); return g;
  }
  function robot() {
    const root = group(), body = group(), parts = {}; root.add(body);
    const add = (name, o, x, y, z, to, at = [0, 0, 0]) => { o.position.set(x, y, z); body.add(o); parts[name] = { o, base: V3(x, y, z), to: V3(...to), at: V3(...at) }; return o; };
    const CF = { mat: 'cf', s: 1.7 }, K = (key, fn) => shared('robot ' + key, fn);    // qismlar bir marta quriladi, keyingi robotlar o‘sha geometriyani ishlatadi

    // pastki plita, pichoq, batareya
    add('base', K('base', () => make(k => {
      k.slab(holed(rrect(9.6, 10.9, 1.2, true), [0, -3.6, 1.6, .5, .25], [-3.5, .6, .6, 3.2, .3], [3.5, .6, .6, 3.2, .3], [0, 1.2, 3.2, 1.8, .4]), .3, CF, 0, 0, -.6, null, .045);
      // pichoq: silliqlangan po‘lat, pastki qirrasi charxlangan
      k.prof([[4.62, .62], [4.62, .3], [5.2, -.5], [5.85, -1.62], [6.6, -3.02], [7.5, -4.4], [7.6, -4.4], [6.98, -3.02], [6.2, -1.5], [5.46, -.24], [4.98, .62]], 10.6, F.steel, 0, 0, 0, null, .025);
      k.prof([[6.99, -3.2], [7.6, -4.4], [7.66, -4.37], [7.09, -3.17]], 10.62, F.cut, 0, 0, 0, null, .012);
      for (const x of [-4.6, -2.6, 2.6, 4.6]) screw(k, x, -.9, 5.93, .22, F.dsteel, [1.05, 0, 0]);
      // ko‘krak plitasi: pichoqqa vint bilan mahkamlangan qora qoplama
      k.in(0, -1.62, 6.36, [1.05, 0, 0], k => { k.slab(poly([[-2.0, 1.15], [2.0, 1.15], [2.5, .55], [1.7, -.85], [-1.7, -.85], [-2.5, .55]]), .12, F.ano, 0, 0, 0, null, .04); for (const x of [-1.9, 1.9]) screw(k, x, .12, -.72, .13, F.steel); k.ink(2.4, 1.0, (c, a, b) => { c.fillStyle = '#b9c3ca'; text(c, 'MQ', a / 2, b * .54, .98, { f: LOGO, w: 800 }); }, 0, .124, .12); });
      for (const x of [-4.4, 4.4]) k.prof([[3.4, .02], [3.4, -.5], [4.5, -1.5], [6.4, -3.0], [5.9, -1.9], [5.0, -.45], [4.7, .02]], .34, F.org, x, 0, 0, null, .05, [[4.6, -.62, .24], [5.45, -1.75, .2]]);
      for (const x of [-3.9, 3.9]) for (const z of [-4.75, 3.7]) { post(k, x, .3, z, 1.76, F.ano, .29); screw(k, x, -.02, z, .26, F.steel, [Math.PI, 0, 0]); }
      // batareya
      k.box(5.4, 1.4, 3.7, { c: '#14171b', r: .34, g: .15 }, 0, 1.04, -1.6, .16); k.box(5.44, .5, 3.74, F.ano, 0, 1.0, -1.6, .1); k.ink(3.2, .36, (c, a, b) => { c.fillStyle = '#ff7a26'; c.fillRect(0, 0, .08, b); c.fillStyle = '#cfd6db'; text(c, '7.4 V  LI-PO', .3, b / 2, .24, { al: 'left', w: 600 }); }, 0, 1.0, .275, [Q, 0, 0]);
      // yon plitalar: frezalangan alyuminiy
      for (const s of [-1, 1]) { k.prof([[-3.9, .34], [-3.9, 1.3], [-3.2, 2.02], [2.2, 2.02], [2.9, 1.3], [2.9, .34]], .2, F.ano, s * 4.62, 0, 0, null, .05, []); for (let i = 0; i < 5; i++) k.prof([[-2.7 + i * 1.0, .62], [-2.2 + i * 1.0, .62], [-1.75 + i * 1.0, 1.62], [-2.25 + i * 1.0, 1.62]], .02, dk, s * 4.725, 0, 0, null, 0); for (const z of [-3.4, 2.4]) screw(k, s * 4.7, .72, z, .15, F.steel, [0, 0, -s * Q]); }
      // orqa panel: chiroq, quvvat tugmasi
      k.box(7.6, 1.5, .6, F.ano, 0, 1.05, -5.3, .12); k.box(1.1, .74, .3, F.blk, -2.7, 1.05, -5.56, .06); k.box(.8, .46, .2, F.org, -2.7, 1.05, -5.7, .05, [.2, 0, 0]); k.turn([[.36, 0], [.36, .12], [.26, .14], [.24, .02]], F.steel, 2.9, 1.05, -5.58, 'Z', 24, .02); for (const x of [-3.5, 3.5]) screw(k, x, 1.55, -5.58, .1, F.steel, [-Q, 0, 0]);
      // sirpang‘ich
      k.cyl(.5, 3.2, F.ano, 0, -3.3, 3.1, 'y', 24, .05); k.ball(.72, F.can, 0, -3.72, 3.1, 24); k.turn([[.78, 0], [.86, .1], [.86, .5], [.6, .8]], F.ano, 0, -3.78, 3.1, 'y', 28, .04);
    })), 0, 4.5, 0, [0, -1.2, 0], [4.3, .1, 5.2]);
    const tail = ledBar(3.4, .5, 17, 2, '#ff5a14'); tail.position.set(.35, 1.05, -5.605); tail.rotation.y = Math.PI; tail.userData.u.f.value = 1; tail.userData.u.k.value = .5; parts.base.o.add(tail);

    // ustki plita va old LED panel
    const top = K('top', () => make(k => {
      k.slab(holed(rrect(9.2, 10, 1.3, true), [0, -2.4, 2.6, .7, .35], [-3.6, -2.1, .8, 1.6, .3], [0, 4.4, 3.2, .36, .18]), .3, CF, 0, 0, 0, null, .045);
      for (const x of [-3.9, 3.9]) for (const z of [-4.45, 4.0]) { k.cyl(.36, .06, F.ano, x, .3, z, 'y', 20, .015); screw(k, x, .36, z, .3, F.steel); }
      k.box(7.4, 1.3, .7, F.ano, 0, -.72, 4.62, .12); k.box(6.9, .86, .06, F.blk, 0, -.72, 4.97, .01); for (const x of [-3.52, 3.52]) screw(k, x, -.72, 4.95, .1, F.steel, [Q, 0, 0]);
      k.box(1.1, .5, .7, F.blk, -3.1, .5, 3.4 - .4, .05); k.box(.86, .22, .44, F.org, -3.1, .8, 3.0, .05, [0, 0, .22]);
    }));
    const bar = ledBar(6.7, .74, 27, 3), pane = mesh(new T.PlaneGeometry(6.9, .86), M.glass); bar.position.set(0, -.72, 5.005); pane.position.set(0, -.72, 5.05); pane.castShadow = pane.receiveShadow = false; pane.renderOrder = 4; top.add(bar, pane);
    add('top', top, 0, 6.56, -.3, [0, 3.4, 0], [-4.2, .2, -3]);

    for (const s of [-1, 1]) {
      add(s < 0 ? 'motorL' : 'motorR', K('motor' + s, () => motor(s)), s * 3.35, 3.36, -2.1, [s * 3.2, -2.4, 0], [s * .6, .6, 0]);
      add(s < 0 ? 'wheelL' : 'wheelR', wheel(s), s * 6.35, 3.4, -1.2, [s * 7.4, -2.4, 0], [s * 1.2, 2.2, 0]);
    }
    const drv = K('drv', () => group(l298(), make(k => { for (const x of [-1.85, 1.85]) for (const z of [-1.85, 1.85]) { post(k, x, -.4, z, .4, F.brass, .22); screw(k, x, .16, z, .2, F.steel); } })));
    add('l298', drv, 1.98, 7.26, -2.7, [2.6, 8.2, -1.2], [1.4, .4, -1.2]);
    const bay = K('bay', () => { const b = nanoBay(); b.userData = {}; b.add(make(k => { for (const x of [-1.45, 1.45]) for (const z of [-2.25, 2.25]) post(k, x, -.4, z, .4, F.brass, .22); })); return b; });
    add('nano', bay, -2.42, 7.26, -2.35, [-3.4, 7.6, -.6], [-.6, 1.4, -1.2]);
    add('pot', K('pot', pot), 2.7, 6.86, 1.7, [3.6, 6.6, 1.6], [0, 1.8, 0]);

    const sonars = [];
    for (const [name, x, y, z, yaw, to] of [['sonarF', 0, 8.36, 4.1, 0, [0, 4.4, 5.6]], ['sonarL', -4.15, 8.36, 2.7, -1.12, [-4.6, 5.6, 2.4]], ['sonarR', 4.15, 8.36, 2.7, 1.12, [4.6, 5.6, 2.4]]]) {
      const h = group(K('sonar', sonar)); h.rotation.y = yaw; add(name, h, x, y, z, to, [name === 'sonarR' ? 1.6 : -1.6, .9, .4]); sonars.push(h);
    }
    // simlar jgutda, uchlarida Dyupon ulagich
    const wires = K('wires', () => make(k => {
      const C4 = [WO, WG, WI, WB], bx = -2.42, top = 7.26 + .16 + .32;
      loom(k, [bx + 1.38, top + 1.3, -.7], [.1, 1.7, .5], [0, 6.98, 3.3], [0, 1.0, -1.6], C4, [0, 0, .254], [.254, 0, 0]);
      loom(k, [bx - 1.38, top + 1.3, -1.6], [-.1, 1.5, .3], [-3.7, 6.98, 2.0], [.3, .9, -1.4], C4, [0, 0, .254], [.13, 0, .22]);
      loom(k, [bx + 1.38, top + 1.3, -2.4], [.6, 1.8, .4], [3.6, 6.98, 2.3], [-.4, 2.2, -1.2], C4, [0, 0, .254], [.13, 0, -.22], .062, -.3);
      loom(k, [bx + 1.38, top + 1.3, -3.9], [.7, 2.0, .3], [3.18, 9.3, -.84], [0, 1.7, .5], [WI, WO, WG, WW, WB, WI], [0, 0, .254], [.254, 0, 0], .062, -.2);
      k.in(bx + 1.38, top, 0, [0, Q, 0], k => { dupont(k, .7, 0, 0, 4); dupont(k, 2.4, 0, 0, 4); dupont(k, 3.9, 0, 0, 6); }); k.in(bx - 1.38, top, 0, [0, Q, 0], k => dupont(k, 1.6, 0, 0, 4)); dupont(k, 3.18, 7.26 + .16 + .5, -.84, 6);
      for (const s of [-1, 1]) for (const q of [0, 1]) k.tube([[1.98 + s * 2.2, 7.6, -3.08 + q * .508], [1.98 + s * 2.7, 7.62, -3.1 + q * .5], [s * 4.72 + (s > 0 ? .1 : -.1), 6.6, -4.2 + q * .3], [s * 4.3, 5.2, -5.5 + q * .2], [s * (3.9 - q * 1.1), 3.7, -5.96]], .085, q ? WB : WO, 40, 8);
      k.tube([[.9, 7.55, -.5], [.9, 7.7, .2], [.2, 7.3, .9], [-.2, 6.4, 1.0], [.8, 5.9, -.2]], .1, { c: '#b8160f', r: .4 }, 30, 8); k.tube([[1.4, 7.55, -.5], [1.4, 7.7, .3], [.5, 7.3, 1.2], [.2, 6.4, 1.3], [1.3, 5.8, -.2]], .1, WB, 30, 8);
    }));
    body.add(wires);

    return {
      root, body, parts, sonars, wires, bar: bar.userData.u, tail: tail.userData.u,
      wheels: [parts.wheelL.o.userData.spin, parts.wheelR.o.userData.spin],
      // k = 0 yig‘ilgan, 1 ajratilgan
      explode(k) { for (const p of Object.values(parts)) p.o.position.copy(p.base).addScaledVector(p.to, k); wires.visible = k < .02; },
      // old panel nuri qaraydigan tomon (−1..1); open = 0 bo‘lsa panel so‘nadi
      look(x, y, open = 1) { bar.userData.u.x.value = x * .8; bar.userData.u.k.value = .12 + .88 * open; }
    };
  }

  /* ================= 5-qism: bosh ekran, robot ism harflari orasida ================= */
  // Science Gothic konturlari (OFL). w: keng ekran, n: telefon. [harf, chap cheti, eni, kontur], bosh harf balandligi 1000
  const NAME = {"w":{"W":8974,"rows":[[["M",0,1684,"M-842 0L-842 1000L-514 1000L24 462L523 1000L842 1000L842 0L500 0L500 595L-8 52L-550 589L-550 0Z"],["I",1791,342,"M-171 0L-171 1000L171 1000L171 0Z"],["R",2241,1596,"M-798 0L-798 1000L446 1000Q573 1000 650 956Q727 911 727 774L727 544Q727 425 661 376Q595 328 477 323L338 323L798 0L305 0L-106 306L-455 306L-455 0ZM-455 574L330 574Q359 574 372 586Q385 599 385 625L385 676Q385 701 372 714Q359 728 330 728L-455 728Z"],["O",3913,1577,"M-789 784Q-789 921 -712 966Q-636 1010 -509 1010L508 1010Q635 1010 712 966Q789 921 789 784L789 224Q789 82 715 36Q642 -10 508 -10L-509 -10Q-643 -10 -716 36Q-789 83 -789 224ZM-446 716L-446 284L446 284L446 716Z"],["D",5577,1546,"M-773 0L-773 1000L175 1000Q320 1000 432 969Q544 939 620 877Q695 815 734 721Q773 627 773 500Q773 365 730 270Q687 175 609 115Q530 55 420 28Q309 0 175 0ZM-431 274L78 274Q168 274 234 285Q299 296 342 323Q385 349 405 394Q426 439 426 505Q426 569 405 611Q384 653 341 679Q298 704 232 715Q167 726 78 726L-431 726Z"],["I",7212,342,"M-171 0L-171 1000L171 1000L171 0Z"],["L",7661,1313,"M-656 0L-656 1000L-314 1000L-314 285L656 285L656 0Z"]],[["Q",0,1340,"M-670 784Q-670 921 -594 966Q-518 1010 -391 1010L389 1010Q517 1010 593 966Q670 921 670 784L670 224Q670 82 597 36Q523 -10 389 -10L357 -10L454 -201L136 -201L47 -10L-391 -10Q-525 -10 -598 36Q-670 83 -670 224ZM-328 716L-328 284L328 284L328 716Z"],["O",1407,1340,"M-670 784Q-670 921 -594 966Q-518 1010 -391 1010L389 1010Q517 1010 593 966Q670 921 670 784L670 224Q670 82 597 36Q523 -10 389 -10L-391 -10Q-525 -10 -598 36Q-670 83 -670 224ZM-328 716L-328 284L328 284L328 716Z"],["S",2818,1242,"M-621 283L-294 320L-294 235L294 235L294 383L-322 383Q-387 383 -438 392Q-490 402 -526 427Q-562 453 -581 499Q-600 544 -600 616L-600 785Q-600 856 -579 899Q-559 943 -521 968Q-484 993 -432 1001Q-380 1010 -318 1010L328 1010Q391 1010 442 1002Q493 993 530 969Q567 944 587 901Q607 857 607 787L607 727L280 691L280 765L-273 765L-273 628L341 628Q404 628 455 619Q506 611 543 587Q580 562 601 519Q621 476 621 405L621 223Q621 79 547 34Q472 -10 341 -10L-343 -10Q-407 -10 -459 -1Q-511 9 -547 34Q-583 60 -602 105Q-621 150 -621 222Z"],["I",4151,342,"M-171 0L-171 1000L171 1000L171 0Z"],["M",4601,1427,"M-713 0L-713 1000L-404 1000L11 495L402 1000L713 1000L713 0L371 0L371 545L-15 52L-421 542L-421 0Z"],["O",6114,1340,"M-670 784Q-670 921 -594 966Q-518 1010 -391 1010L389 1010Q517 1010 593 966Q670 921 670 784L670 224Q670 82 597 36Q523 -10 389 -10L-391 -10Q-525 -10 -598 36Q-670 83 -670 224ZM-328 716L-328 284L328 284L328 716Z"],["V",7501,1473,"M-151 0L-736 1000L-332 1000L20 372L366 1000L736 1000L166 0Z"]]]},"n":{"W":6172,"rows":[[["M",0,1151,"M-575 0L-575 1000L-301 1000L1 545L289 1000L575 1000L575 0L249 0L249 515L-19 90L-296 510L-296 0Z"],["I",1226,327,"M-163 0L-163 1000L163 1000L163 0Z"],["R",1627,1042,"M-521 0L-521 1000L156 1000Q282 1000 357 956Q433 913 433 777L433 572Q433 474 386 425Q340 376 253 362L236 362L521 0L132 0L-112 327L-195 327L-195 0ZM-195 575L56 575Q83 575 97 587Q111 599 111 625L111 688Q111 712 97 725Q83 738 56 738L-195 738Z"],["O",2723,1050,"M-525 788Q-525 924 -449 967Q-374 1011 -249 1011L248 1011Q373 1011 449 967Q525 924 525 788L525 220Q525 80 452 34Q380 -11 248 -11L-249 -11Q-381 -11 -453 35Q-525 80 -525 220ZM-198 727L-198 273L198 273L198 727Z"],["D",3833,1063,"M-532 0L-532 1000L47 1000Q159 1000 249 970Q338 940 401 879Q464 817 498 723Q532 629 532 500Q532 363 495 268Q458 173 393 113Q328 54 239 27Q151 0 47 0ZM-205 264L-9 264Q45 264 84 276Q123 288 149 317Q175 345 188 391Q200 438 200 506Q200 571 187 616Q174 660 148 687Q122 714 83 725Q44 736 -9 736L-205 736Z"],["I",4959,327,"M-163 0L-163 1000L163 1000L163 0Z"],["L",5360,812,"M-406 0L-406 1000L-79 1000L-79 282L406 282L406 0Z"]],[["Q",0,886,"M-443 789Q-443 925 -368 968Q-292 1012 -168 1012L166 1012Q291 1012 367 968Q443 925 443 789L443 219Q443 79 371 33Q321 2 244 -7L333 -201L55 -201L-26 -12L-168 -12Q-300 -12 -371 34Q-443 79 -443 219ZM-117 725L-117 275L117 275L117 725Z"],["O",933,886,"M-443 789Q-443 925 -368 968Q-292 1012 -168 1012L166 1012Q291 1012 367 968Q443 925 443 789L443 219Q443 79 371 33Q298 -12 166 -12L-168 -12Q-300 -12 -371 34Q-443 79 -443 219ZM-117 725L-117 275L117 275L117 725Z"],["S",1869,839,"M-419 283L-108 320L-108 227L108 227L108 386L-129 386Q-192 386 -243 396Q-294 405 -330 431Q-365 456 -384 501Q-403 546 -403 617L-403 789Q-403 858 -383 902Q-362 945 -326 969Q-289 993 -239 1002Q-189 1011 -130 1011L135 1011Q195 1011 244 1002Q294 994 330 970Q365 946 385 903Q405 860 405 791L405 728L99 693L99 773L-97 773L-97 624L141 624Q203 624 254 616Q305 607 342 584Q379 560 399 517Q419 474 419 404L419 220Q419 77 346 33Q273 -11 147 -11L-148 -11Q-212 -11 -262 -1Q-312 8 -347 33Q-382 58 -401 103Q-419 148 -419 219Z"],["I",2771,327,"M-163 0L-163 1000L163 1000L163 0Z"],["M",3173,1024,"M-512 0L-512 1000L-250 1000L-1 598L233 1000L512 1000L512 0L186 0L186 493L-18 135L-232 488L-232 0Z"],["O",4258,886,"M-443 789Q-443 925 -368 968Q-292 1012 -168 1012L166 1012Q291 1012 367 968Q443 925 443 789L443 219Q443 79 371 33Q298 -12 166 -12L-168 -12Q-300 -12 -371 34Q-443 79 -443 219ZM-117 725L-117 275L117 275L117 725Z"],["V",5177,996,"M-126 0L-498 1000L-147 1000L15 443L174 1000L498 1000L132 0Z"]]]}};
  const TALL = 8, glyphs = {};       // geometriya 8 sm balandlikda quriladi
  function letterGeo(set, r, i) {
    const id = set + r + i; if (glyphs[id]) return glyphs[id];
    const p = new T.ShapePath(), [, , , d] = NAME[set].rows[r][i];
    for (const [, c, a] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
      const n = a.trim().split(/\s+/).map(q => +q * TALL / 1000);
      if (c === 'M') p.moveTo(n[0], n[1]); else if (c === 'L') p.lineTo(n[0], n[1]);
      else if (c === 'Q') p.quadraticCurveTo(...n); else if (c === 'C') p.bezierCurveTo(...n);
    }
    // yuzi frezalangan titan, qirrasi jilolangan, orqasi qora
    M.name ||= Object.assign(M.v.clone(), { onBeforeCompile: M.v.onBeforeCompile });
    const g = make(k => { for (const s of p.toShapes()) { k.slab(s, 1.9, F.ti, 0, 0, -.75, [Q, 0, 0], .13, 7); k.slab(s, .5, F.ano, 0, 0, -1.26, [Q, 0, 0], .04, 7); } }); g.children[0].material = M.name; return glyphs[id] = g;
  }

  /* ---------- Tekis to‘qnashuv: burilgan to‘rtburchaklar (SAT) ---------- */
  const axes = b => { const c = Math.cos(b.a), s = Math.sin(b.a); return [[c, -s], [s, c]]; };
  function hit(A, B) {               // A dan B ga yo‘nalgan normal, chuqurlik, tegish nuqtasi
    const a = axes(A), b = axes(B), dx = B.x - A.x, dz = B.z - A.z; let best = 1e9, n = null;
    for (const L of [...a, ...b]) {
      const d = dx * L[0] + dz * L[1];
      const ra = A.hx * Math.abs(a[0][0] * L[0] + a[0][1] * L[1]) + A.hz * Math.abs(a[1][0] * L[0] + a[1][1] * L[1]);
      const rb = B.hx * Math.abs(b[0][0] * L[0] + b[0][1] * L[1]) + B.hz * Math.abs(b[1][0] * L[0] + b[1][1] * L[1]);
      const o = ra + rb - Math.abs(d); if (o <= 0) return null;
      if (o < best) { best = o; n = d < 0 ? [-L[0], -L[1]] : [L[0], L[1]]; }
    }
    const inside = (P, ax, x, z) => Math.abs((x - P.x) * ax[0][0] + (z - P.z) * ax[0][1]) <= P.hx + .02 && Math.abs((x - P.x) * ax[1][0] + (z - P.z) * ax[1][1]) <= P.hz + .02;
    let cx = 0, cz = 0, k = 0;
    for (const [P, pa, Q, qa] of [[A, a, B, b], [B, b, A, a]]) for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const x = P.x + pa[0][0] * P.hx * i + pa[1][0] * P.hz * j, z = P.z + pa[0][1] * P.hx * i + pa[1][1] * P.hz * j;
      if (inside(Q, qa, x, z)) { cx += x; cz += z; k++; }
    }
    if (!k) { cx = (A.x + B.x) / 2; cz = (A.z + B.z) / 2; k = 1; }
    return { n, d: best, x: cx / k, z: cz / k };
  }
  function hero(el, q) {
    const { name, park, area, onReady } = q;
    let bot, letters = [], C = 8, W = 60, H = 7, S = 15, hv = 1.5, set = '';
    const R = { x: 0, z: 0, a: 0, v: 0, w: 0, hx: 7.7, hz: 6.6, mode: 'wait', t: 0, idle: 0, home: { x: 0, z: 0 } };
    const look = { x: 0, z: 60, on: false }, keys = {}; let blink = 3, turn = false, eyeX = 0, eyeY = 0, clock = 0, target = null, stir = 9, sig = '', sig2 = '', lamp0 = 0, wave = 0, dist0 = 40;

    const v = view(el, v => {
      lights(v, 60, 3.1); floor(v, { rx: 70, rz: 46, grid: 6, gridK: .8, size: 900 }); v.mirror = 13; v.ao = 1.3;
      const halo = new T.ShaderMaterial({
        ...ADD, blendEquation: T.MaxEquation, transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color() }, k: { value: 1 } },
        vertexShader: 'varying vec2 p;varying vec2 s;void main(){s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));p=position.xy*s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 p;varying vec2 s;uniform vec3 c;uniform float k;void main(){vec2 d=max(abs(p)-(s-vec2(3.6,5.8)),0.);float r=length(d),g=(exp(-r*1.5)+.3*exp(-r*.5))*(1.-smoothstep(2.6,5.4,r));vec3 o=enc(c*g*k);gl_FragColor=vec4(o,min(max(o.r,max(o.g,o.b))*1.5,1.));}'
      }), plane = new T.PlaneGeometry(2, 2); v.halo = halo;
      for (let i = 0; i < 14; i++) { const o = group(), g = new T.Mesh(plane, halo); g.rotation.x = -Q; g.position.y = .03; g.renderOrder = -4; v.scene.add(o, g); v.noMirror.push(g); letters.push({ o, g, col: i % 7, row: i < 7 ? 0 : 1, x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, hx: 3, hz: 1.5, touch: -9, fly: null, lean: 0, home: { x: 0, z: 0 } }); }
      bot = robot(); v.scene.add(bot.root); v.canvas.style.opacity = 0;
      v.onReady = () => { v.canvas.style.opacity = 1; onReady && onReady(); };
    }, true);
    v.theme = n => { v.halo.uniforms.c.value.set(n ? '#52cdf5' : '#0a9cc0').multiplyScalar(n ? .5 : 0); if (M.name) M.name.color.setScalar(n ? 1 : .4); };

    v.fit = (w, h) => {
      const b = el.getBoundingClientRect(), n = name.getBoundingClientRect(), p = park.getBoundingClientRect(), slim = w < 760, k = slim ? 'n' : 'w', N = NAME[k];
      W = 17.2 * n.width / p.width * (slim ? 1.16 : 1); C = W / 7; H = W / N.W * 1000; hv = H * .24;
      const e = slim ? .6 : .47, D = W * (slim ? 2.4 : 1.75), f = n.width * D / W * .92, y0 = hv + H * .46; S = 1.26 * H / Math.tan(e);
      const cx = n.left - b.left + n.width / 2, cy = n.top - b.top + n.height / 2;
      v.cam.fov = 2 * Math.atan(h / 2 / f) * 180 / Math.PI; v.cam.near = D * .25; v.cam.far = D * 3.2;
      v.cam.position.set(0, y0 + Math.sin(e) * D, Math.cos(e) * D); v.cam.lookAt(0, y0, 0);
      v.cam.aspect = w / h; v.cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); v.cam.updateMatrixWorld(true); v.cam.updateProjectionMatrix();
      if (set !== k) { set = k; for (const l of letters) { l.o.clear(); l.o.add(letterGeo(k, l.row, l.col)); } }
      const s = H / TALL;
      for (const l of letters) {
        const [, x0, wd] = N.rows[l.row][l.col], hx = (x0 + wd / 2) / 1000 * H - W / 2, hz = (l.row - .5) * S, moved = R.mode !== 'wait' && Math.hypot(l.x - l.home.x, l.z - l.home.z) > .5;
        l.home = { x: hx, z: hz }; l.o.scale.setScalar(s); l.hx = wd / 2000 * H; l.hz = 1.25 * s; l.g.scale.set(l.hx + 3.6, l.hz + 5, 1); if (!moved) { l.x = hx; l.z = hz; l.a = 0; }
      }
      const at = toFloor(v, p.left - b.left + p.width * .47, p.top - b.top + p.height * .62);
      if (w < 900) at.z = toFloor(v, w / 2, p.bottom - b.top).z - 9.4;
      R.home = { x: at.x, z: at.z };
      const V = letters[13];
      if (R.mode === 'wait') { if (calm.matches) { R.x = at.x; R.z = at.z; R.a = -.5; R.mode = 'idle'; } else { R.mode = 'intro'; R.t = 0; R.z = V.home.z; R.a = -Q; R.from = toFloor(v, w + p.width * .7, cy + H).x + C; R.x = R.from; V.x = R.x - 7.6 - V.hx; } }
      else if (R.mode === 'idle' && Math.hypot(R.x - R.home.x, R.z - R.home.z) > 1) { R.x = at.x; R.z = at.z; }
      const z0 = -S / 2, z1 = Math.max(R.home.z, S / 2); aimSun(v, Math.max(W * .62, 34), 0, (z0 + z1) / 2); v.pool.fr.value.set(0, (z0 + z1) / 2, W * .95, W * .8);
      // matn ustuni to‘siq: robot ham, harflar ham uning ustiga chiqmaydi
      const q = area.getBoundingClientRect(), side = Math.max(...[...area.children].map(c => c.getBoundingClientRect().right));
      R.top = toFloor(v, w / 2, q.top - b.top - 12).z; R.side = w - side + b.left > 170 ? toFloor(v, side - b.left + 20, (q.top + q.bottom) / 2 - b.top).x : 1e4; R.low = toFloor(v, w / 2, h - 16).z;
      // ekran chetlari ham devor: chap va o‘ng chiziqlar polda to‘g‘ri chiziq bo‘lib yotadi
      const y1 = Math.max(90, n.top - b.top), a0 = toFloor(v, 8, y1), a1 = toFloor(v, 8, h - 20), b0 = toFloor(v, w - 8, y1), b1 = toFloor(v, w - 8, h - 20);
      R.wall = { z: a0.z, d: a1.z - a0.z, l: [a0.x, a1.x], r: [b0.x, b1.x], top: Math.min(a0.z, -S / 2 - 9) };
    };

    // o jismi matn to‘sig‘iga kirsa, eng yaqin chetiga suriladi
    const keep = (o, hx, hz) => {
      const L = R.wall, u = (o.z - L.z) / L.d;
      o.x = clamp(o.x, Math.min(lerp(L.l[0], L.l[1], u) + hx, -W * .43), Math.max(lerp(L.r[0], L.r[1], u) - hx, W * .43, R.home.x));
      o.z = clamp(o.z, L.top + hz, Math.max(R.low - hz, R.home.z)); const dz = o.z + hz - R.top, dx = R.side + hx - o.x; if (dz <= 0 || dx <= 0) return;
      if (dz < dx || R.side > 1e3) { o.z -= dz; if (o.vz > 0) o.vz = 0; } else { o.x += dx; if (o.vx < 0) o.vx = 0; }
    };
    const keepBot = () => { const c = Math.abs(Math.cos(R.a)), n = Math.abs(Math.sin(R.a)); keep(R, c * 7.8 + n * 7.6, n * 7.8 + c * 7.6); };
    const drive = (dt, tx, tz, top) => {
      const dx = tx - R.x, dz = tz - R.z, d = Math.hypot(dx, dz), er = wrap(Math.atan2(dx, dz) - R.a);
      R.w = lerp(R.w, clamp(er * 5, -4.2, 4.2), 1 - Math.exp(-dt * 12));
      R.v = lerp(R.v, top * clamp(1.15 - Math.abs(er) / .9, 0, 1) * clamp(d / 9, .22, 1), 1 - Math.exp(-dt * 7));
      if (d < R.best - .4) { R.best = d; R.stuck = 0; } else R.stuck += dt;
      return d;
    };
    const fresh = () => { R.best = 1e9; R.stuck = 0; };

    v.update = (dt, t) => {
      clock += dt; const V = letters[13];
      if (calm.matches && dt === 0) { place(); return true; }
      if (R.mode === 'intro') {
        R.t += dt; const u = clamp((R.t - .1) / 1.25, 0, 1), stop = V.home.x + V.hx + 7.6, nx = lerp(R.from, stop, 1 - (1 - u) ** 2.6);
        R.v = (R.x - nx) / Math.max(dt, .001); R.x = nx; V.x = Math.max(V.home.x, nx - 7.6 - V.hx); V.a = Math.sin(u * 9) * .05 * (1 - u); V.touch = -9;
        if (u >= 1) { R.mode = 'back'; R.t = 0; R.v = 0; }
      } else if (R.mode === 'back') {
        R.t += dt; R.v = -16 * Math.sin(clamp(R.t / .45, 0, 1) * Math.PI); R.w = 0; if (R.t > .46) { R.quick = true; R.mode = 'home'; fresh(); }
      } else if (R.mode === 'go') {
        if (drive(dt, target.x, target.z, 46) < 1.6 || R.stuck > 1.3) { R.mode = 'idle'; R.idle = 0; R.away = true; }
      } else if (R.mode === 'home') {
        // harflar tepada turgan bo‘lsa, avval pastga tushib, keyin joyiga boradi
        if (!R.path) R.path = R.home.z > S * .8 && R.z < R.home.z - 6 ? [{ x: Math.max(R.x, R.x > 0 ? letters[13].home.x + 11 : R.x), z: R.home.z }, R.home] : [R.home];
        const g = R.path[0], end = R.path.length === 1;
        if (drive(dt, g.x, g.z, R.quick ? 54 : 32) < (end ? 1.1 : R.quick ? 9 : 4)) { R.path.shift(); fresh(); if (end) { R.path = null; R.quick = false; R.mode = 'idle'; R.idle = 0; R.away = false; turn = true; } }
      } else if (R.mode === 'keys') {
        const f = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), s = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
        R.v = lerp(R.v, f * 40, 1 - Math.exp(-dt * 8)); R.w = lerp(R.w, s * 2.9 * (f < 0 ? -1 : 1), 1 - Math.exp(-dt * 10));
        if (!f && !s) { R.idle += dt; if (R.idle > 1) { R.mode = 'idle'; R.idle = 0; R.away = true; } } else R.idle = 0;
      } else if (R.mode === 'idle') {
        R.idle += dt; R.v = lerp(R.v, 0, 1 - Math.exp(-dt * 9));
        const want = clamp(Math.atan2(look.x - R.x, Math.max(look.z - R.z, 0) + 26), -.95, .95), er = wrap(want - R.a);
        if (Math.abs(er) > .3) turn = true; if (Math.abs(er) < .03) turn = false;
        R.w = lerp(R.w, turn ? clamp(er * 3.4, -2.4, 2.4) : 0, 1 - Math.exp(-dt * 8));
        if (R.away && R.idle > 3.2) { R.mode = 'home'; fresh(); }
      }
      if (R.mode !== 'intro') {
        R.a += R.w * dt; R.x += Math.sin(R.a) * R.v * dt; R.z += Math.cos(R.a) * R.v * dt;
      }
      if (R.mode !== 'intro') for (let s = 0; s < 2; s++) physics(dt / 2);
      if (R.mode !== 'home' && R.away) keepBot();
      if (R.mode === 'home' && R.stuck > 1) for (const l of letters) if (!l.fly && clock - l.touch < .3) l.fly = { u: 0, x: l.x, z: l.z, a: wrap(l.a) };
      for (const l of letters) {
        if (l.fly) {
          l.fly.u = Math.min(1, l.fly.u + dt / .95); const k = ease(l.fly.u);
          l.x = lerp(l.fly.x, l.home.x, k); l.z = lerp(l.fly.z, l.home.z, k); l.a = lerp(l.fly.a, 0, k); l.y = Math.sin(Math.max(0, l.fly.u) * Math.PI) * 2.6;
          if (l.fly.u >= 1) { l.fly = null; l.x = l.home.x; l.z = l.home.z; l.a = l.y = 0; l.vx = l.vz = l.w = 0; }
        } else if (R.mode === 'idle' && !R.away && clock - l.touch > 1.1 && (Math.hypot(l.x - l.home.x, l.z - l.home.z) > .05 || Math.abs(wrap(l.a)) > .01)) l.fly = { u: -.12 * ((l.col + l.row) % 4), x: l.x, z: l.z, a: wrap(l.a) };
      }
      // g‘ildiraklar
      bot.wheels[0].rotation.x += (R.v + R.w * 6.3) / 3.4 * dt; bot.wheels[1].rotation.x += (R.v - R.w * 6.3) / 3.4 * dt;
      // ko‘zlar: kursorga qaraydi, vaqti-vaqti bilan pirpiraydi
      const lx = look.x - R.x, lz = look.z - R.z, c = Math.cos(R.a), s = Math.sin(R.a), side = c * lx - s * lz, fwd = s * lx + c * lz, dist = Math.hypot(lx, lz) + 1;
      eyeX = lerp(eyeX, clamp(side / dist * 1.5, -1, 1), 1 - Math.exp(-dt * 9)); eyeY = lerp(eyeY, clamp((18 - dist) / 40 * (fwd > 0 ? -1 : 1), -.9, .6), 1 - Math.exp(-dt * 9));
      blink -= dt; if (blink < -.16) blink = 2.4 + Math.random() * 3.5;
      bot.look(eyeX, eyeY, blink < 0 ? Math.abs(blink + .08) / .08 : 1);
      // sonar to‘lqini va masofa
      let far = 34; for (const l of letters) { const hx = l.x - R.x, hz = l.z - R.z, f = s * hx + c * hz, r = Math.abs(c * hx - s * hz); if (f > 7 && r < 4 + f * .25) far = Math.min(far, f - 5.4 - l.hz * .6); }
      dist0 = lerp(dist0, Math.max(5, far), 1 - Math.exp(-dt * 10)); stir += dt; const on = R.mode !== 'idle' ? 1 : stir < 2.5 ? .6 : 0; lamp0 = lerp(lamp0, on, 1 - Math.exp(-dt * 4)); if (lamp0 < .01) lamp0 = 0; else wave += dt * .75;
      const go = Math.abs(R.v) > 2 && R.v > 0; bot.tail.k.value = lerp(bot.tail.k.value, go ? .28 : .7, 1 - Math.exp(-dt * 8));
      place();
      // hech narsa o‘zgarmasa, kadr chizilmaydi
      const a = [R.x, R.z, R.a, ...letters.map(l => l.x + l.z * 3 + l.a * 7 + (l.y || 0) + l.vx + l.vz)].reduce((q, n, i) => q + n * (i + 1.37), 0).toFixed(3);
      const b = [eyeX.toFixed(2), eyeY.toFixed(2), blink < 0 ? blink : 1, lamp0 > 0 ? t : 0].join();
      v.still = a === sig; const change = a !== sig || b !== sig2; sig = a; sig2 = b; return change;
    };
    function place() {
      const sn = Math.sin(R.a), cs = Math.cos(R.a), u = v.pool; bot.root.position.set(R.x, 0, R.z); bot.root.rotation.y = R.a; bot.body.rotation.x = clamp(-R.v * .0007, -.035, .035);
      u.h1.value.set(R.x + sn * 5.6, R.z + cs * 5.6, sn, cs); u.hk.value.set(.62, lamp0 * .85, wave, dist0);
      for (const l of letters) {
        const c = Math.cos(l.a), s = Math.sin(l.a); l.lean = clamp((s * l.vx + c * l.vz) * .009, -.2, .2);
        l.o.position.set(l.x, hv + (l.y || 0), l.z); l.o.rotation.set(l.lean, l.a, clamp(-(c * l.vx - s * l.vz) * .005, -.12, .12), 'YXZ'); l.g.position.x = l.x; l.g.position.z = l.z; l.g.rotation.z = l.a;
      }
    }
    function physics(dt) {
      const box = { x: R.x + Math.sin(R.a) * .9, z: R.z + Math.cos(R.a) * .9, a: R.a, hx: R.hx, hz: R.hz };
      const push = (l, h, vx, vz) => {
        const rx = h.x - l.x, rz = h.z - l.z, I = (l.hx * l.hx + l.hz * l.hz) / 3, rn = rz * h.n[0] - rx * h.n[1];
        const vn = (l.vx + l.w * rz - vx) * h.n[0] + (l.vz - l.w * rx - vz) * h.n[1];
        if (vn < 0) { const j = -1.05 * vn / (1 + rn * rn / I); l.vx += j * h.n[0]; l.vz += j * h.n[1]; l.w += j * rn / I; }
      };
      for (const l of letters) if (!l.fly) {
        const h = hit(box, l);
        if (h) { l.x += h.n[0] * h.d; l.z += h.n[1] * h.d; const rx = h.x - R.x, rz = h.z - R.z; push(l, h, Math.sin(R.a) * R.v + R.w * rz, Math.cos(R.a) * R.v - R.w * rx); l.touch = clock; }
      }
      for (let i = 0; i < letters.length; i++) for (let j = i + 1; j < letters.length; j++) {
        const A = letters[i], B = letters[j]; if (A.fly || B.fly) continue; if (Math.abs(A.x - B.x) + Math.abs(A.z - B.z) > C * 3) continue;
        if (Math.abs(A.vx) + Math.abs(A.vz) + Math.abs(A.w) + Math.abs(B.vx) + Math.abs(B.vz) + Math.abs(B.w) < .001) continue;
        const h = hit(A, B); if (!h || h.d < .02) continue;
        const k = h.d * .5; A.x -= h.n[0] * k; A.z -= h.n[1] * k; B.x += h.n[0] * k; B.z += h.n[1] * k;
        const av = [A.vx, A.vz], bv = [B.vx, B.vz];
        push(B, h, (av[0] + bv[0]) / 2, (av[1] + bv[1]) / 2); push(A, { ...h, n: [-h.n[0], -h.n[1]] }, (av[0] + bv[0]) / 2, (av[1] + bv[1]) / 2);
        A.touch = B.touch = clock;
      }
      const f = Math.exp(-dt * 6.5), g = Math.exp(-dt * 7.5);
      for (const l of letters) if (!l.fly) { l.x += l.vx * dt; l.z += l.vz * dt; l.a += l.w * dt; l.vx *= f; l.vz *= f; l.w *= g; if (Math.hypot(l.vx, l.vz) < .05) l.vx = l.vz = 0; if (Math.abs(l.w) < .01) l.w = 0;
        const x = l.x, z = l.z; keep(l, l.hx + .4, l.hz + .6); if (x === l.x && z === l.z) continue;
        box.x = R.x + Math.sin(R.a) * .9; box.z = R.z + Math.cos(R.a) * .9; const h = hit(box, l); if (h) { R.x -= h.n[0] * h.d; R.z -= h.n[1] * h.d; R.v *= .6; }
      }
    }

    const local = e => { const b = el.getBoundingClientRect(); return toFloor(v, e.clientX - b.left, e.clientY - b.top); };
    addEventListener('pointermove', e => { if (v.on && v.built) { const p = local(e); look.x = p.x; look.z = p.z; if (e.clientY < el.getBoundingClientRect().bottom) stir = 0; } }, { passive: true });
    const send = (x, z) => { if (!v.built || R.mode === 'intro' || R.mode === 'back' || calm.matches) return; target = { x, z }; keep(target, 11.2, 11.2); look.x = x; look.z = z; R.mode = 'go'; fresh(); R.path = null; R.away = true; for (const l of letters) if (l.fly && l.fly.u < 0) l.fly = null; wake(); };
    v.go = e => { const p = local(e); send(p.x, p.z); };
    v.drive = (k, down) => { if (!(k in { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 })) return false; keys[k] = down; if (down && v.built && R.mode !== 'intro' && R.mode !== 'back') { R.mode = 'keys'; R.path = null; R.idle = 0; R.away = true; } return true; };
    v.state = R; v.letters = letters;
    return v;
  }

  /* ================= 6-qism: umumiy modellar, kamera, tishli g‘ildiraklar, kichik modellar ================= */
  // n tishli, m modulli evolventa profilli g‘ildirak: bo‘luvchi radius = n·m/2
  function gearShape(n, m, holes = []) {
    const R = n * m / 2, rb = R * Math.cos(.349), ra = R + m * .96, rd = R - 1.22 * m, inv = x => Math.tan(x) - x, half = Math.PI / 2 / n * .96 + inv(.349), P = [];
    for (let i = 0; i < n; i++) { const a = i * TAU / n, L = []; for (let j = 0; j <= 5; j++) { const r = lerp(Math.max(rb, rd + .16 * m), ra, j / 5), t = half - inv(Math.acos(Math.min(1, rb / r))); L.push([r, t]); } const root = [rd, L[0][1] + .05 * m / R * 2]; for (const [r, t] of [root, ...L]) P.push([Math.cos(a - t) * r, Math.sin(a - t) * r]); for (const [r, t] of [...L.reverse(), root]) P.push([Math.cos(a + t) * r, Math.sin(a + t) * r]); }
    return holed(poly(P), ...holes);
  }
  // birinchi g‘ildirak burchagi a, ikkinchisi dir yo‘nalishda: tishlar tishlashadigan burchak
  const mate = (a, n1, n2, dir) => dir + Math.PI - Math.PI / n2 - (a - dir) * n1 / n2;
  // disk oynalari: n ta kegay orasidagi teshiklar
  const windows = (n, r0, r1, web = .5) => Array.from({ length: n }, (_, i) => { const m = i * TAU / n, a = r => TAU / n / 2 - web / r; return [[...arc(0, 0, r1, m - a(r1), m + a(r1), 12), ...arc(0, 0, r0, m + a(r0), m - a(r0), 6)]]; });
  function gear(k, n, m, h, f, o = {}) { k.slab(gearShape(n, m, o.holes), h, f, 0, o.y || 0, 0, null, Math.min(.11, m * .16), o.seg || 12); }

  /* ---------- Telefon: titan ramka, shisha ekran. Tik turadi, ekrani +z ga ---------- */
  function face(w, h, r) { const g = new T.ShapeGeometry(rrect(w, h, r), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
  // sayt papkadan ikki marta bosib ochilsa (file:), brauzer rasm faylini teksturaga bermaydi: nusxasi js/ekranlar.js dan olinadi
  const shots = {}, local = location.protocol === 'file:'; let bank = null;
  const shotSrc = name => local ? (bank ||= new Promise(ok => { const x = document.createElement('script'); x.src = 'js/ekranlar.js'; x.onload = x.onerror = () => ok(window.EKRAN || {}); document.head.append(x); })).then(b => b[name]) : Promise.resolve(`img/together/${name}.webp`);
  function shot(name) {              // ilova ekrani (img/together/*.webp)
    if (shots[name]) return shots[name];
    const t = shots[name] = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    shotSrc(name).then(src => { if (!src) return; const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; views.forEach(poke); }; i.src = src; });
    return t;
  }
  function phone(first, tone = 0) {
    const f = tone ? { c: '#2a2f34', m: .9, r: .3, g: .35 } : { c: '#b8bcbf', m: 1, r: .27, g: .3 }, g = make(k => {
      k.slab(rrect(7.16, 14.9, 1.15), .82, f, 0, 0, -.41, [Q, 0, 0], .13, 14); k.slab(rrect(6.98, 14.72, 1.06), .03, F.black, 0, 0, .398, [Q, 0, 0], .012, 14);
      for (const [y, h] of [[3.3, 1.5], [1.35, 1.5]]) k.box(.09, h, .3, f, -3.62, y, 0, .035); k.box(.09, 2.2, .3, f, 3.62, 2.3, 0, .035); k.box(.09, .7, .3, F.org, -3.62, 5.2, 0, .035);
      for (const s of [-1, 1]) for (const y of [-5.6, 5.8]) k.box(.02, .14, .84, { c: '#7d8388', r: .5 }, s * 3.58, y, 0, 0); for (const x of [-1.5, 1.5]) k.box(.14, .02, .84, { c: '#7d8388', r: .5 }, x, -7.45, 0, 0);
      k.box(1, .02, .3, dk, 0, -7.455, 0, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.cyl(.07, .01, dk, s * (1.9 + i * .26), -7.455, 0, 'Y', 10, 0);
    });
    const G = face(6.66, 14.4, .92), mk = z => { const m = new T.Mesh(G, new T.MeshBasicMaterial({ transparent: true })); m.position.z = z; m.renderOrder = 1; g.add(m); return m; }, a = mk(.431), c = mk(.436), gl = new T.Mesh(face(6.96, 14.7, 1.05), M.glass); gl.position.z = .442; gl.renderOrder = 3; g.add(gl);
    a.material.map = shot(first); c.material.opacity = 0; c.visible = false; let cur = first, k = 1; const dim = () => { const q = dark() ? (tone ? 1.35 : .96) : (tone ? 1.3 : .86); a.material.color.setScalar(q); c.material.color.setScalar(q); }; dim();
    Object.assign(g.userData, {
      dim, show(n) { if (n === cur) return; if (k < 1) a.material.map = c.material.map; c.material.map = shot(n); c.material.needsUpdate = a.material.needsUpdate = true; c.visible = true; c.material.opacity = 0; k = 0; cur = n; },
      step(dt) { if (k >= 1) return false; k = Math.min(1, k + dt * 4.5); c.material.opacity = k; if (k >= 1) { a.material.map = c.material.map; c.visible = false; } return true; }
    });
    return g;
  }
  // konsept ko‘rinishi: hologramma
  const ghost = o => { const L = []; o.traverse(m => { if (!m.isMesh) return; if (m.name === 'ink' || m.material.map && m.name !== 'cf') m.visible = false; else L.push(m); }); for (const m of L) { m.material = M.holo; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; const q = new T.Mesh(m.geometry, M.mask); q.renderOrder = 2.5; m.add(q); } return o; };
  // teshikli balka (Technic qadami 0.8 sm), o‘qi x bo‘ylab
  const strut = (k, n, f, x, y, z, r = null, h = .72) => { const L = n * .8, s = rrect(L, .76, .38); k.slab(holed(s, ...Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * .8, 0, .25])), h, f, x, y, z, r, .05, 10); };

  /* ---------- Kamera va sudrab aylantirish ---------- */
  const aim = (v, yaw, pit, d, x = 0, y = 0, z = 0) => { v.cam.near = Math.max(.3, d * .12); v.cam.far = d * 5; v.cam.position.set(x + Math.sin(yaw) * Math.cos(pit) * d, y + Math.sin(pit) * d, z + Math.cos(yaw) * Math.cos(pit) * d); v.cam.lookAt(x, y, z); v.cam.updateMatrixWorld(); v.cam.updateProjectionMatrix(); };
  const reach = (v, hw, hh) => { const t = Math.tan(v.cam.fov * Math.PI / 360); return Math.max(hw / (t * v.w / v.h), hh / t); };
  function orbit(v, yaw, pit, lo = .1, hi = 1.2) {
    v.yaw = v.toYaw = yaw; v.pit = v.toPit = pit; let p = null; const el = v.el;
    el.style.touchAction = 'pan-y'; el.classList.add('grab');
    el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,input,a,label') || (e.pointerType !== 'mouse' && el.closest('.card'))) return; p = { x: e.clientX, y: e.clientY, a: v.toYaw, b: v.toPit }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!p) return; v.held = true; v.toYaw = p.a - (e.clientX - p.x) * .008; if (e.pointerType === 'mouse') v.toPit = clamp(p.b + (e.clientY - p.y) * .005, lo, hi); poke(v); });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { p = null; });
    v.ease = dt => { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 9), a = v.toYaw - v.yaw, b = v.toPit - v.pit; v.yaw += a * k; v.pit += b * k; return Math.abs(a) + Math.abs(b) > .0006; };
  }

  /* ================= Men haqimda: uchta tishli g‘ildirak ================= */
  function gears(el, tags) {
    const n = [24, 18, 24], m = 1, C = [], G = [], RING = []; let u = 0, spin = .5, drag = null, sc = scrollY;
    const v = view(el, v => {
      lights(v, 40, 3); floor(v, { rx: 46, rz: 26, grid: 7, gridK: .7 }); v.cam.fov = 22; v.ao = 2; v.mirror = 6;
      const ST = { c: '#c9ced3', m: 1, r: .24, b: -.7 }, BK = { c: '#1c2024', m: .9, r: .3, g: .3, b: -.35 };
      [[ST, F.ano, '#6fdcff'], [BK, F.ti, '#ff6a1a'], [ST, F.ano, '#d9f2ff']].forEach(([a, b, c], i) => {
        const N = n[i], R = N * m / 2, q = N * .272, g = make(k => {
          gear(k, N, m, 2.4, a, { holes: windows(i === 1 ? 5 : 6, q + .75, R - 2.3, .62), y: .1, seg: 16 }); k.turn([[R - 1.5, 2.45], [R - 1.5, 2.62], [R - 1.95, 2.62], [R - 1.95, 2.45]], a, 0, 0, 0, 'y', 96, .05);
          k.turn([[q + .62, .02], [q + .62, 2.95], [q + .3, 3.2], [q + .06, 3.2], [q + .02, 2.9]], b, 0, 0, 0, 'y', 96, .06); for (let j = 0; j < 12; j++) { const t = (j + .5) * TAU / 12; screw(k, Math.sin(t) * (q + .34), 3.12, Math.cos(t) * (q + .34), .13, F.steel); }
          k.cyl(q + .05, .3, { mat: 'seal' }, 0, 2.62, 0, 'y', 72, .02);
        }); g.userData.r = R; const l = new T.Mesh(new T.RingGeometry(q - .16, q - .05, 96), rays('', { c, k: 2.2 })); l.rotation.x = -Q; l.position.y = 2.94; g.add(l); RING.push(l.material); v.scene.add(g); G.push(g);
      });
    });
    v.fit = (w, h) => {
      const tall = w < 640; C.length = 0;
      if (tall) C.push([-6.6, -16.4], [6.6, 0], [-6.6, 16.4]); else { const k = 20.5, dz = Math.sqrt(21 * 21 - k * k); C.push([-k, -dz / 2], [0, dz / 2], [k, -dz / 2]); }
      for (const i of [0, 2]) { const dx = C[i][0] - C[1][0], dz = C[i][1] - C[1][1], d = Math.hypot(dx, dz); C[i][0] = C[1][0] + dx / d * 21; C[i][1] = C[1][1] + dz / d * 21; }
      G.forEach((g, i) => g.position.set(C[i][0], 0, C[i][1]));
      aim(v, 0, tall ? .98 : .72, tall ? reach(v, 19.5, 27.4) : reach(v, 34.6, 12.6), tall ? -1.4 : 0, 1, tall ? .6 : .4); v.pool.fr.value.set(0, 0, tall ? 30 : 52, tall ? 44 : 26);
      tags.forEach((t, i) => { const [x, y] = toPx(v, V3(C[i][0], 3.0, C[i][1])); t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
    };
    const turn = () => {
      const d01 = Math.atan2(-(C[1][1] - C[0][1]), C[1][0] - C[0][0]), d12 = Math.atan2(-(C[2][1] - C[1][1]), C[2][0] - C[1][0]);
      const a = u / n[0], b = mate(a, n[0], n[1], d01), c = mate(b, n[1], n[2], d12);
      G[0].rotation.y = a; G[1].rotation.y = b; G[2].rotation.y = c;
    };
    v.update = dt => {
      const ds = scrollY - sc; sc = scrollY; if (!calm.matches) spin += clamp(ds * .02, -3, 3);
      spin = lerp(spin, drag ? 0 : .55, 1 - Math.exp(-dt * 2.2)); if (!drag) u += spin * dt * 3; turn(); for (const r of RING) r.uniforms.k.value = 1.6 + Math.min(2.6, Math.abs(spin) * .5); return true;
    };
    const at = e => { const b = el.getBoundingClientRect(), p = toFloor(v, e.clientX - b.left, e.clientY - b.top, 2.5); let k = -1; C.forEach((c, i) => { if (Math.hypot(p.x - c[0], p.z - c[1]) < n[i] / 2 + 1.4) k = i; }); return { k, p }; };
    const ang = (p, k) => Math.atan2(-(p.z - C[k][1]), p.x - C[k][0]);
    el.style.touchAction = 'pan-y'; el.classList.add('grab');
    el.addEventListener('pointerdown', e => { if (!v.built) return; const { k, p } = at(e); if (k < 0) return; drag = { k, a: ang(p, k), t: performance.now() }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!drag) return; const a = ang(at(e).p, drag.k), d = wrap(a - drag.a) * n[drag.k] * (drag.k === 1 ? -1 : 1), now = performance.now(); u += d; spin = clamp(d / Math.max(8, now - drag.t) * 330, -14, 14); drag.a = a; drag.t = now; poke(v); });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { drag = null; });
    return v;
  }

  /* ================= Yo‘nalishlar: oltita kichik model ================= */
  const CARBON_ = { mat: 'cf', s: 1.7 }, tray = (w, d, h = .3, r = .5) => make(k => { k.slab(rrect(w, d, r, true), h, CARBON_, 0, 0, 0, null, .045); for (const x of [-1, 1]) for (const z of [-1, 1]) screw(k, x * (w / 2 - .55), h, z * (d / 2 - .55), .2, F.steel); });
  const MINI = {
    // motor, g‘ildirak va datchik: bitta harakat uzeli
    robot() {
      const g = group(), m = motor(1), w = wheel(1), e = group(sonar()); m.position.set(-.8, 3.4, -1.3); w.position.set(2.3, 3.4, -.4); e.position.set(-3.6, 2.05, 3.3); e.rotation.y = -.3; const f = tray(7.4, 9.4, .3, .9); f.position.set(-2.4, 0, .2);
      g.add(m, w, e, f, make(k => { k.prof([[-2.6, .3], [-2.6, 2.2], [-1.9, 4.6], [.5, 4.6], [1.1, 2.2], [1.1, .3]], .26, F.ano, -1.86, 0, -.6, null, .06, [[-1.6, 1.3, .35], [0, 1.3, .35]]); screw(k, -2.0, 4.2, -2.05, .16, F.steel, [0, 0, Q]); loom(k, [-3.98, .62, 2.6], [0, .4, -1.2], [-3.4, .5, -2.6], [.2, .5, 1.4], [WO, WG, WI, WB], [.254, 0, 0], [.2, 0, 0], .062, -.2); }));
      return { g, r: 6.5, y: 2.9, x: -1.1, tick(t, dt, k) { w.userData.spin.rotation.x += dt * (1.2 + k * 7); } };
    },
    // bosma plata: mis, tekstolit, himoya qatlami va detallar sterjenlar bo‘ylab ajraladi
    pcb() {
      const g = group(), B = group(), CU = { c: '#dc8a56', m: 1, r: .3, g: .25, b: .07 }, W = 4.5, D = 3.3, C = -.2, U = Array.from({ length: 8 }, (_, i) => i - 3.5), H = [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]], bore = r => H.map(([x, z]) => [x, z, r]), plate = (e = 0) => rrect(W - e, D - e, .24);
      B.scale.setScalar(2); g.add(B);
      // yo‘laklar: [nuqtalar (x, z), eni]
      const NET = [
        ...U.map(u => { const a = u * .0805, b = u * .254, x = C + .62 + (3.5 - Math.abs(u)) * .055; return [[[C + .44, a], [x, a], [x + Math.abs(b - a), b], [1.76, b]], .034]; }),
        ...U.map((u, i) => { const a = C + u * .0805, b = .2 + u * .11, z = -.52 - (7 - i) * .035; return [[[a, -.44], [a, z], [b, z - (b - a)], [b, -1.3]], .034]; }),
        ...U.map(u => { const a = C + u * .0805, b = .16 + u * .24, z = .54 + (u < -1.4 ? 3.5 + u : 3.5 - u) * .03; return [[[a, .44], [a, z], [b, z + Math.abs(b - a)], [b, 1.38]], .034]; }),
        // uzunligi tenglashtirilgan juft chiziq: ilon izi bo‘lib boradi
        ...[-1, 1].map(s => { const P = [[C - .44, s * .04]]; for (let i = 0; i < 6; i++) { const x = -.78 - i * .1; P.push([x, s * .04], [x, s * .15], [x - .05, s * .15], [x - .05, s * .04]); } return [[...P, [-1.62, s * .04]], .03]; }),
        [[[C - .44, -.2], [-.86, -.2], [-1.06, -.4], [-1.06, -.62]], .034], [[[C - .44, -.28], [-.8, -.28], [-.88, -.36], [-.88, -.62]], .034], [[[C - .44, .2], [-.84, .2], [-1.0, .36], [-1.0, .7]], .034], [[[-1.72, .3], [-1.72, .62], [-1.5, .84]], .12], [[[-1.0, .9], [-.62, .9], [-.62, 1.34]], .12]
      ];
      const PAD = [...U.map(u => [1.76, u * .254, .17, .17]), ...U.map(u => [.2 + u * .11, -1.3, .06, .2]), ...U.flatMap(u => [[.16 + u * .24, 1.12, .11, .09], [.16 + u * .24, 1.38, .11, .12]]), ...[0, 1, 2, 3].flatMap(q => U.map(u => { const a = u * .0805, b = [.44, -.44][q % 2]; return q < 2 ? [C + b, a, .16, .045] : [C + a, b, .045, .16]; })), ...[-1, 1].map(s => [-1.62, s * .04, .2, .055]), [-1.06, -.68, .12, .12], [-.88, -.68, .12, .12], [-1.0, .82, .22, .34], [-1.52, .82, .22, .34], [-.62, 1.36, .2, .2]];
      const VIA = []; for (let i = 0; i < 13; i++) for (const z of [-1.53, 1.53]) VIA.push([-1.56 + i * .26, z]); for (let i = 0; i < 8; i++) if (i < 2 || i > 5) VIA.push([-2.12, -.91 + i * .26]); for (let i = 0; i < 9; i++) VIA.push([2.12, -1.04 + i * .26]); VIA.push([.72, -.62], [.9, -.62], [.72, .62], [1.1, -1.0], [-.52, -.94], [-.34, -.94], [-1.5, -1.05], [-1.3, -1.05], [1.24, .98], [-1.5, .3]);
      const strip = (k, P, w, y) => { const L = [], R = []; P.forEach((q, i) => { const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, a = n(P[Math.max(0, i - 1)], P[Math.max(1, i)]), b = n(P[Math.min(P.length - 2, i)], P[Math.min(P.length - 1, i + 1)]), m = w / (1 + a[0] * b[0] + a[1] * b[1]) / 1, x = (a[0] + b[0]) * m / 1, z = (a[1] + b[1]) * m / 1; L.push([q[0] + x / 2, -q[1] - z / 2]); R.unshift([q[0] - x / 2, -q[1] + z / 2]); }); k.slab(poly([...L, ...R]), .022, CU, 0, y, 0, null, .004); };
      const jig = make(k => {
        k.slab(rrect(4.86, 3.66, .34, true), .2, F.ano, 0, 0, 0, null, .035); k.slab(rrect(4.5, 3.3, .3, true), .02, CARBON_, 0, .19, 0, null, .005);
        for (const [x, z] of H) { k.cyl(.2, .09, F.org, x, .2, z, 'y', 24, .02); k.cyl(.075, 3.75, F.can, x, .2, z, 'y', 18, .015); k.turn([[.12, 0], [.12, .16], [.09, .2], [0, .2]], F.org, x, 3.82, z, 'y', 24, .02); }
      });
      const low = make(k => k.slab(holed(plate(.12), ...bore(.24), ...VIA.filter((_, i) => i % 3).map(([x, z]) => [x, -z, .062]), ...U.map(u => [1.76, -u * .254, .1]), [C, 0, .5, .06, .03], [C, -.34, .9, .05, .024], [-1.5, .86, .05, .7, .024], [.9, .34, .05, .9, .024]), .035, CU, 0, 0, 0, null, .008));
      const core = make(k => {
        k.slab(holed(plate(), ...bore(.12)), .16, { c: '#33301d', r: .62, g: .7 }, 0, 0, 0, null, .012); for (const [P, w] of NET) strip(k, P, w, .16); for (const [x, z, w, d] of PAD) k.box(w, .026, d, F.gold, x, .172, z, .006);
        for (const [x, z] of VIA) k.turn([[.045, 0], [.045, .024], [.022, .024], [.022, .004], [0, .004]], CU, x, .16, z, 'y', 12, 0); for (const [x, z] of H) k.turn([[.21, 0], [.21, .022], [.122, .022]], F.gold, x, .16, z, 'y', 28, 0); k.slab(rrect(.42, .42, .04), .022, F.gold, C, .16, 0, null, .005);
      });
      // himoya qatlami: detal oyoqlari joylari ochiq, ustida oq yozuvlar
      const px = 210, q = cv(W * px, D * px), x = q.getContext('2d'); x.scale(px, px); x.translate(W / 2, D / 2); x.fillStyle = 'rgba(9,92,146,.8)'; x.fillRect(-W, -D, W * 2, D * 2); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (const [a, b, w, d] of [...PAD, [C, 0, .44, .44]]) x.fillRect(a - w / 2 - .016, b - d / 2 - .016, w + .032, d + .032); for (const [a, b] of H) { x.beginPath(); x.arc(a, b, .23, 0, 7); x.fill(); }
      x.globalCompositeOperation = 'source-over'; x.fillStyle = x.strokeStyle = '#eef4f7'; x.lineWidth = .024; for (const [a, b, w, d] of [[C, 0, 1.12, 1.12], [1.76, 0, .32, 2.12], [.2, -1.27, 1.12, .42], [-1.26, .82, .86, .74], [-.97, -.68, .5, .3]]) x.strokeRect(a - w / 2, b - d / 2, w, d);
      for (const [s, a, b, z = .13] of [['U1', C - .4, -.66], ['J1', 1.42, -1.08], ['J2', -.5, -1.3], ['L1', -1.52, 1.3], ['Y1', -1.38, -.68], ['USB', -1.56, -.42, .12], ['R1-R8', 1.32, 1.18, .11]]) text(x, s, a, b, z, { w: 700 }); text(x, 'MQ', 1.06, .74, .3, { f: LOGO, w: 800 });
      const tx = new T.CanvasTexture(q); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; tx.repeat.set(1 / W, -1 / D); tx.offset.set(.5, .5); M.lak = new T.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: .16 });
      const skin = make(k => k.slab(holed(plate(), ...bore(.12)), .014, { mat: 'lak' }, 0, 0, 0, null, .003)); skin.children[0].renderOrder = 3;
      const top = make(k => {
        chip(k, .72, .72, C, 0, 0, { n: 8, m: 8, t: ['MQ-32', '2026'], px: 230 }); usb(k, -1.93, 0, 0, .9, .33, .74, [0, -Q, 0]); pins(k, 8, 1.76, 0, 0, { ax: 'z', up: .58, dn: .26 });
        k.box(1.06, .1, .32, F.white, .2, .06, -1.36, .02); k.box(1.0, .05, .12, F.blk, .2, .12, -1.24, .01); for (const u of U) k.box(.04, .02, .16, F.tin, .2 + u * .11, .016, -1.2, 0);
        k.slab(rrect(.62, .62, .14, true), .32, { c: '#24292e', r: .62, g: 1 }, -1.26, 0, .82, null, .04); k.ink(.4, .24, (c, a, b) => { c.fillStyle = '#c9d2d8'; text(c, '100', a / 2, b * .54, .2); }, -1.26, .322, .82, null, 150); k.slab(rrect(.36, .28, .06), .09, F.can, -.97, 0, -.68, null, .02);
        can(k, -.62, 0, 1.2, .2, .4, '47'); for (const u of U) smd(k, .16 + u * .24, 0, 1.12, 'r', 0, .72); for (const [a, b, r] of [[.42, -.42, 0], [.42, .42, 0], [-.7, -.46, 1], [-.72, .5, 1], [.8, -.86, 0], [1.1, .82, 1]]) smd(k, a, 0, b, 'c', r, .85);
      });
      const lamps = new T.InstancedMesh(new T.BoxGeometry(.13, .05, .1), new T.MeshBasicMaterial(), 8), X = new T.Object3D(); U.forEach((u, i) => { X.position.set(.16 + u * .24, .04, 1.38); X.updateMatrix(); lamps.setMatrixAt(i, X.matrix); lamps.setColorAt(i, new T.Color('#000')); }); top.add(lamps);
      // yo‘laklarda yuguradigan signal
      const P = [], T2 = [], I = []; NET.forEach(([L, w], n) => { let s = 0; for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w * .32, nz = (b[0] - a[0]) / l * w * .32, k = P.length / 3; P.push(a[0] + nx, 0, a[1] + nz, a[0] - nx, 0, a[1] - nz, b[0] + nx, 0, b[1] + nz, b[0] - nx, 0, b[1] - nz); T2.push(s, n * .37, s, n * .37, s + l, n * .37, s + l, n * .37); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); s += l; } });
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fg.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(T2, 2)); fg.setIndex(I);
      const flow = new T.Mesh(fg, rays('float a=fract(q.x*.55-t*.8+q.y);f=smoothstep(.72,1.,a)*(1.-smoothstep(.985,1.,a));', { c: '#8fe9ff', k: 2.1 })); flow.position.y = .187; flow.renderOrder = 4; core.add(flow); B.add(jig, low, core, skin, top);
      const SHUT = [.3, .336, .52, .536], OPEN = [.44, 1.36, 2.3, 3.12], cold = new T.Color('#0a2a36'), lit = new T.Color(1.2, 4.2, 5.4), col = new T.Color(); let c = 0, o = 1;
      return { g, r: 6.25, y: 3.5, pit: .54, tick(t, dt, k) {
        c = k > .5 ? 0 : (c + dt) % 10; o = lerp(o, c < 5 ? 1 : 0, 1 - Math.exp(-dt * 3.4)); [low, core, skin, top].forEach((m, i) => { m.position.y = lerp(SHUT[i], OPEN[i], o); });
        flow.material.uniforms.t.value = t * (1 + k * .8); for (let i = 0; i < 8; i++) { const a = (t * 7 - i) % 14, b = Math.exp(-Math.min(Math.abs(a), Math.abs(a - 14), Math.abs(a - 14 + 2 * i)) * .9) * (1 - o); lamps.setColorAt(i, col.copy(cold).lerp(lit, b)); } lamps.instanceColor.needsUpdate = true;
      } };
    },
    // ESP32 va radioto‘lqin
    iot() {
      const g = group(), e = esp32(220); e.position.y = 1.2; e.rotation.y = .5; g.add(e); const W = [], h = group(); h.position.set(-1.05, 1.75, -1.75); h.rotation.y = .55; g.add(h);
      for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.TorusGeometry(.72 + i * .5, .03, 10, 60, 1.7), rays('f=smoothstep(0.,.16,q.x)*(1.-smoothstep(.84,1.,q.x));', { k: 0 })); m.rotation.z = Q - .85; h.add(m); W.push(m.material.uniforms); }
      return { g, r: 3.5, y: 1.95, x: -.2, tick(t, dt, k) { W.forEach((u, i) => { const p = (t * (1 + k) - i * .24) % 1.5; u.k.value = p < 0 || p > 1.1 ? .12 : .12 + .8 * Math.sin(p / 1.1 * Math.PI); }); } };
    },
    // telefon va ilovadan ajralib chiqqan shisha panellar
    app() {
      const g = group(), p = phone('a4'), h = group(p); p.scale.setScalar(.72); h.position.y = 5.7; h.rotation.set(-.12, .42, .03); g.add(h);
      const card = (w, d, c, rows) => { const o = make(k => { k.slab(rrect(w, d, .34), .12, { mat: 'smoke' }, 0, 0, 0, [Q, 0, 0], .03, 10); rows.forEach(([a, b, q, r = .1]) => k.slab(rrect(q, r * 2, r), .02, { mat: c }, a, b, .13, [Q, 0, 0], .004, 6)); }, false); h.add(o); return o; };
      const B = [card(3.3, 1.5, 'gl', [[-.45, .3, 1.7], [-.05, -.15, 2.5, .06]]), card(2.7, 1.3, 'hot', [[-.55, 0, .5, .25], [.45, .16, 1.1, .07], [.3, -.16, .8, .07]])]; B[0].position.set(2.7, 1.8, 1.9); B[1].position.set(-2.6, -1.5, 2.4);
      return { g, r: 6.1, y: 5.6, dim: p.userData.dim, tick(t, dt, k) { B.forEach((o, i) => { o.position.y = [1.9, -1.4][i] + Math.sin(t * 1.1 + i * 2) * .14; o.position.z = 1.6 + i * .5 + k * 1.3; }); return p.userData.step(dt); } };
    },
    // kamera detalni taniydi
    ai() {
      const g = group(), c = group(espcam()); c.children[0].rotation.x = Q; c.scale.setScalar(1.25); c.position.set(-3.5, 3.6, -1.3); c.rotation.y = .9; g.add(c, make(k => { k.in(-3.5, 0, -1.3, [0, .9, 0], k => { k.slab(rrect(3.4, 2.4, .5, true), .3, CARBON_, 0, 0, 0, null, .045); k.box(1.4, 1.5, .24, F.ano, 0, .95, -.22, .05); screw(k, 0, 1.0, -.09, .16, F.steel, [Q, 0, 0]); }); k.in(3, 0, .4, null, k => { k.cyl(1.9, .34, F.ano, 0, 0, 0, 'y', 56, .06); k.cyl(1.7, .06, { mat: 'seal' }, 0, .33, 0, 'y', 56, .02); }); }));
      const o = make(k => { gear(k, 14, .4, 1.1, { c: '#c9ced3', m: 1, r: .24, b: -.6 }, { holes: windows(5, .95, 1.9, .28) }); k.turn([[.85, 0], [.85, 1.5], [.7, 1.6], [.42, 1.6], [.4, 0]], F.org, 0, -.2, 0, 'y', 40, .05); }), q = group(o), wrapG = group(q); o.rotation.x = Q; o.position.z = -.55; wrapG.position.set(3, 3.65, .4); wrapG.rotation.y = -.35; g.add(wrapG);
      const br = new T.Mesh(new T.PlaneGeometry(7, 7), rays('vec2 p=abs(q-.5)*2.;float m=max(p.x,p.y),l=smoothstep(.93,.94,m)*(1.-smoothstep(.965,.975,m));f=l*step(.66,min(p.x,p.y))+smoothstep(.004,.0,abs(q.y-fract(t*.35)))*step(m,.93)*.3+step(m,.93)*.006;', { k: 2.4 })); br.position.z = .9; wrapG.add(br);
      const cone = new T.Mesh(new T.ConeGeometry(3.6, 6.6, 4, 1, true), rays('f=(.012+.1*q.y*q.y)*(.8+.2*sin(q.y*60.-t*5.));', { k: 1.2 })); cone.geometry.rotateY(Math.PI / 4); cone.geometry.rotateX(-Q); cone.position.set(-.25, 3.95, -.45); cone.lookAt(V3(3.4, 3.7, .55)); g.add(cone);
      return { g, r: 6.4, y: 3.4, tick(t, dt, k) { const z = 1 + Math.max(0, Math.sin(t * 1.6)) * .04 - k * .08; br.scale.set(z, z, 1); br.material.uniforms.t.value = cone.material.uniforms.t.value = t; o.rotation.z += dt * (.3 + k); } };
    },
    // o‘quv konstruktori: balka, tishli uzatma va g‘ildiraklar birma-bir yig‘iladi
    edu() {
      const g = group(), P = [], A = { c: '#d5dade', r: .36, g: .3 }, B = { c: '#ff6a14', r: .36, g: .3 }, D = { c: '#1a1e22', r: .4, g: .4 }, add = (fn, x, y, z, from = [0, 7, 0]) => { const o = make(fn); o.position.set(x, y, z); g.add(o); P.push({ o, b: V3(x, y, z), f: V3(...from), d: P.length * .14 }); return o; }, V = [Q, 0, 0];
      for (const z of [1.5, -1.5]) add(k => { strut(k, 11, D, 0, 0, -.36, V); }, 0, 1.5, z); add(k => { strut(k, 5, A, 0, -.36, 0, [0, Q, 0]); strut(k, 5, A, 0, -.36, 0, [0, Q, 0]); }, -3.2, 2.26, 0); add(k => strut(k, 5, A, 0, -.36, 0, [0, Q, 0]), 3.2, 2.26, 0);
      add(k => { k.box(3.0, 1.9, 2.2, A, 0, .95, 0, .12); k.box(2.6, .1, 1.8, D, 0, 1.92, 0, .04); for (const x of [-.8, 0, .8]) k.cyl(.2, .12, D, x, 1.96, 0, 'y', 18, .02); k.cyl(.3, .5, D, 0, .95, 1.05, 'z', 24, .03); }, -.4, 2.0, 0);
      const g1 = add(k => k.in(0, 0, 0, V, k => gear(k, 24, .16, .5, B, { holes: [[0, 0, .24], ...windows(4, .55, 1.35, .22)] })), -.4, 2.95, 1.9, [0, 0, 7]), g2 = add(k => k.in(0, 0, 0, V, k => gear(k, 12, .16, .5, D, { holes: [[0, 0, .24], [.5, 0, .12], [-.5, 0, .12]] })), -.4 + 2.88 * .82, 2.95 - 2.88 * .572, 1.9, [0, 0, 7]);
      const WH = []; for (const x of [-3.2, 3.2]) for (const s of [1, -1]) WH.push(add(k => k.in(0, 0, 0, [s > 0 ? Q : -Q, 0, 0], k => { k.turn([[.95, 0], [1.42, 0], [1.55, .16], [1.55, 1.0], [1.42, 1.16], [.95, 1.16]], F.rub, 0, 0, 0, 'y', 44, .06); for (let i = 0; i < 22; i++) k.in(0, 0, 0, [0, i / 22 * TAU, 0], k => k.box(.2, 1.0, .12, F.rub, 0, .58, 1.56, .03)); k.turn([[.96, .02], [.96, 1.1], [.84, 1.14], [.78, .8], [.3, .8], [.28, 1.0], [0, 1.0]], A, 0, 0, 0, 'y', 36, .03); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; k.cyl(.16, .02, dk, Math.sin(a) * .55, .8, Math.cos(a) * .55, 'y', 14, 0); } }), x, 1.5, s * 2.05, [0, 0, s * 7]));
      add(k => { k.in(0, 0, 0, [0, 0, .5], k => strut(k, 7, B, 1.6, 0, -.36, V)); k.in(2.8, 1.55, 0, [0, 0, -.35], k => strut(k, 4, D, .7, 0, .36, V)); for (const [x, y] of [[-.6, -.32], [2.8, 1.55]]) k.cyl(.23, 1.5, D, x, y, -.4, 'z', 18, .04); }, 1.4, 4.0, -.3, [0, 7, 0]);
      let c = 9;
      return { g, r: 5.9, y: 3.0, x: .8, hover() { if (c > 3) c = 0; }, tick(t, dt) { c += dt; for (const p of P) { const u = clamp((c - p.d) / .55, 0, 1), k = 1 - (1 - u) ** 3; p.o.position.copy(p.b).addScaledVector(p.f, 1 - k); p.o.visible = u > 0; } if (c > 2.4) { const a = dt * 1.1; g1.rotation.z += a; g2.rotation.z -= a * 2; for (const w of WH) w.rotation.z -= a; } } };
    }
  };
  function mini(el, kind, host = el) {
    let it, k = 0, on = 0, off = 0, yaw = 0;
    const v = view(el, v => { v.cam.fov = 20; it = MINI[kind](); v.scene.add(it.g); lights(v, it.r * 1.7, 3, [-.45, 1, .5], 1024); floor(v, { rx: it.r * 1.9, x: it.x || 0, grid: it.r > 5 ? 2 : 1, gridK: .8 }); v.ao = it.r * .16; v.theme = () => it.dim && it.dim(); });
    v.fit = () => { v.d = reach(v, it.r * 1.06, it.r * .92); };
    v.update = (dt, t) => {
      k = lerp(k, on, 1 - Math.exp(-dt * 6)); const b = el.getBoundingClientRect(), to = clamp((b.top + b.height / 2 - innerHeight / 2) / innerHeight, -1, 1) * .7 + off * .5;
      yaw = calm.matches ? 0 : lerp(yaw, to, 1 - Math.exp(-dt * 5)); it.tick(t, dt, k); aim(v, .32 + yaw, it.pit || .4, v.d, it.x || 0, it.y, 0); return true;
    };
    host.addEventListener('pointerenter', () => { on = 1; it && it.hover && it.hover(); }); host.addEventListener('pointerleave', () => { on = off = 0; });
    host.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); off = clamp((e.clientX - b.left) / b.width - .5, -.5, .5) * -1; }, { passive: true });
    return v;
  }

  /* ================= 7-qism: Together, sumo robot, shovqin ================= */
  // egri bo‘ylab yuguradigan nur: h — boshi (0..1), dir — yo‘nalishi
  function trail(curve, c = '#6fdcff', r = .05, seg = 80) {
    const m = new T.Mesh(new T.TubeGeometry(curve, seg, r, 8), rays('float x=dir>0.?q.x:1.-q.x,d=h-x;f=d>0.?exp(-d*7.)*smoothstep(0.,.02,d+.012):smoothstep(-.02,0.,d);f*=k2;f+=.05*base;', { c, k: 2.6, pars: 'uniform float h,dir,k2,base;', uni: { h: { value: 0 }, dir: { value: 1 }, k2: { value: 0 }, base: { value: 1 } } }));
    m.renderOrder = 4; m.userData.u = m.material.uniforms; return m;
  }
  // yorug‘ belgi: draw(x, w, h) oq rangda chizadi, o‘zi nur beradi
  function sign(w, h, draw, c = '#8fe9ff', k = 1.9, px = 100) {
    const q = cv(w * px, h * px), x = q.getContext('2d'); x.scale(px, px); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; draw(x, w, h); const t = new T.CanvasTexture(q); t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), rays('f=texture2D(map,q).a;', { c, k, pars: 'uniform sampler2D map;', uni: { map: { value: t } } })); m.renderOrder = 5; return m;
  }

  /* ---------- Together: ikki telefon qanday bog‘lanadi ---------- */
  // har bir bosqich: [A boshida, B boshida, belgi, yo‘nalish, A oxirida, B oxirida]
  const PAIR = [['a1', 'b0', 'code', 1, 'a1', 'b1'], ['a1', 'b2', 'ask', -1, 'a2', 'b2'], ['a3', 'b2', 'ok', 1, 'a3', 'b3'], ['a4', 'b4', 'chat', -1, 'a4', 'b4']];
  function together(el, onStep) {
    let A, B, chips = {}, i = 0, t = 0, auto = true, line = null;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 24, 2.6, [-.55, 1, .75]); floor(v, { rx: 24, rz: 17, grid: 3, gridK: .8 }); v.mirror = 15; v.ao = 1.4;
      A = phone('a1'); B = phone('b0', 1); v.scene.add(A, B); v.theme = () => { A.userData.dim(); B.userData.dim(); };
      const art = {
        code: (x, w, h) => text(x, '7C4F1A', w / 2, h * .54, .92, { w: 700 }),
        ask: (x, w, h) => { x.lineWidth = .1; x.beginPath(); x.rect(w / 2 - .62, h / 2 - .43, 1.24, .86); x.moveTo(w / 2 - .6, h / 2 - .38); x.lineTo(w / 2, h / 2 + .1); x.lineTo(w / 2 + .6, h / 2 - .38); x.stroke(); },
        ok: (x, w, h) => { x.lineWidth = .16; x.beginPath(); x.moveTo(w / 2 - .5, h / 2 + .02); x.lineTo(w / 2 - .12, h / 2 + .4); x.lineTo(w / 2 + .56, h / 2 - .38); x.stroke(); },
        chat: (x, w, h) => { for (const d of [-.5, 0, .5]) { x.beginPath(); x.arc(w / 2 + d, h / 2, .15, 0, 7); x.fill(); } }
      };
      for (const j in art) { const w = j === 'code' ? 4.7 : 2.4, g = make(k => { k.slab(rrect(w, 1.5, .34, true), .3, { mat: 'smoke' }, 0, 0, -.15, [Q, 0, 0], .05); k.slab(holed(rrect(w + .1, 1.6, .38, true), [0, 0, w - .1, 1.4, .3]), .34, F.ti, 0, 0, -.17, [Q, 0, 0], .03); }, false), s = sign(w, 1.5, art[j]); s.position.z = .17; g.add(s); g.visible = false; v.scene.add(g); chips[j] = g; }
    });
    const path = u => { const z = Math.sin(u * Math.PI); return V3(lerp(-v.gap, v.gap, u) * .92, 8.5 + z * 2.3, 1.5 + z * 3.4 + v.lift); };
    const place = (yaw = 0) => {
      A.position.set(-v.gap, 8.7, v.lift); B.position.set(v.gap, 8.7, -v.lift * .4); A.rotation.set(-.05, v.turn + yaw, 0); B.rotation.set(-.05, -v.turn + yaw, 0); aim(v, 0, .17, v.d, 0, 7.6, 0);
    };
    const enter = n => { i = n; t = 0; const s = PAIR[i]; A.userData.show(s[0]); B.userData.show(s[1]); if (calm.matches) { A.userData.show(s[4]); B.userData.show(s[5]); } onStep && onStep(i); poke(v); };
    let first = true;
    v.fit = (w, h) => {
      const slim = w < 560; v.gap = slim ? 4.05 : 5.5; v.turn = slim ? .2 : .36; v.lift = slim ? 1.4 : 0; v.d = reach(v, slim ? 8.3 : 10.4, slim ? 9.8 : 9.7); place();
      if (line) { v.scene.remove(line); line.geometry.dispose(); } line = trail(new T.CatmullRomCurve3(Array.from({ length: 21 }, (_, j) => path(j / 20))), '#6fdcff', .045, 90); v.scene.add(line); if (first) { first = false; enter(i); }
    };
    v.go = n => { auto = false; if (v.built) enter(n); else i = n; };
    let mx = 0, my = 0; el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; }, { passive: true });
    v.update = (dt, now) => {
      if (calm.matches) { A.userData.step(1); B.userData.step(1); return true; }
      t += dt; const s = PAIR[i]; my = lerp(my, mx * .3, 1 - Math.exp(-dt * 4)); place(my);
      A.position.y += Math.sin(now * 1.1) * .1; B.position.y += Math.sin(now * 1.1 + 1.7) * .1; A.userData.step(dt); B.userData.step(dt);
      // paket bir telefondan ikkinchisiga uchadi
      const loop = i === 3 ? 2.1 : 99, n = Math.floor(t / loop), q = i === 3 ? t % loop : t, dir = s[3] * (n % 2 ? -1 : 1), u = clamp((q - .55) / 1.25, 0, 1), k = ease(u), p = path(dir > 0 ? k : 1 - k);
      const c = chips[s[2]]; for (const j in chips) chips[j].visible = chips[j] === c && u > 0 && u < 1;
      c.position.copy(p); c.rotation.set(-.12, dir * (.5 - k) * .9, 0); c.scale.setScalar(clamp(Math.min(u, 1 - u) * 7, .001, 1));
      const l = line.userData.u; l.h.value = k; l.dir.value = dir; l.k2.value = u > 0 && u < 1 ? 1 : Math.max(0, l.k2.value - dt * 3);
      if (u >= 1 && i < 3) { A.userData.show(s[4]); B.userData.show(s[5]); }
      if (auto && t > (i === 3 ? 6.2 : 3.9)) enter((i + 1) % 4);
      return true;
    };
    return v;
  }

  /* ---------- Yorliqdan qismga boradigan chiziqlar ---------- */
  function leaders(v, items, gap = 10, elbow = 26) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'leads'); svg.setAttribute('aria-hidden', 'true'); v.el.append(svg);
    for (const i of items) { i.p = document.createElementNS(NS, 'path'); i.c = document.createElementNS(NS, 'circle'); i.c.setAttribute('r', 3.2); svg.append(i.p, i.c); if (i.cls) { i.p.setAttribute('class', i.cls); i.c.setAttribute('class', i.cls); } for (const [e, f] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) i.el.addEventListener(e, () => { i.p.classList.toggle('on', f); i.c.classList.toggle('on', f); }); }
    const self = {
      measure() { const b = v.el.getBoundingClientRect(); for (const i of items) { const r = i.el.getBoundingClientRect(); i.x = (i.side < 0 ? r.right + gap : r.left - gap) - b.left; i.y = r.top + r.height / 2 - b.top; i.v = 0;
        // burchakda turgan yorliqdan chiziq pastga yoki tepaga chiqadi: ikki chiziq kesishmaydi
        if (v.corner) { i.v = i.y < b.height / 2 ? 1 : -1; i.x = r.left + r.width / 2 - b.left; i.y += i.v * (r.height / 2 + 5); } } },
      draw() { for (const i of items) { const [x, y] = toPx(v, i.at()), e = Math.min(elbow, Math.abs(x - i.x) * .4) * -i.side; i.p.setAttribute('d', `M${i.x.toFixed(1)} ${i.y.toFixed(1)}${i.v ? 'v' + i.v * 12 : 'h' + e.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); i.c.setAttribute('cx', x.toFixed(1)); i.c.setAttribute('cy', y.toFixed(1)); } }
    };
    return self;
  }

  // suzuvchi yorliqlar: har biri o‘z qismi yonida turadi (dx, dy: 1360 px kenglikdagi siljish)
  function floats(v, items, keep = []) {
    const l = leaders(v, items, 0, 0), k = () => clamp(v.w / 1360, .72, 1.15), left = p => p.i.side < 0 ? p.X - p.i.w : p.X; let first = true, walls = [];
    const f = {
      measure() { for (const i of items) { i.w = i.el.offsetWidth; i.h = i.el.offsetHeight; if (v.slim) i.el.parentNode.style.transform = ''; } const o = v.el.getBoundingClientRect(); walls = keep.map(e => { const b = e.getBoundingClientRect(); return { l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top }; }).filter(b => b.r > b.l && b.t < o.height); first = true; },
      draw() {
        if (v.slim) return;
        const P = items.map(i => { const [x, y] = toPx(v, i.at()); return { i, x, y, X: clamp(x + i.dx * k(), i.side < 0 ? i.w + 14 : 14, i.side < 0 ? v.w - 14 : v.w - i.w - 14), Y: clamp(y + i.dy * k(), 84, v.h - 40), up: 0 }; });
        // ustma-ust tushgan yorliqlar bir-biridan yumshoq suriladi
        const S = [...P].sort((a, b) => a.Y - b.Y);
        for (let n = 0; n < 4; n++) for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) {
          const p = S[a], q = S[b]; if (left(p) + p.i.w + 6 < left(q) || left(q) + q.i.w + 6 < left(p)) continue;
          const d = (p.i.h + q.i.h) / 2 + 6 - (q.Y + q.up - p.Y - p.up); if (d > 0) { p.up -= d / 2; q.up += d / 2; }
        }
        // pastdagi surgich va izoh ustiga chiqmaydi
        for (const p of P) for (const b of walls) if (left(p) + p.i.w + 8 > b.l && left(p) - 8 < b.r && p.Y + p.up + p.i.h / 2 + 8 > b.t) p.up = b.t - 8 - p.i.h / 2 - p.Y;
        for (const { i, x, y, X, Y: y0, up } of P) {
          i.up = first || calm.matches ? up : lerp(i.up || 0, up, .18); const Y = clamp(y0 + i.up, i.h / 2 + 4, v.h - i.h / 2 - 4), e = X - i.side * 9;
          i.el.parentNode.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(${i.side < 0 ? '-100%' : '0'},-50%)`;
          i.p.setAttribute('d', `M${e.toFixed(1)} ${Y.toFixed(1)}h${(-i.side * 14).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); i.c.setAttribute('cx', x.toFixed(1)); i.c.setAttribute('cy', y.toFixed(1));
        }
        first = false;
      }
    };
    const ro = new ResizeObserver(() => { f.measure(); poke(v); }); for (const i of items) ro.observe(i.el);
    return f;
  }

  // dohyo: qora maydon, oq chegara, alyuminiy gardish
  function ring(v, R = 27) {
    const g = make(k => {
      k.turn([[0, -1.6], [R + .4, -1.6], [R + .5, -.12], [R, 0], [R - .5, 0]], F.ano, 0, 0, 0, 'y', 128, .06); k.turn([[R - .5, 0], [R - 2.6, .001]], { c: '#c9d0d4', r: .5, g: .5 }, 0, 0, 0, 'y', 128, 0); k.turn([[R - 2.6, .001], [0, .001]], { c: '#0d1013', r: .62, g: 1.1 }, 0, 0, 0, 'y', 128, 0);
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24; screw(k, Math.sin(a) * (R + .46), -.8, Math.cos(a) * (R + .46), .22, F.steel, [Q, 0, -a]); }
    }); g.traverse(m => { m.castShadow = false; }); v.scene.add(g); return g;
  }
  /* ---------- Sumo robot qismlarga ajraladi ---------- */
  function sumo(el, labels, onAuto) {
    const NEAR = { nano: [-84, -6], sonarL: [-72, 38], wheelL: [-100, 34], base: [120, 128], l298: [96, -16], pot: [168, -22], motorR: [262, 74] };
    let bot, lead, axes0, k = 0, to = 0, t = 0, auto = true, hot = null;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 31, 3, [-.5, 1.05, .6]); ring(v); floor(v, { rx: 46, rz: 40 }); v.ground.position.y = -1.6; v.ao = 1.4; v.mirror = 0;
      for (const z of [-1, 1]) v.scene.add(make(k => k.box(.9, .02, 7, { c: '#ff6a14', r: .5, g: .5 }, z * 10.6, .012, 0, 0), false));
      bot = robot(); v.scene.add(bot.root);
      const P = Object.values(bot.parts), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(P.length * 6), 3)); axes0 = new T.LineSegments(g, M.line); axes0.frustumCulled = false; bot.body.add(axes0);
      const items = labels.map(l => { const part = bot.parts[l.dataset.part], q = new T.Vector3(); l.addEventListener('pointerenter', () => { hot = part; poke(v); }); l.addEventListener('pointerleave', () => { hot = null; poke(v); }); l.addEventListener('focus', () => { hot = part; poke(v); }); l.addEventListener('blur', () => { hot = null; }); l.addEventListener('click', () => { hot = part; poke(v); }); const [dx, dy] = NEAR[l.dataset.part]; return { el: l, side: Math.sign(dx), dx, dy, at: () => part.o.localToWorld(q.copy(part.at)) }; });
      lead = floats(v, items, [...el.parentNode.querySelectorAll('.knob,.note')]);
      if (calm.matches) { k = to = 1; auto = false; onAuto && onAuto(1); }
    });
    orbit(v, -.46, .4, .12, .95); v.fade = [.14, .42]; v.toe = .2;
    v.fit = (w, h) => { v.slim = w < 640 || !labels[0].getClientRects().length; const s = el.closest('.card') && !v.slim ? .15 : 0; s ? v.cam.setViewOffset(w, h, -s * w, 0, w, h) : v.cam.clearViewOffset(); lead.measure(); };
    v.set = n => { to = n; auto = false; poke(v); };
    v.update = (dt, now) => {
      t += dt; if (auto && t > .7) { const u = clamp((t - .7) / 2, 0, 1); to = ease(u); onAuto && onAuto(to); if (u >= 1) auto = false; }
      k = calm.matches ? to : lerp(k, to, 1 - Math.exp(-dt * 11)); v.ease(dt); v.toYaw = clamp(v.toYaw, -1.25, .35);
      bot.explode(k); const a = axes0.geometry.attributes.position; Object.values(bot.parts).forEach((p, i) => { const s = lerp(p.o.scale.x, hot === p ? 1.13 : 1, calm.matches ? 1 : 1 - Math.exp(-dt * 10)); p.o.scale.setScalar(s); a.setXYZ(i * 2, p.base.x, p.base.y, p.base.z); a.setXYZ(i * 2 + 1, p.o.position.x, p.o.position.y, p.o.position.z); }); a.needsUpdate = true; axes0.visible = k > .03;
      const sway = calm.matches || v.held ? 0 : Math.sin(now * .45) * .16; bot.root.position.y = k * .9; bot.look(Math.sin(now * .7) * .7, 0, 1);
      aim(v, v.yaw + sway, v.pit, v.slim ? reach(v, lerp(10.5, 16.4, k), lerp(8.6, 13, k)) : reach(v, lerp(15, 25, k), lerp(8.4, 14.3, k)), 0, lerp(4.2, 7.55, k), 0);
      v.scene.updateMatrixWorld(); lead.draw(); el.parentNode.style.setProperty('--k', k.toFixed(2)); return true;
    };
    return v;
  }

  /* ---------- Sumo: datchiklar raqibni qanday ko‘radi ---------- */
  // raqib: past ponasimon robot
  function foe() {
    const g = make(k => {
      const P = [[-4.6, 1.2], [-4.6, 4.6], [-3.8, 5.4], [.6, 5.4], [5.4, .5], [5.4, .25], [4.2, .25], [3.2, 1.2]]; k.prof(P, 8.4, F.ano, 0, 0, 0, null, .12); for (const s of [-1, 1]) k.prof(P.map(([z, y]) => [z * .97, y * .97 + .06]), .22, F.dsteel, s * 4.35, 0, 0, null, .06, [[-2.2, 3.2, .8], [.2, 3.0, .55]]);
      k.in(0, 3.05, 3.05, [.785, 0, 0], k => { k.slab(rrect(6.6, 4.6, .7, true), .14, F.dsteel, 0, .1, 0, null, .04); for (const x of [-2.9, 2.9]) for (const z of [-1.9, 1.9]) screw(k, x, .24, z, .2, F.steel); }); k.slab(rrect(6.2, 3.4, .6, true), .3, F.abs, 0, 5.4, -1.7, null, .06); for (let i = 0; i < 6; i++) k.box(.3, .04, 2.2, dk, (i - 2.5) * .7, 5.71, -1.7, 0);
      k.box(6.4, .5, .3, F.blk, 0, 4.86, 1.36, .05, [.6, 0, 0]);
      for (const s of [-1, 1]) for (const z of [-2.8, 1.2]) k.in(s * 5.1, 1.9, z, [0, 0, -s * Q], k => { k.turn([[1.1, -.75], [1.8, -.75], [1.9, -.6], [1.9, .6], [1.8, .75], [1.1, .75]], F.rub, 0, 0, 0, 'y', 44, .05); k.turn([[1.12, -.7], [1.12, .7], [.98, .74], [.9, .4], [.3, .4], [.28, .62], [0, .62]], F.ti, 0, 0, 0, 'y', 40, .04); for (let i = 0; i < 6; i++) k.cyl(.17, .02, dk, Math.sin(i * TAU / 6) * .62, .4, Math.cos(i * TAU / 6) * .62, 'y', 14, 0); for (let i = 0; i < 26; i++) k.in(0, 0, 0, [0, i / 26 * TAU, 0], k => k.box(.24, 1.36, .1, F.rub, 0, 0, 1.92, .02)); });
    }), b = ledBar(5.9, .36, 26, 2, '#ff3a14'); b.position.set(0, 4.98, 1.55); b.rotation.x = -.6 + .0; b.userData.u.f.value = .6; g.add(b); g.userData.bar = b.userData.u; return g;
  }
  function arena(el, onRead) {
    let bot, foe0, fans = [], a = 0, w = 0, pos = { x: 11, z: -19 }, to = { x: 11, z: -19 }, idle = 9; const R = 34, DIR = [1.12, 0, -1.12], RANGE = 26, HALF = .27;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 44, 2.8, [-.5, 1.05, .6]); ring(v, R); floor(v, { rx: 62, rz: 46 }); v.ground.position.y = -1.6; v.ao = 1.6;
      bot = robot(); v.scene.add(bot.root); bot.root.updateMatrixWorld(true);
      // har bir nur o‘z datchigining oldidan boshlanadi, polda faqat xira izi bor
      const cut = 'float r=length(q-.5)*2.,s=abs(atan(q.x-.5,q.y-.5))/' + HALF + ',o=1.-smoothstep(hit-.01,hit+.01,r);', geo = new T.CircleGeometry(RANGE, 40, Q - HALF, HALF * 2), pars = 'uniform float see,hit;';
      DIR.forEach((d, i) => {
        const u = { see: { value: 0 }, hit: { value: 1 } }, at = bot.parts[['sonarR', 'sonarF', 'sonarL'][i]].o.getWorldPosition(new T.Vector3());
        const beam = new T.Mesh(geo, rays(cut + 'float w=fract(r*6.-t*1.6),e=1.-smoothstep(.0,.045,abs(r-hit));f=((.05+.5*smoothstep(0.,.1,w)*(1.-smoothstep(.12,.55,w)))*(1.-r*.7)+smoothstep(.93,.97,s)*(.5-r*.35))*o*smoothstep(0.,.07,r)+e*see*.85;', { pars, uni: u }));
        const spot = new T.Mesh(geo, rays(cut + 'f=.13*(1.-r*.8)*o*(1.-smoothstep(.55,1.,s))*smoothstep(0.,.12,r);', { pars, uni: u })); spot.position.y = .08 - at.y;
        for (const m of [beam, spot]) { m.rotation.x = -Q; m.rotation.z = Math.PI; } const tilt = group(beam); tilt.rotation.x = .09;
        const h = group(tilt, spot); h.position.set(at.x + Math.sin(d) * 1.35, at.y, at.z + Math.cos(d) * 1.35); h.rotation.y = d; bot.root.add(h); fans.push({ m: [beam.material.uniforms, spot.material.uniforms], u, tilt, y: at.y });
      });
      foe0 = foe(); v.scene.add(foe0);
    });
    v.fit = w => { aim(v, 0, .72, w < 560 ? reach(v, 36, 28) : reach(v, 40, 28), 0, 1, 5); };
    const put = e => { const b = el.getBoundingClientRect(), p = toFloor(v, e.clientX - b.left, e.clientY - b.top), r = Math.hypot(p.x, p.z), c = clamp(r, 15, R - 5); to = { x: p.x / (r || 1) * c, z: p.z / (r || 1) * c }; idle = 0; poke(v); };
    el.style.touchAction = 'pan-y'; el.addEventListener('pointerdown', e => v.built && put(e)); el.addEventListener('pointermove', e => { if (v.built && e.pointerType === 'mouse') put(e); });
    let sig = ''; const ICE = new T.Color('#6fdcff'), HOT = new T.Color('#ff6a1a');
    v.update = (dt, now) => {
      idle += dt; const q = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
      if (idle > 6 && !calm.matches) { const g = now * .5; to = { x: Math.sin(g) * 21, z: Math.cos(g * 1.3) * 20 }; const r = Math.hypot(to.x, to.z) || 1, c = clamp(r, 16, R - 6); to.x *= c / r; to.z *= c / r; }
      pos.x = lerp(pos.x, to.x, q); pos.z = lerp(pos.z, to.z, q); foe0.position.set(pos.x, 0, pos.z); foe0.rotation.y = Math.atan2(-pos.x, -pos.z);
      const dir = Math.atan2(pos.x, pos.z), dist = Math.hypot(pos.x, pos.z) - 10.5, read = [];
      DIR.forEach((d, i) => { const er = Math.abs(wrap(dir - a - d)), see = er < HALF + .13 && dist < 22, f = fans[i]; read.push(see ? Math.max(3, Math.round(dist)) : null); f.u.see.value = see ? 1 : 0; f.u.hit.value = see ? clamp(dist / RANGE, .1, 1) : 1; for (const m of f.m) { m.c.value.copy(see ? HOT : ICE); m.k.value = see ? 1.05 : 1; m.t.value = now; } f.tilt.rotation.x = lerp(f.tilt.rotation.x, see ? Math.atan2(f.y - 3, dist + 2.5) : .09, q); });
      // datchik ko‘rsa, robot o‘sha tomonga buriladi; ko‘rmasa, sekin aylanib qidiradi
      const seen = read[1] !== null ? 0 : read[0] !== null ? 1 : read[2] !== null ? -1 : null, want = seen === null ? 1.1 : seen === 0 ? clamp(wrap(dir - a) * 5, -2, 2) : seen * 2.2;
      w = lerp(w, calm.matches ? 0 : want, 1 - Math.exp(-dt * 8)); a = wrap(a + w * dt); bot.root.rotation.y = a; bot.wheels[0].rotation.x += w * 6.3 / 3.4 * dt; bot.wheels[1].rotation.x -= w * 6.3 / 3.4 * dt;
      bot.look(clamp(wrap(dir - a), -1, 1), 0, 1); const s = read.join(); if (s !== sig) { sig = s; onRead && onRead(read); } return true;
    };
    return v;
  }

  /* ---------- Shovqin: tovush to‘lqini, mikrofon va ogohlantirish ---------- */
  function noise(el, o) {
    const HM = 5.4, C = 17, bursts = []; let pins, P = [], col = null, station, meter, beam, fly = 9, limit = 2400, adc = 420, cool = 0, wait = .6, clock = 0, hot, cold, high, last = 0;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 34, 2.8, [-.5, 1.05, .6]); floor(v, { rx: 44, rz: 26, k: .6 }); v.ao = 1.1;
      // alyuminiy sterjenlar: uchidagi shisha qopqoq to‘lqin kelganda yonadi
      const S = turnG([[.42, 0], [.42, 1], [.34, 1]], 16, 0), g = new T.BufferGeometry(), cap = turnG([[.34, 1], [0, 1]], 16, 0), pos = [...S.p, ...cap.p], top = [...S.p.map(() => 0).slice(0, S.p.length / 3), ...cap.p.map(() => 1).slice(0, cap.p.length / 3)];
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute([...S.n, ...cap.n], 3)); g.setAttribute('top', new T.Float32BufferAttribute(top, 1)); g.setIndex([...S.i, ...cap.i.map(i => i + S.p.length / 3)]);
      const m = new T.MeshStandardMaterial({ color: '#5a636b', metalness: 1, roughness: .3 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float top;varying float vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=top;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT;').replace('#include <color_fragment>', 'if(vT>.5)diffuseColor.rgb=vec3(.02);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vT>.5?.12:roughness;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vT>.5?0.:metalness;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vT*vColor;'); };
      pins = new T.InstancedMesh(g, m, 900); pins.castShadow = pins.receiveShadow = true; pins.frustumCulled = false; v.scene.add(pins); pins.setColorAt(0, new T.Color());
      station = group(); v.scene.add(station); station.add(make(k => {
        k.slab(rrect(13, 7.8, 1.1, true), .5, F.ano, 0, 0, 0, null, .08); k.slab(rrect(12.4, 7.2, 1, true), .06, CARBON_, 0, .5, 0, null, .02); for (const x of [-5.7, 5.7]) for (const z of [-3.1, 3.1]) screw(k, x, .56, z, .26, F.steel);
        for (const s of [-1, 1]) socket(k, 18, -2.9, .56, s * 1.27, { h: .8, full: 1 }); for (const x of [2.55, 3.65]) post(k, x, .56, 1.9, .5, F.brass, .18);
        k.tube([[2.05, .95, .35], [1.3, 1.3, .1], [.2, 1.5, -1.2], [-1.0, 1.3, -2.1], [-1.9, 1.2, -1.75]], .075, WO, 40, 8); k.tube([[2.05, .95, .7], [1.1, 1.5, 1.4], [0, 1.4, 2.2], [-1.3, 1.25, 1.8]], .075, WB, 40, 8); k.tube([[2.05, .95, 1.05], [1.2, 1.8, 2.2], [-.6, 1.7, 2.7], [-2.4, 1.25, 1.8]], .075, WI, 40, 8);
        k.box(1.9, HM + 1.0, 1.3, F.ano, 5.0, .56 + (HM + 1) / 2, -2.3, .14); k.box(1.3, HM + .5, .06, F.blk, 5.0, .56 + (HM + 1) / 2, -1.64, .01); for (const y of [.78, HM + 1.34]) for (const x of [4.25, 5.75]) screw(k, x, y, -1.65, .1, F.steel, [Q, 0, 0]);
      }));
      const e = esp32(220); e.position.set(-2.9, 1.62, 0); e.rotation.y = Q; station.add(e); const mm = max4466(); mm.scale.setScalar(1.35); mm.position.set(3.1, .95, .7); mm.rotation.y = -Q; station.add(mm);
      meter = new T.Mesh(new T.PlaneGeometry(1.1, HM), new T.ShaderMaterial({ uniforms: { f: { value: 0 }, L: { value: .5 }, a: { value: new T.Color('#5fd8ff') }, b: { value: new T.Color('#ff5a14') } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float f,L;uniform vec3 a,b;void main(){float n=24.,i=floor(q.y*n),y=(i+.5)/n;vec2 p=vec2(q.x,fract(q.y*n));float s=step(.14,p.y)*step(p.y,.86)*step(.06,q.x)*step(q.x,.94),on=step(y,f);vec3 c=mix(a,b,step(L,y));float m=1.-smoothstep(.0,.012,abs(q.y-L));gl_FragColor=vec4(enc(c*s*(.035+on*2.6)+vec3(1.,.9,.8)*m*3.),1.);}' })); meter.position.set(5.0, .56 + (HM + 1) / 2, -1.6); station.add(meter);
      beam = trail(new T.CatmullRomCurve3([V3(-5.4, 2.2, 0), V3(-5.2, 6.5, -.6), V3(2, 13, -4), V3(18, 19, -10), V3(34, 22, -14)]), '#ff7a2a', .09, 90); beam.userData.u.base.value = 0; v.scene.add(beam);
      hot = new T.Color('#ff5a10').multiplyScalar(3.4); col = new T.Color();
    });
    v.fade = [.3];
    v.theme = n => { cold = new T.Color('#1c6f93').multiplyScalar(n ? .1 : .25); high = new T.Color('#5fdcff').multiplyScalar(n ? 2.1 : 1.6); };
    v.fit = (w, h) => {
      const a = w / h, slim = a < 1, nx = slim ? 17 : a < 1.35 ? 25 : a < 2 ? 33 : 43, nz = slim ? 25 : a < 2 ? 21 : 17, d = 1.12; P = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (i - (nx - 1) / 2) * d, z = (j - (nz - 1) / 2) * d; if (Math.abs(x) > 7.1 || Math.abs(z) > 4.5) P.push([x, z]); }
      pins.count = P.length; v.hw = nx * d / 2; v.hz = nz * d / 2;
      aim(v, 0, slim ? .84 : a < 2 ? .68 : .6, slim ? reach(v, v.hw + .4, 15) : reach(v, v.hw + (a < 2 ? .4 : 1.2), 8.6), 0, slim ? .6 : 1.4, slim ? .4 : .4);
    };
    const pulse = s => s <= 0 ? 0 : Math.sin(Math.PI * s / 4.4) ** 2 * Math.exp(-s / 4.6);
    const level = (x, z, t) => { let l = 0; for (const b of bursts) { const r = Math.hypot(x - b.x, z - b.z); l += b.a * 1.62 / (1 + r * .068) * pulse((t - b.t) * C - r); } return l; };
    v.shout = (x, z, a = 1) => { bursts.push({ x, z, a, t: clock }); if (bursts.length > 5) bursts.shift(); wait = 4.2; if (calm.matches) { bursts.splice(0, bursts.length - 1); clock += .9; const r = Math.round(420 + 3675 * clamp(a * 1.05 / (1 + Math.hypot(x - 3.1, z - .7) * .068), 0, 1)); o.onLevel && o.onLevel(r); if (r > limit) o.onAlert && o.onAlert(r, limit); } poke(v); };
    v.limit = n => { limit = n; poke(v); };
    const hit = e => { if (!v.built || calm.matches || e.target.closest('button,input,label,a')) return; const b = el.getBoundingClientRect(), p = toFloor(v, e.clientX - b.left, e.clientY - b.top); if (Math.abs(p.x) < v.hw + 1 && Math.abs(p.z) < v.hz + 1) v.shout(p.x, p.z, 1); };
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') hit(e); }); el.addEventListener('click', e => { if (e.pointerType !== 'mouse') hit(e); });
    v.near = () => v.shout((Math.random() < .5 ? -1 : 1) * (8 + Math.random() * 2), (Math.random() - .5) * 8, 1);
    const ob = {};
    v.update = (dt, now) => {
      clock += dt; wait -= dt; cool -= dt; const o3 = (ob.o ||= new T.Object3D()), L = (limit - 420) / 3675;
      if (wait < 0 && !calm.matches) { const s = Math.random() * 6.3; v.shout(Math.cos(s) * v.hw * .8, Math.sin(s) * v.hz * .8, .5 + Math.random() * .5); wait = 3.4; }
      P.forEach(([x, z], i) => { const l = level(x, z, clock) + .02 + .018 * Math.sin(x * .9 + now * 1.4) * Math.sin(z * 1.1 - now); const h = clamp(l, 0, 1.05) * HM + .5; o3.position.set(x, 0, z); o3.scale.set(1, h, 1); o3.updateMatrix(); pins.setMatrixAt(i, o3.matrix); col.copy(cold).lerp(high, clamp(l * 1.35 - .04, 0, 1)); if (l > L) col.copy(hot); pins.setColorAt(i, col); });
      pins.instanceMatrix.needsUpdate = true; pins.instanceColor.needsUpdate = true;
      const lm = clamp(level(3.1, .7, clock) + .012 * Math.sin(now * 23) + .02, 0, 1), raw = Math.round(420 + 3675 * lm); adc = raw > adc ? lerp(adc, raw, .6) : lerp(adc, raw, 1 - Math.exp(-dt * 5)); const f = (adc - 420) / 3675;
      meter.material.uniforms.f.value = f; meter.material.uniforms.L.value = L;
      if (!calm.matches && clock - last > .09) { last = clock; o.onLevel && o.onLevel(Math.round(adc)); }
      if (raw > limit && cool < 0 && !calm.matches) { cool = 2.6; fly = 0; o.onAlert && o.onAlert(raw, limit); }
      const u = beam.userData.u; if (fly < 1.5) fly += dt / 1.1; u.h.value = fly; u.k2.value = fly < 1.5 ? 1 : 0; beam.visible = fly < 1.5;
      return true;
    };
    return v;
  }

  /* ================= 8-qism: ROS tamoyilida ishlaydigan mobil robot ================= */
  // ko‘p rangli nur qatlami: body ichida o (vec3) hisoblanadi
  const beams = (body, uni = {}, pars = '', vert = '') => new T.ShaderMaterial({
    ...ADD, transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { lite: LITE, ...uni },
    vertexShader: vert || 'varying vec2 q;varying vec3 w;void main(){q=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;varying vec3 w;uniform float lite;${pars}void main(){vec3 o=vec3(0.);${body}o=enc(o);float al=min(max(o.r,max(o.g,o.b))*1.5,1.);if(lite>.5)o*=mix(.42,.8,clamp(1.-o.b/max(o.r,.001),0.,1.));gl_FragColor=vec4(o,al);}`
  });
  const lens = (k, x, y, z, r, f = F.steel) => { k.turn([[r + .14, 0], [r + .14, .1], [r + .02, .12], [r, .02]], f, x, y, z, 'z', 30, .02); k.put(turnG([[r, 0], [r * .82, .07], [r * .45, .13], [0, .15]], 28, 0), { mat: 'dish' }, x, y, z + .02, [Q, 0, 0]); };

  // bort kompyuteri: 85 × 56 mm, radiator va ventilyator bilan
  function sbc() {
    const R = rng(52), W = 8.5, D = 5.6, y = .165, X = -1.45, Z = .42, fan = make(k => { k.cyl(.52, .3, F.blk, 0, 0, 0, 'y', 28, .04); for (let i = 0; i < 9; i++) k.in(0, .15, 0, [0, i * TAU / 9, 0], k => k.box(.05, .26, .86, F.blk, 0, 0, .86, .01, [0, .35, .5])); k.ink(.7, .7, (c, a) => { c.fillStyle = '#aeb8bf'; text(c, 'MQ', a / 2, a * .54, .36, { f: LOGO, w: 800 }); }, 0, .304, 0, null, 120); });
    const g = board0(W, D, .3, 105, p => {
      for (const [x, z] of [[.35, .35], [6.15, .35], [.35, 5.25], [6.15, 5.25]]) p.ring(x, z, .29, .14); for (let j = 0; j < 2; j++) for (let i = 0; i < 20; i++) p.ring(.83 + i * .254, .23 + j * .254, .085, .045);
      p.bus([[1.2, .7], [1.2, 1.1], [1.7, 1.5]], 16, [.19, 0], .03); p.bus([[4.7, 2.2], [5.4, 2.2], [6.1, 1.6], [6.6, 1.6]], 9, [0, .13], .035); p.bus([[4.7, 3.7], [5.6, 3.7], [6.2, 4.2], [6.7, 4.2]], 8, [0, .1], .03); p.bus([[1.4, 4.9], [1.4, 5.3]], 9, [.16, 0], .035);
      p.pour([[.2, 2.0], [.9, 2.0], [.9, 4.4], [.2, 4.4]]); for (let i = 0; i < 120; i++) p.via(.4 + R() * 7.4, .8 + R() * 4.5);
      p.silk('ROS 2', 5.52, 1.0, .3, { w: 800 }); p.silk('GPIO', 6.18, .82, .12); p.silk('PWR', .72, 5.12, .11); p.silk('HDMI', 2.5, 5.2, .11); p.rect(4.78, 2.95, 1.1, .78, .015);
    }, [[-3.9, 2.45, .15], [1.9, 2.45, .15], [-3.9, -2.45, .15], [1.9, -2.45, .15]], k => {
      for (const x of [-3.9, 1.9]) for (const z of [-2.45, 2.45]) screw(k, x, y, z, .24, F.steel);
      k.box(3.5, .16, 3.3, F.ano, X, y + .2, Z, .03); for (let i = 0; i < 13; i++) { const x = X - 1.68 + i * .28; Math.abs(x - X) > 1.5 ? k.box(.07, .72, 3.3, F.ano, x, y + .62, Z, .01) : [-1, 1].forEach(s => { const e = Math.sqrt(1.58 ** 2 - Math.min(1.5, Math.abs(x - X)) ** 2), l = 1.65 - e; if (l > .08) k.box(.07, .72, l, F.ano, x, y + .62, Z + s * (e + l / 2), .01); }); }
      k.turn([[1.5, .28], [1.5, .98], [1.62, .98], [1.62, .28]], F.ano, X, y, Z, 'y', 56, .02); for (const a of [.7, 2.27, 3.84, 5.41]) screw(k, X + Math.sin(a) * 2.02, y + .98, Z + Math.cos(a) * 2.02, .13, F.steel);
      pins(k, 20, -4.25 + .83 + 9.5 * .254, y, -2.8 + .357, { rows: 2, up: .5 });
      for (const z of [-1.62, .18]) k.in(3.62, y, z, [0, Q, 0], k => { k.slab(holed(rrect(1.36, 1.5, .1), [0, .37, 1.18, .54, .05], [0, -.37, 1.18, .54, .05]), 1.72, F.can, 0, .75, -.86, [Q, 0, 0], .015, 5); k.box(1.24, 1.4, .1, dk, 0, .75, -.5, 0); for (const u of [.37, 1.12]) { k.box(1.0, .16, 1.0, { c: '#1f6fae', r: .4 }, 0, u + .1, .2, .01); for (let i = 0; i < 4; i++) k.box(.1, .012, .8, F.gold, (i - 1.5) * .24, u + .015, .24, 0); } });
      k.in(3.5, y, 1.96, [0, Q, 0], k => { k.slab(holed(rrect(1.6, 1.34, .06), [0, -.06, 1.2, .8, .06]), 2.1, F.can, 0, .67, -1.05, [Q, 0, 0], .015, 5); k.box(1.4, 1.1, .1, dk, 0, .62, -.2, 0); for (const x of [-.6, .6]) k.box(.2, .12, .02, { mat: x < 0 ? 'grn' : 'org' }, x, 1.2, 1.05, 0); });
      usb(k, -3.12, y, 2.55, .92, .34, .74); for (const x of [-1.75, -.42]) usb(k, x, y, 2.6, .7, .3, .66); chip(k, .95, .78, 1.1, y, .55, { t: ['LPDDR', '4GB'], h: .1 }); chip(k, .8, .8, 1.7, y, -.72, { n: 8, m: 8, t: ['ETH', 'PHY'] }); chip(k, .62, .62, 1.62, y, 1.62, { n: 6, m: 6, t: 'PMIC' }); k.slab(rrect(1.0, 1.05, .08), .2, F.can, -3.52, y, -1.22, null, .03); k.ink(.8, .5, (c, a, b) => { c.fillStyle = '#59626a'; text(c, 'WiFi', a / 2, b * .3, .2); text(c, '5 GHz', a / 2, b * .75, .14, { w: 500 }); }, -3.52, y + .204, -1.22, null, 130);
      for (let i = 0; i < 34; i++) { const x = -3.9 + R() * 6.2, z = -1.9 + R() * 4.2; if (Math.abs(x - X) < 1.95 && Math.abs(z - Z) < 1.85 || x > 2.5 || Math.abs(z - .55) < .6 && x > .4 || Math.hypot(x - 1.7, z + .72) < .7 || Math.hypot(x - 1.62, z - 1.62) < .6 || x < -2.9 && z < -.6) continue; smd(k, x, y, z, i % 3 ? 'c' : 'r', i % 2, .95); }
      for (const [x, m] of [[-3.95, 'grn'], [-3.66, 'org']]) lamp(k, x, y, 1.1, m, 1, 1.1);
    });
    fan.position.set(X, y + .5, Z); g.add(fan); g.userData.fan = fan; return g;
  }

  // Robot: ikki g‘ildirakli platforma, lidar, chuqurlik kamerasi, bort kompyuteri. Oldi +z
  function amr() {
    const foot = (e = 0) => { const a = [[4.4 - e * .42, 10.6 - e], [7.6 - e, 7.4 - e * .42], [7.6 - e, 4.6 + e], [6.4 - e, 4.2 + e], [6.4 - e, -4.2 - e], [7.6 - e, -4.6 - e], [7.6 - e, -7.4 + e * .42], [4.4 - e * .42, -10.6 + e]]; return poly([...a, ...a.map(([x, z]) => [-x, z]).reverse()]); }, GR = { c: '#262b31', m: .7, r: .36, g: .55 }, EDGE = { c: '#b9c0c5', m: 1, r: .26, b: .3 };
    M.band ||= new T.ShaderMaterial({
      uniforms: { c: { value: new T.Color('#5fd8ff') }, h: { value: new T.Color('#ff5a10') }, d: { value: 0 }, k: { value: 1 }, all: { value: 0 }, hot: { value: 0 }, run: { value: 0 }, on: { value: 0 } },
      vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 w;uniform vec3 c,h;uniform float d,k,all,hot,run,on;void main(){float a=atan(w.x,w.z),f=.16+1.9*pow(max(0.,.5+.5*cos(a-d)),7.);f=mix(f,1.6,all);float r=fract((a-run)/6.2832);f=mix(f,.12+2.4*exp(-r*7.),on);vec3 o=mix(c,h,hot)*f*k*1.5;gl_FragColor=vec4(enc(o+vec3(max(f-1.,0.)*.5*k)),1.);}'
    });
    const root = group(), fixed = make(k => {
      // shassi: pastki plita, yorug‘ halqali korpus
      k.slab(foot(.7), .34, F.ano, 0, 1.15, 0, null, .05); k.slab(foot(0), 1.3, GR, 0, 1.49, 0, null, .2); k.slab(foot(.16), .32, { mat: 'band' }, 0, 2.76, 0, null, .01); k.slab(foot(0), 1.72, GR, 0, 3.05, 0, null, .38); k.slab(foot(.62), .08, EDGE, 0, 4.74, 0, null, .02);
      k.slab(holed(foot(.95), [0, -.4, 3.4, .7, .35], [-4.7, -1.2, .5, 2.6, .25], [4.7, -1.2, .5, 2.6, .25], [-2.6, 7.6, 1.8, .5, .25], [2.6, 7.6, 1.8, .5, .25]), .2, CARBON_, 0, 4.82, 0, null, .04);
      for (const s of [-1, 1]) for (const [x, z] of [[5.9, 6.5], [5.9, -6.5], [4.0, 9.0], [4.0, -9.0], [4.95, 3.5]]) screw(k, s * x, 5.0, z, .22, F.steel);
      // old tomon: rezina bamper, masofa datchiklari oynasi
      k.box(8.3, .62, .5, F.rub, 0, 2.05, 10.72, .12); for (const s of [-1, 1]) { k.box(3.7, .62, .5, F.rub, s * 6.08, 2.05, 9.12, .12, [0, s * Math.PI / 4, 0]); k.in(s * 6.03, 3.9, 9.03, [0, s * Math.PI / 4, 0], k => { k.box(1.9, .5, .12, F.blk, 0, 0, 0, .03); lens(k, 0, 0, .05, .15, F.blk); }); }
      k.box(6.4, .92, .08, F.blk, 0, 3.86, 10.6, .02); k.box(6.1, .72, .06, { mat: 'seal' }, 0, 3.86, 10.63, .01); for (const x of [-2.2, 0, 2.2]) lens(k, x, 3.86, 10.65, .2, F.blk); for (const x of [-1.1, 1.1]) k.cyl(.07, .02, { mat: 'red' }, x, 3.86, 10.66, 'z', 12, 0);
      // orqa tomon: quvvat olish yo‘laklari, tugma, port
      for (const x of [-1.7, 1.7]) k.box(1.9, .34, .12, F.cop, x, 1.98, -10.62, .03); k.box(6.2, .8, .06, F.blk, 0, 3.86, -10.61, .02); k.turn([[.32, 0], [.32, .12], [.24, .14], [.22, .03]], F.steel, -2.3, 3.86, -10.62, 'Z', 26, .02); k.cyl(.2, .05, { mat: 'gl' }, -2.3, 3.86, -10.62, 'Z', 20, 0); k.slab(rrect(.95, .36, .18), .06, dk, .9, 3.86, -10.7, [Q, 0, 0], 0); k.ink(2.2, .5, (c, a, b) => { c.fillStyle = '#c4cdd3'; text(c, 'ROS 2', a / 2, b * .54, .46, { f: LOGO, w: 700 }); }, -.7, 3.86, -10.65, [-Q, 0, Math.PI], 120);
      for (const s of [-1, 1]) { k.ink(1.9, .8, (c, a, b) => { c.fillStyle = '#c4cdd3'; text(c, 'MQ', a / 2, b * .54, .74, { f: LOGO, w: 800 }); }, s * 7.605, 3.9, 6.05, [Q, 0, -s * Q], 120); k.box(.02, .1, 2.0, { c: '#ff6d12', r: .4 }, s * 7.6, 2.2, -6.0, 0); }
      // tayanch sharlar
      for (const z of [-7.8, 7.8]) { k.cyl(.95, .5, F.ano, 0, .68, z, 'y', 30, .06); k.ball(.62, F.can, 0, .62, z, 22); }
      // g‘ildirak motorlari
      for (const s of [-1, 1]) { k.cyl(1.5, .6, F.ano, s * 6.2, 3.06, 0, s > 0 ? 'x' : 'X', 40, .06); for (let i = 0; i < 6; i++) screw(k, s * 6.8, 3.06 + Math.cos(i * TAU / 6) * 1.2, Math.sin(i * TAU / 6) * 1.2, .13, F.steel, [0, 0, -s * Q]); }
      // chuqurlik kamerasi va kronshteyni
      k.prof([[8.0, 5.0], [8.0, 5.5], [8.3, 5.9], [8.9, 5.9], [9.3, 5.4], [9.3, 5.0]], 3.0, F.ano, 0, 0, -.4, null, .05); k.in(0, 6.24, 8.5, [-.04, 0, 0], k => {
        k.slab(rrect(9.0, 2.1, 1.05), 1.8, { c: '#b4bbc0', m: 1, r: .31, g: .4 }, 0, 0, -.95, [Q, 0, 0], .13, 14); k.slab(rrect(8.44, 1.58, .79), .05, { mat: 'seal' }, 0, 0, .83, [Q, 0, 0], .012, 14); for (const [x, r] of [[-3.3, .4], [-1.35, .26], [.55, .4], [3.1, .46]]) lens(k, x, 0, .88, r, F.blk); k.cyl(.07, .02, { mat: 'grn' }, 1.9, 0, .88, 'z', 12, 0); for (let i = 0; i < 7; i++) k.box(.2, .02, .9, dk, (i - 3) * .5, 1.045, -.1, 0);
      });
      // lidar asosi
      k.turn([[3.35, 0], [3.35, .5], [3.12, .78], [3.12, 1.05], [2.4, 1.14]], F.ano, 0, 5.02, 2.6, 'y', 72, .07); k.slab(rrect(2.4, 2.4, .5), .84, F.ano, 0, 5.02, -.75, null, .08); for (const a of [.7, 2.44, 3.84, 5.58]) screw(k, Math.sin(a) * 3.05, 5.62, 2.6 + Math.cos(a) * 3.05, .13, F.steel); k.turn([[3.14, .84], [3.17, .87], [3.17, .97], [3.14, 1.0]], { mat: 'gl' }, 0, 5.02, 2.6, 'y', 72, 0);
      // kompyuter ustunlari
      for (const x of [-3.9, 1.9]) for (const z of [-2.45, 2.45]) post(k, x, 5.02, z - 5.1, .4, F.brass, .24);
      // favqulodda to‘xtatish tugmasi
      k.turn([[1.0, 0], [1.0, .3], [.86, .44], [.5, .46]], { c: '#f0b310', r: .42, g: .3 }, 0, 5.02, -8.95, 'y', 40, .05); k.turn([[.46, .4], [.46, .7], [.9, .82], [.98, 1.05], [.88, 1.3], [.5, 1.46], [0, 1.5]], { c: '#d1160f', r: .3 }, 0, 5.02, -8.95, 'y', 44, .07);
      // antennalar
      for (const s of [-1, 1]) k.in(s * 3.1, 5.02, -9.05, [-.14, 0, -s * .13], k => { nut(k, 0, 0, 0, .4, .24, F.brass); k.turn([[.36, .2], [.36, 1.1], [.44, 1.25], [.42, 1.7], [.31, 1.9], [.25, 7.0], [.18, 7.2], [0, 7.2]], F.blk, 0, 0, 0, 'y', 26, .05); });
      // IMU platasi va ekran moduli
      k.in(4.72, 5.02, 1.1, null, k => { k.box(1.5, .14, 2.1, { c: '#0c1013', r: .5, g: .3 }, 0, .26, 0, .02); chip(k, .44, .44, 0, .34, -.1, { n: 5, m: 5, t: 'IMU', px: 200 }); pins(k, 6, 0, .34, .8, { up: .5 }); for (let i = 0; i < 6; i++) smd(k, -.5 + i % 3 * .5, .34, -.7 + (i / 3 | 0) * .3, i % 2 ? 'c' : 'r', 0, .9); for (const x of [-.55, .55]) screw(k, x, .33, -.86, .11, F.steel); });
      k.in(-4.62, 5.02, 1.2, null, k => { k.box(1.9, .14, 3.1, { c: '#0c1013', r: .5, g: .3 }, 0, .26, 0, .02); k.box(1.6, .16, 2.5, { mat: 'seal' }, .06, .4, 0, .02); for (const x of [-.8, .8]) for (const z of [-1.4, 1.4]) screw(k, x, .33, z, .1, F.steel); });
      // simlar
      k.tube([[1.2, 5.4, -.9], [1.6, 5.7, -1.6], [2.6, 5.9, -1.9], [5.2, 5.8, -3.2], [5.5, 6.1, -5.2], [4.7, 6.45, -6.72]], .13, WB, 44, 8); k.tube([[-3.4, 6.1, 7.6], [-4.6, 5.6, 7.0], [-5.9, 5.3, 5.2], [-5.6, 5.3, .2], [-5.2, 5.4, -2.0], [-4.9, 5.7, -3.6], [-3.1, 5.7, -1.9]], .12, WB, 60, 8); k.box(.86, .34, 1.1, F.blk, 4.95, 6.46, -6.72, .06, [0, Q, 0]);
      loom(k, [4.72, 5.9, 1.9], [.3, .7, .6], [-1.0, 6.05, -7.5], [2.6, .9, 1.0], [WO, WB, WI, WG], [.254, 0, 0], [.254, 0, 0], .055, .1); loom(k, [-4.2, 5.4, -.2], [.1, .5, -1.0], [-2.6, 6.05, -7.4], [-1.6, .9, .4], [WI, WG, WB, WO], [.2, 0, 0], [.254, 0, 0], .05, .1);
    });
    root.add(fixed);
    const board = sbc(); board.position.set(0, 5.42, -5.1); root.add(board);
    const head = make(k => {
      k.turn([[2.55, 0], [2.92, .12], [2.92, 1.98], [2.7, 2.24], [0, 2.24]], { c: '#111418', m: .35, r: .24, g: .15 }, 0, 0, 0, 'y', 72, .07); k.turn([[2.935, .5], [2.96, .53], [2.96, 1.55], [2.935, 1.58]], { mat: 'seal' }, 0, 0, 0, 'y', 72, 0);
      k.box(3.5, 1.34, .7, F.ano, 0, 1.06, 2.62, .1); k.box(3.1, 1.02, .1, { mat: 'seal' }, 0, 1.06, 2.95, .02); lens(k, -.86, 1.06, 2.98, .3); lens(k, .62, 1.06, 2.98, .46); k.cyl(.1, .02, { mat: 'red' }, -.86, 1.06, 3.12, 'z', 14, 0);
      k.turn([[2.3, 2.235], [2.3, 2.29], [2.16, 2.29], [2.16, 2.235]], F.steel, 0, 0, 0, 'y', 64, .01); k.ink(3.9, 3.9, (c, a) => { c.translate(a / 2, a / 2); c.fillStyle = c.strokeStyle = '#8b97a0'; for (let i = 0; i < 36; i++) { c.save(); c.rotate(i * TAU / 36); c.fillRect(-.012, -1.86, .024, i % 9 ? .12 : .26); c.restore(); } text(c, 'LiDAR', 0, -.12, .52, { f: LOGO, w: 700 }); text(c, '360°', 0, .5, .36, { w: 600 }); }, 0, 2.246, 0, null, 90);
    });
    head.position.set(0, 6.18, 2.6); root.add(head);
    const oled = sign(1.4, 2.3, (x, w, h) => { x.save(); x.translate(w / 2, h / 2); x.rotate(-Q); text(x, 'ROS 2', 0, -.28, .5, { w: 700 }); text(x, 'NAV  OK', 0, .3, .3, { w: 600 }); x.restore(); }, '#8fe9ff', 1.7, 130); oled.rotation.x = -Q; oled.position.set(-4.56, 5.51, 1.2); root.add(oled);
    const wheels = [-1, 1].map(s => { const w = wheel(s); w.scale.setScalar(.9); w.position.set(s * 7.95, 3.06, 0); root.add(w); return w.userData.spin; });
    return { root, head, wheels, fan: board.userData.fan, band: M.band.uniforms, lidar: V3(0, 7.24, 2.6) };
  }

  /* ---------- Sinov xonasi: devorlar, to‘siqlar. 1 birlik = 1 sm ---------- */
  const LAB = {
    X: 84, Z: 44,
    wall: [[0, -44.8, 85.6, .8], [-84.8, 0, .8, 44], [84.8, 0, .8, 44], [0, 44.8, 85.6, .8, 1], [-40, -28, .8, 16], [-12, 26, .8, 18], [26, -29.6, .8, 14.4], [37, -14.4, 11.8, .8]],
    box: [[56, 16, 7, 5, .25], [-62, 12, 6, 6, -.2], [-6, -39, 5, 4, .1]], can: [[10, -8, 4.6], [-74, -20, 4], [30, 22, 3.6]]
  };
  function world() {
    const R = [...LAB.wall.map(([x, z, a, b]) => [x, z, a, b, 0]), ...LAB.box], S = [];
    for (const [x, z, a, b, r] of R) { const c = Math.cos(r), s = Math.sin(r), P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); P.forEach((p, i) => S.push([...p, ...P[(i + 1) % 4]])); }
    return {
      // eng yaqin to‘siqgacha masofa
      gap(x, z) { let d = 1e9; for (const [cx, cz, a, b, r] of R) { const dx = x - cx, dz = z - cz, c = Math.cos(r), s = Math.sin(r), u = Math.abs(dx * c - dz * s) - a, v = Math.abs(dx * s + dz * c) - b; d = Math.min(d, Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)); } for (const [cx, cz, r] of LAB.can) d = Math.min(d, Math.hypot(x - cx, z - cz) - r); return d; },
      // nur: to‘siqqa urilguncha masofa
      cast(x, z, dx, dz, max) { let t = max; for (const [x0, z0, x1, z1] of S) { const ex = x1 - x0, ez = z1 - z0, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const u = ((x0 - x) * ez - (z0 - z) * ex) / D, w = ((x0 - x) * dz - (z0 - z) * dx) / D; if (u > .01 && u < t && w >= 0 && w <= 1) t = u; } for (const [cx, cz, r] of LAB.can) { const fx = x - cx, fz = z - cz, b = fx * dx + fz * dz, D = b * b - fx * fx - fz * fz + r * r; if (D > 0) { const u = -b - Math.sqrt(D); if (u > .01 && u < t) t = u; } } return t; }
    };
  }
  // yo‘l: A* (2 sm li katak), devordan uzoqroq yurish arzonroq; so‘ng silliqlanadi
  function planner(W) {
    const C = 2, nx = LAB.X * 2 / C, nz = LAB.Z * 2 / C, N = nx * nz, free = new Float32Array(N), SAFE = 10.2; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = W.gap((i + .5) * C - LAB.X, (j + .5) * C - LAB.Z);
    const cell = (x, z) => { let i = clamp((x + LAB.X) / C | 0, 0, nx - 1), j = clamp((z + LAB.Z) / C | 0, 0, nz - 1), b = j * nx + i, d = 1e9; if (free[b] >= SAFE) return b; for (let k = 0; k < N; k++) if (free[k] >= SAFE) { const e = Math.hypot(k % nx - i, (k / nx | 0) - j); if (e < d) { d = e; b = k; } } return b; }, at = k => [(k % nx + .5) * C - LAB.X, ((k / nx | 0) + .5) * C - LAB.Z];
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let i = 1; i < n; i++) if (W.gap(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) < 12) return false; return true; };
    const plan = (x0, z0, x1, z1) => {
      const s = cell(x0, z0), g = cell(x1, z1), G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), H = [], push = (k, f) => { let i = H.push([f, k]) - 1; while (i && H[(i - 1) >> 1][0] > H[i][0]) { [H[i], H[(i - 1) >> 1]] = [H[(i - 1) >> 1], H[i]]; i = (i - 1) >> 1; } }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let m = i, l = i * 2 + 1; if (l < H.length && H[l][0] < H[m][0]) m = l; if (l + 1 < H.length && H[l + 1][0] < H[m][0]) m = l + 1; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return t[1]; };
      G[s] = 0; push(s, 0); const gi = g % nx, gj = g / nx | 0;
      while (H.length) { const k = pop(); if (k === g) break; const i = k % nx, j = k / nx | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const u = i + a, w = j + b, m = w * nx + u; if (u < 0 || w < 0 || u >= nx || w >= nz || free[m] < SAFE) continue; const c = G[k] + Math.hypot(a, b) * (1 + Math.max(0, 17 - free[m]) * .22); if (c < G[m]) { G[m] = c; from[m] = k; push(m, c + Math.hypot(u - gi, w - gj)); } } }
      let L = []; for (let k = g; k >= 0; k = from[k]) L.push(at(k)); L.reverse(); if (W.gap(x1, z1) >= SAFE) L.push([x1, z1]); L.unshift([x0, z0]);
      const P = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && !clear(L[i], L[j])) j--; P.push(L[j]); i = j; }
      let K = []; for (let i = 0; i < P.length - 1; i++) { const n = Math.max(1, Math.round(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 9)); for (let j = 0; j < n; j++) K.push([lerp(P[i][0], P[i + 1][0], j / n), lerp(P[i][1], P[i + 1][1], j / n)]); } K.push(P[P.length - 1]);
      for (let r = 0; r < 3; r++) { const q = [K[0]]; for (let i = 0; i < K.length - 1; i++) { const [a, b] = [K[i], K[i + 1]]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(K[K.length - 1]); K = q; }
      const O = [[...K[0], 0]]; let s0 = 0; for (let i = 1; i < K.length; i++) { const d = Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1]); s0 += d; if (s0 - O[O.length - 1][2] > 1.1 || i === K.length - 1) O.push([...K[i], s0]); } return O;
    };
    return { plan, cell, at };
  }
  // yo‘nalish belgisi (AprilTag uslubidagi kvadrat kod)
  const marker = (c, a, seed) => { const r = rng(seed), n = 10, u = a / n; c.fillStyle = '#e6eaed'; c.fillRect(0, 0, a, a); c.fillStyle = '#0a0c0e'; c.fillRect(u, u, a - 2 * u, a - 2 * u); c.fillStyle = '#e6eaed'; for (let i = 2; i < n - 2; i++) for (let j = 2; j < n - 2; j++) if (r() > .5) c.fillRect(i * u, j * u, u * 1.02, u * 1.02); };

  /* ---------- Maqsadlar: har bir maqsad xaritadagi bitta nuqta ---------- */
  // o.tag: nuqta tepasidagi yozuv, o.onTick(ma’lumot): sekundiga 8 marta
  function goals(el, items, o = {}) {
    const WP = [[-60, -30], [-22, -27], [13, -26], [36, 4], [62, -30], [70, -5], [69, 31], [8, 28], [-31, 25]], HOME = [-70, 31], NX = LAB.X * 2, NZ = LAB.Z * 2, RANGE = 58, NR = 360, HUE = { m: '#5fd8ff', p: '#ff7a1a', e: '#e8f4fa' };
    let W, P, bot, S = { x: HOME[0], z: HOME[1], a: 1.9, v: 0, w: 0 }, cur = -1, goal = null, path = null, at = 0, st = 'done', clock = 0, wait = .6, tour = 0, held = 0, sweep = 0, near = 99, known = 0, total = 1, last = 0, top = 0, topTo = 0, lift = { x: 0, y: 0 }, look = { x: HOME[0], z: HOME[1] }, press = null;
    let D, tex, map, hits, fan, pts, line, marks = [], beam, ring; const HIT = new Float32Array(NR * 4), seen = new Uint8Array(NX * NZ);
    const v = view(el, v => {
      W = world(); P = planner(W); v.cam.fov = 24; lights(v, 50, 2.9, [-.55, 1, .42]); floor(v, { rx: 74, rz: 52, grid: 10, gridK: .55, k: .85, size: 900 }); v.ao = 1.7; v.mirror = 11;
      bot = amr(); v.scene.add(bot.root); const oneOff = o => { v.scene.add(o); v.noMirror.push(o); return o; };
      // xona
      const H = 9, WALL = { c: '#343c44', m: .3, r: .46, g: .8 }, room = make(k => {
        for (const [x, z, a, b, cut] of LAB.wall) { const h = cut ? 1.1 : H, L = Math.max(a, b) * 2, n = Math.max(1, Math.round(L / 17)), along = a > b; k.box(a * 2, h, b * 2, WALL, x, h / 2, z, .12); k.box(a * 2 + .3, .5, b * 2 + .3, F.ti, x, h + .2, z, .1); if (!cut) for (let i = 0; i <= n; i++) { const u = -L / 2 + i * L / n; k.box(along ? .14 : a * 2 + .04, H - .6, along ? b * 2 + .04 : .14, dk, x + (along ? u : 0), H / 2 - .1, z + (along ? 0 : u), 0); } }
        for (const [x, z, a, b, r] of LAB.box) k.in(x, 0, z, [0, r, 0], k => { k.box(a * 2 - .3, 8.6, b * 2 - .3, { c: '#1b1f23', r: .5, g: 1, m: .2 }, 0, 4.4, 0, .1); for (const s of [-1, 1]) { for (const t of [-1, 1]) { k.box(.7, 8.8, .7, F.alu, s * (a - .35), 4.4, t * (b - .35), .08); k.box(a * 2, .7, .7, F.alu, 0, t > 0 ? 8.5 : .35, s * (b - .35), .08); k.box(.7, .7, b * 2, F.alu, s * (a - .35), t > 0 ? 8.5 : .35, 0, .08); } for (const u of [-1, 1]) k.box(1.6, 1.3, .3, F.steel, u * a * .45, 5.6, s * b, .06); k.box(3.4, 1, .3, F.rub, 0, 3.4, s * b, .1); } });
        LAB.can.forEach(([x, z, r], i) => { k.turn([[r - .3, 0], [r, .3], [r, 1.4], [r - .3, 1.7], [r - .3, 7.2], [r, 7.5], [r, 8.6], [r - .4, 9], [0, 9]], i === 1 ? F.org : F.dsteel, x, 0, z, 'y', 64, .12); for (const y of [2.6, 4.4, 6.2]) k.turn([[r - .32, -.2], [r - .1, 0], [r - .32, .2]], i === 1 ? F.org : F.dsteel, x, y, z, 'y', 64, .04); k.cyl(1.1, .3, F.steel, x + r * .4, 8.98, z, 'y', 28, .05); });
        // belgilar: devor va qutilarda
        [[-60, -43.92, 0], [-24, -43.92, 0], [12, -43.92, 0], [56, -43.92, 0], [37, -13.54, 0]].forEach(([x, z], i) => k.ink(6, 6, (c, a) => marker(c, a, 40 + i * 7), x, 4.6, z, [Q, 0, 0], 34)); k.in(56, 0, 16, [0, .25, 0], k => k.ink(5, 5, (c, a) => marker(c, a, 91), -3.4, 5.6, 5.02, [Q, 0, 0], 34)); k.in(-62, 0, 12, [0, -.2, 0], k => k.ink(5, 5, (c, a) => marker(c, a, 17), 0, 5.8, 6.02, [Q, 0, 0], 34));
        // quvvatlash joyi
        k.box(3.2, 7, 16, F.ano, -82.2, 3.5, HOME[1], .3); k.box(.4, 5.6, .5, { mat: 'gl' }, -80.5, 3.8, HOME[1] - 6.8, .05); k.box(.4, 5.6, .5, { mat: 'gl' }, -80.5, 3.8, HOME[1] + 6.8, .05); for (const q of [-1.7, 1.7]) k.box(.4, .5, 1.8, F.cop, -80.4, 2, HOME[1] + q, .06); k.ink(6, 2.2, (c, a, b) => { c.fillStyle = '#cfd8de'; text(c, 'DOCK', a / 2, b / 2, 1.7, { f: LOGO, w: 700 }); }, -80.55, 5, HOME[1], [Q, 0, -Q], 40);
        k.ink(26, 20, (c, a, b) => { c.strokeStyle = '#ff7a1a'; c.lineWidth = .5; c.strokeRect(.4, .4, a - .8, b - .8); c.fillStyle = '#ff7a1a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(a - 2.4, i * 2.2 + .4); c.lineTo(a - .6, i * 2.2 + 1.4); c.lineTo(a - .6, i * 2.2 + 2.3); c.lineTo(a - 2.4, i * 2.2 + 1.3); c.fill(); } }, HOME[0] + 2, .05, HOME[1], null, 14);
      }); v.scene.add(room);
      // xarita: r bo‘sh joy, g to‘siq, b to‘siqqa yaqinlik, a yangi ochilgan katak
      D = new Uint8Array(NX * NZ * 4); total = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const g = W.gap(i + .5 - LAB.X, j + .5 - LAB.Z); D[(j * NX + i) * 4 + 2] = clamp(1 - g / 11, 0, 1) * 255; if (g > .2) total++; }
      tex = new T.DataTexture(D, NX, NZ); tex.magFilter = T.NearestFilter; tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
      map = oneOff(new T.Mesh(new T.PlaneGeometry(NX, NZ), beams(`vec4 m=texture2D(map,q);vec2 g=q*vec2(${NX}.,${NZ}.),e=abs(fract(g-.5)-.5)/fwidth(g);float ln=(1.-min(min(e.x,e.y),1.))*clamp(.25/max(fwidth(g).x,.001)-.4,0.,1.),fr=m.r*(1.-m.g),r=length((w.xy*vec2(1.,-1.)-bot.xy)),sh=mix(1.,smoothstep(6.,13.,r),.85);
        o=(ice*(fr*(.007+.026*ln)+m.g*.62+m.a*fr*.07)+hot*fr*m.b*m.b*.13)*sh;`, { map: { value: tex }, ice: { value: new T.Color('#6fdcff') }, hot: { value: new T.Color('#ff5a10') }, bot: { value: new T.Vector2() } }, 'uniform sampler2D map;uniform vec3 ice,hot;uniform vec2 bot;'))); map.rotation.x = -Q; map.scale.y = -1; map.position.y = .06; map.renderOrder = -3;
      // lazer: 360 nur, yangisi yorug‘, eskisi so‘nadi
      const fp = new Float32Array((NR + 1) * 3 * 2), id = new Float32Array((NR + 1) * 2), ix = []; for (let i = 0; i <= NR; i++) { id[i * 2] = id[i * 2 + 1] = i / NR; if (i < NR) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('id', new T.BufferAttribute(id, 1)); fg.setIndex(ix); const VS = 'attribute float id;varying vec2 q;varying vec3 w;void main(){q=vec2(id,0.);w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
      fan = oneOff(new T.Mesh(fg, beams('float a=fract(s-q.x);o=ice*(.004+.07*exp(-a*30.)+.014*exp(-a*5.));', { s: { value: 0 }, ice: { value: new T.Color('#6fdcff') } }, 'uniform float s;uniform vec3 ice;', VS))); fan.frustumCulled = false; fan.renderOrder = 6;
      const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(NR * 3), 3)); pg.setAttribute('id', new T.BufferAttribute(new Float32Array(NR).map((_, i) => i / NR), 1)); pg.setAttribute('dist', new T.BufferAttribute(new Float32Array(NR).fill(-1), 1));
      pts = oneOff(new T.Points(pg, beams('if(q.y<0.)discard;vec2 p=gl_PointCoord-.5;float r=length(p)*2.,a=fract(s-q.x);o=mix(hot,ice,smoothstep(15.,30.,q.y))*(1.-smoothstep(.35,1.,r))*(.5+.75*exp(-a*7.));', { s: { value: 0 }, px: { value: 1 }, ice: { value: new T.Color('#8fe9ff') }, hot: { value: new T.Color('#ff6a1a') } }, 'uniform float s;uniform vec3 ice,hot;', 'attribute float id,dist;uniform float px;varying vec2 q;varying vec3 w;void main(){q=vec2(id,dist);w=position;vec4 p=viewMatrix*vec4(position,1.);gl_PointSize=px/-p.z;gl_Position=projectionMatrix*p;}'))); pts.frustumCulled = false; pts.renderOrder = 7;
      // yo‘l chizig‘i
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(600 * 6), 3)); lg.setAttribute('uv', new T.BufferAttribute(new Float32Array(600 * 4), 2)); const li = []; for (let i = 0; i < 599; i++) li.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); lg.setIndex(li); lg.setDrawRange(0, 0);
      line = oneOff(new T.Mesh(lg, beams('float s=q.x,a=fract((s+abs(q.y)*.75)/2.7-t*2.2),f=smoothstep(0.,.05,a)*(1.-smoothstep(.42,.5,a)),e=1.-smoothstep(.72,1.,abs(q.y));o=hot*(f*1.25+.14)*e*step(s,show)*smoothstep(from,from+5.,s);', { lite: { value: 0 }, t: { value: 0 }, show: { value: 0 }, from: { value: 0 }, hot: { value: new T.Color('#ff6a1a') } }, 'uniform float t,show,from;uniform vec3 hot;'))); line.frustumCulled = false; line.renderOrder = -1; line.material.blendDst = T.OneMinusSrcAlphaFactor;
      // nuqtalar
      const mg = new T.PlaneGeometry(14, 14); WP.forEach(([x, z], i) => { const m = oneOff(new T.Mesh(mg, beams('vec2 p=(q-.5)*2.;float r=length(p),a=atan(p.y,p.x),px=fwidth(r);float R=smoothstep(.40-px,.40,r)*(1.-smoothstep(.45,.45+px,r)),T2=smoothstep(.56-px,.56,r)*(1.-smoothstep(.64,.64+px,r))*step(.5,fract(a/6.2832*12.+t*.12)),dt=1.-smoothstep(.1,.1+px,r),w1=fract(t*.6),W1=(1.-smoothstep(0.,.06,abs(r-w1)))*(1.-w1)*on;o=c*(R*(.35+.75*on)+T2*on*.7+dt*(.5+.9*on)+W1*.7);', { t: { value: 0 }, on: { value: 0 }, c: { value: new T.Color(HUE[items[i].dataset.g]) } }, 'uniform float t,on;uniform vec3 c;'))); m.rotation.x = -Q; m.position.set(x, .09, z); m.renderOrder = -2; marks.push(m.material.uniforms); });
      beam = oneOff(new T.Mesh(new T.CylinderGeometry(.42, .42, 24, 24, 1, true), rays('float h=1.-q.y,g=pow(1.-abs(dot(normalize(n),normalize(e))),1.5);f=h*h*(.25+.9*g)+pow(h,6.)*.4;', { c: '#ff7a1a', k: 0 }))); beam.position.y = 12; beam.renderOrder = 5;
      ring = oneOff(new T.Mesh(mg, beams('vec2 p=(q-.5)*2.;float r=length(p),px=fwidth(r);o=c*k*(smoothstep(.40-px,.40,r)*(1.-smoothstep(.46,.46+px,r))*2.+(1.-smoothstep(.0,.5,r))*.25);', { k: { value: 0 }, c: { value: new T.Color('#ff7a1a') } }, 'uniform float k;uniform vec3 c;'))); ring.rotation.x = -Q; ring.position.y = .09; ring.renderOrder = -2;
      if (calm.matches) { for (const [x, z] of [HOME, ...WP]) { S.x = x; S.z = z; scan(NR); } D.forEach((q, i) => { if (i % 4 === 3) D[i] = 0; }); [S.x, S.z] = WP[0]; S.a = 1.2; look = { x: S.x, z: S.z }; scan(NR); cur = 0; items[0].classList.add('on'); }
    });
    v.theme = n => { const I = n ? '#6fdcff' : '#0787aa', H = n ? '#ff6a1a' : '#e24e00'; for (const m of [map, fan, pts]) m.material.uniforms.ice.value.set(I); for (const m of [map, pts, line]) m.material.uniforms.hot.value.set(H); marks.forEach((m, i) => m.c.value.set({ m: I, p: n ? '#ff7a1a' : '#e24e00', e: n ? '#e8f4fa' : '#2c3943' }[items[i].dataset.g])); };
    orbit(v, .42, .64, .3, 1.35);
    const scan = n => {
      const ca = Math.cos(S.a), sa = Math.sin(S.a), lx = S.x + sa * 2.6, lz = S.z + ca * 2.6;
      for (let q = 0; q < n; q++) {
        const i = Math.floor(sweep) % NR, t = i / NR * TAU, dx = Math.sin(t), dz = Math.cos(t), d = W.cast(lx, lz, dx, dz, RANGE), hit = d < RANGE; sweep = (sweep + 1) % NR; HIT[i * 4] = lx + dx * d; HIT[i * 4 + 1] = lz + dz * d; HIT[i * 4 + 2] = hit ? d : -1; HIT[i * 4 + 3] = d;
        for (let s = 1; s < d - .3; s += .8) { const a = lx + dx * s + LAB.X | 0, b = lz + dz * s + LAB.Z | 0; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const k = b * NX + a, u = k * 4; if (!seen[k]) { seen[k] = 1; known++; D[u + 3] = 255; } D[u] = Math.min(255, D[u] + 60); if (D[u + 1]) D[u + 1] = Math.max(0, D[u + 1] - 14); }
        if (hit) { const a = clamp(lx + dx * (d - .35) + LAB.X | 0, 0, NX - 1), b = clamp(lz + dz * (d - .35) + LAB.Z | 0, 0, NZ - 1), u = (b * NX + a) * 4; D[u + 1] = Math.min(255, D[u + 1] + 170); }
      }
    };
    const go = (x, z, i) => {
      items.forEach((q, j) => q.classList.toggle('on', j === i)); cur = i; goal = { x, z }; path = P.plan(S.x, S.z, x, z); const e = path[path.length - 1]; goal = { x: e[0], z: e[1] }; at = 0; clock = 0; st = 'plan'; if (o.tag) { o.tag.textContent = i < 0 ? '' : items[i].textContent; o.tag.dataset.g = i < 0 ? 'p' : items[i].dataset.g; o.tag.classList.toggle('on', i >= 0); }
      const A = line.geometry.attributes.position, B = line.geometry.attributes.uv, n = Math.min(600, path.length); for (let j = 0; j < n; j++) { const a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .75, nz = (b[0] - a[0]) / l * .75; A.setXYZ(j * 2, path[j][0] - nx, .12, path[j][1] - nz); A.setXYZ(j * 2 + 1, path[j][0] + nx, .12, path[j][1] + nz); B.setXY(j * 2, path[j][2], -1); B.setXY(j * 2 + 1, path[j][2], 1); } A.needsUpdate = B.needsUpdate = true; line.geometry.setDrawRange(0, (n - 1) * 6);
      if (calm.matches) { const e = path[path.length - 1], f = path[Math.max(0, path.length - 8)]; S.x = e[0]; S.z = e[1]; S.a = Math.atan2(e[0] - f[0], e[1] - f[1]); look = { x: S.x, z: S.z }; st = 'done'; scan(NR); } poke(v);
    };
    v.goal = i => { if (!v.built) { tour = i; return; } if (i === cur && st !== 'done') return; tour = i; held = 7; go(...WP[i], i); };
    v.top = n => { topTo = n ? 1 : 0; v.toYaw = n ? 0 : .42; v.toPit = n ? 1.2 : .64; if (calm.matches) top = topTo; poke(v); };
    items.forEach((it, i) => { let h; it.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; h = setTimeout(() => v.goal(i), 160); }); it.addEventListener('pointerleave', () => clearTimeout(h)); it.addEventListener('focusin', () => v.goal(i)); it.addEventListener('click', () => v.goal(i)); });
    el.addEventListener('pointerdown', e => { press = e.target.closest('button,a') ? null : [e.clientX, e.clientY]; });
    el.addEventListener('click', e => { if (!v.built || !press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 7) return; const b = el.getBoundingClientRect(), p = toFloor(v, e.clientX - b.left, e.clientY - b.top); if (Math.abs(p.x) > LAB.X || Math.abs(p.z) > LAB.Z) return; held = 7; go(p.x, p.z, -1); });
    v.fit = (w, h) => { v.slim = w < 700; pts.material.uniforms.px.value = h * v.dpr * .5 / Math.tan(v.cam.fov * Math.PI / 360) * .62; };
    const drive = dt => {
      let vt = 0, wt = 0; clock += dt;
      if (st === 'plan') { if (clock > .75) { st = 'go'; clock = 0; } const e = path[Math.min(6, path.length - 1)], r = wrap(Math.atan2(e[0] - S.x, e[1] - S.z) - S.a); wt = clamp(r * 3, -1.9, 1.9); }
      else if (st === 'go') {
        let b = 1e9; for (let i = at; i < Math.min(path.length, at + 14); i++) { const d = Math.hypot(path[i][0] - S.x, path[i][1] - S.z); if (d < b) { b = d; at = i; } } const left = path[path.length - 1][2] - path[at][2], end = path[path.length - 1], fin = Math.hypot(end[0] - S.x, end[1] - S.z);
        let j = at; while (j < path.length - 1 && path[j][2] - path[at][2] < 9) j++; const r = wrap(Math.atan2(path[j][0] - S.x, path[j][1] - S.z) - S.a); wt = clamp(r * 3.4, -2.3, 2.3); const c = Math.max(0, Math.cos(r)); vt = Math.abs(r) > 1 ? 0 : 27 * c * c * clamp(Math.min(left, fin + 4) / 15, .16, 1) * clamp((W.gap(S.x + Math.sin(S.a) * 8, S.z + Math.cos(S.a) * 8) - 2) / 9, .35, 1);
        if (left < 2 && fin < 2.4 || clock > 30) { st = 'done'; clock = 0; wait = 2.6; }
      }
      S.v += clamp(vt - S.v, -46 * dt, 30 * dt); S.w += clamp(wt - S.w, -11 * dt, 11 * dt); S.a = wrap(S.a + S.w * dt); S.x += Math.sin(S.a) * S.v * dt; S.z += Math.cos(S.a) * S.v * dt;
      if (st === 'done' && clock > wait && held <= 0) { tour = cur < 0 ? tour : (cur + 1) % WP.length; if (cur < 0) tour = (tour + 1) % WP.length; go(...WP[tour], tour); }
    };
    v.update = (dt, now) => {
      if (!calm.matches) { held -= dt; if (cur < 0 && !path) { if ((wait -= dt) < 0) go(...WP[tour], tour); } else drive(dt); scan(Math.max(1, Math.round(dt * NR * 2.1))); }
      const u = bot.band, r = bot.root; r.position.set(S.x, 0, S.z); r.rotation.y = S.a; bot.wheels[0].rotation.x += (S.v + S.w * 7.95) / 3.05 * dt; bot.wheels[1].rotation.x += (S.v - S.w * 7.95) / 3.05 * dt; bot.head.rotation.y = sweep / NR * TAU - S.a; bot.fan.rotation.y += dt * 24;
      // yorug‘ halqa: yurish yo‘nalishi, burilish, yetib kelish
      u.d.value = lerp(u.d.value, clamp(S.w * .55, -1.3, 1.3), 1 - Math.exp(-dt * 7)); u.on.value = lerp(u.on.value, st === 'plan' ? 1 : 0, 1 - Math.exp(-dt * 9)); u.run.value = now * 6; const fin = st === 'done' && path ? Math.exp(-clock * 1.1) : 0; u.all.value = lerp(u.all.value, fin, 1 - Math.exp(-dt * 12)); near = 99; for (let i = 0; i < NR; i++) if (HIT[i * 4 + 2] > 0) near = Math.min(near, Math.hypot(HIT[i * 4] - S.x, HIT[i * 4 + 1] - S.z)); u.hot.value = lerp(u.hot.value, near < 12.5 && S.v > 2 ? 1 : 0, 1 - Math.exp(-dt * 6));
      // xarita, lazer, nuqtalar
      for (let i = 3; i < D.length; i += 4) if (D[i]) D[i] = Math.max(0, D[i] - 5); tex.needsUpdate = true; map.material.uniforms.bot.value.set(S.x, S.z);
      const L = r.localToWorld(V3(0, 7.24, 2.6)), A = fan.geometry.attributes.position, B = pts.geometry.attributes.position, C = pts.geometry.attributes.dist; for (let i = 0; i <= NR; i++) { const j = (i % NR) * 4; A.setXYZ(i * 2, L.x, L.y, L.z); A.setXYZ(i * 2 + 1, HIT[j] || L.x, L.y, HIT[j + 1] || L.z); if (i < NR) { B.setXYZ(i, HIT[j], L.y, HIT[j + 1]); C.setX(i, HIT[j + 3] ? HIT[j + 2] : -1); } } A.needsUpdate = B.needsUpdate = C.needsUpdate = true; fan.material.uniforms.s.value = pts.material.uniforms.s.value = sweep / NR;
      const l = line.material.uniforms; l.t.value = now; l.show.value = path ? (st === 'plan' ? path[path.length - 1][2] * ease(clamp(clock / .7, 0, 1)) : 1e6) : 0; l.from.value = path ? path[at][2] + 5 : 0; line.visible = !!path && st !== 'done'; marks.forEach((m, i) => { m.t.value = now; m.on.value = lerp(m.on.value, i === cur ? 1 : 0, calm.matches ? 1 : 1 - Math.exp(-dt * 6)); });
      if (goal) { beam.position.x = ring.position.x = goal.x; beam.position.z = ring.position.z = goal.z; } const bk = goal && (st !== 'done' || clock < .6) ? 1 : cur >= 0 && goal ? .35 : 0; beam.material.uniforms.k.value = lerp(beam.material.uniforms.k.value, bk * .9, 1 - Math.exp(-dt * 7)); beam.material.uniforms.c.value.set(cur < 0 ? '#ff7a1a' : HUE[items[cur].dataset.g]); ring.material.uniforms.k.value = lerp(ring.material.uniforms.k.value, cur < 0 && goal ? bk : 0, 1 - Math.exp(-dt * 7));
      // kamera robot ortidan yuradi yoki tepadan butun xonani ko‘rsatadi
      v.ease(dt); top = lerp(top, topTo, calm.matches ? 1 : 1 - Math.exp(-dt * 3.2)); const q = 1 - Math.exp(-dt * 2.1), fx = clamp(S.x + Math.sin(S.a) * S.v * .3, v.slim ? -66 : -52, v.slim ? 66 : 52), fz = clamp(S.z + Math.cos(S.a) * S.v * .3, -30, 30); look.x = lerp(look.x, fx, q); look.z = lerp(look.z, fz, q);
      const tx = lerp(look.x, 0, top), tz = lerp(look.z, v.slim ? 0 : 2, top), d0 = v.slim ? reach(v, 21, 21) : reach(v, 39, 23), d1 = v.slim ? reach(v, 48, 90) : reach(v, 92, 49), sway = calm.matches || v.held ? 0 : Math.sin(now * .16) * .16 * (1 - top), yaw = v.yaw + sway + (v.slim ? Q * top : 0);
      aim(v, yaw, v.pit, lerp(d0, d1, top), tx, lerp(3, 0, top), tz); aimSun(v, lerp(52, 98, top), tx, tz); v.pool.fr.value.set(tx, tz, lerp(72, 130, top), lerp(56, 90, top)); v.pool.h1.value.set(S.x + Math.sin(S.a) * 10, S.z + Math.cos(S.a) * 10, Math.sin(S.a), Math.cos(S.a)); v.pool.hk.value.set(dark() ? .42 : .2, 0, 0, 40);
      if (o.tag && goal && cur >= 0) { const [x, y] = toPx(v, V3(goal.x, 15, goal.z)), hw = o.tag.offsetWidth / 2 + 10, th = o.tag.offsetHeight + 8, W0 = Math.min(v.w, el.clientWidth); let X = clamp(x, hw, W0 - hw), Y = clamp(y, th + 4, v.h - 20);
        // yozuv burchakdagi tugma va holat oynasini yopmaydi: avval yoniga, joy bo‘lmasa pastiga suriladi
        for (const p of o.clear || []) {
          const l = p.offsetLeft, r = l + p.offsetWidth, a = p.offsetTop, b = a + p.offsetHeight; if (X + hw <= l || X - hw >= r || Y <= a - 8 || Y - th >= b) continue;
          const side = l > W0 / 2 ? l - hw : r + hw; if (a >= v.h / 2) Y = a - 10; else if (Math.abs(side - x) < hw * 1.7 && side > hw && side < W0 - hw) X = side; else Y = b + th + 2;
        }
        const e = calm.matches ? 1 : 1 - Math.exp(-dt * 9); lift.x = lerp(lift.x, X - x, e); lift.y = lerp(lift.y, Y - y, e); o.tag.style.transform = `translate(${(x + lift.x).toFixed(1)}px,${(y + lift.y).toFixed(1)}px) translate(-50%,-100%)`; }
      if (o.onTick && (now - last > .12 || calm.matches)) { last = now; const n = Math.sin(S.a), c = Math.cos(S.a); o.onTick({ v: S.v / 100, w: S.w, x: S.x / 100, y: -S.z / 100, yaw: Math.atan2(-c, n) * 180 / Math.PI, near: near > 90 ? 0 : near / 100, known: clamp(known / total * 100, 0, 100), st, cur }); }
      return true;
    };
    return v;
  }

  /* ================= 9-qism: konseptlar, o‘quv dasturlari, printer, plata, ko‘prik, aloqa ================= */
  /* ---------- Chiqindi saralash (konsept): lenta, kamera, idishlar ---------- */
  function waste(el, onStage) {
    const KIND = ['plastik', 'metall', 'qogoz'], BX = [4.6, 11.2, 17.8], BELT = 4.2, SPEED = 7, CAM = -7; let items = [], cone, br, flaps = [], stage = -1, next = 0, roll = [];
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 30, 2.7, [-.5, 1.1, .7]); floor(v, { x: 3, rx: 42, rz: 22, grid: 3, gridK: .8 }); v.ao = 1.1; v.mirror = 8;
      const g = make(k => {
        k.slab(rrect(44, 6, .35), .5, F.grey, 3, BELT - .5, 0, null, .08); for (const z of [-3.35, 3.35]) { k.slab(holed(rrect(46, 1.5, .4, true), ...Array.from({ length: 14 }, (_, i) => [-19.5 + i * 3, 0, 1.6, .5, .25])), .3, F.grey, 3, BELT - .75, z + (z > 0 ? 0 : -.3), [Q, 0, 0], .04); for (let i = 0; i < 6; i++) screw(k, -16 + i * 7.6, BELT - .3, z + (z > 0 ? .3 : -.3), .16, F.grey, [z > 0 ? Q : -Q, 0, 0]); }
        for (const x of [-17, -3, 11, 24]) for (const z of [-3, 3]) { k.box(.7, BELT - 1.4, .7, F.grey, x, (BELT - 1.4) / 2 + .1, z, .05); k.cyl(.62, .16, F.grey, x, 0, z, 'y', 20, .03); }
        for (const z of [-4.6, 4.6]) { k.slab(slotted(1, 1, .7), 13, F.grey, CAM, 0, z, null, .02); k.box(1.5, .3, 1.5, F.grey, CAM, .15, z, .05); } k.slab(slotted(1, 1, .7), 10.4, F.grey, CAM, 13.2, -5.2, [Q, 0, 0], .02);
        BX.forEach(x => { k.in(x, 0, 7.4, null, k => { for (const [w, d, dx, dz] of [[5.6, .2, 0, 2.7], [5.6, .2, 0, -2.7], [.2, 5.6, 2.7, 0], [.2, 5.6, -2.7, 0]]) { k.box(w, 5, d, F.grey, dx, 2.5, dz, .04); for (let i = 0; i < 4; i++) k.box(w > 1 ? .14 : .3, 4.4, d > 1 ? .14 : .3, F.grey, dx + (w > 1 ? (i - 1.5) * 1.3 : 0), 2.4, dz + (d > 1 ? (i - 1.5) * 1.3 : 0), .02); } k.box(5.6, .2, 5.6, F.grey, 0, .1, 0, .04); k.slab(holed(rrect(6, 6, .3), [0, 0, 5.2, 5.2, .1]), .3, F.grey, 0, 5, 0, null, .04); }); k.box(1.3, 1.5, 1.1, F.grey, x - 2.4, BELT + .4, -3.9, .06); k.cyl(.34, .5, F.grey, x - 2.4, BELT + 1.1, -3.6, 'y', 20, .04); });
      });
      const c = espcam(); c.scale.setScalar(1.25); c.rotation.x = Math.PI; c.position.set(CAM, 12.9, .2); g.add(c);
      BX.forEach(x => { const f = make(k => { k.box(4.6, 1.2, .22, F.grey, 2.3, .1, 0, .05); k.cyl(.3, 1.4, F.grey, 0, -.5, 0, 'y', 18, .03); }); f.position.set(x - 2.4, BELT + .8, -3.1); g.add(f); flaps.push(f); }); ghost(g); v.scene.add(g);
      // toifa belgisi: idish labidagi yorug‘ chiziq
      BX.forEach((x, i) => { v.scene.add(make(k => k.box(5.6, .16, .12, { mat: ['gl', 'wht', 'org'][i] }, x, 5.16, 10.46, .02), false)); });
      cone = new T.Mesh(new T.ConeGeometry(3.6, 7.6, 4, 1, true).rotateY(Math.PI / 4), rays('f=(.05+.3*q.y*q.y)*(.75+.25*sin(q.y*70.-t*6.));', { c: '#ff8a2a', k: 0 })); cone.position.set(CAM, BELT + 3.8, 0); v.scene.add(cone);
      br = make(k => { for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(1.4, .12, .12, { mat: 'org' }, x * 2.0, 0, z * 2.6, .02); k.box(.12, .12, 1.4, { mat: 'org' }, x * 2.6, 0, z * 2.0, .02); } }, false); br.position.set(CAM, BELT + .15, 0); v.scene.add(br);
      const pet = new T.MeshStandardMaterial({ color: '#9fdcf2', roughness: .06, metalness: .1, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }), pap = new T.MeshStandardMaterial({ color: '#e9edf0', roughness: .85, flatShading: true });
      const maker = {
        plastik() { const o = make(k => { k.turn([[.44, 4.42], [.52, 4.42], [.52, 4.9], [.44, 4.95], [0, 4.95]], F.org, 0, 0, 0, 'y', 30, .03); k.turn([[1.055, 1.5], [1.06, 1.52], [1.06, 2.5], [1.055, 2.52]], { c: '#e8eef2', r: .4 }, 0, 0, 0, 'y', 40, 0); }), g = turnG([[0, .22], [.4, .1], [.8, 0], [1.02, .3], [1.05, .9], [.98, 1.05], [1.05, 1.2], [1.05, 2.9], [.96, 3.3], [.6, 3.9], [.44, 4.2], [.44, 4.5]], 44, .1), b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); b.setIndex(g.i); const m = new T.Mesh(b, pet); m.castShadow = true; m.renderOrder = 4; o.add(m); const q = group(o); o.rotation.z = Q; o.position.set(2.4, 1.06, 0); return q; },
        metall: () => make(k => { k.turn([[0, .12], [.8, .12], [.92, 0], [1.02, .1], [1.24, .5], [1.25, .7], [1.25, 2.9], [1.08, 3.3], [1.02, 3.42], [.96, 3.42], [.94, 3.3], [0, 3.26]], F.can, 0, 0, 0, 'y', 56, .05); k.turn([[1.252, .8], [1.256, .82], [1.256, 2.78], [1.252, 2.8]], { c: '#16324a', m: .8, r: .26 }, 0, 0, 0, 'y', 56, 0); k.turn([[1.258, 1.2], [1.26, 1.2], [1.26, 1.36], [1.258, 1.36]], F.org, 0, 0, 0, 'y', 56, 0); k.slab(holed(rrect(.5, .9, .22), [0, .2, .13]), .05, F.tin, 0, 3.3, .1, null, .012); }),
        qogoz() { const g = new T.IcosahedronGeometry(1.7, 4), a = g.attributes.position, t = V3(0, 0, 0); for (let i = 0; i < a.count; i++) { t.fromBufferAttribute(a, i); const n = Math.sin(t.x * 3.1 + 1) * Math.sin(t.y * 3.7) * Math.sin(t.z * 3.3 + 2) + .6 * Math.abs(Math.sin(t.x * 5 + t.y * 4) * Math.sin(t.z * 6 + t.x * 2)) + .3 * Math.abs(Math.sin(t.y * 9 - t.z * 7)); t.multiplyScalar(1 + (n - .3) * .16); a.setXYZ(i, t.x, t.y, t.z); } g.computeVertexNormals(); return group(mesh(g, pap, 0, 1.6, 0)); }
      };
      for (let i = 0; i < 6; i++) { const k = i % 3, o = maker[KIND[k]](); v.scene.add(o); items.push({ o, k, x: -40, y: BELT, z: 0, vy: 0, st: 'off', t: 0, r: i }); o.visible = false; }
      spawn(-15); spawn(CAM - .2);
    });
    const spawn = x => { const i = items[next++ % 6]; Object.assign(i, { x, y: BELT, z: 0, vy: 0, st: 'belt', t: 0, seen: false }); i.o.visible = true; i.o.scale.setScalar(1); };
    v.fade = [.2]; v.fit = (w, h) => { v.slim = w < 480; v.d = reach(v, w < h * 1.15 ? 17 : 21.5, 11); };
    v.update = (dt, now) => {
      let s = 0, scan = 0, minX = 99; const hold = items.find(i => i.st === 'scan');
      for (const i of items) {
        if (i.st === 'off') continue; const bx = BX[i.k];
        if (i.st === 'belt') { if (!hold || i.x > CAM + 1) i.x += SPEED * dt; if (!i.seen && i.x >= CAM) { i.x = CAM; i.st = 'scan'; i.t = 0; } if (i.x >= bx) { i.x = bx; i.st = 'push'; i.t = 0; } if (i.seen) s = Math.max(s, 2); }
        else if (i.st === 'scan') { i.t += dt; scan = clamp(Math.min(i.t, 1.5 - i.t) * 5, 0, 1); s = i.t < .55 ? 0 : 1; if (i.t > 1.5) { i.st = 'belt'; i.seen = true; } s = Math.max(0, s); }
        else if (i.st === 'push') { i.t += dt; i.z = lerp(0, 7.4, ease(clamp(i.t / .6, 0, 1))); if (i.z > 3.6) { i.vy -= 38 * dt; i.y += i.vy * dt; } if (i.y < .5) { i.y = .5; i.st = 'in'; i.t = 0; } s = 3; }
        else if (i.st === 'in') { i.t += dt; s = Math.max(s, 3); if (i.t > .7) { const k = clamp(1 - (i.t - .7) * 3, 0, 1); i.o.scale.setScalar(Math.max(.001, k)); if (k <= 0) { i.st = 'off'; i.o.visible = false; } } }
        i.o.position.set(i.x, i.y, i.z); i.o.rotation.y = i.r + (i.st === 'push' ? i.t * 2 : 0); if (i.st === 'belt' || i.st === 'scan') minX = Math.min(minX, i.x);
      }
      if (minX > -9) { const n = items[next % 6]; if (n.st === 'off') spawn(-21); }
      flaps.forEach((f, k) => { const p = items.find(i => i.k === k && i.st === 'push'); f.rotation.y = lerp(f.rotation.y, p && p.t < .5 ? -1.0 : 0, calm.matches ? 1 : 1 - Math.exp(-dt * 14)); });
      const act = hold ? (hold.t < .55 ? 0 : 1) : s; if (act !== stage) { stage = act; onStage && onStage(stage); }
      M.holo.uniforms.t.value = now; cone.material.uniforms.k.value = scan * 1.3; cone.material.uniforms.t.value = now; br.visible = scan > .05; const z = 1.35 - .35 * scan; br.scale.set(z, 1, z); aim(v, .2 + (calm.matches ? 0 : Math.sin(now * .35) * .05), .4, v.d, 3.4, 5.6, 2); return true;
    };
    return v;
  }
  // alyuminiy profil (T-ariqcha): nx × ny modul, m modul eni
  function slotted(nx, ny, m = 2) {
    const P = [], h = m / 2, side = n => { const L = []; for (let i = 0; i < n; i++) { const c = (i + .5) * m - n * h; L.push([c - h * .46, 0], [c - h * .3, h * .17], [c - h * .3, h * .5], [c + h * .3, h * .5], [c + h * .3, h * .17], [c + h * .46, 0]); } return L; }, X = nx * h, Y = ny * h;
    P.push([-X, -Y], ...side(nx).map(([a, d]) => [a, -Y + d]), [X, -Y], ...side(ny).map(([a, d]) => [X - d, a]), [X, Y], ...side(nx).map(([a, d]) => [-a, Y - d]), [-X, Y], ...side(ny).map(([a, d]) => [-X + d, -a])); return poly(P);
  }

  /* ---------- Sentinel X1 (konsept): modulli qurilma qatlamlari ---------- */
  function sentinel(el, labels) {
    let L = [], mods = [], k = 1, to = 1, t = 0, lead, held = false, soft;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 24, 2.6, [-.5, 1.1, .6]); floor(v, { rx: 26, rz: 22, grid: 3, gridK: .8 }); v.mirror = 10; v.ao = 1; const all = group(), W = F.grey; v.scene.add(all);
      const a = make(k => { k.slab(rrect(10, 16, 1.5, true), .5, W, 0, 0, 0, null, .12); k.slab(holed(rrect(10, 16, 1.5, true), [0, 0, 9.2, 15.2, 1.2]), 1.9, W, 0, .5, 0, null, .08); for (const x of [-4.2, 4.2]) for (const z of [-7, 7]) { post(k, x, .5, z, .8, W, .36); } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box(.14, .5, 1.0, W, s * 5.02, 1.5, -4 + i * 1.5, .03); for (const s of [-1, 1]) k.box(3, .7, .3, W, 0, 1.4, s * 8.02, .06); });
      const pcbG = make(k => { k.slab(holed(rrect(8.6, 14.4, .5), [-3.9, 6.8, .2], [3.9, 6.8, .2], [-3.9, -6.8, .2], [3.9, -6.8, .2]), .2, W, 0, 0, 0, null, .02); chip(k, 2.4, 2.4, 0, .2, 3.6, { n: 14, m: 14, h: .26 }); k.in(2.7, .2, 5.6, null, k => chip(k, 1.2, 1.2, 0, 0, 0, { n: 7, m: 7, h: .2 })); quartz(k, -2.4, .2, 3.2, 1); usb(k, -2.6, .2, 6.7, 1.2, .5, 1.1); usb(k, 2.4, .2, 7.0, .9, .4, .6); for (const [x, z] of [[-2.15, -4.6], [2.15, -4.6], [-2.15, -.9], [2.15, -.9]]) for (const s of [-1, 1]) socket(k, 9, x, .2, z + s * 1.2, { h: .5, full: 1 }); const R = rng(77); for (let i = 0; i < 60; i++) smd(k, -3.8 + R() * 7.6, .2, 1.4 + R() * 5.2, i % 2 ? 'c' : 'r', i % 3 ? 0 : 1, 1.5); });
      const m = group(); [[-2.15, -4.6], [2.15, -4.6], [-2.15, -.9], [2.15, -.9]].forEach(([x, z], i) => { const q = make(k => { k.slab(rrect(3.9, 3.3, .45, true), .9, W, 0, 0, 0, null, .1); for (const a of [-1.6, 1.6]) for (const b of [-1.3, 1.3]) screw(k, a, .9, b, .16, W); if (i === 0) { k.in(0, .92, 0, [Q, 0, 0], k => { for (const r of [.45, .8, 1.15]) k.buf(new T.TorusGeometry(r, .05, 8, 44), W, 0, 0, 0); }); } else if (i === 1) { k.turn([[1.0, 0], [1.0, .5], [.8, .6], [.8, 1.1], [.62, 1.2], [.5, .9]], W, 0, .9, 0, 'y', 40, .05); k.put(turnG([[.6, 0], [.4, .18], [0, .24]], 30, 0), W, 0, 1.8, 0); } else if (i === 2) { for (let j = 0; j < 6; j++) k.box(.22, .7, 2.2, W, -1.15 + j * .46, 1.25, 0, .03); } else { k.box(2.4, .3, 1.6, W, 0, 1.05, 0, .06); for (let j = 0; j < 5; j++) k.cyl(.12, .3, W, -.8 + j * .4, 1.2, 0, 'y', 14, .02); } }); q.position.set(x, 0, z); q.userData.x = x; m.add(q); mods.push(q); });
      const c = make(k => { k.slab(holed(rrect(10, 16, 1.5, true), [0, 2.1, 7.4, 7.2, .3]), .55, W, 0, 0, 0, null, .12); k.slab(holed(rrect(7.9, 7.7, .4), [0, 0, 7.3, 7.1, .3]), .1, W, 0, .55, -2.1, null, .02); k.turn([[1.0, .5], [1.0, .75], [.85, .8], [.8, .6]], W, -2.4, 0, 5.2, 'y', 40, .03); k.cyl(.75, .5, W, -2.4, .5, 5.2, 'y', 36, .06); for (const x of [.8, 2.2, 3.6]) k.slab(rrect(.95, .95, .25), .3, W, x, .5, 5.2, null, .05); for (const x of [-4.1, 4.1]) for (const z of [-7, 7]) screw(k, x, .55, z, .26, W); });
      for (const o of [a, pcbG, m, c]) ghost(o);
      // dasturiy qatlam: ma’lumot to‘ri
      soft = new T.Mesh(new T.PlaneGeometry(7.2, 7), rays('vec2 g=q*vec2(12.,12.),e=abs(fract(g-.5)-.5)/fwidth(g);float ln=1.-min(min(e.x,e.y),1.),r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5),b=step(.62,r)*(.5+.5*sin(t*(1.+r*3.)+r*40.)),w=smoothstep(.0,.05,fract(q.y-t*.18))*exp(-fract(q.y-t*.18)*7.);f=ln*.5+b*.5+w*.7+.03;', { c: '#ff7a1a', k: 1.5 })); soft.rotation.x = -Q; soft.position.z = -2.1; const sg = group(soft); v.noMirror = [soft];
      L = [[a, .2, .2], [pcbG, 1.0, 4.6], [m, 1.7, 8.4], [sg, 3.0, 12.2], [c, 2.5, 15.2]]; for (const q of L) all.add(q[0]);
      const P = { korpus: [a, -4.9, 1, 4], plata: [pcbG, 4.2, .2, 5], modul: [m, -4, .6, -.9], dastur: [sg, 3.6, 0, .6] }, q = V3(0, 0, 0);
      lead = leaders(v, labels.map(l => { const p = P[l.dataset.part]; return { el: l, side: l.dataset.side === 'l' ? -1 : 1, at: () => p[0].localToWorld(q.set(p[1], p[2], p[3])) }; }), 8, 16);
    });
    orbit(v, -.6, .42, .1, 1.1);
    v.fit = w => { v.slim = w < 480; v.corner = innerWidth < 640; lead.measure(); };
    v.set = n => { to = n; held = true; poke(v); };
    v.update = (dt, now) => {
      t += dt; if (!held && !calm.matches) to = ease(clamp(.5 + Math.sin(t * .7 + 1.2) * .85, 0, 1)); k = calm.matches ? to : lerp(k, to, 1 - Math.exp(-dt * 8)); v.ease(dt);
      for (const [o, y0, y1] of L) o.position.y = lerp(y0, y1, k); mods.forEach(m => { m.position.x = m.userData.x * (1 + k * .22); }); M.holo.uniforms.t.value = soft.material.uniforms.t.value = now;
      aim(v, v.yaw + (calm.matches || v.held ? 0 : Math.sin(now * .3) * .22), v.pit, reach(v, v.slim ? 14.6 : 15.5, 12), 0, lerp(4, 7.8, k), 0); v.scene.updateMatrixWorld(); lead.draw(); el.style.setProperty('--k', k.toFixed(2)); return true;
    };
    return v;
  }

  /* ---------- O‘quv dasturlari: har bir tugma bitta mavzu ---------- */
  function course(el, tags) {
    const SET = [[9, 8, -10.9, '#5fd8ff'], [8, 8, 0, '#eaf6fb'], [8, 8, 10.3, '#ff7a1a']], P = 1.12, H = 1.7; let pads = [], t = 0, ptr = null;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 24, 2.7, [-.5, 1.1, .65]); floor(v, { rx: 34, rz: 18, grid: 3, gridK: .7 }); v.mirror = 7; v.ao = 1;
      const g = boxG(.92, .5, .92, .13), G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); G.setIndex(g.i);
      const m = new T.MeshStandardMaterial({ color: '#1a1f24', roughness: .46 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vU=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vU;').replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'float gl=max(vU.y,.1)*(.22+.78*exp(-dot(vO.xz,vO.xz)*7.));totalEmissiveRadiance+=vColor*gl;'); };
      SET.forEach(([nx, nz, , c], i) => {
        const x = 0, w = nx * P + .9, d = nz * P + .9, o = group(); v.scene.add(o); o.add(make(k => { k.slab(rrect(w, d, .8, true), H, F.ano, x, 0, 0, null, .14); k.slab(holed(rrect(w - .34, d - .34, .66, true)), .05, F.ti, x, H, 0, null, .015); k.slab(rrect(w - .5, d - .5, .6, true), .04, F.blk, x, H + .03, 0, null, .01); k.box(w - 1.6, .1, .04, { mat: ['gl', 'wht', 'org'][i] }, x, .75, d / 2 + .005, .01); for (const a of [-1, 1]) screw(k, x + a * (w / 2 - .5), .8, d / 2, .16, F.steel, [Q, 0, 0]); usb(k, x - w / 4, .55, -d / 2 - .1, .9, .36, .6, [0, Math.PI, 0]); }));
        const I = new T.InstancedMesh(G, m, nx * nz); I.castShadow = I.receiveShadow = true; I.setColorAt(0, new T.Color()); o.add(I); const list = []; for (let j = 0; j < nz; j++) for (let q = 0; q < nx; q++) list.push([x + (q - (nx - 1) / 2) * P, (j - (nz - 1) / 2) * P, 0]); pads.push({ I, list, o: o.position, c: new T.Color(c) });
      });
    });
    v.fit = (w, h) => {
      v.slim = w < 480; v.tall = w < h * 1.3; const wide = w / h > 2; pads.forEach((s, i) => v.tall ? s.o.set(i % 2 ? 4.9 : -4.9, 0, (1 - i) * 10.6) : s.o.set(SET[i][2], 0, 0));
      if (v.tall) aim(v, -.16, .74, reach(v, 11.2, 14), 0, .2, .7); else aim(v, -.3, .68, reach(v, v.slim ? 18.4 : 19.4, v.slim ? 13 : 10.9), 0, wide ? .5 : 1.2, wide ? 1.6 : .4);
      lay();
    };
    // yorliqlar bir-birini yopmaydi: joy bo‘lsa chapga, bo‘lmasa pastga suriladi
    const lay = () => {
      if (!v.ready || !v.w) return;
      const W0 = Math.min(v.w, el.clientWidth);
      // zinapoyada har bir yorliq o‘z platasining bo‘sh tomonida turadi
      if (v.tall) { tags.forEach((g, i) => { const s = i % 2 ? -1 : 1, o = pads[i].o, [a, b] = toPx(v, V3(o.x + s * (SET[i][0] * P / 2 + 1), 1, o.z)), w = g.offsetWidth; g.style.transform = `translate(${clamp(s > 0 ? a : a - w, 6, W0 - w - 6).toFixed(1)}px,${b.toFixed(1)}px) translate(0,-50%)`; }); return; }
      const L = tags.map((g, i) => { const [, nz, x] = SET[i], [a, b] = toPx(v, V3(x, 0, nz * P / 2 + .9)), hw = g.offsetWidth / 2; return { g, hw, x: clamp(a, hw + 6, Math.max(hw + 6, W0 - hw - 6)), y: b + 6 }; });
      for (let i = L.length - 2; i >= 0; i--) { const a = L[i], b = L[i + 1], d = a.x + a.hw + 6 - b.x + b.hw; if (d <= 0) continue; if (a.x - a.hw - d >= 6) a.x -= d; else a.y = Math.max(a.y, b.y + b.g.offsetHeight + 5); }
      for (const l of L) l.g.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) translate(-50%,0)`;
    };
    v.onReady = lay; const ro = new ResizeObserver(lay); for (const g of tags) ro.observe(g);
    el.addEventListener('pointermove', e => { if (!v.built) return; const b = el.getBoundingClientRect(); ptr = [e.clientX - b.left, e.clientY - b.top]; poke(v); }, { passive: true }); el.addEventListener('pointerleave', () => { ptr = null; });
    const o = {};
    v.update = dt => {
      t += dt; const q = (o.q ||= new T.Object3D()), C = (o.c ||= new T.Color()), lit = dark() ? 2.3 : 1.05; let k = 0, f = null; if (ptr) f = toFloor(v, ptr[0], ptr[1], H + .4);
      for (const s of pads) { s.list.forEach((d, i) => { const u = calm.matches ? 1 : clamp((t - .3 - k * .009) / .3, 0, 1), r = f ? Math.max(0, 1 - Math.hypot(s.o.x + d[0] - f.x, s.o.z + d[1] - f.z) / 2.6) : 0, wv = calm.matches ? 0 : Math.max(0, Math.sin((s.o.x + d[0]) * .28 - (s.o.z + d[1]) * .2 - t * 1.5)) ** 6 * .45; d[2] = lerp(d[2], r, 1 - Math.exp(-dt * 12)); k++; q.position.set(d[0], H + .24 - d[2] * .2, d[1]); q.updateMatrix(); s.I.setMatrixAt(i, q.matrix); s.I.setColorAt(i, C.copy(s.c).multiplyScalar(lit * u * (.5 + wv + d[2] * 1.9))); }); s.I.instanceMatrix.needsUpdate = s.I.instanceColor.needsUpdate = true; }
      return !calm.matches || !!ptr;
    };
    return v;
  }

  /* ---------- 3D printer: detal qatlam-qatlam o‘sadi ---------- */
  function printer(el, onLayer) {
    const N = 64, LH = .1, BED = 3.6, R = 6.2, TEETH = 18, MOD = .62; let part, head, gan, bed, n = 0, auto = true, t = 0, hold = 0, spool, fan, thread;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 30, 2.8, [-.5, 1.1, .7]); floor(v, { rx: 34, rz: 26, grid: 5, gridK: .7 }); v.ao = 1.6; v.mirror = 9; const S = v.scene;
      S.add(make(k => {
        // asos: qora korpus, ekran, oyoqlar
        k.slab(rrect(24, 21, 1.6), 1.7, F.abs, 0, .4, 0, null, .22, 14); k.slab(rrect(24.06, 21.06, 1.62), .12, F.org, 0, 1.0, 0, null, .02, 14); for (const x of [-10, 10]) for (const z of [-8.6, 8.6]) k.cyl(1, .42, F.rub, x, 0, z, 'y', 28, .06); for (let i = 0; i < 12; i++) k.box(.3, .6, .06, dk, -8.5 + i * .62, 1.1, 10.52, 0);
        k.in(9.1, 1.1, 11.2, [-.62, 0, 0], k => { k.box(5.4, 4.4, .7, F.abs, 0, 1.6, 0, .2); k.box(4.7, 3.0, .06, { mat: 'seal' }, 0, 1.95, .36, .02); k.turn([[.62, 0], [.62, .5], [.54, .58], [0, .58]], F.ano, 1.5, -.0, .35, 'z', 36, .05); });
        // Y yo‘li: ikkita po‘lat o‘q va tasma
        for (const x of [-4.4, 4.4]) { k.cyl(.36, 20, F.steel, x, 2.62, -10, 'z', 28, .04); for (const z of [-9.6, 9.6]) k.box(1.5, 1.1, .9, F.ano, x, 2.5, z, .08); } k.box(.6, .16, 18.6, F.rub, 0, 2.46, 0, .02); k.cyl(.62, .8, F.steel, -.4, 2.5, 9.7, 'x', 26, .04);
        // ustunlar: ariqchali alyuminiy profil
        for (const x of [-11, 11]) { k.slab(slotted(1, 2, 2), 26.4, F.ano, x, 2, -5.6, null, .03); k.box(2.5, .5, 4.6, F.ano, x, 2.3, -5.6, .06); k.cyl(.3, 24, F.steel, x * .87, 2.6, -4.2, 'y', 24, .03); k.box(2.2, 1.7, 2.2, F.ano, x * .87, 3.2, -4.2, .08); k.cyl(.62, .8, F.brass, x * .87, 4.0, -4.2, 'y', 24, .04); for (let i = 0; i < 40; i++) k.turn([[.3, 0], [.35, .06], [.3, .12]], F.steel, x * .87, 4.9 + i * .52, -4.2, 'y', 16, 0); }
        k.slab(slotted(2, 1, 2), 24, F.ano, 12, 29.4, -5.6, [0, 0, Q], .03); for (const x of [-12, 12]) k.box(.24, 2.1, 4.1, F.org, x, 29.4, -5.6, .06); for (const x of [-11, 11]) k.box(1.7, .24, 1.2, F.ano, x * .87, 28.3, -4.2, .05);
        // g‘altak ushlagichi
        k.box(.8, 5.4, .8, F.ano, -2.5, 33, -5.6, .06); k.cyl(1.3, 3.6, F.ano, -2.5, 35.2, -4.7, 'Z', 36, .06); k.cyl(1.3, 1.0, F.ano, -2.5, 35.2, -5.2, 'z', 36, .06);
      }));
      const scr = sign(4.3, 2.6, (x, w, h) => { text(x, '210°', w * .28, h * .3, .62, { w: 700 }); text(x, '60°', w * .72, h * .3, .62, { w: 700 }); x.lineWidth = .06; x.strokeRect(.4, h * .62, w - .8, .32); x.fillRect(.46, h * .62 + .06, (w - .92) * .62, .2); }, '#8fe9ff', 1.5, 90); scr.position.set(9.1, 1.1, 11.2); scr.rotation.x = -.62; scr.translateY(1.95); scr.translateZ(.4); S.add(scr);
      bed = make(k => {
        k.slab(rrect(17, 17, .7), .34, F.alu, 0, BED - .52, 0, null, .05); k.slab(rrect(16.8, 17.2, .6), .14, { c: '#1a1713', m: .55, r: .5, g: 1.3 }, 0, BED - .16, 0, null, .03); k.ink(16, 16, (c, a) => { c.strokeStyle = '#6b6459'; c.lineWidth = .035; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * 1.6, 0); c.lineTo(i * 1.6, a); c.moveTo(0, i * 1.6); c.lineTo(a, i * 1.6); c.stroke(); } c.fillStyle = '#8b8478'; text(c, 'PLA 60°C', 2.6, a - .8, .5, { w: 500 }); }, 0, BED - .012, 0, null, 30);
        k.slab(rrect(12, 3.4, .5, true), .3, F.ano, 0, 2.86, 0, null, .04); for (const x of [-7.4, 7.4]) for (const z of [-7.4, 7.4]) { k.turn([[.3, 0], [.3, .1], [.24, .16], [.3, .22], [.24, .28], [.3, .34], [.24, .4], [.3, .46]], F.steel, x, 2.62, z, 'y', 18, 0); k.turn([[.9, 0], [.95, .1], [.95, .34], [.8, .44], [0, .44]], F.blk, x, 2.2, z, 'y', 30, .03); screw(k, x, BED - .02, z, .16, F.steel); }
      }); S.add(bed);
      gan = group(); S.add(gan); gan.add(make(k => {
        k.slab(slotted(1, 1, 2), 24, F.ano, 12, 3.4, -3.0, [0, 0, Q], .03); k.box(20.5, .5, .12, F.rub, 0, 3.75, -1.95, .01); for (const s of [-1, 1]) { k.slab(rrect(3.4, 4.6, .5, true), .5, F.ano, s * 10.6, 3.4, -4.0, [Q, 0, 0], .06); k.box(2.2, 2.6, 2.0, F.abs, s * 9.6, 3.4, -4.6, .1); for (const [a, b] of [[-.9, 1.5], [.9, 1.5], [-.9, -1.5], [.9, -1.5]]) screw(k, s * 10.6 + a, 3.4 + b, -3.5, .2, F.steel, [Q, 0, 0]); } k.box(2.3, 2.3, 2.6, F.blk, -11.6, 5.9, -3.2, .1); k.cyl(.6, .5, F.steel, -11.6, 5.9, -1.9, 'z', 26, .04);
      }));
      // kallak: ekstruder, sovutgich, nasadka
      head = group(); gan.add(head); head.add(make(k => {
        k.box(3.6, 4.4, 1.7, F.abs, 0, 3.7, 1.0, .22); k.box(3.2, 1.3, 2.1, F.ano, 0, 6.2, .2, .16); k.box(3.6, 3.6, .3, F.ano, 0, 3.4, -.3, .05); k.turn([[1.42, 0], [1.42, .3], [1.3, .34], [1.3, .06]], F.ano, 0, 3.9, 1.8, 'z', 44, .03); k.cyl(1.3, .02, dk, 0, 3.9, 1.84, 'z', 40, 0); for (const [x, y] of [[-1.3, 5.2], [1.3, 5.2], [-1.3, 2.6], [1.3, 2.6]]) screw(k, x, y, 1.86, .15, F.steel, [Q, 0, 0]);
        k.prof([[.2, 1.6], [2.0, 1.6], [2.2, 1.1], [1.0, .62], [.7, .62], [.2, 1.2]], 2.8, F.abs, 0, 0, 0, null, .06); k.box(1.4, .9, 1.4, F.alu, 0, 1.15, 0, .05); k.box(.5, .5, .1, F.brass, .75, 1.1, .4, .02, [0, Q, 0]); k.slab(poly(hexa(.42)), .34, F.brass, 0, .42, 0, null, .04); k.turn([[.12, 0], [.3, .24], [.3, .44]], F.brass, 0, .02, 0, 'y', 24, .01); k.cyl(.34, 1.9, F.white, 1.45, .7, -.2, 'y', 22, .04); k.cyl(.08, .5, F.steel, 1.45, .3, -.2, 'y', 12, .02); k.box(1.1, .5, 1.1, F.org, 1.45, 2.4, -.2, .05);
        k.box(.16, .5, .16, { mat: 'hot' }, .0, 1.32, .72, .02);
      })); fan = make(k => { k.cyl(.44, .22, F.blk, 0, 0, 0, 'z', 24, .03); for (let i = 0; i < 9; i++) k.in(0, 0, .1, [0, 0, i * TAU / 9], k => k.box(.05, .84, .3, F.blk, 0, .8, 0, .01, [0, .7, 0])); }); fan.position.set(0, 3.9, 1.86); head.add(fan); const tip = make(k => k.ball(.13, { mat: 'hot' }, 0, .02, 0, 14), false); head.add(tip);
      const glow0 = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), rays('float r=length(q-.5)*2.;f=exp(-r*r*7.)*(1.-r)*step(r,1.);', { c: '#ff5a10', k: 1.6 })); glow0.rotation.x = -Q; glow0.position.y = .05; head.add(glow0);
      spool = make(k => { k.turn([[1.5, -1.3], [3.3, -1.3], [3.3, 1.3], [1.5, 1.3]], { c: '#ff6a14', r: .34, g: .3 }, 0, 0, 0, 'y', 72, .04); for (let i = 0; i < 12; i++) k.turn([[3.28, -.1], [3.36, 0], [3.28, .1]], { c: '#ff7a24', r: .32 }, 0, -1.15 + i * .21, 0, 'y', 72, 0); for (const y of [-1.5, 1.3]) k.slab(holed((() => { const c = new T.Shape(); c.absarc(0, 0, 4.1, 0, TAU); return c; })(), [0, 0, 1.4], ...windows(6, 1.9, 3.5, .7)), .2, { c: '#23282d', r: .4, g: .3 }, 0, y, 0, null, .04, 40); }); const sh = group(spool); sh.rotation.x = Q; sh.position.set(-2.5, 35.2, -2.9); S.add(sh);
      const lay = slabG(gearShape(TEETH, MOD, [[0, 0, 1.5], ...windows(5, 2.3, 4.0, .7)]), LH * .93, .012, 10), q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(lay.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(lay.n, 3)); q.setIndex(lay.i);
      part = new T.InstancedMesh(q, new T.MeshStandardMaterial({ color: '#ff6512', roughness: .36 }), N + 1); part.castShadow = part.receiveShadow = true; part.frustumCulled = false; S.add(part);
      const o = new T.Object3D(); for (let i = 0; i <= N; i++) { const h = i / N, tw = (h < .5 ? h : 1 - h) * .95; o.position.set(0, BED + .0 + i * LH, 0); o.rotation.y = tw; const sc = i % 2 ? 1 : .994; o.scale.set(sc, 1, sc); o.updateMatrix(); part.setMatrixAt(i, o.matrix); }
      thread = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#ff6a14', roughness: .4 })); thread.frustumCulled = false; S.add(thread);
    });
    v.fit = w => { v.slim = w < 480; v.whole = !el.closest('.card') || innerWidth < 1024; };
    orbit(v, -.5, .3, .1, 1);
    v.set = x => { auto = false; n = x; poke(v); };
    v.update = (dt, now) => {
      t += dt; if (auto && !calm.matches) { if (hold > 0) { hold -= dt; if (hold <= 0) n = 0; } else { n = Math.min(N, n + dt * 5.2); if (n >= N) hold = 3.2; } } else if (calm.matches && auto) n = N;
      const c = Math.floor(n), f = n - c, a = (auto ? f : now * .9 % 1) * TAU, R1 = R - .55 + Math.sin(a * TEETH) * .5, done = n >= N; part.count = Math.max(1, c + 1); part.visible = n > .02;
      const top = BED + .1 + c * LH, x = done ? -7 : Math.cos(a) * R1, z = done ? 0 : Math.sin(a) * R1; gan.position.y = lerp(gan.position.y, top + (done ? 3 : 0), calm.matches || !auto ? 1 : 1 - Math.exp(-dt * 6)); head.position.set(done ? lerp(head.position.x, x, 1 - Math.exp(-dt * 5)) : x, 0, 0); fan.rotation.z += dt * 20;
      // stol oldinga-orqaga yuradi, kallak chapga-o‘ngga: haqiqiy Ender kinematikasi
      bed.position.z = part.position.z = done ? 0 : -z; spool.rotation.y = -n * .12;
      if (!v.n3 || v.n3 !== c || Math.abs((v.hx ?? 99) - head.position.x) > .25) { v.n3 = c; v.hx = head.position.x; const h = V3(head.position.x, gan.position.y + 6.8, .2); thread.geometry.dispose(); thread.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([V3(-5.7, 34.4, -2.9), V3(-6.4, 30, -1.6), V3(lerp(-5.5, h.x, .5), lerp(29, h.y, .55), .4), V3(h.x, h.y + 1.6, .2), h]), 40, .09, 7); }
      if (c !== v.c) { v.c = c; onLayer && onLayer(c, N); } v.ease(dt); aim(v, v.yaw + (calm.matches || v.held ? 0 : Math.sin(now * .3) * .18), v.pit, v.whole ? reach(v, 17.5, 23.6) : reach(v, 16, 15.2), 0, v.whole ? 17.6 : 9.2, 0); return true;
    };
    return v;
  }

  /* ---------- Ko‘nikmalar: ESP32 platasi va uning 36 pini ---------- */
  function board(el, left, right) {
    let A, B, lead, ppu = 100, mx = 0, my = 0, tx = 0, ty = 0;
    const v = view(el, v => {
      v.cam.fov = 12; lights(v, 6, 2.6, [-.42, 1, -.5]); floor(v, { rx: 7, rz: 6.4, grid: .5, gridK: .9 }); v.ground.position.y = -.9; v.ao = .3; v.bloom = .8; A = esp32(small() ? 220 : 380); B = A.clone(); v.scene.add(A, B);
      const mk = (el, i, side) => { const q = V3(0, 0, 0); return { el, side, cls: el.dataset.c, at: () => (side < 0 || !v.slim ? A : B).localToWorld(q.set(side * 1.27, .24, -2.225 + i * .254)) }; };
      lead = leaders(v, [...left.map((e, i) => mk(e, i, -1)), ...right.map((e, i) => mk(e, i, 1))], 6, 22);
    });
    v.fit = (w, h) => {
      const b = el.getBoundingClientRect(), box = L => { const a = L[0].getBoundingClientRect(), z = L[L.length - 1].getBoundingClientRect(); return { y0: a.top + a.height / 2 - b.top, y1: z.top + z.height / 2 - b.top, r: Math.max(...L.map(e => e.getBoundingClientRect().right)) - b.left, l: Math.min(...L.map(e => e.getBoundingClientRect().left)) - b.left }; };
      const L = box(left), R = box(right); v.slim = R.y0 > L.y1; const half = 1.4, mid = -.066;
      ppu = (L.y1 - L.y0) / 4.318 * (v.slim ? .9 : .86); const D = h / 2 / (Math.tan(v.cam.fov * Math.PI / 360) * ppu); v.cam.up.set(0, 0, -1); v.cam.position.set(0, D, 0); v.cam.lookAt(0, 0, 0); v.cam.near = D * .3; v.cam.far = D * 2; v.cam.updateMatrixWorld(); v.cam.updateProjectionMatrix();
      const put = (o, x, y) => o.position.set((x - w / 2) / ppu, 0, (y - h / 2) / ppu - mid);
      if (v.slim) { put(A, L.r + 62 + half * ppu, (L.y0 + L.y1) / 2); put(B, R.l - 62 - half * ppu, (R.y0 + R.y1) / 2); } else put(A, (L.r + R.l) / 2, (L.y0 + L.y1) / 2);
      B.visible = v.slim; const r = Math.max(w, h) / ppu * .62; aimSun(v, r, 0, 0); v.pool.fr.value.set(0, 0, w / ppu * .55, h / ppu * .55); lead.measure();
    };
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = el.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width - .5; ty = (e.clientY - b.top) / b.height - .5; }, { passive: true }); el.addEventListener('pointerleave', () => { tx = ty = 0; });
    v.update = dt => { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 5), a = tx - mx, b = ty - my; mx += a * k; my += b * k; const mv = Math.abs(a) + Math.abs(b) > .001 || v.dirty; for (const o of [A, B]) o.rotation.set(my * .22, 0, -mx * .3); if (mv) { v.scene.updateMatrixWorld(); lead.draw(); } return mv; };
    return v;
  }

  /* ---------- Ta’lim: ko‘prik masalasi, olti qadam ---------- */
  function bridge(el, onStep) {
    const TOP = 5.6, GAP = 5, DUR = [3.2, 3.6, 3.2, 3.4, 4.4, 5.2], WH = { c: '#d5dade', r: .36, g: .3 }, OR = { c: '#ff6a14', r: .36, g: .3 }, BK = { c: '#1a1e22', r: .4, g: .4 }; let car, wh = [], deck = [], wedge = [], ideas = [], plan, pil = [], gate, s = 0, t = 0, auto = true, px = -12;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 27, 2.8, [-.5, 1.1, .7]); const S = v.scene; floor(v, { rx: 38, rz: 24, grid: 3, gridK: .8 }); v.mirror = 6; v.ao = 1.4;
      // ikki qirg‘oq: teshikli alyuminiy stol
      S.add(make(k => { for (const x of [-1, 1]) { const X = x * (GAP + 6), H = []; for (let a = 0; a < 7; a++) for (let c = 0; c < 5; c++) if (c < 1 || c > 3) H.push([(a - 3) * 1.6, (c - 2) * 1.75, .3]); k.slab(holed(rrect(12, 8.8, .8, true), ...H), .7, F.ti, X, TOP - .7, 0, null, .08, 8); k.box(11.4, TOP - .7, 8.2, F.ano, X, (TOP - .7) / 2, 0, .12); for (const z of [-3.5, 3.5]) for (const a of [-5.4, 5.4]) k.slab(slotted(1, 1, 1.1), TOP - .7, F.dsteel, X + a, 0, z + Math.sign(z) * .5, null, .02); for (let i = 0; i < 5; i++) k.box(1.5, 3.0, .06, dk, X - 4 + i * 2, 2.4, 4.12, .02); } }));
      // kichik rover: balkalar, tishli uzatma, g‘ildiraklar
      car = group(); S.add(car); car.add(make(k => { for (const z of [-.78, .78]) strut(k, 6, BK, 0, 1.0, z - .16, [Q, 0, 0], .32); k.box(2.5, 1.1, 1.24, WH, -.2, 1.62, 0, .1); k.box(2.1, .1, 1.0, BK, -.2, 2.2, 0, .03); for (const x of [-.8, -.2, .4]) k.cyl(.17, .1, BK, x, 2.24, 0, 'y', 16, .02); strut(k, 3, OR, 1.3, 1.62, -.16, [Q, 0, .7], .32); k.box(.5, .5, .9, OR, 1.55, 2.1, 0, .06); k.cyl(.14, .02, { mat: 'wht' }, 1.81, 2.12, .22, 'x', 14, 0); k.cyl(.14, .02, { mat: 'wht' }, 1.81, 2.12, -.22, 'x', 14, 0); k.box(.06, .2, .7, { mat: 'hot' }, -1.47, 1.6, 0, .02); }));
      const wg = once.wheelS ||= make(k => k.in(0, 0, 0, [Q, 0, 0], k => { k.turn([[.48, -.32], [.72, -.32], [.78, -.22], [.78, .22], [.72, .32], [.48, .32]], F.rub, 0, 0, 0, 'y', 40, .04); for (let i = 0; i < 20; i++) k.in(0, 0, 0, [0, i / 20 * TAU, 0], k => k.box(.12, .56, .07, F.rub, 0, 0, .79, .02)); k.turn([[.5, -.3], [.5, .3], [.42, .33], [.4, .2], [.16, .2], [.14, .34], [0, .34]], WH, 0, 0, 0, 'y', 32, .02); for (let i = 0; i < 5; i++) k.cyl(.09, .02, dk, Math.sin(i * TAU / 5) * .28, .2, Math.cos(i * TAU / 5) * .28, 'y', 12, 0); }));
      for (const x of [-1.45, 1.45]) for (const z of [-1.24, 1.24]) { const q = group(wg.clone()); q.children[0].rotation.y = z > 0 ? 0 : Math.PI; q.position.set(x, .8, z); car.add(q); wh.push(q); }
      for (let i = 0; i < 6; i++) { const b = make(k => { k.slab(holed(rrect(2.36, 4, .18), ...[-1.2, 0, 1.2].map(y => [0, y, 1.3, .5, .24])), .34, i % 2 ? WH : OR, 0, .5, 0, null, .05, 8); for (const z of [-1.7, 1.7]) strut(k, 3, BK, 0, .28, z - .16, [Q, 0, 0], .32); }); b.userData.x = (i - 2.5) * 2.4; S.add(b); deck.push(b); }
      for (const x of [-1, 1]) { const m = make(k => k.in(0, 0, 0, [0, x > 0 ? -Q : Q, 0], k => k.prof([[0, 0], [1.9, 0], [1.9, .84], [1.7, .84]], 4, F.dsteel, 0, 0, 0, null, .03))); m.position.set(x * 9.12, TOP, 0); S.add(m); wedge.push(m); }
      const line = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return new T.LineSegments(g, M.line); };
      const sk = f => { const p = []; for (const z of [-2, 2]) for (let i = 0; i < 24; i++) { const a = -7.2 + i * .6, b = a + .6; p.push(a, f(a), z, b, f(b), z); if (i % 3 === 0 && z < 0) p.push(a, f(a), -2, a, f(a), 2); } return p; };
      const flat = () => TOP + .96, arch = x => TOP + .3 + 4.2 * (1 - (x / 7.2) ** 2), hang = x => TOP + 5.6 - 4.4 * (1 - (x / 7.2) ** 2);
      const g3 = sk(hang); for (let i = 1; i < 8; i++) { const a = -7.2 + i * 1.8; for (const z of [-2, 2]) g3.push(a, hang(a), z, a, TOP + .9, z); } g3.push(...sk(flat)); for (const x of [-7.2, 7.2]) for (const z of [-2, 2]) g3.push(x, TOP, z, x, TOP + 5.8, z);
      ideas = [line([...sk(flat), ...sk(() => TOP + .1)]), line([...sk(arch), ...sk(flat)]), line(g3)]; for (const i of ideas) S.add(i);
      plan = group(); const p = []; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.4; for (const z of [-2, 2]) for (const y of [TOP, TOP + .84]) p.push(x - 1.2, y, z, x + 1.2, y, z); for (const e of [-1.2, 1.2]) for (const z of [-2, 2]) p.push(x + e, TOP, z, x + e, TOP + .84, z); }
      for (const [a, b, y, z] of [[-5, 5, TOP - 2.4, 4.6], [-7.2, 7.2, TOP + 4, -2]]) { p.push(a, y, z, b, y, z); for (const x of [a, b]) p.push(x, y - .5, z, x, y + .5, z); p.push(a, y, z, a + .5, y + .22, z, a, y, z, a + .5, y - .22, z, b, y, z, b - .5, y + .22, z, b, y, z, b - .5, y - .22, z); } plan.add(line(p)); S.add(plan);
      for (let i = 0; i < 5; i++) { const b = make(k => { k.slab(holed(rrect(2.3, 2.3, .3, true), [0, 0, 1.2, 1.2, .2]), 1.0, i % 2 ? OR : BK, 0, 0, 0, null, .07); for (const x of [-.85, .85]) for (const z of [-.85, .85]) k.cyl(.18, .12, WH, x, 1.0, z, 'y', 16, .02); }); S.add(b); pil.push(b); }
      // marra: yorug‘ darvoza
      gate = make(k => { for (const z of [-2.6, 2.6]) { k.box(.5, 5.6, .5, F.ano, 0, 2.8, z, .06); k.box(.08, 5.0, .16, { mat: 'gl' }, -.27, 2.9, z, .01); } k.box(.5, .5, 5.7, F.ano, 0, 5.6, 0, .06); k.box(.08, .16, 5.0, { mat: 'gl' }, -.27, 5.6, 0, .01); }); gate.position.set(14.8, TOP, 0); S.add(gate);
      if (calm.matches) { t = 9; onStep && onStep(s); }
    });
    v.fit = w => { v.slim = w < 560; v.d = reach(v, v.slim ? 16.4 : 18.4, 9.4); };
    v.go = n => { auto = false; s = n; t = calm.matches ? 9 : 0; onStep && onStep(s); poke(v); };
    const seg = (a, b) => clamp((t - a) / (b - a), 0, 1), E = ease;
    v.update = (dt, now) => {
      t += calm.matches ? 0 : dt; if (auto && t > DUR[s]) { s = (s + 1) % 6; t = 0; onStep && onStep(s); } if (auto && t < .02 + dt && s === 0) onStep && onStep(0);
      let x = -8.2, sag = 0, built = s > 3 ? 1 : 0, up = 0, tilt = 0;
      if (s === 0) { x = lerp(-15, -7.4, E(seg(0, 1.5))); tilt = Math.sin(seg(1.4, 2.6) * Math.PI * 3) * .07; }
      if (s === 1 || s === 2) x = -7.4 - 3 * E(seg(0, .8)) * (s === 1 ? 1 : 0) - (s === 2 ? 3 : 0); if (s === 3) x = -10.4 - 2.4 * E(seg(0, .6));
      if (s === 4) { x = lerp(-12.8, 0, E(seg(.2, 1.9))); sag = 2.5 * E(seg(1.1, 2.0)); const b = E(seg(3, 4.2)); x = lerp(x, -12.8, b); sag *= 1 - b * .75; }
      if (s === 5) { up = E(seg(.1, 1.2)); sag = .62 * (1 - up); x = lerp(-12.8, 11.4, E(seg(1.5, 4))); }
      const Y = a => { const d = Math.abs(a); if (!built || d > 9.12) return TOP; if (d > 7.2) return TOP + .84 * (9.12 - d) / 1.92; return TOP + .84 - sag * Math.max(0, 1 - (d / 5.6) ** 2); };
      const y0 = Y(x - 1.45), y1 = Y(x + 1.45); car.position.set(x, (y0 + y1) / 2, 0); car.rotation.z = Math.atan2(y1 - y0, 2.9) + tilt; for (const q of wh) q.rotation.z -= (x - px) / .78; px = x;
      deck.forEach((b, i) => { const q = b.userData.x, u = s === 3 ? clamp((t - .5 - i * .32) / .45, 0, 1) : built, e = 1 - (1 - u) ** 3; b.visible = u > 0; b.position.set(q, TOP - sag * Math.max(0, 1 - (q / 5.6) ** 2) + (1 - e) * 11, 0); b.rotation.z = Math.abs(q) < 5 ? sag * 2 * q / 31.4 : 0; });
      wedge.forEach((w, i) => { const u = s === 3 ? clamp((t - 2.5 - i * .2) / .35, 0, 1) : built; w.visible = u > 0; w.position.y = TOP + (1 - (1 - (1 - u) ** 3)) * 8; });
      ideas.forEach((o, i) => { o.visible = s === 1 && (calm.matches ? i === 2 : Math.floor(t / 1.05) % 3 === i && t > .3); }); plan.visible = s === 2 || (s === 3 && t < 2.6 && !calm.matches);
      pil.forEach((b, i) => { const u = s === 5 ? clamp(up * 1.6 - i * .15, 0, 1) : 0; b.visible = u > 0; b.position.y = i * 1.14 - (1 - u) * 7; });
      aim(v, (calm.matches ? -.3 : -.3 + Math.sin(now * .25) * .06), .3, v.d, .4, 5.6, 0); return true;
    };
    return v;
  }

  /* ---------- Aloqa: robot yozayotganingizni kuzatadi ---------- */
  function guest(el) {
    let bot, ex = 0, a = -.3, bl = 2, joy = 9, P = null;
    const v = view(el, v => { v.cam.fov = 20; lights(v, 20, 3, [-.5, 1.05, .6]); floor(v, { rx: 26, rz: 22, grid: 3, gridK: .8 }); v.mirror = 9; v.ao = 1.2; bot = robot(); v.scene.add(bot.root); });
    v.fit = () => { aim(v, 0, .36, reach(v, 11.8, 9.4), 0, 4, 0); };
    addEventListener('pointermove', e => { if (v.on) P = [e.clientX, e.clientY]; }, { passive: true });
    v.watch = r => { P = [r.left + Math.min(r.width * .7, 200), r.top + r.height / 2]; }; v.cheer = () => { joy = 0; poke(v); };
    v.update = (dt, now) => {
      const b = el.getBoundingClientRect(), x = P ? clamp((P[0] - b.left - b.width / 2) / (innerWidth * .5), -1, 1) : Math.sin(now * .5) * .5, k = calm.matches ? 0 : 1 - Math.exp(-dt * 7);
      ex = lerp(ex, x, k); a = calm.matches ? -.3 : lerp(a, x * .75, 1 - Math.exp(-dt * 2.6)); bl -= dt; if (bl < -.16) bl = 2 + Math.random() * 3; joy += dt; const j = clamp(joy / 1.1, 0, 1), e = ease(j);
      const da = a + (j < 1 ? e * TAU : 0), dw = wrap(da - bot.root.rotation.y) * 1.8; bot.wheels[0].rotation.x += dw; bot.wheels[1].rotation.x -= dw; bot.root.rotation.y = da; v.pool.h1.value.set(Math.sin(da) * 7, Math.cos(da) * 7, Math.sin(da), Math.cos(da)); v.pool.hk.value.set(dark() ? 1 : .4, 0, 0, 40);
      bot.look(clamp(ex * 1.4 - a * .5, -1, 1), 0, bl < 0 ? Math.abs(bl + .08) / .08 : 1); return true;
    };
    return v;
  }

  /* ================= Andijon viloyati issiqlik xaritasi ================= */
  // Tuman chegaralari: geoBoundaries UZB ADM2 (manba: UN OCHA ROCCA), CC BY 3.0 IGO, soddalashtirilgan.
  // Har bir qator: nomi (uz, ru, en) va chegarasi: birinchi nuqta, keyin farqlar.
  const TUMAN = [
    ['Oltinko‘l', 'Алтынкуль', 'Oltinkol', '-4,-26 -6,-22 5,-10 3,-5 1,-15 -8,-7 -3,-11 -23,8 -8,-13 -24,8 5,9 -12,9 -35,2 -10,1 -23,-20 -25,-2 -23,-21 2,11 -10,4 4,12 -9,3 -1,6 8,5 1,5 3,0 10,-2 12,8 2,-6 5,-4 9,4 -6,11 11,6 0,21 17,15 24,-17 16,2 15,-9 25,2 -1,9 8,16 17,-5 4,7 8,2 11,-9'],
    ['Andijon tumani', 'Андижанский район', 'Andijan district', '137,-135 -8,0 -18,-10 -25,1 -26,0 -17,10 -14,-1 -23,7 -11,10 -8,-5 -6,2 1,8 -8,4 14,13 3,11 8,7 5,0 7,-10 4,0 8,17 6,5 5,5 1,3 -2,5 -1,14 -5,5 -12,5 -19,3 -1,8 11,16 -17,22 1,24 13,-7 10,1 5,-11 -3,-15 10,-3 7,-2 9,15 25,-7 -1,-10 10,2 1,-10 -10,-6 2,-5 55,4 7,-9 -9,-9 1,-6 11,-9 -4,-15 19,-13 -4,-10 -18,0 -10,-10 11,-12 4,-12 4,-5'],
    ['Andijon shahri', 'город Андижан', 'Andijan city', '-1,-78 -1,15 -3,5 -5,10 6,22 19,-3 12,-5 5,-5 1,-14 2,-5 -1,-3 -5,-5 -6,-5 -8,-17 -4,0 -7,10'],
    ['Asaka', 'Асака', 'Asaka', '-5,-18 -11,9 -8,-2 -4,-7 -17,5 -8,-16 1,-9 -25,-2 -15,9 -1,16 -4,21 15,3 3,13 -1,8 -26,-3 -9,5 7,6 23,7 6,5 -13,10 -12,2 -39,20 16,0 13,-6 -2,21 12,5 8,-2 8,15 13,0 13,13 16,-22 -5,-8 7,-6 6,2 5,-6 12,2 12,-13 18,-1 26,-10 -9,-6 -16,2 -1,-6 5,-5 4,-10 14,-12 -7,-20 -10,3 3,15 -5,11 -10,-1 -13,7 -1,-24 17,-22'],
    ['Baliqchi', 'Балыкчи', 'Baliqchi', '-258,-41 18,-7 3,-2 26,-18 16,-1 -1,-5 -8,-5 1,-6 9,-3 -4,-12 10,-4 -2,-11 23,21 25,2 23,20 10,-1 35,-2 12,-9 -5,-9 -10,4 -15,-10 -25,8 2,-22 -5,-10 -9,-6 -8,11 -7,-12 -13,-2 -11,7 -12,-6 -40,-4 -14,-13 -28,-5 -20,4 -26,5 -10,10 -13,-4 -3,17 21,19 7,0 9,7 -9,11 31,32 12,0'],
    ['Bo‘ston', 'Бустон', 'Boston', '-294,32 12,12 6,11 11,15 10,-5 11,2 15,9 6,1 6,0 16,-1 26,3 1,-14 -6,-24 -6,-2 -1,-7 16,-4 -7,-10 1,-10 -4,-3 -15,6 -4,-6 -3,-15 -6,-22 -11,-11 -12,3 -5,-10 -3,2 -18,7 -7,8 -15,1 -1,6 3,5 -3,3 -6,-6 -7,6 6,20 -1,18'],
    ['Buloqboshi', 'Булакбаши', 'Buloqboshi', '25,9 7,20 -14,12 -4,10 -5,5 1,6 16,-2 9,6 12,3 15,9 3,10 18,14 7,13 11,16 6,5 3,1 8,-5 7,4 1,1 8,-19 10,-2 19,6 0,-8 6,-2 -9,-6 -1,-4 17,-20 -2,-3 -15,2 1,-19 -45,-15 -21,-5 -2,-8 12,-12 -5,-2 -10,8 -7,-3 -5,7 -10,4 3,-17 -4,-4 -25,7 -9,-15'],
    ['Jalaquduq', 'Джалакудук', 'Jalaquduq', '123,-10 7,6 -10,6 10,12 20,7 28,3 5,18 13,8 23,14 21,12 27,16 0,-14 1,-6 9,-7 0,-5 -5,-5 -2,-6 1,-4 4,-5 9,-1 -16,-21 -19,14 -4,-7 -11,1 -28,20 -19,-21 6,-13 27,-17 27,-7 -9,-8 15,-15 -4,-36 22,0 1,-7 -8,-2 13,-8 -2,-5 -16,9 -20,-4 -21,6 -22,-7 -19,-11 -13,0 -33,-15 -4,12 -11,12 10,10 18,0 4,10 -19,13 4,15 -11,9 -1,6 9,9'],
    ['Izboskan', 'Избаскан', 'Izboskan', '6,-128 16,-13 13,-3 15,-14 17,-12 1,-15 -14,-6 -11,5 -16,12 -15,3 -5,-11 -13,-8 -25,-11 -2,-17 -8,5 -6,4 -4,1 -9,0 -8,-4 -13,27 -16,0 -1,22 -8,9 -2,9 -12,22 5,10 -2,22 25,-8 15,10 10,-4 24,-8 8,13 23,-8 -14,-13 8,-4 -1,-8 6,-2 8,5'],
    ['Xo‘jaobod', 'Ходжаабад', 'Khojaobod', '66,15 4,4 -3,17 10,-4 5,-7 7,3 10,-8 5,2 -12,12 2,8 21,5 45,15 -1,19 15,-2 2,3 -17,20 1,4 9,6 -6,2 0,8 -19,-6 -10,2 -8,19 10,10 9,4 11,0 7,1 18,14 5,1 9,-2 7,-14 3,-17 2,-3 10,-9 1,-10 4,-4 19,4 6,5 6,8 7,4 5,-1 3,-2 1,-14 -1,-14 -1,-6 -27,-16 -21,-12 -23,-14 -13,-8 -5,-18 -28,-3 -20,-7 -10,-12 10,-6 -7,-6 -55,-4 -2,5 10,6 -1,10 -10,-2'],
    ['Xonobod shahri', 'город Ханабад', 'Khonobod city', '402,-69 -2,-4 -5,1 -1,4 3,3'],
    ['Qo‘rg‘ontepa', 'Кургантепа', 'Qorghontepa', '131,-115 33,15 13,0 19,11 22,7 21,-6 20,4 16,-9 2,5 -13,8 8,2 -1,7 -22,0 4,36 -15,15 9,8 -27,7 -27,17 -6,13 19,21 28,-20 11,-1 4,7 19,-14 16,21 1,0 5,2 9,0 9,-2 10,-4 10,-9 3,-4 11,-5 6,-5 11,-1 1,-3 5,-1 5,-2 18,-9 14,-11 8,-11 21,-3 10,-4 6,-1 15,-9 5,-1 6,-4 6,-8 2,-7 3,-15 -1,-6 -2,-6 -5,-5 -5,-1 -14,0 -9,6 -3,1 -4,-1 -11,-9 -7,0 -4,-2 -11,-17 -2,-2 -5,0 -3,2 -5,19 4,6 7,5 2,2 0,5 -4,3 -8,0 -5,6 -8,4 -2,4 -8,2 0,1 -7,1 -8,-2 -2,-2 -5,-14 -11,-10 -8,-11 -5,-3 -5,-2 -10,0 -28,6 -8,-2 -12,2 -12,5 -14,-3 -9,0 -6,2 -20,-7 -15,-7 -2,-1 -15,-5 -6,-4 -4,-3 -1,-9 0,-6 -21,1 -2,15'],
    ['Marhamat', 'Мархамат', 'Marhamat', '-68,181 3,-1 14,2 15,0 5,4 1,3 -4,13 0,3 2,3 4,2 11,-1 4,3 6,9 4,3 10,-4 4,1 8,6 16,15 3,5 6,4 5,1 7,0 7,4 4,-1 2,-3 1,-7 -4,-11 6,-16 9,-18 -4,-9 -4,-4 -2,-3 -2,-6 -1,-13 -3,-4 -3,0 -4,1 -6,0 -2,-6 2,-6 3,-2 10,0 3,-2 5,-5 1,-3 -1,-4 -2,-4 -3,-3 -13,-5 -2,-1 -4,-11 -4,-4 -14,-5 -2,-3 2,-6 3,-1 5,1 9,-1 4,-3 8,-3 5,3 -3,-10 -15,-9 -12,-3 -26,10 -18,1 -12,13 -12,-2 -5,6 -6,-2 -7,6 5,8 -16,22 -1,11 -17,12'],
    ['Paxtaobod', 'Пахтаабад', 'Pakhtaobod', '137,-135 21,-1 0,-6 -1,-4 -8,-9 -1,-4 -10,-13 -6,-11 -5,-5 -6,-3 -3,0 -3,1 -5,9 -2,0 -3,-3 0,-4 11,-18 1,-8 -2,-11 -1,-4 -9,-4 -10,-2 -10,1 -9,-4 -1,-1 -6,-1 -6,0 -2,-1 -10,-7 -14,-5 -3,0 -1,-2 -5,0 -4,1 -5,4 -10,12 -15,10 -9,3 -9,4 -9,3 2,17 25,11 13,8 5,11 15,-3 16,-12 11,-5 14,6 -1,15 -17,12 -15,14 -13,3 -16,13 23,-7 14,1 17,-10 26,0 25,-1 18,10'],
    ['Shahrixon', 'Шахрихан', 'Shahrikhon', '-143,82 39,-20 12,-2 13,-10 -6,-5 -23,-7 -7,-6 9,-5 26,3 1,-8 -3,-13 -15,-3 4,-21 1,-16 -16,-2 -24,17 -17,-15 0,-21 -11,-6 6,-11 -9,-4 -5,4 -2,6 -12,-8 -10,2 -3,0 -16,1 -26,18 5,10 12,-3 11,11 6,22 3,15 4,6 15,-6 4,3 -1,10 7,10 -16,4 1,7 6,2 6,24 -1,14'],
    ['Ulug‘nor', 'Улугнар', 'Ulughnor', '-258,-41 -5,-11 -12,0 -31,-32 9,-11 -9,-7 -7,0 -21,-19 3,-17 -6,2 -8,11 -20,-3 -8,4 -6,12 -16,16 -19,8 -18,14 -13,10 -2,12 16,24 -11,10 -24,9 -18,9 8,4 9,-2 11,10 9,17 11,19 7,12 4,12 13,-8 11,-12 12,-10 6,-6 -15,-16 0,-16 2,-10 11,-10 10,12 12,10 13,4 13,4 16,3 12,7 15,8 5,-12 1,-18 -6,-20 7,-6 6,6 3,-3 -3,-5 1,-6 15,-1']
  ];
  // Har bir tumanda bitta namuna qozonxona, tepada hammasi ko‘rinadigan bitta ekran.
  // k = 0 bo‘lsa 20 °C, k = 1 bo‘lsa 80 °C. say(nomlar, harorat, holat, yoniqmi) yozuvlarni yangilaydi.
  function heat(el, tag, say) {
    const HUB = 2, SEG = 18, NP = 6, AT = [0, .18, .36, .5, .68, 1], RAMP = ['#0a3a66', '#1187bd', '#7fdcf6', '#ffe2ab', '#ffa02c', '#ff4808'].map(c => new T.Color(c));
    const START = [.66, .74, .7, .54, .42, .22, .3, .8, .47, .62, .86, .7, .18, .56, .5, .78], D = [], O = [];
    let pick = 11, over = -1, t = 0, next = 3, turn = 0, soon = 0, ptr = null, press = null, shown = '', frame = 0, ray, line, dots, body, glow, puff, ring, mon, pole, pic, tex;
    let mixK = 0; const C = new T.Color(), base = new T.Color(), WARM = new T.Color(4.6, 1.75, .28), COLD = new T.Color('#0b1218'), X = new T.Object3D(), a = new T.Vector3(), b = new T.Vector3(), q = new T.Vector3();
    const shade = k => { let i = 1; while (i < 5 && k > AT[i]) i++; return C.copy(RAMP[i - 1]).lerp(RAMP[i], clamp((k - AT[i - 1]) / (AT[i] - AT[i - 1]), 0, 1)); };
    // tumanning eng ichki nuqtasi: qozonxona shu yerda turadi
    const inner = p => {
      const xs = p.map(c => c.x), ys = p.map(c => c.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; let best = [x0 + w / 2, y0 + h / 2], far = -1;
      for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
        const x = x0 + w * i / 16, y = y0 + h * j / 16; let inside = false, d = 1e9;
        for (let m = 0, n = p.length - 1; m < p.length; n = m++) {
          const P = p[m], Q = p[n]; if (P.y > y !== Q.y > y && x < (Q.x - P.x) * (y - P.y) / (Q.y - P.y) + P.x) inside = !inside;
          const u = clamp(((x - P.x) * (Q.x - P.x) + (y - P.y) * (Q.y - P.y)) / ((Q.x - P.x) ** 2 + (Q.y - P.y) ** 2 || 1), 0, 1); d = Math.min(d, Math.hypot(x - P.x - u * (Q.x - P.x), y - P.y - u * (Q.y - P.y)));
        }
        if (inside && d > far) { far = d; best = [x, y]; }
      }
      return best;
    };
    const many = (g, m, n, shadow = true) => { const o = new T.InstancedMesh(g, m, n); o.castShadow = shadow; o.receiveShadow = shadow; o.frustumCulled = false; return o; };

    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 36, 2.6, [-.62, 1, .55]); floor(v, { rx: 52, rz: 36, grid: 4, gridK: .7 }); v.ao = 1.4; v.mirror = 9; ray = new T.Raycaster();
      // tuman plitasi: ustki yuzi qora metall, qirrasi va yon tomoni haroratga mos nur sochadi
      const glowing = () => { const u = { hc: { value: new T.Color() }, hs: { value: 1 }, hp: { value: 0 } }, m = new T.MeshStandardMaterial({ color: '#20262c', metalness: .72, roughness: .42 }); m.userData.u = u; m.customProgramCacheKey = () => 'plita'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vU=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vU;uniform vec3 hc;uniform float hs,hp;').replace('#include <emissivemap_fragment>', 'float up=abs(vU.y),ed=smoothstep(.1,.35,up)*(1.-smoothstep(.8,.97,up)),sd=1.-smoothstep(.05,.3,up);vec2 gg=vO.xz/.62,ge=abs(fract(gg-.5)-.5)/(fwidth(gg)+1e-4);float gl=1.-min(min(ge.x,ge.y),1.);totalEmissiveRadiance+=hc*hs*(ed*2.6+sd*(.12+1.35*pow(clamp(1.-vO.y,0.,1.),2.2))+step(.97,up)*(.055+gl*.11+hp*.22));'); }; return m; };
      TUMAN.forEach(([, , , path], i) => {
        let x = 0, y = 0; const p = path.split(' ').map(c => { const [m, n] = c.split(','); x += +m; y += +n; return new T.Vector2(x / 20, -y / 20); });
        const g = new T.ExtrudeGeometry(new T.Shape(p), { depth: .86, bevelEnabled: true, bevelThickness: .07, bevelSize: .1, bevelOffset: -.17, bevelSegments: 1 }); g.translate(0, 0, .07); g.rotateX(-Q);
        const o = mesh(g, glowing()), [cx, cy] = inner(p); v.scene.add(o); O.push(o);
        D.push({ o, u: o.material.userData.u, x: cx + (i === HUB ? .7 : 0), z: -cy + (i === HUB ? .4 : 0), k: START[i], to: START[i], b: 0, y: 0 });
        if (i === HUB) pole = { x: cx - 1, z: -cy - .7 };
      });
      [...D].sort((m, n) => m.x - n.x).forEach((d, i) => { d.slot = i; });   // ekrandagi ustunlar g‘arbdan sharqqa
      // qozonxona: profnastil devor, tunuka tom, po‘lat mo‘ri, issiqlik baki va quvurlar
      const W1 = { c: '#8b959d', m: .75, r: .4, g: .3 }, R1 = { c: '#2a3036', m: .8, r: .36, g: .3 }, house = make(k => {
        k.box(2.3, .12, 1.8, { c: '#3a4147', r: .7, g: 1 }, .1, .06, 0, .03); k.box(1.74, 1.0, 1.36, W1, 0, .6, 0, .03); for (let i = 0; i < 9; i++) for (const z of [-.69, .69]) k.box(.05, .92, .03, W1, -.8 + i * .2, .62, z, .01);
        k.prof([[-.82, 1.06], [0, 1.6], [.82, 1.06], [.82, 1.14], [0, 1.7], [-.82, 1.14]], 1.94, R1, 0, 0, 0, null, .012); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(.035, .05, .98, R1, -.84 + i * .28, 1.41, s * .42, .01, [s * .588, 0, 0]); k.box(.9, .2, .26, R1, -.1, 1.76, 0, .03);
        for (const s of [-1, 1]) k.prof([[-.68, 1.0], [.68, 1.0], [0, 1.58]], .06, W1, s * .84, 0, 0, null, .01);
        k.turn([[.26, .1], [.26, .26], [.2, .32], [.17, 2.5], [.2, 2.52], [.2, 2.62], [.15, 2.62], [.15, 2.3]], F.can, .62, 0, -.42, 'y', 24, .015); for (const y of [.9, 1.5, 2.05]) k.turn([[.185, 0], [.21, .02], [.21, .06], [.185, .08]], R1, .62, y, -.42, 'y', 24, .01);
        k.turn([[0, .14], [.3, .14], [.36, .22], [.36, 1.12], [.3, 1.24], [0, 1.28]], F.can, 1.22, 0, .3, 'y', 26, .05); for (const y of [.42, .9]) k.turn([[.362, 0], [.375, .01], [.375, .05], [.362, .06]], R1, 1.22, y, .3, 'y', 26, 0); k.tube([[.88, .8, .3], [1.0, .8, .3], [1.22, 1.24, .3]], .05, F.org, 14, 8); k.tube([[.88, .35, .5], [1.05, .35, .5], [1.2, .35, .62], [1.2, .1, .8]], .05, F.ice, 14, 8);
        k.box(.7, .7, .05, R1, -.12, .48, .7, .02); k.box(.3, .3, .05, R1, -.7, .78, .7, .02);
      }); body = many(house.children[0].geometry, M.v, D.length);
      const wg = new T.BufferGeometry(), wq = make(k => { k.box(.58, .56, .03, { mat: 'gl' }, 0, 0, 0, 0); k.box(.22, .22, .03, { mat: 'gl' }, -.58, .3, 0, 0); }, false).children[0].geometry; wg.copy(wq); glow = many(wg, new T.MeshBasicMaterial(), D.length, false);
      dots = many(new T.SphereGeometry(.13, 12, 8), M.gl, D.length, false); v.scene.add(body, glow, dots);
      // bug‘: yumshoq zarrachalar
      const pg = new T.BufferGeometry(), n = D.length * NP; pg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); pg.setAttribute('s', new T.BufferAttribute(new Float32Array(n * 2), 2));
      puff = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, uniforms: { px: { value: 1 }, c: { value: new T.Color() }, tN: { value: noise2D() } }, vertexShader: 'attribute vec2 s;uniform float px;varying float a;varying vec2 o;void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=s.y;o=position.xy*.17;gl_PointSize=s.x*px/-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform sampler2D tN;varying float a;varying vec2 o;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.,n=texture2D(tN,gl_PointCoord*.22+o).b,k=smoothstep(1.,.1,r+(.5-n)*.9)*a*smoothstep(1.,.8,r);gl_FragColor=vec4(enc(c)*k,k);}' })); puff.frustumCulled = false; puff.renderOrder = 6; v.scene.add(puff);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(D.length * SEG * 6), 3)); line = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#6fdcff', transparent: true, opacity: .34, depthWrite: false })); line.frustumCulled = false; v.scene.add(line);
      ring = new T.Mesh(new T.PlaneGeometry(4, 4), beams('vec2 p=(q-.5)*2.;float r=length(p),px=fwidth(r),w1=fract(t*.6);o=c*(smoothstep(.56-px,.56,r)*(1.-smoothstep(.61,.61+px,r))*1.6+(1.-smoothstep(0.,.05,abs(r-w1*.95)))*(1.-w1)*1.4);', { t: { value: 0 }, c: { value: new T.Color('#e8f8ff') } }, 'uniform float t;uniform vec3 c;')); ring.rotation.x = -Q; ring.renderOrder = 2; v.scene.add(ring);
      // ekran: alyuminiy ramkali OLED panel
      mon = group(make(k => { k.slab(rrect(14.3, 7.6, .62, true), .5, F.ano, 0, 0, -.42, [Q, 0, 0], .1); k.slab(holed(rrect(14.4, 7.7, .66, true), [0, 0, 13.5, 6.8, .5]), .2, F.ti, 0, 0, -.04, [Q, 0, 0], .04);  k.box(5, 3, .5, F.ano, 0, 0, -.7, .1); })); mon.rotation.order = 'YXZ';
      const c = cv(720, 352); pic = c.getContext('2d'); tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const face = new T.Mesh(new T.PlaneGeometry(13.5, 6.6), new T.MeshBasicMaterial({ map: tex })), pane = new T.Mesh(new T.PlaneGeometry(13.6, 6.8), M.glass); face.material.color.setScalar(1.5); face.position.z = .11; pane.position.z = .135; pane.renderOrder = 4; mon.add(face, pane);
      pole.o = make(k => { k.cyl(.2, 1, F.ano, 0, 0, 0, 'y', 20, 0); }); pole.o.position.set(pole.x, 0, pole.z); v.scene.add(mon, pole.o);
    });
    v.theme = n => { base.set(n ? '#20262c' : '#c9d0d4'); mixK = n ? 0 : .42; for (const d of D) { d.o.material.metalness = n ? .72 : .35; d.u.hs.value = n ? 1 : .5; } puff.material.uniforms.c.value.set(n ? '#8fa6b4' : '#ffffff').multiplyScalar(n ? .5 : .95); line.material.color.set(n ? '#6fdcff' : '#0b6f90'); ring.material.uniforms.c.value.set(n ? '#e8f8ff' : '#0c1116'); };
    orbit(v, -.14, .74, .42, 1.15);
    v.fit = (w, h) => { v.slim = w < 560; shown = ''; puff.material.uniforms.px.value = h * v.dpr * .5 / Math.tan(v.cam.fov * Math.PI / 360); };

    // ekrandagi rasm: har bir ustun bitta qozonxona, chiziq me’yor (60 °C)
    function paintScreen() {
      const x = pic, base = 306, top = 256, yes = base - top * (2 / 3); x.fillStyle = '#04070a'; x.fillRect(0, 0, 720, 352); x.fillStyle = '#16323f'; for (let i = 0; i <= 4; i++) x.fillRect(24, base - top * i / 4, v.slim ? 672 : 592, 1.5);
      for (const d of D) {
        const h = Math.max(8, top * d.k), l = 30 + d.slot * (v.slim ? 42.4 : 36.4), col = '#' + shade(d.k).getHexString(); for (let y = 0; y < 26; y++) { const on = y * top / 25 < h; x.fillStyle = on ? col : '#0c161c'; x.fillRect(l, base - 8 - y * 9.85, 26, 7.4); }
        if (d === D[pick]) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(l + 13, 318); x.lineTo(l + 22, 334); x.lineTo(l + 4, 334); x.fill(); }
      }
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.setLineDash([12, 9]); x.beginPath(); x.moveTo(24, yes); x.lineTo(v.slim ? 696 : 616, yes); x.stroke(); x.setLineDash([]);
      if (!v.slim) { x.fillStyle = '#fff'; x.font = '600 30px "Geist Mono", monospace'; x.textBaseline = 'middle'; x.fillText('60°C', 626, yes + 1); } tex.needsUpdate = true;
    }

    const flip = d => { d.to = d.to >= .45 ? .17 + Math.random() * .1 : .62 + Math.random() * .2; };
    const at = e => { const r = el.getBoundingClientRect(); ptr = { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }; poke(v); };
    const find = () => { ray.setFromCamera(ptr, v.cam); const h = ray.intersectObjects(O)[0]; return h ? O.indexOf(h.object) : -1; };
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') at(e); });
    el.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; });
    el.addEventListener('pointerleave', () => { ptr = null; over = -1; });
    el.addEventListener('click', e => { if (!v.built || !press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 7) return; at(e); const i = find(); if (e.pointerType !== 'mouse') ptr = null; if (i < 0) return; pick = i; soon = 0; next = 6; flip(D[i]); });
    v.toggle = () => { if (!v.built) return; soon = 0; next = 6; flip(D[pick]); poke(v); };

    const route = u => { const m = 1 - u, cx = lerp(a.x, b.x, .74), cy = a.y + (b.y - a.y) * .34, cz = lerp(a.z, b.z, .74); return q.set(m * m * a.x + 2 * u * m * cx + u * u * b.x, m * m * a.y + 2 * u * m * cy + u * u * b.y, m * m * a.z + 2 * u * m * cz + u * u * b.z); };
    v.update = (dt, now) => {
      const still = calm.matches, S = v.slim ? 1.4 : 1.1, Z = v.slim ? 1.32 : 1; t += still ? 0 : dt; v.ease(dt); v.toYaw = clamp(v.toYaw, -.7, .7);
      if (ptr) { over = find(); if (over >= 0) { pick = over; next = Math.max(next, 2.6); soon = 0; } }
      // o‘zi ham navbat bilan ko‘rsatadi: har ikkinchisida kotyol o‘chadi yoki qayta yonadi
      if (!still) {
        next -= dt; if (soon > 0 && (soon -= dt) <= 0) { const d = D[pick]; if (d.to < .45 || D.filter(x => x.to < .45).length < 5) flip(d); }
        if (next <= 0 && over < 0) { pick = (pick + 7) % D.length; const change = ++turn % 2 === 0; soon = change ? .9 : 0; next = change ? 5 : 2.4; }
      }
      const s = still || v.held ? 0 : Math.sin(now * .25) * .12, yaw = v.yaw + s, P = D[pick], pos = line.geometry.attributes.position, A = puff.geometry.attributes.position, B = puff.geometry.attributes.s; let n = 0;
      mon.position.set(pole.x, 12.2 + 3.6 * Z, pole.z); mon.rotation.set(-v.pit * .55, yaw, 0); mon.scale.setScalar(Z); mon.updateMatrixWorld(); pole.o.scale.y = 12.6;
      D.forEach((d, i) => {
        d.k = still ? d.to : lerp(d.k, d.to, 1 - Math.exp(-dt * (d.to < d.k ? 1.25 : 1))); d.b = lerp(d.b, i === pick ? 1 : 0, still ? 1 : 1 - Math.exp(-dt * 6));
        const h = .8 + d.k * 3.2 + d.b * .8, fire = clamp((d.k - .34) / .16, 0, 1); d.y = h; d.o.scale.y = h; d.u.hc.value.copy(shade(d.k)); d.o.material.color.copy(base).lerp(d.u.hc.value, mixK); d.u.hp.value = d.b;
        X.rotation.set(0, 0, 0); X.position.set(d.x, h, d.z); X.scale.setScalar(S); X.updateMatrix(); body.setMatrixAt(i, X.matrix);
        X.position.set(d.x - .12 * S, h + .48 * S, d.z + .735 * S); X.updateMatrix(); glow.setMatrixAt(i, X.matrix); glow.setColorAt(i, C.copy(COLD).lerp(WARM, fire));
        for (let j = 0; j < NP; j++) { const u = (t * .26 + j / NP + i * .31) % 1, m = i * NP + j; A.setXYZ(m, d.x + S * (.62 + u * u * 1.9 + Math.sin(i + j * 2.1 + t) * .12 * u), h + S * (2.7 + u * 2.9), d.z - S * .42); B.setXY(m, S * (.9 + u * 2.6), fire * Math.min(1, u * 7) * (1 - u) ** 1.4 * .62); }
        a.set(d.x - .3 * S, h + 1.7 * S, d.z); mon.localToWorld(b.set(((d.slot + .5) / D.length - .5) * (v.slim ? 12.8 : 11), -3.7, 0));
        for (let j = 0; j < SEG; j++) for (const u of [j / SEG, (j + 1) / SEG]) { route(u); pos.setXYZ(n++, q.x, q.y, q.z); }
        route((t * .38 + i * .37) % 1); X.position.copy(q); X.scale.setScalar(v.slim ? 1.25 : 1); X.updateMatrix(); dots.setMatrixAt(i, X.matrix);
      });
      for (const o of [body, glow, dots]) o.instanceMatrix.needsUpdate = true; glow.instanceColor.needsUpdate = pos.needsUpdate = A.needsUpdate = B.needsUpdate = true;
      ring.position.set(P.x, P.y + .06, P.z); ring.scale.setScalar(S * 1.15); ring.material.uniforms.t.value = still ? .3 : t;
      if (still || frame++ % 3 === 0) paintScreen();
      // yozuv: tuman, harorat, holat
      const c = Math.round(20 + 60 * P.k + (still ? 0 : Math.sin(t * .8 + pick * 2) * .7)), k = c >= 50 ? 2 : c >= 40 ? 1 : 0, on = P.to >= .45, key = [pick, c, on].join(); if (key !== shown) { shown = key; say(TUMAN[pick], c, k, on); }
      aim(v, yaw, v.pit, reach(v, 25.6, v.slim ? 15 : 15.3), 0, v.slim ? 6.6 : 6, -.2);
      const [x, y] = toPx(v, q.set(P.x, P.y + S * 3, P.z)), low = toPx(v, q.set(P.x, P.y - .6, P.z + 1.2))[1], hw = tag.offsetWidth / 2 + 8, th = tag.offsetHeight, m = toPx(v, mon.localToWorld(q.set(-7, -3.7, 0))), w = toPx(v, mon.localToWorld(q.set(7, -3.7, 0)));
      const under = y - th < Math.max(m[1], w[1]) + 6 && x + hw > m[0] && x - hw < w[0]; tag.style.transform = `translate(${clamp(x, hw, Math.min(v.w, el.clientWidth) - hw).toFixed(1)}px,${(under ? low : Math.max(th + 6, y)).toFixed(1)}px) translate(-50%,${under ? 0 : -100}%)`;
      return true;
    };
    return v;
  }
  /* ================= Avtoqo‘ng‘iroq: ESP32 boshqaruvi, LED soat va bolg‘achali elektr qo‘ng‘iroq ================= */
  // 5 × 7 nuqtali raqamlar: har bir belgi bitta qator (16 lik sanoqda)
  const DOTS = ['0e11131519110e', '040c040404040e', '0e11010204081f', '1f02040201110e', '02060a121f0202', '1f101e0101110e', '0608101e11110e', '1f010204080808', '0e11110e11110e', '0e11110f01020c'];
  // clock.step(dt) → { hhmm, ring, part }: vaqt, qo‘ng‘iroq chalinyaptimi, darsning o‘tgan qismi (0..1)
  function bell(el, clock) {
    const G = V3(2.1, .9, 0), R = 5.3, PIVOT = V3(-7.2, -4.6, 1.6), px = new Uint8Array(32 * 8 * 4); let ctrl, rig, gong, arm, wave, led, tex, relay, spark, live, stands = [], t = 0, buzz = 0, last = '', seen = null;
    const v = view(el, v => {
      v.cam.fov = 20; lights(v, 25, 2.7, [-.55, .8, .95]); floor(v, { rx: 34, rz: 20, grid: 4, gridK: .7 }); v.ao = 1.1; v.mirror = 13;
      const EDGE = { c: '#b9c0c5', m: 1, r: .26, b: .3 }, IRON = { c: '#9aa2a8', m: 1, r: .32, b: .35 }, COIL = { c: '#d0662c', m: .95, r: .3, b: .9 }, CHROME = { c: '#dfe4e8', m: 1, r: .1 };
      // ikkala modulning umumiy asosi: qora plita, karbon yuza, po‘lat hoshiya
      const cham = (w, h, c) => [[c - w / 2, -h / 2], [w / 2 - c, -h / 2], [w / 2, c - h / 2], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [c - w / 2, h / 2], [-w / 2, h / 2 - c], [-w / 2, c - h / 2]];
      const slate = k => { k.slab(rrect(16.4, 16.8, 1.3, true), .7, F.ano, 0, 0, -.72, [Q, 0, 0], .07); k.slab(holed(rrect(16.1, 16.5, 1.2, true), [cham(15.86, 16.26, 1.13)]), .05, EDGE, 0, 0, -.03, [Q, 0, 0], .01); k.slab(rrect(15.5, 15.9, 1.0, true), .03, CARBON_, 0, 0, -.02, [Q, 0, 0], .006); for (const x of [-7.2, 7.2]) for (const y of [-7.4, 7.4]) screw(k, x, y, 0, .26, F.steel, [Q, 0, 0]); };
      const grommet = (k, x, y) => { k.turn([[.62, 0], [.62, .12], [.5, .24], [.3, .2], [.28, 0]], F.rub, x, y, 0, 'z', 26, .03); k.cyl(.3, .02, dk, x, y, .02, 'z', 20, 0); };

      /* ---- boshqaruv moduli ---- */
      ctrl = group(make(k => {
        slate(k); grommet(k, 7.2, -4.4);
        // LED soat: to‘rtta 8 × 8 matritsa
        k.slab(rrect(13.5, 3.9, .3, true), .2, { c: '#0c1013', r: .5, g: .4 }, 0, 5.3, .45, [Q, 0, 0], .02); for (const x of [-6.45, 6.45]) for (const y of [3.65, 6.95]) { k.cyl(.17, .46, F.org, x, y, 0, 'z', 14, .02); screw(k, x, y, .65, .13, F.steel, [Q, 0, 0]); }
        for (let i = 0; i < 4; i++) k.box(3.18, 3.18, .62, F.blk, -4.8 + i * 3.2, 5.3, .96, .03);
        // lenta kabel soatdan plataga tushadi
        loom(k, [-4.3, 3.55, .7], [0, -.9, .9], [-4.3, 1.55, 1.5], [0, .8, .9], [WO, WB, WI, WG, WW], [.2, 0, 0], [.254, 0, 0], .075, 0);
        // plata ustunlari
        for (const x of [-6.5, 6.5]) for (const y of [-6, 1.8]) k.cyl(.2, .5, F.org, x, y, 0, 'z', 16, .02);
        // qo‘ng‘iroqqa ketadigan ikki sim
        wire(k, [[5.95, .25, 1.0], [6.7, .25, 1.0], [7.35, -.6, .95], [7.4, -3.4, .8], [7.25, -4.4, .1]], WO, .11); wire(k, [[5.95, -.26, 1.0], [6.5, -.26, 1.0], [7.0, -1.0, 1.0], [7.05, -3.5, .8], [7.12, -4.4, .1]], WI, .11);
      }));
      const brain = board0(13.8, 8.6, .4, 112, p => {
        for (const [x, y] of [[.4, .5], [13.4, .5], [.4, 8.1], [13.4, 8.1]]) p.ring(x, y, .3, .16);
        p.pour([[7.9, .5], [13.2, .5], [13.2, 3.9], [11.6, 3.9], [10.6, 2.9], [7.9, 2.9]]); p.pour([[7.6, 5.2], [13.2, 5.2], [13.2, 8.1], [7.6, 8.1]]);
        p.bus([[3.98, 2.6], [5.0, 2.6], [5.6, 3.2], [5.6, 4.3]], 7, [.0, .16], .035); p.bus([[3.98, 5.4], [4.7, 5.4], [5.1, 5.8]], 6, [0, .16], .035); p.bus([[1.4, 1.1], [1.4, 1.7], [1.7, 2.0]], 5, [.254, 0], .035); p.tr([[6.6, 3.1], [7.3, 2.4], [8.1, 2.4]], .06); p.tr([[6.8, 3.3], [7.4, 2.7], [8.1, 2.7]], .06);
        const R0 = rng(12); for (let i = 0; i < 110; i++) p.via(4.4 + R0() * 8.8, .6 + R0() * 7.4); p.rect(5.2, 5.4, 2.3, 2.5, .02); p.rect(8.2, .8, 2.6, 2.1, .02); p.rect(7.8, 5.5, 4.1, 2.4, .02);
        p.silk('MQ', 6.0, 1.0, .7, { f: LOGO, w: 800 }); p.silk('BELL CONTROL', 6.0, 1.62, .24, { w: 700 }); p.silk('RELAY', 9.5, 3.12, .2); p.silk('RTC', 7.1, 4.95, .2); p.silk('AC/DC', 9.85, 8.14, .18); p.silk('ESP32', 2.6, 7.95, .24, { w: 700 }); ['OK', 'UP', 'DN'].forEach((s, i) => p.silk(s, 5.3 + i * 1.0, 8.32, .15));
      }, [[-6.5, 3.9, .16], [6.5, 3.9, .16], [-6.5, -3.9, .16], [6.5, -3.9, .16]], k => {
        const y = .165; for (const x of [-6.5, 6.5]) for (const z of [-3.9, 3.9]) screw(k, x, y, z, .22, F.steel);
        for (const s of [-1, 1]) socket(k, 18, -4.3 + s * 1.27, y, .26, { ax: 'z', full: 1 }); pins(k, 5, -4.3, y, -3.7, { up: .5 });
        // rele: korpusi, klemmasi, optojuftlik va himoya diodi
        k.box(2.0, 1.56, 1.6, { c: '#1160b4', r: .36, g: .3 }, 2.6, y + .8, -2.45, .07); k.ink(1.7, 1.3, (c, a, b) => { c.fillStyle = '#eef4f7'; text(c, 'RELAY', a / 2, .3, .32, { w: 700 }); text(c, '10A 250VAC', a / 2, .66, .19, { w: 500 }); text(c, '5V DC', a / 2, .98, .2, { w: 500 }); }, 2.6, y + 1.584, -2.45, null, 120);
        term(k, 3, 5.75, y, -2.1, Q); term(k, 2, 5.95, y, 2.2, Q); chip(k, .64, .46, .78, y, -1.9, { n: 2, h: .3, t: '817' }); k.cyl(.13, .42, F.blk, 1.05, y + .15, -2.75, 'z', 16, .02); k.cyl(.132, .07, F.white, 1.05, y + .15, -2.42, 'z', 16, 0);
        // soat mikrosxemasi va batareykasi
        chip(k, 1.03, .75, -.6, y, .72, { n: 8, t: ['DS3231', 'RTC'] }); k.turn([[1.14, 0], [1.14, .16], [1.05, .2]], F.blk, -.6, y, 2.35, 'y', 40, .02); k.turn([[1.0, .1], [1.0, .34], [.95, .39], [0, .39]], F.can, -.6, y, 2.35, 'y', 48, .03); k.ink(1.5, .9, (c, a, b) => { c.fillStyle = '#6d767d'; text(c, '+', a / 2, .2, .34); text(c, 'CR2032', a / 2, .55, .24, { w: 700 }); }, -.6, y + .394, 2.35, null, 120); k.box(.36, .05, 1.1, F.can, -.6, y + .42, 1.6, .02);
        // quvvat bloki
        k.box(3.4, 1.5, 2.0, F.abs, 3.0, y + .75, 2.35, .07); k.ink(3.0, 1.6, (c, a, b) => { c.fillStyle = '#c4cdd3'; text(c, 'AC / DC', a / 2, .42, .42, { w: 700 }); text(c, '5V  600mA', a / 2, .92, .26, { w: 500 }); }, 3.0, y + 1.504, 2.35, null, 100); can(k, 1.05, y, -.1, .42, 1.0); can(k, 2.1, y, -.1, .42, 1.0);
        for (const i of [0, 1, 2]) tact(k, -1.6 + i, y, 3.62, 0, i ? F.blk : F.org); lamp(k, 3.4, y, -.6, 'hot', 0, 1.5); lamp(k, 3.4, y, .2, 'gl', 0, 1.5); chip(k, .5, .4, 4.4, y, -.2, { n: 4 });
        for (const [x, z, a, b] of [[-1.9, -1.4, 'c', 0], [-1.9, -1.1, 'r', 0], [-1.5, -1.4, 'r', 0], [-1.5, -1.1, 'c', 0], [.1, -1.1, 'r', 1], [.35, -1.1, 'r', 1], [.6, -1.1, 'c', 1], [-1.7, .9, 'c', 1], [.4, .9, 'c', 1], [2.9, -.6, 'r', 1], [2.9, .2, 'r', 1], [4.4, .5, 'c', 0], [4.8, .5, 'c', 0], [-2.2, 2.9, 'r', 1], [-1.95, 2.9, 'r', 1]]) smd(k, x, y, z, a, b, 1.3);
      });
      const esp = esp32(150); esp.position.set(-4.3, 1.7, .33); brain.add(esp); brain.rotation.x = Q; brain.position.set(0, -2.1, .5); ctrl.add(brain);
      relay = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), rays('vec2 p=(q-.5)*2.;f=exp(-dot(p,p)*7.);', { c: '#ff7a1a', k: 0 })); relay.position.set(3.4, -1.5, .9); ctrl.add(relay);
      tex = new T.DataTexture(px, 32, 8); led = new T.Mesh(new T.PlaneGeometry(12.76, 3.18), new T.ShaderMaterial({
        uniforms: { m: { value: tex }, a: { value: new T.Color('#ff5a12') }, b: { value: new T.Color('#5fd8ff') }, k: { value: 1 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 q;uniform sampler2D m;uniform vec3 a,b;uniform float k;void main(){vec2 n=vec2(32.,8.),g=q*n,i=floor(g),p=fract(g)-.5;vec2 s=texture2D(m,(vec2(i.x,7.-i.y)+.5)/n).rg*k;float r=length(p),w=fwidth(g.x),L=1.-smoothstep(.39-w,.39+w,r),h=max(0.,1.-length(p-vec2(-.13,.15))*4.2),on=max(s.x,s.y);vec3 c=a*s.x+b*s.y;vec3 o=c*(L*(1.7+3.4*exp(-r*r*20.))+.07)+vec3(on*L*exp(-r*r*46.)*1.1)+L*(1.-on)*(vec3(.03,.034,.04)+h*h*.14);gl_FragColor=vec4(enc(o+vec3(.004)),1.);}'
      })); led.position.set(0, 5.3, 1.285); ctrl.add(led);

      /* ---- qo‘ng‘iroq moduli ---- */
      rig = group(make(k => {
        slate(k); grommet(k, -7.2, 4.4);
        // mexanizm asosi, temir o‘zak va ikki g‘altak
        k.slab(rrect(7.1, 8.3, .6, true), .36, { c: '#1b2025', m: .8, r: .5, g: 1 }, -4.35, -2.9, 0, [Q, 0, 0], .06); for (const [x, y] of [[-7.4, .85], [-1.4, .85], [-7.4, -6.65], [-1.4, -6.65]]) screw(k, x, y, .36, .2, F.steel, [Q, 0, 0]);
        k.box(4.5, .7, 1.7, IRON, -4.72, -.42, 1.6, .06); k.box(3.2, .7, .9, IRON, -4.72, -.42, .62, .04); for (const x of [-5.9, -3.55]) {
          k.cyl(.44, 3.6, IRON, x, -4.12, 1.6, 'y', 28, .03); for (const y of [-3.95, -.98]) k.turn([[1.12, 0], [1.12, .15], [.4, .15], [.4, 0]], F.blk, x, y, 1.6, 'y', 40, .03); k.cyl(.97, 2.84, COIL, x, -3.81, 1.6, 'y', 44, .05); k.cyl(.985, .5, { c: '#e8e2cf', r: .7, g: .6 }, x, -2.7, 1.6, 'y', 44, .01); screw(k, x, -.07, 1.6, .3, F.steel);
        }
        k.ink(1.3, .5, (c, a, b) => { c.fillStyle = '#30363b'; text(c, 'L1', a / 2, b * .54, .36, { w: 700 }); }, -5.9, -2.45, 2.592, [Q, 0, 0], 100); k.ink(1.3, .5, (c, a, b) => { c.fillStyle = '#30363b'; text(c, 'L2', a / 2, b * .54, .36, { w: 700 }); }, -3.55, -2.45, 2.592, [Q, 0, 0], 100);
        wire(k, [[-5.4, -.9, 2.5], [-5.1, -.55, 2.85], [-4.7, -.5, 2.95], [-4.3, -.55, 2.85], [-4.05, -.9, 2.5]], COIL, .06);
        // yakor tayanchi va kontakt vinti
        k.box(.95, 1.3, 1.7, F.dsteel, -7.35, -4.55, 1.2, .05); for (const y of [-4.95, -4.2]) screw(k, -7.35, y, 2.05, .15, F.steel, [Q, 0, 0]); k.box(1.5, .5, 1.5, F.dsteel, -2.2, -6.25, 1.1, .05); k.cyl(.15, 1.15, F.brass, -2.2, -5.95, 1.6, 'y', 18, .02); k.slab(gearShape(18, .062), .32, F.brass, -2.2, -5.98, 1.6, null, .02); nut(k, -2.2, -5.66, 1.6, .27, .16, F.steel); k.cyl(.17, .3, F.brass, -2.2, -6.75, 1.6, 'y', 18, .02);
        // klemmalar va simlar
        for (const [y, f] of [[3.1, WO], [1.95, WI]]) { k.cyl(.5, .3, F.blk, -7.1 + (3.1 - y) * .9, y, 0, 'z', 26, .03); k.cyl(.12, 1.25, F.brass, -7.1 + (3.1 - y) * .9, y, .2, 'z', 16, .02); k.in(-7.1 + (3.1 - y) * .9, y, .62, [Q, 0, 0], k => k.slab(gearShape(20, .042), .34, F.brass, 0, 0, 0, null, .02)); }
        wire(k, [[-7.2, 4.4, .1], [-7.3, 4.0, .7], [-7.22, 3.5, .66], [-7.1, 3.1, .46]], WO, .11); wire(k, [[-7.1, 4.4, .1], [-6.7, 4.1, .8], [-6.2, 3.1, .8], [-6.06, 1.95, .46]], WI, .11); wire(k, [[-7.1, 3.1, .5], [-7.75, 2.5, .8], [-7.7, 1.0, .9], [-7.2, -.2, 1.7], [-6.5, -.95, 2.4]], WO, .08); wire(k, [[-6.06, 1.95, .5], [-5.2, 1.9, .9], [-1.6, 1.4, .7], [-1.0, -1.2, .6], [-1.0, -5.4, .7], [-1.5, -6.2, 1.2]], WI, .08);
        // gumbaz tayanchi
        k.turn([[3.5, 0], [3.5, .5], [3.2, .8], [.9, .9], [.9, 1.3], [0, 1.3]], F.ano, G.x, G.y, 0, 'z', 64, .08);
      }));
      const dome = [[0, 2.74], [.9, 2.73], [1.9, 2.62], [2.9, 2.38], [3.75, 2.0], [4.42, 1.52], [4.9, .98], [5.18, .5], [5.3, .06], [5.26, -.02], [5.1, -.04]].reverse().map(p => new T.Vector2(...p));
      gong = group(make(k => { k.buf(new T.LatheGeometry(new T.SplineCurve(dome).getPoints(46), 128), CHROME, 0, 0, 0); k.turn([[.95, 2.7], [.95, 2.82], [.86, 2.88], [.5, 2.88]], F.org, 0, 0, 0, 'y', 40, .02); k.slab(poly(hexa(.52)), .3, F.steel, 0, 2.86, 0, null, .04); k.turn([[.4, 3.1], [.4, 3.26], [.3, 3.46], [.12, 3.56], [0, 3.57]], F.steel, 0, 0, 0, 'y', 30, .02); }));
      gong.rotation.x = Q; gong.position.set(G.x, G.y, 1.15); rig.add(gong);
      // yakor, prujina, sterjen va bolg‘acha: bitta o‘q atrofida tebranadi
      arm = group(make(k => { k.box(1.1, .07, .9, F.can, .45, .02, 0, .01); k.box(5.0, .34, 1.2, IRON, 3.35, 0, 0, .05); for (const x of [1.2, 1.7]) screw(k, x, -.16, 0, .13, F.steel, [Math.PI, 0, 0]); k.box(1.0, .05, .5, F.can, 4.9, -.24, 0, .01); k.cyl(.12, .1, F.brass, 5.0, -.34, 0, 'y', 16, .01); k.tube([[5.7, 0, 0], [6.4, -.04, 0], [7.4, -.46, 0], [8.3, -.72, 0], [9.0, -.76, 0]], .13, F.can, 24, 12); k.ball(.52, F.brass, 9.2, -.76, 0, 30); k.turn([[.24, 0], [.24, .26], [.16, .32]], F.steel, 8.5, -.76, 0, 'x', 18, .02); }));
      arm.position.copy(PIVOT); rig.add(arm);
      spark = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), rays('vec2 p=(q-.5)*2.;float r=length(p),a=atan(p.y,p.x);f=exp(-r*r*26.)*2.+exp(-r*5.)*pow(abs(cos(a*2.+t)),14.)*.9;f*=1.-smoothstep(.7,1.,r);', { c: '#a9e6ff', k: 0 })); spark.position.set(-2.2, -4.92, 2.35); rig.add(spark);
      // tovush: gumbazdan taraladigan halqalar
      wave = new T.Mesh(new T.PlaneGeometry(46, 46), rays('float r=length((q-.5)*46.),s=0.;for(int i=0;i<4;i++){float a=fract(t+float(i)*.25),R=5.6+a*9.5;s+=(1.-smoothstep(.0,.16+a*.5,abs(r-R)))*(1.-a)*(1.-a)*smoothstep(0.,.05,a);}vec2 e=gl_FragCoord.xy/px;e=smoothstep(0.,.11,e)*smoothstep(0.,.11,1.-e);f=s*step(5.35,r)*e.x*e.y;', { c: '#8fe6ff', k: 0, uni: { px: { value: v.px } }, pars: 'uniform vec2 px;' })); wave.position.set(G.x, G.y, 3.3); wave.renderOrder = 6; rig.add(wave);
      live = new T.PointLight('#ff7a1a', 0, 14, 1.6); live.position.set(3.4, -1.4, 2.6); ctrl.add(live); v.scene.add(ctrl, rig);
      // tayanch: keng ekranda yonma-yon, telefonda ustma-ust
      for (const tall of [false, true]) { const h = tall ? 36 : 18.6, w = tall ? 13 : 28, s = make(k => { k.slab(rrect(w + 3, 8.4, 1, true), .8, F.ano, 0, 0, -1.6, null, .08); k.slab(rrect(w + 2.2, 7.6, .8, true), .03, EDGE, 0, .79, -1.6, null, .01); for (const x of [-w / 2 + .6, w / 2 - .6]) { k.box(1.4, h, 1.4, F.alu, x, h / 2 + .6, -1.5, .08); for (const q of [-.35, .35]) k.box(.16, h, .04, dk, x + q, h / 2 + .6, -.79, 0); k.prof([[-4.6, .8], [-1.9, .8], [-1.9, 7.5], [-2.3, 7.5]], .5, F.ano, x, 0, 0, null, .04); } for (const x of [-w / 2 - .6, w / 2 + .6]) for (const z of [-4.9, 1.7]) screw(k, x, .82, z, .24, F.steel); }); s.visible = false; v.scene.add(s); stands.push(s); }
    });
    orbit(v, -.2, .1, -.02, .5);
    v.fit = (w, h) => { v.slim = w < 560 && h > w * 1.25; stands.forEach((s, i) => { s.visible = !!i === v.slim; }); v.slim ? (ctrl.position.set(0, 28.2, 0), rig.position.set(0, 10.6, 0)) : (ctrl.position.set(-8.35, 10.3, 0), rig.position.set(8.35, 10.3, 0)); aimSun(v, v.slim ? 27 : 22, 0, 0); v.sun.target.position.y = v.slim ? 18 : 8; v.sun.position.y += v.slim ? 18 : 8; };

    // matritsaga soat va darsning o‘tgan qismi yoziladi
    function show(s, part, blink) {
      px.fill(0); const dot = (x, y, c) => { px[(y * 32 + x) * 4 + c] = 255; }, X = [2, 8, 18, 24]; let i = 0;
      for (const ch of s) { if (ch === ':') { if (!blink) for (const y of [2, 4]) { dot(15, y, 0); dot(15, y, 0); } continue; } const g = DOTS[+ch]; for (let r = 0; r < 7; r++) { const b = parseInt(g.substr(r * 2, 2), 16); for (let c = 0; c < 5; c++) if (b >> 4 - c & 1) dot(X[i] + c, r, 0); } i++; }
      for (let x = 0; x < Math.round(part * 32); x++) dot(x, 7, 1); tex.needsUpdate = true;
    }
    // gumbazga bosilsa, qo‘ng‘iroq bir marta chalinadi
    let press = null; const near = e => { const b = el.getBoundingClientRect(), c = toPx(v, rig.localToWorld(V3(G.x, G.y, 2))), r = toPx(v, rig.localToWorld(V3(G.x + R, G.y, 2))); return Math.hypot(e.clientX - b.left - c[0], e.clientY - b.top - c[1]) < Math.abs(r[0] - c[0]) * 1.12; };
    el.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; }); el.addEventListener('pointermove', e => { if (v.built && e.pointerType === 'mouse') el.style.cursor = near(e) ? 'pointer' : ''; });
    el.addEventListener('click', e => { if (v.built && press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 7 && near(e)) { clock.hit(); poke(v); } });

    v.update = (dt, now) => {
      const still = calm.matches, s = clock.step(dt); seen = s; t += dt; v.ease(dt); v.toYaw = clamp(v.toYaw, -.75, .75);
      buzz = still ? +s.ring : lerp(buzz, s.ring ? 1 : 0, 1 - Math.exp(-dt * (s.ring ? 22 : 7)));
      // bolg‘acha sekundiga 11 marta uradi: kadrlar orasida ham ko‘rinadigan sur’at
      const hit = still ? +s.ring : s.ring ? Math.max(0, Math.sin(t * 69)) : 0, shake = still ? 0 : buzz * Math.sin(t * 190) * .018;
      arm.rotation.z = -.058 + .058 * hit; gong.position.x = G.x + shake; gong.position.y = G.y + shake * .7; gong.rotation.z = shake * .5;
      wave.material.uniforms.k.value = buzz * .9; wave.material.uniforms.t.value = still ? .35 : t * .85; spark.material.uniforms.k.value = s.ring && hit < .35 && !still ? 1.5 + Math.sin(t * 77) * .7 : 0; spark.material.uniforms.t.value = t * 31;
      relay.material.uniforms.k.value = buzz * .8; live.intensity = buzz * 26; led.material.uniforms.k.value = s.ring && !still ? .55 + .45 * Math.sign(Math.sin(t * 15)) : 1;
      const key = s.hhmm + Math.round(s.part * 32) + (!still && !s.ring && Math.floor(t * 2) % 2); if (key !== last) { last = key; show(s.hhmm, s.part, !still && !s.ring && Math.floor(t * 2) % 2); }
      const sway = still || v.held ? 0 : Math.sin(now * .32) * .13; aim(v, v.yaw + sway, v.pit, v.slim ? reach(v, 10.2, 20.2) : reach(v, 19.2, 11.6), 0, v.slim ? 18.0 : 8.5, .4); return true;
    };
    v.again = () => poke(v); return v;
  }

  return {
    boshla(three) { T = three; chunks(); materials(); calm.addEventListener('change', () => views.forEach(poke)); return this; },
    refresh() { views.forEach(v => v.refresh()); },
    retheme, hero, gears, mini, together, sumo, arena, noise, waste, sentinel, course, printer, board, bridge, goals, guest, heat, bell
  };
})();
