import * as T from "three";
import { canvasTexture, random as r, mesh, box } from "./paint.js";

// Static bounced light in world space, so cobbles light up under each lantern.
// Pixels store two independent channels: lamplight and occlusion.
export function waterfront(scene, town, image) {
  const lighting = canvasTexture((c, n) => {
    c.scale(n / 80, n / 80);
    c.translate(40, 40);
    c.fillStyle = "black";
    c.fillRect(-40, -40, 80, 80);
    c.globalCompositeOperation = "lighter";
    function pool(x, z, w, h, shade = false) {
      c.save();
      c.translate(x, z);
      c.scale(w, h);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, shade ? "#00dd00" : "#ff0000");
      g.addColorStop(0.35, shade ? "#008300" : "#ab0000");
      g.addColorStop(1, "#00000000");
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    for (let s of [-1, 1]) {
      for (let z of [-6, 0, 6]) pool(s * 2.56, z, 3.1, 4.6);
      for (let i = 4; i <= 26; i += 5)
        for (let side of [-1, 1]) pool(s * i, side * 7.75, 3.1, 5.4);
      for (let z of [16, 23]) pool(s * 5.46, z, 5.6, 3.9);
      for (let z of [-15, -21]) pool(s * 11, z, 4.6, 5.3);
      pool(s * 6.3, 20, 2, 8, true);
      pool(s * 5.6, 13, 4, 3, true);
      pool(s * 7, -12, 5, 3, true);
      pool(s * 13, -18, 3, 7, true);
      pool(s * 23, 0, 6, 42, true);
      pool(0, s * 30, 39, 6, true);
      pool(s * 3, -14, 4, 4);
    }
  }, 768);
  const light = { value: 0 },
    time = { value: 0 };
  const stone = image("cobbles");
  stone.wrapT = T.MirroredRepeatWrapping;
  const material = new T.ShaderMaterial({
    uniforms: { stone: { value: stone }, lighting: { value: lighting }, light },
    vertexShader: `varying vec3 world;
 void main(){vec4 pos=vec4(position,1.);
#ifdef USE_INSTANCING
pos=instanceMatrix*pos;
#endif
world=(modelMatrix*pos).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `
 uniform sampler2D stone,lighting;
 uniform float light;
 varying vec3 world;
 void main(){
 vec2 q=world.xz;
 vec2 uv=q*vec2(.235,.134);
 uv+=.041*vec2(sin(q.y*.96+q.x*.32),cos(q.x*.57));
 vec3 c=texture2D(stone,uv).rgb;
 vec2 pool=texture2D(lighting,vec2(.5)+q*vec2(1.,-1.)/80.).rg;
 float value=dot(c,vec3(.28,.51,.21));
 float warm=pool.r*(.68+.48*c.r+.08*sin(uv.y*218.+sin(uv.x*32.)));
 vec3 cool=c*vec3(.35,.65,1.07)+vec3(.006,.008,.022);
 vec3 honey=vec3(1.,.46,.095)*min(1.,value*2.6)+c*.47;
 vec3 color=mix(cool,honey,warm);
 color=mix(color,c*vec3(1.75,1.65,1.22)+vec3(.08,.057,.014),light*.9);
 color*=1.-.83*pool.g;
 color+=.048*smoothstep(.05,.36,value)*pool.r;
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  });
  for (const side of [-1, 1])
    box(town, material, 0, -0.52, side * 20, 74, 1.04, 26);
  box(town, material, 0, -0.46, 0, 6, 0.92, 14);
  const wave = canvasTexture((c, n) => {
    c.fillStyle = "#658ba8";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 8000; i++) {
      let x = r() * n,
        y = r() * n;
      c.fillStyle = [
        "#173584",
        "#467ab3",
        "#eecc79",
        "#3055a0",
        "#817aa0",
        "#244083",
      ][i % 6];
      c.beginPath();
      c.ellipse(
        x,
        y,
        2 + r() * 18,
        0.5 + r() * 2.6,
        0.09 * Math.sin(y),
        0,
        6.29,
      );
      c.fill();
    }
  });
  const water = new T.ShaderMaterial({
    uniforms: {
      time,
      light,
      wave: { value: wave },
      banks: { value: image("valley") },
    },
    vertexShader: material.vertexShader,
    fragmentShader: `
 uniform float time,light;
 uniform sampler2D wave,banks;
 varying vec3 world;
 void main(){
 vec2 q=world.xz;
 vec3 ray=normalize(world-cameraPosition);
 vec3 n=texture2D(wave,q*.095+vec2(.004,-.014)*time).rgb;
 float wind=sin(q.y*10.+q.x*2.+time*1.4)*.16+sin(q.y*5.-time)*.11;
 vec2 mirror=vec2(atan(ray.x,ray.z)/3.14159,-ray.y*.4)+vec2(n.x*.053,n.y*.18+wind*.15);
 vec3 town=texture2D(banks,mirror).rgb;
 vec3 blue=mix(vec3(.004,.042,.18),vec3(.06,.33,.48),light);
 vec3 water=blue*(.65+n.b)+town*.36;
 float shine=0.;
 for(int i=-5;i<=5;i++){
 float x=float(i)*5.-sign(float(i));
 for(int s=-1;s<=1;s+=2){
 vec2 delta=vec2(x,float(s)*7.25)-cameraPosition.xz;
 vec2 refl=cameraPosition.xz+delta*(cameraPosition.y+.64)/(cameraPosition.y+3.98);
 float d=length((q-refl)*vec2(1.6,.27));
 shine+=exp(-d*2.8)*(1.1+wind)*smoothstep(.05,.45,n.x);
 }}
 water+=vec3(1.55,.72,.13)*shine*(1.-.76*light);
 gl_FragColor=vec4(water,1.);
 #include <colorspace_fragment>
 }`,
  });
  const river = mesh(scene, new T.PlaneGeometry(260, 17), water, 0, -0.64, 0);
  river.rotation.x = -Math.PI / 2;
  return {
    theme(day) {
      light.value = +day;
    },
    update(t) {
      time.value = t;
    },
  };
}
