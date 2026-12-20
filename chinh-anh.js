/* Chỉnh Ảnh PickDee — chạy hoàn toàn trên máy người dùng (WebGL2 + MediaPipe), ảnh không gửi đi đâu.
   Chỉ chỉnh da, tóc, trang điểm, ánh sáng, màu. Không có công cụ nắn khuôn mặt hay cơ thể. */
const $ = (i) => document.getElementById(i);
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0";
const KHO = "https://storage.googleapis.com/mediapipe-models/";
const XEM = 1800, MASK = 1024, VE = 2048, DIEN_TICH = 16.5e6;

/* ---------- Danh mục chỉnh ---------- */
const n = (k, ten, lo = 0, hi = 100) => ({ k, ten, lo, hi });
const NHOM = [
  { ten: "Kiểu", kieu: true, nut: [] },
  { ten: "Da & mặt", nut: [n("da", "Mịn da"), n("deu", "Đều màu da"), n("mat", "Sáng mặt", -100), n("tham", "Giảm quầng thâm"), n("dau", "Giảm bóng dầu"), n("mattrong", "Sáng mắt"), n("rang", "Trắng răng")] },
  { ten: "Tóc", nut: [n("toc", "Dày tóc"), n("tocden", "Đậm màu tóc"), n("bong", "Bóng tóc")], co: ["cotoc"] },
  { ten: "Trang điểm", nut: [n("son", "Son môi"), n("ma", "Má hồng"), n("phan", "Phấn mắt"), n("ke", "Kẻ mắt"), n("may", "Đậm lông mày")] },
  { ten: "Cọ", co: ["cotay", "comin", "cosang", "cotoi", "conet", "corang", "cotoc", "comau"], nut: [] },
  { ten: "Ánh sáng", nut: [n("tu", "Tự cân sáng"), n("ev", "Độ sáng", -100), n("tp", "Tương phản", -100), n("vs", "Vùng sáng", -100), n("vt", "Vùng tối", -100), n("net", "Độ nét"), n("chitiet", "Chi tiết", -100)] },
  { ten: "Màu", nut: [n("am", "Lạnh – Ấm", -100), n("hong", "Xanh – Hồng", -100), n("tuoi", "Độ tươi", -100), n("bh", "Đậm màu", -100)] },
  { ten: "Không khí", nut: [n("xoa", "Xoá phông"), n("toa", "Đèn toả sáng"), n("mem", "Mềm mơ màng"), n("vien", "Viền tối"), n("tuyet", "Tuyết rơi")] },
  { ten: "Cắt", tile: true, nut: [n("xoay", "Xoay thẳng", -20, 20), n("phong", "Phóng vào"), n("cx", "Dịch ngang", -100), n("cy", "Dịch dọc", -100)] },
];
const KHUNG = ["xoay", "phong", "cx", "cy", "tile"]; // riêng từng ảnh, không chép sang ảnh khác
const TILE = [["Gốc", 0], ["1:1", 1], ["4:5", 1.25], ["3:4", 4 / 3], ["9:16", 16 / 9]];
const CO = {
  cotay: ["Tẩy vết", "Chấm vào mụn, nốt, vết bẩn. Cọ to hơn vết một chút là đẹp nhất."],
  comin: ["Mịn da", "Quét lên chỗ da cần mịn, vân da vẫn giữ."],
  cosang: ["Làm sáng", "Quét lên chỗ muốn sáng hơn."],
  cotoi: ["Làm tối", "Quét lên chỗ muốn tối hơn."],
  conet: ["Làm nét", "Quét lên mắt, tóc, chi tiết."],
  corang: ["Trắng răng", "Quét lên răng."],
  cotoc: ["Cọ dày tóc", "Quét theo chiều sợi tóc, lên chỗ tóc thưa hoặc lộ da đầu."],
  comau: ["Tô màu", "Son, phấn, nhuộm tóc theo màu chọn."],
};
const SON = ["#c7121f", "#800d21", "#c24729", "#db526e", "#b35754", "#c27561"];
const PHAN = ["#734733", "#d97a57", "#cc6b7a", "#cc9952", "#403b40"];
const KIEU = [
  ["Gốc", {}],
  ["Tự nhiên", { tu: 50, da: 30, tham: 25, toc: 25, net: 20 }],
  ["Ấm cổ tích", { tu: 50, ev: 4, am: 22, vt: 18, vs: -20, da: 45, mattrong: 15, toa: 40, mem: 15, vien: 35, tuoi: 8 }],
  ["Trong sáng", { tu: 60, ev: 12, am: 4, vt: 25, vs: -15, tp: -8, da: 40, deu: 20, mattrong: 15, toa: 20, mem: 15 }],
  ["Đêm tuyết", { tu: 40, am: 14, vt: 12, vs: -20, da: 40, mattrong: 15, toa: 50, mem: 15, vien: 50, tuyet: 50, tuoi: 10 }],
  ["Chân dung", { tu: 50, da: 35, deu: 25, tham: 35, mattrong: 20, toc: 35, xoa: 45, vien: 20, net: 25 }],
  ["Đen trắng", { tu: 40, bh: -100, tp: 20, da: 25, net: 25, vien: 20 }],
];

/* ---------- Trạng thái ---------- */
let ds = [], cur = null, nhom = 0, muc = null, coMau = "#c7121f", coR = 22, coK = 60, soGoc = false, ghimGoc = false, dangLuu = false;
let zoom = { s: 1, x: 0, y: 0 };
let kieuRieng = []; try { kieuRieng = JSON.parse(localStorage.getItem("pd_chinhanh_kieu") || "[]"); } catch (_) {}
const v = (k) => cur?.p[k] || 0;
let henTin; function tin(t, giu) { clearTimeout(henTin); $("tin").textContent = t; $("tin").classList.toggle("hien", !!t); if (t && !giu) henTin = setTimeout(() => $("tin").classList.remove("hien"), 2600); }

/* ---------- WebGL ---------- */
const cv = $("cv"), gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
const VS = `#version 300 es
in vec2 p; out vec2 u; uniform vec4 A; uniform vec2 B; uniform float lat;
void main(){ vec2 q=p*.5+.5; if(lat>.5) q.y=1.-q.y; vec2 d=q-.5; u=vec2(dot(A.xy,d),dot(A.zw,d))+B; gl_Position=vec4(p,0.,1.); }`;
const DAU = `#version 300 es
precision highp float; in vec2 u; out vec4 o;
float L(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec3 tl(vec3 c){ return mix(c/12.92, pow((max(c,0.)+.055)/1.055,vec3(2.4)), step(.04045,c)); }
vec3 ts(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); }
`;
const FS = {
  mo: DAU + `uniform sampler2D T; uniform vec2 d; void main(){ vec4 a=vec4(0.); float w=0.; for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/32.); a+=texture(T,u+d*float(i))*g; w+=g; } o=a/w; }`,
  // lọc giữ cạnh, tách 2 chiều
  giu: DAU + `uniform sampler2D T; uniform vec2 d; void main(){ vec3 c=texture(T,u).rgb, a=vec3(0.); float w=0.; for(int i=-10;i<=10;i++){ vec3 s=texture(T,u+d*float(i)).rgb; vec3 e=s-c; float g=exp(-float(i*i)/50.-dot(e,e)/.014); a+=s*g; w+=g; } o=vec4(a/w,1.); }`,
  nenxa: DAU + `uniform sampler2D T,M; void main(){ float m=1.-smoothstep(.15,.6,texture(M,u).b); o=vec4(texture(T,u).rgb*m,m); }`,
  sang: DAU + `uniform sampler2D T; void main(){ vec3 c=clamp(texture(T,u).rgb,0.,1.); o=vec4(c*smoothstep(.5,.95,max(c.r,max(c.g,c.b))),1.); }`,
  chinh: DAU + `uniform sampler2D S,SM,MB,WB,BL,M1,MR,M2,M3,M4,HC,B1,B2,B3;
uniform float da,deu,mat,tham,dau,mattrong,rang,toc,tocden,bong,son,ma,phan,ke,may,ev,tp,vs,vt,am,hong,tuoi,bh,chitiet; uniform vec3 cson,cphan;
vec3 to(vec3 g,vec3 c,float k,float t){ float y=L(g); vec3 x=c*y/max(L(c),.001); float q=max(x.r,max(x.g,x.b)); x/=max(1.,q); return mix(g,x*t,clamp(k,0.,1.)); }
vec3 trang(vec3 g,float k){ float y=L(g),a=max(g.r,max(g.g,g.b)),b=min(g.r,min(g.g,g.b)); float l=smoothstep(.06,.16,y)*(1.-smoothstep(.55,.8,(a-b)/max(a,.001))); return mix(g,mix(g,vec3(y),.7)*1.2,clamp(k*l,0.,1.)); }
void main(){
  vec3 s=texture(S,u).rgb, nho=texture(SM,u).rgb, mb=tl(texture(MB,u).rgb), wb=tl(texture(WB,u).rgb), bl=texture(BL,u).rgb;
  vec3 m1=texture(M1,u).rgb, mr=texture(MR,u).rgb, m2=texture(M2,u).rgb, m3=texture(M3,u).rgb, m4=texture(M4,u).rgb, b1=texture(B1,u).rgb, b2=texture(B2,u).rgb; vec4 b3=texture(B3,u);
  float mx=max(nho.r,max(nho.g,nho.b)), mn=min(nho.r,min(nho.g,nho.b)), c=(mx-mn)/max(mx,.001);
  float mauda=smoothstep(0.,.05,nho.r-nho.b)*smoothstep(-.03,.02,nho.r-nho.g)*smoothstep(.12,.26,mx)*(1.-smoothstep(.62,.8,c));
  mauda=max(mauda,.75*smoothstep(.1,.2,mx)); float net=max(max(m2.r,m2.g),max(m2.b,m3.b)), sk=m1.r*mauda*(1.-net)*(1.-m1.g*.7);
  vec3 e=abs(bl-nho); float canh=1.-smoothstep(.07,.17,max(e.r,max(e.g,e.b)));
  s=mix(s, bl+(s-nho)*.75, clamp(max(sk*da,b1.r),0.,1.)*canh);
  vec3 g=tl(s); float y=L(g), yw=L(wb);
  if(deu>0.) g=mix(g, wb/max(yw,.001)*y, sk*deu*.6);
  if(dau>0.){ float t=yw*1.12; if(y>t) g=mix(g, mix(g/max(y,.001),wb/max(yw,.001),.5)*(t+(y-t)*.3), sk*dau); }
  if(tham>0.){ float yn=max(L(tl(nho)),.002); g*=mix(1., clamp(yw*1.08/yn,1.,1.5), m3.r*tham*(1.-m2.g)); }
  g*=exp2(mr.r*mat*.8);
  g*=1.+m2.g*mattrong*.5;
  g=trang(g,m2.b*rang+b2.g);
  if(ma>0.) g*=mix(vec3(1.),vec3(1.12,.82,.88),m3.g*ma);
  if(son>0.) g=to(g,cson,m2.r*son*.68,.82);
  if(phan>0.) g=to(g,cphan,m4.g*phan*.7*(1.-m2.g),.75);
  g*=exp2(-2.4*m4.r*ke);
  if(may>0.){ float q=1.-smoothstep(.75,1.1,L(g)/max(L(mb),.001)); g*=1.-m3.b*may*(.18+.5*q); }
  // tóc: chỗ lộ da đầu sáng và ngả màu da được phủ màu tóc thật ở gần đó, sợi tóc giữ nguyên
  vec3 h=tl(texture(HC,u).rgb); float yh=max(L(h),.003), yy=L(g), ym=max(L(mb),.002), sl=clamp(L(tl(s))/ym,.45,1.9);
  float ho=smoothstep(.5,.97,m1.g), am2=smoothstep(.04,.22,(s.r-s.b)/max(s.r,.02)), ro=smoothstep(yh*1.4,yh*4.5,yy);
  g=mix(g, h*sl*1.1, clamp(ho*toc*ro*(.6+.4*am2)*smoothstep(.6,.88,mr.g),0.,1.));
  g*=mix(1., pow(max(sl,.7),.5)*.9, ho*toc*smoothstep(.5,.85,mr.g));
  g*=1.-ho*tocden*.5;
  g+=ho*bong*smoothstep(1.05,1.7,sl)*g*.8;
  float kt=b2.b; if(kt>0.){ float r2=smoothstep(yh*1.1,yh*2.8,L(g)); g=mix(g, h*sl*(1.25-.45*kt), clamp(kt*1.3,0.,1.)*r2); }
  if(b3.a>.004) g=to(g,tl(b3.rgb),b3.a,.95);
  g*=exp2(b1.g*1.1-b1.b*1.1);
  // ánh sáng, màu
  g*=exp2(ev); vec3 wbk=vec3(exp(.22*am+.06*hong),exp(.02*am-.12*hong),exp(-.45*am+.06*hong)); g*=wbk/L(wbk);
  if(chitiet!=0.){ vec3 d=sqrt(tl(texture(S,u).rgb))-sqrt(mb); vec3 q=max(sqrt(max(g,0.))+clamp(d,-.25,.25)*chitiet*.6*(1.-sk*.6),0.); g=q*q; }
  float lm=L(mb)*exp2(ev); g*=1.+vt*(vt>0.?1.3:.6)*(1.-smoothstep(0.,.32,lm)); g*=1.+vs*(vs>0.?.45:.5)*smoothstep(.22,.85,lm);
  vec3 q=ts(g); float ys=L(q);
  if(tp!=0.){ float x=clamp(ys,0.,1.); float z=x+tp*.55*(x-.5)*x*(1.-x)*4.; q*=z/max(x,.001); }
  ys=L(q); float st=max(q.r,max(q.g,q.b))-min(q.r,min(q.g,q.b)); q=mix(vec3(ys),q,(1.+bh)*(1.+tuoi*(1.-clamp(st*1.6,0.,1.))*(1.-.5*sk)));
  o=vec4(tl(q),1.); }`,
  cuoi: DAU + `uniform sampler2D G,SA,SB,N,M1,MR,T; uniform vec2 px,kt; uniform float net,xoa,toa,mem,vien,tuyet; uniform vec2 tam;
void main(){ vec3 g=texture(G,u).rgb; vec3 m=texture(M1,u).rgb, mr=texture(MR,u).rgb, b2=vec3(0.);
  if(net>0.){ vec3 b=(texture(G,u+vec2(px.x,0.)).rgb+texture(G,u-vec2(px.x,0.)).rgb+texture(G,u+vec2(0.,px.y)).rgb+texture(G,u-vec2(0.,px.y)).rgb)*.25; float d=sqrt(max(L(g),0.))-sqrt(max(L(b),0.)); float y=sqrt(max(L(g),0.)), z=max(y+clamp(d*net*2.2,-.12,.12),0.); g*=(z*z)/max(y*y,.0005); }
  if(xoa>0.){ vec4 n=texture(N,u); g=mix(g,n.rgb/max(n.a,.01),(1.-smoothstep(.3,.7,m.b))*smoothstep(.0,.05,n.a)); }
  g=clamp(g,0.,1.); vec3 a=texture(SA,u).rgb, b=texture(SB,u).rgb;
  if(toa>0.){ g=1.-(1.-g)*(1.-clamp(a*.4*toa,0.,1.)); g=1.-(1.-g)*(1.-clamp(b*.6*toa,0.,1.)); }
  if(mem>0.){ vec3 q=1.-(1.-g)*(1.-texture(SA,u).rgb*.6); vec3 w=mix(g,q,.8); g=mix(g, mix(w,vec3(L(w)),-.05)*.97+.012, mem*(1.-.6*mr.r)); }
  vec2 d=(u-tam)/.72; float r=clamp((length(d)-.45)/.55,0.,1.); g*=1.-vien*.75*r*r;
  if(tuyet>0.){ float t=texture(T,u).r*tuyet*1.5*(1.-.85*m.r); g=1.-(1.-g)*(1.-clamp(t,0.,.95)); }
  float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(ts(g)+z/255.,1.); }`,
};
const CT = {}; let DP = null, kho = {};
function dungGL() {
  if (!gl) return false;
  const he = !!(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float"));
  DP = he ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  for (const k in FS) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(k + gl.getProgramInfoLog(p)); CT[k] = { p, u: {} };
  }
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return true;
}
function thamSo(t, mip) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
function tex(ten, nguon, mip) { // canvas -> texture
  const t = kho[ten] ||= { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, nguon); if (mip) gl.generateMipmap(gl.TEXTURE_2D); thamSo(t, mip); t.w = nguon.width; t.h = nguon.height; return t;
}
function dich(ten, w, h) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); let t = kho[ten];
  if (t && t.w === w && t.h === h && t.f) return t; if (t) { gl.deleteTexture(t.t); if (t.f) gl.deleteFramebuffer(t.f); }
  t = kho[ten] = { t: gl.createTexture(), f: gl.createFramebuffer(), w, h }; gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, DP[0], w, h, 0, DP[1], DP[2], null); thamSo(t);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0); return t;
}
const DVI = { A: [1, 0, 0, 1], B: [0.5, 0.5], lat: 0 };
function chay(ten, ra, ts, so) {
  const c = CT[ten]; gl.useProgram(c.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ra ? ra.f : null); gl.viewport(0, 0, ra ? ra.w : cv.width, ra ? ra.h : cv.height);
  let i = 0; const at = (k) => (c.u[k] === undefined ? (c.u[k] = gl.getUniformLocation(c.p, k)) : c.u[k]);
  for (const k in ts) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, ts[k].t); gl.uniform1i(at(k), i++); }
  gl.activeTexture(gl.TEXTURE0); const q = { ...DVI, ...so };
  for (const k in q) { const x = q[k]; if (typeof x === "number") gl.uniform1f(at(k), x); else gl["uniform" + x.length + "fv"](at(k), x); }
  gl.drawArrays(gl.TRIANGLES, 0, 3); return ra;
}
function mip(t) { gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D); thamSo(t, true); return t; }
function mo(ten, t, sig, W, H, kieu = "mo") { // sig theo điểm ảnh của cỡ W x H
  const g = kieu === "mo" ? 4 : 5, k = Math.min(1, g / Math.max(sig, .5)), w = W * k, h = H * k, b = Math.min(1, sig / g);
  const a = chay(kieu, dich(ten + "_", w, h), { T: t }, { d: [b / w, 0] }); return chay(kieu, dich(ten, w, h), { T: a }, { d: [0, b / h] });
}

/* ---------- Đọc ảnh ---------- */
function docAnh(f) { return new Promise((ok, loi) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => ok([i, u]); i.onerror = () => { URL.revokeObjectURL(u); loi(Error("Máy không đọc được ảnh này")); }; i.src = u; }); }
async function napNguon(a, day) {
  const [i, u] = await docAnh(a.f); const W = i.naturalWidth, H = i.naturalHeight; let k = day ? Math.min(1, Math.sqrt(DIEN_TICH / (W * H)), gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(W, H)) : Math.min(1, XEM / Math.max(W, H));
  const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); i.src = ""; return c;
}

/* ---------- AI tìm mặt, tóc, da, người ---------- */
let aiP = null;
function ai() {
  return (aiP ||= (async () => {
    const V = await import(`${CDN}/vision_bundle.mjs`), fs = await V.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
    const [seg, mat] = await Promise.all([
      V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: KHO + "image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite", delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: false, outputConfidenceMasks: true }),
      V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: KHO + "face_landmarker/face_landmarker/float16/latest/face_landmarker.task", delegate: "CPU" }, runningMode: "IMAGE", numFaces: 2, minFaceDetectionConfidence: .4 }),
    ]); return { seg, mat };
  })().catch((e) => { aiP = null; throw e; }));
}
function hop(a, w, h, r) { // làm mờ hộp 2 lượt
  r = Math.max(1, Math.round(r)); let s = a;
  for (let l = 0; l < 2; l++) {
    const t = new Float32Array(w * h), o = new Float32Array(w * h), m = 2 * r + 1;
    for (let y = 0; y < h; y++) { let q = 0; for (let x = -r; x <= r; x++) q += s[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = q / m; q += s[y * w + Math.min(w - 1, x + r + 1)] - s[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let q = 0; for (let y = -r; y <= r; y++) q += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = q / m; q += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    s = o;
  } return s;
}
const VIEN = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const MOI = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185], TRONG = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
const MAT = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]];
const MI = [[33, 246, 161, 160, 159, 158, 157, 173, 133], [263, 466, 388, 387, 386, 385, 384, 398, 362]], MAY = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];

async function phanTich(a, src) { // toạ độ chuẩn 0..1
  const { seg, mat } = await ai(); const W = src.width, H = src.height, k = MASK / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
  const da = new Float32Array(w * h), toc = new Float32Array(w * h), ng = new Float32Array(w * h), mt = new Float32Array(w * h);
  const o = document.createElement("canvas"), ox = o.getContext("2d", { willReadFrequently: true });
  const cat = (x, y, s, t, kt) => { o.width = Math.round(kt); o.height = Math.round(kt * t / s); ox.fillStyle = "#777"; ox.fillRect(0, 0, o.width, o.height); ox.drawImage(src, x, y, s, t, 0, 0, o.width, o.height); return o; };
  const tach = (x, y, s, t, vien) => { // tách lớp 1 vùng rồi ghép vào mask chung
    const r = seg.segment(cat(x, y, s, t, 512)), m = r.confidenceMasks.map((q) => q.getAsFloat32Array()), sw = r.confidenceMasks[0].width, sh = r.confidenceMasks[0].height;
    const x0 = Math.max(0, Math.floor(x * k)), x1 = Math.min(w, Math.ceil((x + s) * k)), y0 = Math.max(0, Math.floor(y * k)), y1 = Math.min(h, Math.ceil((y + t) * k));
    for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
      const fx = ((X + .5) / k - x) / s, fy = ((Y + .5) / k - y) / t, px = Math.min(sw - 1.001, Math.max(0, fx * sw - .5)), py = Math.min(sh - 1.001, Math.max(0, fy * sh - .5)), ix = px | 0, iy = py | 0, ax = px - ix, ay = py - iy, i = iy * sw + ix;
      const L = (q) => (q[i] * (1 - ax) + q[i + 1] * ax) * (1 - ay) + (q[i + sw] * (1 - ax) + q[i + sw + 1] * ax) * ay, j = Y * w + X;
      const f = vien ? Math.min(1, Math.min(fx, 1 - fx, fy, 1 - fy) / .12) : 1, g = (z, q) => { z[j] += (q - z[j]) * Math.max(0, f); };
      const fa = L(m[3]); g(toc, L(m[1])); g(da, Math.min(1, L(m[2]) + fa)); g(mt, fa); g(ng, 1 - L(m[0]));
    } r.close?.();
  };
  tach(0, 0, W, H, false);
  // từng cụm da mặt -> cắt riêng, tách lại cho nét và tìm điểm mặt
  const th = new Uint8Array(w * h), cum = []; for (let i = 0; i < w * h; i++) {
    if (th[i] || mt[i] < .5) continue; const st = [i]; th[i] = 1; let c = 0, a0 = w, a1 = 0, b0 = h, b1 = 0;
    while (st.length) { const j = st.pop(), x = j % w, y = (j / w) | 0; c++; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; for (const q of [x ? j - 1 : j, x < w - 1 ? j + 1 : j, y ? j - w : j, y < h - 1 ? j + w : j]) if (!th[q] && mt[q] >= .5) { th[q] = 1; st.push(q); } }
    if (c > 60) cum.push({ c, x: (a0 + a1) / 2 / k, y: (b0 + b1) / 2 / k, r: Math.max(a1 - a0, b1 - b0) / k });
  }
  cum.sort((p, q) => q.c - p.c); const lon = cum[0]?.r || 0, mats = [];
  for (const q of cum.filter((q) => q.r > lon * .2).slice(0, 8)) {
    const s = Math.min(Math.max(q.r * 2.6, 64), Math.max(W, H)), x = q.x - s / 2, y = q.y - s * .55; tach(x, y, s, s, true);
    const r = mat.detect(cat(x, y, s, s, 640)); for (const l of r.faceLandmarks || []) {
      const p = l.map((z) => [(x + z.x * s) / W, (y + z.y * s) / H]), cx = p[1][0], cy = p[1][1], fw = Math.hypot((p[454][0] - p[234][0]) * W, (p[454][1] - p[234][1]) * H);
      if (!mats.some((m) => Math.hypot((m.p[1][0] - cx) * W, (m.p[1][1] - cy) * H) < fw * .4)) mats.push({ p, fw: fw / Math.max(W, H) });
    } await new Promise((r) => setTimeout(r));
  }
  const fw = mats.length ? Math.max(...mats.map((m) => m.fw)) : lon ? lon / Math.max(W, H) * .8 : .15;
  // lấp chỗ tóc thưa bị hở giữa mảng tóc (trừ khuôn mặt)
  const fm = document.createElement("canvas"); fm.width = w; fm.height = h; const fx = fm.getContext("2d", { willReadFrequently: true }); fx.fillStyle = "#fff"; for (const m of mats) { fx.beginPath(); VIEN.forEach((i, j) => fx[j ? "lineTo" : "moveTo"](m.p[i][0] * w, m.p[i][1] * h)); fx.fill(); }
  const fd = fx.getImageData(0, 0, w, h).data, mo1 = hop(toc, w, h, fw * MASK * .07), sd = cat(0, 0, W, H, w), dd = ox.getImageData(0, 0, w, h).data;
  const R = new ImageData(w, h); for (let i = 0; i < w * h; i++) { let t = toc[i]; if (fd[i * 4] < 128) t = Math.max(t, Math.min(1, Math.max(0, (mo1[i] - .5) / .2)) * .9); toc[i] = t; R.data[i * 4] = da[i] * (1 - Math.min(1, Math.max(0, t - .5) * 2) * .6) * 255; R.data[i * 4 + 1] = t * 255; R.data[i * 4 + 2] = ng[i] * 255; R.data[i * 4 + 3] = 255; }
  // bản đồ màu tóc thật: ưu tiên sợi đậm, mỗi người một màu
  const A = [0, 1, 2, 3].map(() => new Float32Array(w * h)); for (let i = 0; i < w * h; i++) { const r = dd[i * 4], g = dd[i * 4 + 1], b = dd[i * 4 + 2], y = (.21 * r + .72 * g + .07 * b) / 255, q = toc[i] > .6 ? toc[i] / ((.06 + y) ** 3) : 0; A[0][i] = r * q; A[1][i] = g * q; A[2][i] = b * q; A[3][i] = q; }
  const B = A.map((q) => hop(q, w, h, fw * MASK * .16)), C = A.map((q) => q.reduce((s, z) => s + z, 0)), HC = new ImageData(w, h), tb = C[3] > 1 ? [0, 1, 2].map((j) => C[j] / C[3]) : [32, 26, 23];
  for (let i = 0; i < w * h; i++) { const q = B[3][i], f = Math.min(1, q / 8); for (let j = 0; j < 3; j++) HC.data[i * 4 + j] = (q > .01 ? B[j][i] / q : tb[j]) * f + tb[j] * (1 - f); HC.data[i * 4 + 3] = 255; }
  // độ sáng da mặt -> tự cân sáng
  const ys = []; for (let i = 0; i < w * h; i += 3) if (mt[i] > .8) { const q = (j) => Math.pow(dd[i * 4 + j] / 255, 2.2); ys.push(.2126 * q(0) + .7152 * q(1) + .0722 * q(2)); } ys.sort((p, q) => p - q);
  const ev = ys.length > 40 ? Math.min(1, Math.max(-.6, Math.log2(.36 / Math.max(.01, ys[ys.length >> 1])) * .7)) : 0;
  a.an = { m1: R, hc: HC, mats, fw, ev, coToc: C[3] > 1 };
}
const DEN = new ImageData(new Uint8ClampedArray([0, 0, 0, 255]), 1, 1);
function tamVe(W, H, f) { const k = Math.min(1, VE / Math.max(W, H)), c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "lighten"; f(x, c.width, c.height); return c; }
function veMat(a, W, H) { // mask môi, mắt, răng, quầng thâm, má, mày, kẻ mắt, phấn mắt
  const ms = a.an?.mats || [], D = (w, h, m) => m.fw * Math.max(w, h);
  const dg = (x, w, h, p, l, mau) => { x.fillStyle = mau; x.beginPath(); l.forEach((i, j) => x[j ? "lineTo" : "moveTo"](p[i][0] * w, p[i][1] * h)); x.closePath(); x.fill(); };
  const bau = (x, cx, cy, rx, ry, g, mau) => { x.save(); x.translate(cx, cy); x.rotate(g); x.scale(1, ry / rx); const q = x.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, mau); q.addColorStop(.45, mau); q.addColorStop(1, "#000"); x.fillStyle = q; x.fillRect(-rx, -rx, 2 * rx, 2 * rx); x.restore(); };
  const xoa = (x, w, h, p, l) => { x.globalCompositeOperation = "source-over"; dg(x, w, h, p, l, "#000"); x.globalCompositeOperation = "lighten"; };
  const goc = (p, e, w, h) => { const A = p[MI[e][0]], B = p[MI[e][8]]; const [l, r] = A[0] < B[0] ? [A, B] : [B, A]; return [Math.atan2((r[1] - l[1]) * h, (r[0] - l[0]) * w), Math.hypot((r[1] - l[1]) * h, (r[0] - l[0]) * w), (l[0] + r[0]) / 2 * w, (l[1] + r[1]) / 2 * h]; };
  return [
    tamVe(W, H, (x, w, h) => { for (const m of ms) { dg(x, w, h, m.p, MOI, "#f00"); xoa(x, w, h, m.p, TRONG); for (const e of MAT) dg(x, w, h, m.p, e, "#0f0"); dg(x, w, h, m.p, TRONG, "#00f"); } }),
    tamVe(W, H, (x, w, h) => { for (const m of ms) { const p = m.p, d = D(w, h, m); [0, 1].forEach((e) => { const [g, l] = goc(p, e, w, h), q = p[e ? 450 : 230]; bau(x, q[0] * w, q[1] * h, l * .62, l * .27, g, "#f00"); const c = p[e ? 280 : 50]; bau(x, c[0] * w, c[1] * h, d * .17, d * .13, g, "#0c0"); }); for (const e of MAT) xoa(x, w, h, p, e); for (const b of MAY) dg(x, w, h, p, b, "#00f"); } }),
    tamVe(W, H, (x, w, h) => { for (const m of ms) { const p = m.p, d = D(w, h, m); [0, 1].forEach((e) => { const [g, l, cx, cy] = goc(p, e, w, h), b = p[e ? 334 : 105]; bau(x, cx + (b[0] * w - cx) * .35, cy + (b[1] * h - cy) * .35, l * .68, Math.max(2, Math.hypot(b[0] * w - cx, b[1] * h - cy) * .42), g, "#0f0"); x.strokeStyle = "#f00"; x.lineWidth = Math.max(1, d * .013); x.lineCap = x.lineJoin = "round"; x.beginPath(); MI[e].forEach((i, j) => x[j ? "lineTo" : "moveTo"](p[i][0] * w, p[i][1] * h)); x.stroke(); }); } }),
  ];
}

/* ---------- Cọ ---------- */
const hat = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function veCo(a, W, H) {
  const net = a.net.filter((q) => q.l !== "cotay"), D = (w, h) => Math.max(w, h), KENH = { comin: [0, "r"], cosang: [0, "g"], cotoi: [0, "b"], conet: [1, "r"], corang: [1, "g"], cotoc: [1, "b"] };
  const mau = (c, k) => { const z = Math.round(k * 255); return `rgb(${c === "r" ? z : 0},${c === "g" ? z : 0},${c === "b" ? z : 0})`; };
  const di = (q, w, h, f) => { const r = Math.max(1, q.r * D(w, h)), b = Math.max(1, r * .25); q.p.forEach((p, i) => { const x = p[0] * w, y = p[1] * h; if (!i) { const z = q.p[1]; return f(x, y, r, z ? Math.atan2((z[1] - p[1]) * h, (z[0] - p[0]) * w) : Math.PI / 2); } const o = q.p[i - 1], X = o[0] * w, Y = o[1] * h, l = Math.hypot(x - X, y - Y), g = Math.atan2(y - Y, x - X); for (let t = b; t <= l + b * .5; t += b) f(X + (x - X) * Math.min(1, t / l), Y + (y - Y) * Math.min(1, t / l), r, g); }); };
  const dau = (x, cx, cy, r, c0, c1) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c0); g.addColorStop(.4, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
  const lop = (i) => tamVe(W, H, (x, w, h) => { for (const q of net) { const K = KENH[q.l]; if (!K || K[0] !== i) continue;
    if (q.l !== "cotoc") { di(q, w, h, (cx, cy, r) => dau(x, cx, cy, r, mau(K[1], q.k), "#000")); continue; }
    const rd = hat(q.s || 7); di(q, w, h, (cx, cy, r, g) => { dau(x, cx, cy, r, mau("b", q.k * .5), "#000"); // nền mờ + từng sợi tóc theo chiều quét
      x.lineCap = "round"; for (let j = 0; j < 7; j++) { const t = rd() * 6.283, z = Math.sqrt(rd()) * r * .8, sx = cx + Math.cos(t) * z, sy = cy + Math.sin(t) * z, l = r * (.6 + rd() * .8), gg = g + (rd() - .5) * .35, cong = (rd() - .5) * l * .25, m = q.k * (.55 + .45 * rd()) * (1 - .5 * z / r); x.strokeStyle = mau("b", m); x.lineWidth = Math.max(.8, D(w, h) * .0007 * (.7 + rd())); x.beginPath(); x.moveTo(sx - Math.cos(gg) * l / 2, sy - Math.sin(gg) * l / 2); x.quadraticCurveTo(sx - Math.sin(gg) * cong, sy + Math.cos(gg) * cong, sx + Math.cos(gg) * l / 2, sy + Math.sin(gg) * l / 2); x.stroke(); } }); } });
  const k = Math.min(1, VE / D(W, H)), c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext("2d");
  for (const q of net) if (q.l === "comau") { const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const y = t.getContext("2d"); di(q, c.width, c.height, (cx, cy, r) => dau(y, cx, cy, r, q.m, q.m + "00")); x.globalAlpha = q.k * .85; x.drawImage(t, 0, 0); x.globalAlpha = 1; }
  return [lop(0), lop(1), c];
}
// Tẩy vết: chép da sạch cạnh đó, hoà màu theo viền
const vong = (N, f) => { for (let i = 0; i < N; i++) f(Math.cos(i / N * 6.2832), Math.sin(i / N * 6.2832), i); };
function timMau(c, X, Y, r) {
  const x = c.getContext("2d"), R = Math.ceil(r * 6), x0 = Math.max(0, Math.round(X - R)), y0 = Math.max(0, Math.round(Y - R)), w = Math.min(c.width, Math.round(X + R)) - x0, h = Math.min(c.height, Math.round(Y + R)) - y0, d = x.getImageData(x0, y0, w, h).data;
  const px = (a, b) => { const i = (Math.round(b - y0) * w + Math.round(a - x0)) * 4; return [d[i], d[i + 1], d[i + 2]]; }; let tot = [1e9, r * 2.5, 0];
  for (const kc of [2.3, 3, 3.8, 4.6]) vong(24, (cs, sn) => {
    const dx = cs * kc * r, dy = sn * kc * r; if (X + dx - r * 1.4 < x0 || Y + dy - r * 1.4 < y0 || X + dx + r * 1.4 >= x0 + w || Y + dy + r * 1.4 >= y0 + h) return;
    let s = 0, t = [0, 0, 0], t2 = 0, m = 0; vong(20, (a, b) => { const p = px(X + a * r * 1.25, Y + b * r * 1.25), q = px(X + dx + a * r * 1.25, Y + dy + b * r * 1.25); for (let j = 0; j < 3; j++) s += (p[j] - q[j]) ** 2 / 20; });
    for (const z of [0, .35, .7, 1]) vong(12, (a, b) => { const q = px(X + dx + a * z * r, Y + dy + b * z * r); m++; for (let j = 0; j < 3; j++) { t[j] += q[j]; t2 += q[j] ** 2; } });
    s += Math.max(0, t2 / m - t.reduce((e, z) => e + (z / m) ** 2, 0)) * 1.6 + kc * 4; if (s < tot[0]) tot = [s, dx, dy];
  }); return [tot[1], tot[2]];
}
function tay1(c, X, Y, r, dx, dy) {
  const x = c.getContext("2d"), R = Math.ceil(r * 1.3) + 1, S = 2 * R + 1, x0 = Math.round(X) - R, y0 = Math.round(Y) - R, sx = Math.round(dx), sy = Math.round(dy), A = x.getImageData(x0, y0, S, S), B = x.getImageData(x0 + sx, y0 + sy, S, S).data, a = A.data, v0 = [];
  const trung = (d, i, j, k) => { let s = 0, m = 0; const b = Math.max(1, Math.round(r * .12)); for (let q = -b; q <= b; q++) for (let p = -b; p <= b; p++) { const X = i + p, Y = j + q; if (X >= 0 && Y >= 0 && X < S && Y < S) { s += d[(Y * S + X) * 4 + k]; m++; } } return s / m; };
  vong(28, (p, q) => { const i = Math.round(R + p * r * 1.12), j = Math.round(R + q * r * 1.12); v0.push([i, j, ...[0, 1, 2].map((k) => trung(a, i, j, k) - trung(B, i, j, k))]); });
  const g = new Uint8ClampedArray(a); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const l = Math.hypot(i - R, j - R) / r; if (l > 1.1) continue; const o = (j * S + i) * 4; if (!B[o + 3]) continue; const m = l < .8 ? 1 : Math.max(0, (1.1 - l) / .3); let w = 0, e = [0, 0, 0]; for (const q of v0) { const z = 1 / ((i - q[0]) ** 2 + (j - q[1]) ** 2 + 1) ** 1.2; w += z; e[0] += q[2] * z; e[1] += q[3] * z; e[2] += q[4] * z; } for (let k = 0; k < 3; k++) g[o + k] = a[o + k] * (1 - m) + (B[o + k] + e[k] / w) * m; }
  A.data.set(g); x.putImageData(A, x0, y0);
}
function tayHet(c, a) { const D = Math.max(c.width, c.height); for (const q of a.net) if (q.l === "cotay") for (const [x, y, dx, dy] of q.d) tay1(c, x * c.width, y * c.height, Math.max(2, q.r * D), dx * D, dy * D); return c; }

/* ---------- Vẽ ---------- */
const so3 = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
function khungCat(p, W, H) { // cỡ ra + phép biến toạ độ ảnh ra -> ảnh gốc
  const a = (p.xoay || 0) * Math.PI / 180, t = p.tile || 0; let w = W, h = H; if (t) { const r = H > W ? 1 / t : t; if (w / h > r) w = h * r; else h = w / r; }
  const c = Math.cos(a), s = Math.sin(a), as = Math.abs(s); const z = (1 + (p.phong || 0) / 50) * Math.max((w * c + h * as) / W, (w * as + h * c) / H, 1); w /= z; h /= z;
  const dx = (W - (w * c + h * as)) / 2 * (p.cx || 0) / 100, dy = (H - (w * as + h * c)) / 2 * (p.cy || 0) / 100;
  return { w: Math.max(2, Math.round(w)), h: Math.max(2, Math.round(h)), A: [w * c / W, h * s / W, -w * s / H, h * c / H], B: [.5 + dx / W, .5 + dy / H] };
}
let tuyetCv = null; function tuyet() {
  if (tuyetCv) return tuyetCv; const c = tuyetCv = document.createElement("canvas"); c.width = c.height = 1400; const x = c.getContext("2d"), r = hat(20261224); x.fillStyle = "#000"; x.fillRect(0, 0, 1400, 1400); x.globalCompositeOperation = "lighter";
  for (const [m, a, b, k] of [[420, 1.2, 2.6, .75], [130, 3, 6, .6], [26, 10, 24, .3]]) for (let i = 0; i < m; i++) { const R = a + r() * (b - a), X = r() * 1400, Y = r() * 1400, g = x.createRadialGradient(X, Y, 0, X, Y, R * 1.5); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(.5, `rgba(255,255,255,${k * .6})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(X - R * 2, Y - R * 2, R * 4, R * 4); } return c;
}
let dung = {}; // canvas nguồn đang nằm trên GPU
function napGPU(a, src) {
  const W = src.width, H = src.height, D = Math.max(W, H), fw = (a.an?.fw || .15) * D; const S = tex("S", src, true);
  mo("SM", S, Math.max(.8, fw * .006), W, H); mo("MB", S, Math.max(2, D * .006), W, H); mo("WB", S, fw * .07, W, H); mo("BL", kho.SM, Math.max(2, fw * .028), W, H, "giu");
  const M1 = tex("M1t", a.an?.m1 || DEN); mo("M1", M1, Math.max(1, fw * .006), W, H); mo("MR", M1, fw * .12, W, H); tex("HC", a.an?.hc || DEN);
  veMat(a, W, H).forEach((c, i) => mo("M" + (i + 2), tex("m" + i, c), Math.max(1, fw * [.008, .012, .006][i]), W, H)); tex("T", tuyet()); dung = { a, W, H, src }; napCo(a, W, H);
}
function napCo(a, W, H) { veCo(a, W, H).forEach((c, i) => tex("B" + (i + 1), c)); }
function ve(a, goc, catKhung = true) {
  const { W, H } = dung, D = Math.max(W, H), p = goc ? Object.fromEntries(KHUNG.map((k) => [k, a.p[k]])) : a.p, q = (k) => (p[k] || 0) / 100, K = kho;
  const trong = goc ? { B1: tex("b0", DEN), B2: K.b0, B3: tex("b00", new ImageData(1, 1)) } : { B1: K.B1, B2: K.B2, B3: K.B3 };
  const so = { ev: q("tu") * (a.an?.ev || 0) + q("ev") * 2, cson: so3(a.son), cphan: so3(a.phan) }; for (const k of ["da", "deu", "mat", "tham", "dau", "mattrong", "rang", "toc", "tocden", "bong", "son", "ma", "phan", "ke", "may", "tp", "vs", "vt", "am", "hong", "tuoi", "bh", "chitiet"]) so[k] = q(k);
  if (!a.an?.coToc) so.toc = so.tocden = so.bong = 0;
  let G = chay("chinh", dich("G", W, H), { S: K.S, SM: K.SM, MB: K.MB, WB: K.WB, BL: K.BL, M1: K.M1, MR: K.MR, M2: K.M2, M3: K.M3, M4: K.M4, HC: K.HC, ...trong }, so);
  if (!goc && a.net.some((z) => z.l === "conet")) { const b = mo("GN", mip(G), Math.max(.8, D * .0012), W, H); G = chay("nhonet", dich("G2", W, H), { G, BB: b, B2: K.B2 }, {}); }
  const can = q("toa") > 0 || q("mem") > 0 || q("xoa") > 0; if (can) mip(G);
  let SA = G, SB = G, N = G; if (q("toa") > 0 || q("mem") > 0) { const s = chay("sang", dich("LS", W / 3, H / 3), { T: G }, {}); SA = mo("SA", s, D * .007, W, H); SB = mo("SB", s, D * .026, W, H); }
  if (q("xoa") > 0) { const s = chay("nenxa", dich("NX", W / 2, H / 2), { T: G, M: K.M1 }, {}); N = mo("N", s, Math.max(1.5, D * .012 * q("xoa")), W, H); }
  const k = catKhung ? khungCat(p, W, H) : { w: W, h: H, A: DVI.A, B: DVI.B }; if (cv.width !== k.w || cv.height !== k.h) { cv.width = k.w; cv.height = k.h; }
  const ms = a.an?.mats || [], tb = (i) => ms.length ? .25 + ms.reduce((s, m) => s + m.p[1][i], 0) / ms.length * .5 : .5;
  chay("cuoi", null, { G, SA, SB, N, M1: K.M1, MR: K.MR, T: K.T }, { px: [Math.max(1, D / 2200) / W, Math.max(1, D / 2200) / H], net: q("net"), xoa: q("xoa"), toa: q("toa"), mem: q("mem"), vien: q("vien"), tuyet: q("tuyet"), tam: [tb(0), tb(1)], A: k.A, B: k.B, lat: 1 }); return k;
}
FS.nhonet = DAU + `uniform sampler2D G,BB,B2; void main(){ vec3 g=texture(G,u).rgb,b=texture(BB,u).rgb; float k=texture(B2,u).r; float y=max(L(g),.0005),z=max(L(b),.0005); o=vec4(g*clamp(pow(y/z,k*1.1),.6,1.7),1.); }`;
let cho = false; function veLai() { ghiSau(); if (cho || !cur || dangLuu) return; cho = true; requestAnimationFrame(() => { cho = false; if (!cur?.src || dangLuu || dung.a !== cur) return; const g = soGoc || ghimGoc, s = (g && cur.src0) || cur.src; if (dung.src !== s) napGPU(cur, s); cur.k = ve(cur, g); $("nhanTruoc").hidden = !g; $("giup").hidden = g || !dangCo(); xepKhung(); }); }
const banSao = (c) => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; o.getContext("2d").drawImage(c, 0, 0); return o; };
function doiGoc(b) { if (ghimGoc === b) return; ghimGoc = b; $("truoc").className = b ? "on" : ""; $("sau").className = b ? "" : "on"; $("truoc").setAttribute("aria-pressed", b); $("sau").setAttribute("aria-pressed", !b); veLai(); }

/* ---------- Khung nhìn ---------- */
let KC = { w: 1, h: 1, x: 0, y: 0 };
function xepKhung() { const r = $("khung").getBoundingClientRect(), s = Math.min(r.width / cv.width, r.height / cv.height) * .98; KC = { w: cv.width * s, h: cv.height * s, W: r.width, H: r.height, l: r.left, t: r.top }; cv.style.width = KC.w + "px"; cv.style.height = KC.h + "px"; if (zoom.s <= 1.01) zoom = { s: 1, x: 0, y: 0 }; const gx = Math.max(0, (KC.w * zoom.s - KC.W) / 2 + 30), gy = Math.max(0, (KC.h * zoom.s - KC.H) / 2 + 30); if (zoom.s > 1) { zoom.x = Math.min(gx, Math.max(-gx, zoom.x)); zoom.y = Math.min(gy, Math.max(-gy, zoom.y)); } cv.style.transform = `translate(${zoom.x - KC.w * zoom.s / 2}px,${zoom.y - KC.h * zoom.s / 2}px) scale(${zoom.s})`; }
function toaDo(e) { const X = ((e.clientX - KC.l - KC.W / 2 - zoom.x) / (KC.w * zoom.s)), Y = ((e.clientY - KC.t - KC.H / 2 - zoom.y) / (KC.h * zoom.s)), k = cur.k; return [k.A[0] * X + k.A[1] * Y + k.B[0], k.A[2] * X + k.A[3] * Y + k.B[1]]; }
const rCo = () => coR * cur.k.w / (KC.w * zoom.s) / Math.max(dung.W, dung.H); // coR theo điểm màn hình
const dangCo = () => !!(muc && CO[muc]);
const ngon = new Map(); let net = null, hai = null, dau1 = null, henGoc;
function hienCo(e) { const c = $("co"); c.hidden = !dangCo() || !e; if (e) { c.style.width = c.style.height = coR * 2 + "px"; c.style.left = e.clientX - KC.l + "px"; c.style.top = e.clientY - KC.t + "px"; } }
$("khung").addEventListener("pointerdown", (e) => {
  if (!cur?.src || dung.a !== cur || !cur.k || dangLuu || e.target.closest("button")) return; e.preventDefault(); try { $("khung").setPointerCapture(e.pointerId); } catch (_) {} ngon.set(e.pointerId, e);
  if (ngon.size === 2) { if (net) { net = null; napCo(cur, dung.W, dung.H); veLai(); } clearTimeout(henGoc); if (soGoc) { soGoc = false; veLai(); } hienCo(); const [a, b] = [...ngon.values()]; hai = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, z: { ...zoom } }; return; }
  if (ngon.size > 2) return; dau1 = { x: e.clientX, y: e.clientY, z: { ...zoom } };
  if (dangCo()) { doiGoc(false); net = { l: muc, p: [toaDo(e)], r: rCo(), k: coK / 100, m: coMau, s: (Math.random() * 1e9) | 0 }; hienCo(e); } else henGoc = setTimeout(() => { soGoc = true; veLai(); }, 260);
});
let henNet = 0; $("khung").addEventListener("pointermove", (e) => {
  if (!ngon.has(e.pointerId)) { if (e.pointerType === "mouse" && cur?.k) hienCo(e.target === cv ? e : null); return; } ngon.set(e.pointerId, e);
  if (hai && ngon.size >= 2) { const [a, b] = [...ngon.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2, s = Math.min(8, Math.max(1, hai.z.s * d / hai.d)), f = s / hai.z.s, cx = hai.x - KC.l - KC.W / 2, cy = hai.y - KC.t - KC.H / 2; zoom = { s, x: cx - (cx - hai.z.x) * f + x - hai.x, y: cy - (cy - hai.z.y) * f + y - hai.y }; xepKhung(); return; }
  if (net) { hienCo(e); const p = toaDo(e), q = net.p[net.p.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > net.r * .12) { net.p.push(p); const t = performance.now(); if (net.l !== "cotay" && t - henNet > 60) { henNet = t; napCo({ net: [...cur.net, net] }, dung.W, dung.H); veLai(); } } return; }
  if (dau1 && zoom.s > 1 && !soGoc) { const dx = e.clientX - dau1.x, dy = e.clientY - dau1.y; if (Math.hypot(dx, dy) > 6) clearTimeout(henGoc); zoom.x = dau1.z.x + dx; zoom.y = dau1.z.y + dy; xepKhung(); }
});
function nha(e) {
  if (!ngon.delete(e.pointerId)) return; clearTimeout(henGoc); if (soGoc) { soGoc = false; veLai(); } if (ngon.size) return; if (e.pointerType !== "mouse") hienCo(); if (hai) { hai = null; net = null; return; }
  if (net) { const q = net; net = null; if (q.l === "cotoc" && !cur.an) { tin("Đợi nhận diện tóc xong đã nhé"); napCo(cur, dung.W, dung.H); veLai(); return; } nho(); if (q.l === "cotay") { const c = cur.src, D = Math.max(c.width, c.height), r = Math.max(2, q.r * D); q.d = []; cur.src0 ||= banSao(c); let t = null; for (const [x, y] of q.p) { if (t && Math.hypot((x - t[0]) * c.width, (y - t[1]) * c.height) < r * .9) continue; t = [x, y]; const [dx, dy] = timMau(c, x * c.width, y * c.height, r); q.d.push([x, y, dx / D, dy / D]); tay1(c, x * c.width, y * c.height, r, dx, dy); } delete q.p; cur.net.push(q); napGPU(cur, c); } else { cur.net.push(q); napCo(cur, dung.W, dung.H); } veLai(); veNut(); }
}
$("khung").addEventListener("pointerup", nha); $("khung").addEventListener("pointercancel", nha);
$("khung").addEventListener("wheel", (e) => { if (!cur?.k) return; e.preventDefault(); const s = Math.min(8, Math.max(1, zoom.s * Math.exp(-e.deltaY * .003))), f = s / zoom.s, cx = e.clientX - KC.l - KC.W / 2, cy = e.clientY - KC.t - KC.H / 2; zoom = { s, x: cx - (cx - zoom.x) * f, y: cy - (cy - zoom.y) * f }; xepKhung(); }, { passive: false });
addEventListener("resize", () => cur?.k && xepKhung()); for (const t of ["gesturestart", "dblclick"]) document.addEventListener(t, (e) => e.preventDefault());

/* ---------- Ảnh ---------- */
const chup = (a) => JSON.stringify({ p: a.p, net: a.net, son: a.son, phan: a.phan });
function nho() { cur.lui.push(chup(cur)); if (cur.lui.length > 60) cur.lui.shift(); cur.toi = []; $("lui").disabled = false; $("toi").disabled = true; }
async function them(fs) {
  const m = [...fs].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)).map((f) => ({ id: idCuoi = Math.max(Date.now(), idCuoi + 1), f, p: {}, net: [], son: SON[0], phan: PHAN[0], lui: [], toi: [] })); if (!m.length) { tin("Không thấy ảnh. Ảnh RAW thì chỉnh trên máy Mac nhé."); return; }
  if (!da) { const d = await taoDA(); if (da) return; da = d; lsDat(DAK, d.id); } for (const a of m) a.da = da.id;
  ds.push(...m); $("trong").hidden = true; $("duoi").hidden = $("nha").hidden = false; veDai(); catP = catP.then(async () => { for (const a of m) await catAnh(a); }); await mo_(m[0]);
  taoNho(m);
}
async function taoNho(m) {
  for (const a of m) if (!a.nho) { try { const [i, u] = await docAnh(a.f), c = document.createElement("canvas"); c.width = c.height = 96; const s = Math.min(i.naturalWidth, i.naturalHeight); c.getContext("2d").drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 96, 96); a.nho = c.toDataURL("image/jpeg", .7); URL.revokeObjectURL(u); if (ds.includes(a)) veDai(); } catch (_) {} }
  ghiNgay(m);
}
async function mo_(a) {
  if (cur && cur !== a) { cur.src = cur.src0 = null; } doiGoc(false); cur = a; zoom = { s: 1, x: 0, y: 0 }; veDai(); veNut(); $("luu").disabled = $("khac").disabled = false; $("lui").disabled = !a.lui.length; $("toi").disabled = !a.toi.length;
  try { a.src0 = null; a.src = await napNguon(a); if (a.net.some((q) => q.l === "cotay")) { a.src0 = banSao(a.src); tayHet(a.src, a); } } catch (e) { tin(e.message); return; } if (cur !== a) { a.src = a.src0 = null; return; }
  cv.hidden = false; napGPU(a, a.src); veLai(); if (a.an) return;
  tin(aiP ? "Đang tìm khuôn mặt, tóc…" : "Đang tải bộ nhận diện, lần đầu hơi lâu…", true); await new Promise((r) => setTimeout(r, 60));
  try { await phanTich(a, a.src); if (cur !== a) return; napGPU(a, a.src); veLai(); tin(a.an.mats.length ? `Đã nhận ra ${a.an.mats.length} khuôn mặt` : "Không thấy rõ khuôn mặt, vẫn chỉnh được ánh sáng, màu và cọ"); }
  catch (e) { console.error(e); if (cur === a) tin("Chưa tải được bộ nhận diện, kiểm tra mạng rồi chọn lại ảnh"); }
}
function ap(s) { const o = JSON.parse(s), doiTay = JSON.stringify(o.net.filter((q) => q.l === "cotay")) !== JSON.stringify(cur.net.filter((q) => q.l === "cotay")); Object.assign(cur, o); if (doiTay) { const a = cur; napNguon(a).then((c) => { if (cur !== a) return; a.src0 = a.net.some((q) => q.l === "cotay") ? banSao(c) : null; a.src = tayHet(c, a); napGPU(a, a.src); veLai(); }); } else { napCo(cur, dung.W, dung.H); veLai(); } veNut(); }

/* ---------- Giao diện ---------- */
function nut(t, on, f, lop = "the") { const b = document.createElement("button"); b.className = lop + (on ? " on" : ""); if (lop === "the") b.textContent = t; else { b.style.background = t; b.setAttribute("aria-label", "Màu " + t); } b.onclick = f; return b; }
function veDai() { const d = $("dai"); d.hidden = ds.length < 2; d.replaceChildren(...ds.map((a, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", "Ảnh " + (i + 1)); if (a.nho) b.style.backgroundImage = `url(${a.nho})`; b.className = a === cur ? "on" : ""; b.onclick = () => a !== cur && !dangLuu && mo_(a); return b; })); }
function chonKieu(p) { doiGoc(false); nho(); const g = Object.fromEntries(KHUNG.map((k) => [k, cur.p[k]])); cur.p = { ...p, ...g }; veLai(); veNut(); }
function veNut() {
  if (!cur) return; ghiSau(); const g = NHOM[nhom], m = [];
  $("nhom").replaceChildren(...NHOM.map((x, i) => { const b = nut(x.ten, i === nhom, () => { nhom = i; muc = x.nut[0]?.k || x.co?.[0] || null; veNut(); }, "the"); b.className = i === nhom ? "on" : ""; return b; }));
  if (g.kieu) {
    const giong = (p) => Object.keys({ ...p, ...cur.p }).every((k) => KHUNG.includes(k) || (p[k] || 0) === (cur.p[k] || 0)); for (const [t, p] of [...KIEU, ...kieuRieng]) m.push(nut(t, giong(p), () => chonKieu(p)));
    m.push(nut("+ Lưu kiểu này", false, () => { const p = { ...cur.p }; KHUNG.forEach((k) => delete p[k]); kieuRieng.push(["Kiểu " + (kieuRieng.length + 1), p]); try { localStorage.setItem("pd_chinhanh_kieu", JSON.stringify(kieuRieng)); tin("Đã lưu kiểu riêng"); } catch (_) { tin("Máy không cho lưu kiểu"); } veNut(); }));
    if (kieuRieng.length) m.push(nut("Xoá kiểu riêng cuối", false, () => { kieuRieng.pop(); try { localStorage.setItem("pd_chinhanh_kieu", JSON.stringify(kieuRieng)); } catch (_) {} veNut(); }));
    if (ds.length > 1) m.unshift(nut(`Áp cho cả ${ds.length} ảnh`, false, () => { for (const a of ds) if (a !== cur) { a.lui.push(chup(a)); a.toi = []; const k = Object.fromEntries(KHUNG.map((q) => [q, a.p[q]])); a.p = { ...cur.p, ...k }; a.son = cur.son; a.phan = cur.phan; } tin(`Đã áp cho ${ds.length} ảnh`); ghiSau(); }));
  }
  if (g.tile) for (const [t, r] of TILE) m.push(nut(t, (cur.p.tile || 0) === r, () => { nho(); cur.p.tile = r; veLai(); veNut(); }));
  for (const x of g.nut) { const b = nut(x.ten, muc === x.k, () => { muc = x.k; veNut(); }); if (v(x.k)) b.classList.add("co"); m.push(b); }
  for (const c of g.co || []) m.push(nut(CO[c][0], muc === c, () => { muc = c; veNut(); }));
  if (muc === "son" || muc === "phan") (muc === "son" ? SON : PHAN).forEach((c) => { const k = muc; m.push(nut(c, cur[k] === c, () => { nho(); cur[k] = c; if (!cur.p[k]) cur.p[k] = 50; veLai(); veNut(); }, "mau")); });
  if (muc === "comau") for (const c of [...SON.slice(0, 4), "#e88a9a", "#2a1a12", "#5c3317", "#0f0f12"]) m.push(nut(c, coMau === c, () => { coMau = c; veNut(); }, "mau"));
  if (dangCo()) { m.push(nut("Cọ: " + (coR < 14 ? "nhỏ" : coR < 34 ? "vừa" : "to"), false, () => { coR = coR < 14 ? 22 : coR < 34 ? 46 : 9; veNut(); })); if (cur.net.some((q) => q.l === muc)) m.push(nut("Xoá hết cọ này", false, () => { const s = JSON.parse(chup(cur)); nho(); s.net = s.net.filter((q) => q.l !== muc); ap(JSON.stringify(s)); })); }
  const cu = $("muc").scrollLeft, gi = $("muc").dataset.n === String(nhom); $("muc").replaceChildren(...m); $("muc").dataset.n = nhom; $("muc").scrollLeft = gi ? cu : 0;
  $("giup").hidden = !dangCo(); if (dangCo()) $("giup").textContent = CO[muc][1] + " Chụm 2 ngón để phóng to.";
  const x = g.nut.find((q) => q.k === muc), t = $("thanh"); $("keo").style.visibility = x || dangCo() ? "visible" : "hidden"; if (x) { $("nhan").textContent = x.ten; t.min = x.lo; t.max = x.hi; t.value = v(x.k); } else if (dangCo()) { const tay = muc === "cotay"; $("nhan").textContent = tay ? "Cỡ cọ" : "Lực cọ"; t.min = tay ? 4 : 5; t.max = tay ? 60 : 100; t.value = tay ? coR : coK; } $("so").textContent = t.value;
  hienCo(); $("lui").disabled = !cur.lui.length; $("toi").disabled = !cur.toi.length;
}
let keoMoi = true; $("thanh").addEventListener("input", (e) => { const z = +e.target.value; $("so").textContent = z; if (dangCo()) { if (muc === "cotay") coR = z; else coK = z; return; } doiGoc(false); if (keoMoi) { nho(); keoMoi = false; } cur.p[muc] = Math.abs(z) < 2 && e.target.min < 0 ? 0 : z; veLai(); });
$("thanh").addEventListener("change", () => { keoMoi = true; if (!dangCo()) veNut(); });
$("chon").onclick = () => $("tep").click(); $("tep").onchange = (e) => { const f = [...e.target.files]; e.target.value = ""; if (f.length) them(f); };
function buoc(tu, den) { if (!cur?.src || dangLuu || !cur[tu].length) return; doiGoc(false); cur[den].push(chup(cur)); ap(cur[tu].pop()); }
$("lui").onclick = () => buoc("lui", "toi"); $("toi").onclick = () => buoc("toi", "lui");
$("truoc").onclick = () => doiGoc(true); $("sau").onclick = () => doiGoc(false);
document.addEventListener("dragover", (e) => e.preventDefault()); document.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files.length) them(e.dataTransfer.files); });
cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); tin("Máy hết bộ nhớ đồ hoạ. Tải lại trang, ảnh đang chỉnh vẫn còn.", true); });

/* ---------- Dự án (IndexedDB trên máy, không gửi đi đâu) ----------
   "anh": {id, ten, loai, b}; "sua": số = các bước chỉnh của ảnh {id, da, luc, p, ...}, chuỗi "d..." = dự án {id, ten, luc} */
const DAK = "pd_chinhanh_da", DANGMO = "pd_chinhanh_dangmo", CURK = "pd_chinhanh_cur", CUOI = "pd_chinhanh_cuoi"; let dbP = null, henGhi = 0, idCuoi = 0, baoDay = false, da = null, catP = Promise.resolve();
const moDB = () => dbP ||= new Promise((ok, loi) => { const r = indexedDB.open("pd_chinhanh", 1); r.onupgradeneeded = () => { r.result.createObjectStore("anh", { keyPath: "id" }); r.result.createObjectStore("sua", { keyPath: "id" }); }; r.onsuccess = () => { r.result.onclose = () => { dbP = null; }; ok(r.result); }; r.onerror = () => loi(r.error); }).catch((e) => { dbP = null; throw e; });
const giaoDich = async (f, doc) => { const d = await moDB(); return new Promise((ok, loi) => { const t = d.transaction(["anh", "sua"], doc ? "readonly" : "readwrite"), r = f(t.objectStore("sua"), t.objectStore("anh")); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => loi(t.error); }); };
const dayBo = (e) => { console.warn(e); if (baoDay) return; baoDay = true; tin("Máy không cho cất ảnh. Nhớ bấm Lưu trước khi rời trang."); };
const lsDat = (k, x) => { try { x == null ? localStorage.removeItem(k) : localStorage.setItem(k, x); } catch (_) {} }, lsDoc = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const goi = (a) => ({ id: a.id, da: a.da, luc: Date.now(), p: a.p, net: a.net, son: a.son, phan: a.phan, lui: a.lui, toi: a.toi, nho: a.nho });
async function catAnh(a) { // ảnh + bước chỉnh ghi cùng một giao dịch, không bao giờ có ảnh mồ côi
  const ghi1 = (b) => giaoDich((S, A) => { if (a.bo) return; A.put({ id: a.id, ten: a.f.name, loai: a.f.type, b }); S.put(goi(a)); });
  try { try { await ghi1(new Blob([a.f], { type: a.f.type })); } catch (_) { await ghi1(await a.f.arrayBuffer()); } a.daCat = true; ghiNgay(); } catch (e) { dayBo(e); }
}
function ghiNgay(them = []) {
  clearTimeout(henGhi); henGhi = 0; const l = []; for (const a of new Set([...ds, ...them])) { if (!a.daCat || a.bo) continue; const k = chup(a) + a.lui.length + "/" + a.toi.length + (a.nho ? 1 : 0); if (k !== a.daGhi) { l.push(a); a.daGhi = k; } }
  if (cur) lsDat(CURK, cur.id); return l.length ? giaoDich((S) => { for (const a of l) S.put(goi(a)); }).catch((e) => { l.forEach((a) => { a.daGhi = null; }); dayBo(e); }) : Promise.resolve();
}
const ghiSau = () => { if (!henGhi) henGhi = setTimeout(ghiNgay, 300); };
function roiTrang() { if (cur?.daCat) { lsDat(CUOI, null); lsDat(CUOI, JSON.stringify({ ...goi(cur), nho: undefined })); } ghiNgay(); } // ghi đồng bộ, vì IndexedDB có thể chưa kịp xong khi trang đóng
addEventListener("pagehide", roiTrang); document.addEventListener("visibilitychange", () => { if (document.hidden) roiTrang(); });
async function docDA() {
  let S = await giaoDich((s) => s.getAll(), true); const K = await giaoDich((_, a) => a.getAllKeys(), true), co = new Set(S.filter((x) => typeof x.id === "string").map((x) => x.id)), m = new Map(S.map((x) => [x.id, x]));
  const le = K.filter((id) => !co.has(m.get(id)?.da)); // ảnh cất từ bản trước khi có dự án
  if (le.length) { const d = { id: "d" + Date.now(), ten: "Ảnh đang chỉnh dở", luc: Date.now() }; await giaoDich((s) => { s.put(d); for (const id of le) s.put({ luc: Date.now(), p: {}, net: [], son: SON[0], phan: PHAN[0], lui: [], toi: [], ...m.get(id), id, da: d.id }); }); S = await giaoDich((s) => s.getAll(), true); }
  const coAnh = new Set(K); return S.filter((x) => typeof x.id === "string").map((d) => { const l = S.filter((x) => x.da === d.id && coAnh.has(x.id)); return { ...d, l, luc: Math.max(d.luc, ...l.map((x) => x.luc || 0)) }; }).sort((a, b) => b.luc - a.luc);
}
const ngay = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };
async function taoDA() {
  const n = "Dự án " + ngay(Date.now()); let ten = n; try { const c = new Set((await docDA()).map((d) => d.ten)); for (let i = 2; c.has(ten); i++) ten = `${n} (${i})`; } catch (_) {}
  const d = { id: "d" + Date.now(), ten, luc: Date.now() }; try { await giaoDich((s) => { s.put(d); }); navigator.storage?.persist?.().catch(() => {}); } catch (e) { dayBo(e); } return d;
}
const xoaDA = (d) => giaoDich((S, A) => { S.delete(d.id); for (const x of d.l) { S.delete(x.id); A.delete(x.id); } });
function dongDA() {
  doiGoc(false); if (cur) cur.src = cur.src0 = null; cur = null; da = null; ds = []; for (const k of [DAK, CURK, CUOI, DANGMO]) lsDat(k, null); cv.hidden = true; $("trong").hidden = false; $("duoi").hidden = $("dai").hidden = $("giup").hidden = $("nha").hidden = true; hienCo(); tin(""); for (const k of ["luu", "lui", "toi", "khac"]) $(k).disabled = true; return veDS();
}
$("nha").onclick = async () => {
  if (dangLuu || !da) return; const d = da; tin("Đang lưu dự án…", true); await catP; await ghiNgay(); if (da !== d) return;
  if (ds.some((a) => !a.daCat)) { const b = phan("button", "Ở lại", "chinh"), x = phan("button", "Vẫn thoát, bỏ ảnh chưa cất", "phu"); b.onclick = () => hopN(); x.onclick = () => { hopN(); dongDA(); }; tin(""); hopN(phan("p", "Máy không cất được ảnh (đầy bộ nhớ hoặc đang ở tab Riêng tư). Thoát ra là mất, hãy bấm Lưu ảnh trước."), b, x); return; }
  await dongDA(); tin(`Đã lưu “${d.ten}”`);
};
async function boAnh(l) {
  const i = ds.indexOf(cur), d = da; for (const a of l) a.bo = true; const con = ds.filter((a) => !a.bo); lsDat(CUOI, null);
  if (!con.length) { const z = ds; await dongDA(); await catP; await xoaDA({ ...d, l: z }).catch(console.warn); veDS(); return; }
  ds = con; giaoDich((S, A) => { for (const a of l) { S.delete(a.id); A.delete(a.id); } }).catch(console.warn); if (ds.includes(cur)) { veDai(); veNut(); } else mo_(ds[Math.min(Math.max(i, 0), ds.length - 1)]);
}
const hoiBo = () => { const n = ds.length, b = phan("button", n > 1 ? "Bỏ ảnh này" : "Xoá dự án này", "chinh"), c = phan("button", "Đóng", "phu"); b.onclick = () => { hopN(); boAnh([cur]); }; c.onclick = () => hopN(); hopN(phan("p", (n > 1 ? "Bỏ ảnh này khỏi dự án, kèm các bước đã chỉnh." : "Dự án chỉ còn 1 ảnh, bỏ ảnh là xoá luôn dự án.") + " Ảnh gốc trong máy vẫn còn nguyên."), b, c); };
$("khac").onclick = () => { if (!cur || dangLuu) return; const t = phan("button", "Thêm ảnh vào dự án", "chinh"), b = phan("button", "Bỏ ảnh này", "phu do"), c = phan("button", "Đóng", "phu"); t.onclick = () => { hopN(); $("tep").click(); }; b.onclick = hoiBo; c.onclick = () => hopN(); hopN(t, b, c); };
async function moDA(d) {
  if (da || dangLuu) return; da = d; lsDat(DANGMO, d.id); tin("Đang mở dự án…", true); await catP; const l = [];
  try { for (const s of d.l) { const x = await giaoDich((_, A) => A.get(s.id), true); if (x) l.push({ ...s, f: new File([x.b], x.ten || "anh.jpg", { type: x.loai || "image/jpeg" }), daCat: true }); } } catch (e) { console.warn(e); }
  if (da !== d) return; if (!l.length) { await dongDA(); tin("Không mở được dự án này"); return; }
  lsDat(DAK, d.id); ds = l; $("trong").hidden = true; $("duoi").hidden = $("nha").hidden = false; await mo_(l.find((a) => String(a.id) === lsDoc(CURK)) || l[0]); lsDat(DANGMO, null); taoNho(l);
}
function suaDA(d) {
  const o = phan("input"), b = phan("button", "Lưu tên", "chinh"), x = phan("button", "Xoá dự án", "phu do"), c = phan("button", "Đóng", "phu"); o.value = d.ten; o.maxLength = 60; o.setAttribute("aria-label", "Tên dự án"); o.enterKeyHint = "done"; o.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) b.click(); };
  b.onclick = async () => { const t = o.value.trim(); if (!t) { o.focus(); return; } hopN(); await giaoDich((S) => { S.put({ id: d.id, ten: t, luc: d.luc }); }).catch(dayBo); veDS(); }; c.onclick = () => hopN();
  x.onclick = () => { const y = phan("button", "Xoá hẳn", "chinh"), k = phan("button", "Giữ lại", "phu"); y.onclick = async () => { hopN(); await catP; await xoaDA(d).catch(console.warn); veDS(); }; k.onclick = () => hopN(); hopN(phan("p", `Xoá “${d.ten}” và các bước đã chỉnh của ${d.l.length} ảnh? Không lấy lại được. Ảnh gốc trong máy vẫn còn nguyên.`), y, k); };
  hopN(o, b, x, c);
}
async function veDS() {
  let D = []; try { D = await docDA(); } catch (e) { console.warn(e); } if (da) return D;
  $("trong").classList.toggle("co", !!D.length); $("chon").textContent = D.length ? "Dự án mới" : "Chọn ảnh";
  $("dsda").replaceChildren(...D.map((d) => { const r = phan("div", "", "da"), m = phan("button", "", "mo"), i = phan("span", "", "bia"), t = phan("span", "", "ten"), k = phan("button", "⋯", "them"); const n = d.l.find((x) => x.nho)?.nho; if (n) i.style.backgroundImage = `url(${n})`; t.append(phan("b", d.ten), phan("small", `${d.l.length} ảnh · sửa ngày ${ngay(d.luc)}`)); m.append(i, t); m.onclick = () => moDA(d); k.setAttribute("aria-label", "Đổi tên hoặc xoá " + d.ten); k.onclick = () => suaDA(d); r.append(m, k); return r; }));
  return D;
}
async function khoiPhuc() {
  try { const x = JSON.parse(lsDoc(CUOI)); if (x) { const c = await giaoDich((S) => S.get(x.id), true); if (c && x.luc >= (c.luc || 0)) await giaoDich((S) => { S.put({ ...c, ...x, da: x.da || c.da }); }); } } catch (e) { console.warn(e); } lsDat(CUOI, null);
  const D = await veDS(), sap = lsDoc(DANGMO), truoc = lsDoc(DAK) || (lsDoc(CURK) && D.find((d) => d.l.some((x) => String(x.id) === lsDoc(CURK)))?.id); lsDat(DANGMO, null); if (da) return;
  if (sap) { if (D.length) tin("Lần trước trang tắt giữa lúc mở dự án. Bấm vào dự án để mở lại.", true); return; } // không tự mở, tránh sập lặp
  const d = D.find((x) => x.id === truoc); if (d?.l.length) await moDA(d);
}

/* ---------- Lưu ---------- */
async function xuat(a) {
  if (!a.an && a !== cur) { const c = await napNguon(a); try { await phanTich(a, c); } catch (e) { throw Error("Chưa tải được bộ nhận diện"); } }
  let c = tayHet(await napNguon(a, true), a); napGPU(a, c); c.width = c.height = 1; c = null; ve(a, false); // toBlob phải gọi ngay sau khi vẽ
  if (gl.getError() || gl.isContextLost()) throw Error("Máy không đủ bộ nhớ cho ảnh này"); const b = await new Promise((r) => cv.toBlob(r, "image/jpeg", 1)); if (!b) throw Error("Máy không đủ bộ nhớ cho ảnh này");
  return new File([b], (a.f.name || "anh").replace(/\.\w+$/, "") + "-chinh.jpg", { type: "image/jpeg" });
}
const hopN = (...x) => { $("hop").firstElementChild.replaceChildren(...x); $("hop").hidden = !x.length; };
const phan = (t, chu, lop) => { const e = document.createElement(t); if (chu) e.textContent = chu; if (lop) e.className = lop; return e; };
$("luu").onclick = () => { if (ds.length < 2) return luu([cur]); const a = phan("button", `Lưu cả ${ds.length} ảnh`, "chinh"), b = phan("button", "Chỉ lưu ảnh này", "chinh"), c = phan("button", "Đóng", "phu"); a.onclick = () => luu(ds.slice()); b.onclick = () => luu([cur]); c.onclick = () => hopN(); hopN(b, a, c); };
async function luu(l) {
  if (dangLuu) return; dangLuu = true; const dot = l.slice(0, 8), con = l.slice(8), fs = [], loi = []; cv.style.opacity = 0;
  for (const [i, a] of dot.entries()) { hopN(phan("p", dot.length > 1 ? `Đang xuất ảnh ${i + 1}/${dot.length}…` : "Đang xuất ảnh cỡ lớn…")); await new Promise((r) => setTimeout(r, 40)); try { fs.push(await xuat(a)); } catch (e) { console.error(e); loi.push(e.message); } }
  dangLuu = false; cv.style.opacity = 1; if (cur.src) { napGPU(cur, cur.src); veLai(); }
  const o = []; let u = null; if (fs.length) { const i = phan("img"); u = URL.createObjectURL(fs[0]); i.src = u; i.alt = "Ảnh đã chỉnh"; o.push(i); }
  if (loi.length) o.push(phan("p", `${loi.length} ảnh lỗi: ${loi[0]}`));
  const dong = phan("button", con.length ? `Tiếp ${con.length} ảnh còn lại` : "Xong", "phu"); dong.onclick = () => { if (u) URL.revokeObjectURL(u); hopN(); if (con.length) luu(con); };
  if (fs.length) { const chia = matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: fs }), b = phan("button", chia ? (fs.length > 1 ? `Lưu ${fs.length} ảnh vào máy` : "Lưu vào máy") : `Tải ${fs.length} ảnh`, "chinh");
    b.onclick = async () => { if (chia) { try { await navigator.share({ files: fs }); } catch (e) { if (e.name !== "AbortError") tin("Nhấn giữ vào ảnh rồi chọn Lưu vào Ảnh"); } } else for (const f of fs) { const q = document.createElement("a"), z = URL.createObjectURL(f); q.href = z; q.download = f.name; q.click(); setTimeout(() => URL.revokeObjectURL(z), 60000); await new Promise((r) => setTimeout(r, 250)); } };
    o.push(b, phan("p", chia ? "iPhone: bấm nút rồi chọn Lưu hình ảnh. Hoặc nhấn giữ vào ảnh ở trên." : "Ảnh nằm trong thư mục Tải về.")); }
  hopN(...o, dong);
}

try { if (!dungGL()) throw Error("no webgl2"); khoiPhuc(); } catch (e) { console.error(e); $("chon").disabled = true; $("trong").querySelector("p").textContent = "Trình duyệt này không hỗ trợ. Hãy cập nhật máy hoặc mở bằng Safari, Chrome mới."; }
