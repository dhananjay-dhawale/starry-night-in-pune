import * as T from "three";
import { canvasTexture, random } from "./paint.js";

// Each dab carries an offset, a dry edge, and a ridge of raised pigment.
// This field is stationary, like the tooth of a canvas.
function strokes() {
  const map = canvasTexture((c, n) => {
    c.fillStyle = "#808080";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 74000; i++) {
      const x = random() * n,
        y = random() * n,
        theta =
          1.7 * Math.sin(x * 0.019 + Math.sin(y * 0.029)) +
          0.9 * Math.cos(y * 0.027 + x * 0.011) +
          random() * 0.52,
        len = 3 + random() * 12,
        thick = 0.6 + random() * 2.8;
      const r = Math.floor(120 + Math.cos(theta) * 92),
        g = Math.floor(120 + Math.sin(theta) * 92);
      c.save();
      c.translate(x, y);
      c.rotate(theta);
      c.beginPath();
      c.moveTo(-len * 0.52, 0);
      c.quadraticCurveTo(-2, -thick, len * 0.5, 0);
      c.quadraticCurveTo(2, thick, -len * 0.52, 0);
      c.fillStyle =
        "rgba(" + r + "," + g + "," + Math.floor(60 + random() * 128) + ",.86)";
      c.fill();
      c.lineWidth = 0.48;
      c.strokeStyle = "rgba(" + g + "," + r + ",228,.58)";
      c.stroke();
      c.restore();
    }
  }, 768);
  map.colorSpace = T.NoColorSpace;
  map.anisotropy = 1;
  return map;
}
export function easel(renderer) {
  const size = new T.Vector2(),
    screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
  });
  const pass = new T.ShaderMaterial({
    uniforms: {
      picture: { value: target.texture },
      tooth: { value: strokes() },
      size: { value: size },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
  varying vec2 p;
  uniform sampler2D picture,tooth;
  uniform vec2 size;
  vec3 pigment(vec2 q){return sqrt(max(texture2D(picture,q).rgb,vec3(0.)));}
  float luma(vec3 c){return dot(c,vec3(.27,.61,.12));}
  void main(){
   vec2 px=1./size;
   float scale=clamp(size.y/740.,.76,1.65);
   vec3 stroke=texture2D(tooth,p*size/(768.*scale)).rgb-.5;
   vec2 q=p+stroke.rg*px*scale*2.;
   vec3 m=pigment(q);
   vec2 d=px*scale*1.45;
   vec3 l=pigment(q-vec2(d.x,0)),r=pigment(q+vec2(d.x,0)),a=pigment(q-vec2(0,d.y)),b=pigment(q+vec2(0,d.y));
   vec2 grad=vec2(luma(l-r),luma(a-b));
   vec2 tangent=vec2(-grad.y,grad.x)+stroke.rg*.06;
   tangent*=inversesqrt(dot(tangent,tangent)+.00001);
   vec2 along=tangent*d*1.34;
   vec3 v=pigment(q+along),w=pigment(q-along);
   // Drag color along silhouettes, never across their full width.
   vec3 c=m+(v-m)*.23*exp(-6.*dot(v-m,v-m))+(w-m)*.23*exp(-6.*dot(w-m,w-m));
   vec3 diff=c-(l+r+a+b)*.25;
   c+=diff*.41; c+=stroke.b*.092*(.42+c);
   c=mix(vec3(luma(c)),c,1.16);
   c+=vec3(.012,.023,.068)*(1.-smoothstep(0.,.52,luma(c)));
   c*=1.-.23*dot(p-.5,p-.5);
   gl_FragColor=vec4(clamp(c,0.,1.),1.);
  }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), pass));
  return (scene, camera) => {
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height)
      target.setSize(size.x, size.y);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, lens);
  };
}
