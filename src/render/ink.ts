// Ink-outline post pass: the scene is rendered once into an MSAA target with a depth texture,
// then a fullscreen quad darkens pixels where depth jumps (object silhouettes and steps).
// One extra fullscreen draw, no extra scene pass: crisp cartoon edges make stations readable.
import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 texel;
uniform float near;
uniform float far;
uniform vec3 ink;
uniform float strength;
varying vec2 vUv;
float lin(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return perspectiveDepthToViewZ(d, near, far);
}
void main() {
  vec4 c = texture2D(tColor, vUv);
  float z = lin(vUv);
  float zx1 = lin(vUv + vec2(texel.x, 0.0));
  float zx2 = lin(vUv - vec2(texel.x, 0.0));
  float zy1 = lin(vUv + vec2(0.0, texel.y));
  float zy2 = lin(vUv - vec2(0.0, texel.y));
  // second-difference: flat or evenly sloped surfaces give ~0, silhouettes and steps spike
  float e = abs(zx1 + zx2 - 2.0 * z) + abs(zy1 + zy2 - 2.0 * z);
  float edge = smoothstep(0.035, 0.12, e / max(1.0, -z * 0.06));
  c.rgb = mix(c.rgb, ink, edge * strength);
  gl_FragColor = c;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class InkPass {
  private rt: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private scene = new THREE.Scene();

  constructor() {
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.rt.depthTexture = new THREE.DepthTexture(1, 1);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: this.rt.depthTexture },
        texel: { value: new THREE.Vector2(1, 1) },
        near: { value: 0.1 },
        far: { value: 200 },
        ink: { value: new THREE.Color(0x2b1d24) },
        strength: { value: 0.85 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  setSize(renderer: THREE.WebGLRenderer): void {
    const v = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt.setSize(v.x, v.y);
    (this.mat.uniforms.texel.value as THREE.Vector2).set(1 / v.x, 1 / v.y);
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.mat.uniforms.near.value = camera.near;
    this.mat.uniforms.far.value = camera.far;
    renderer.setRenderTarget(this.rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.cam);
  }
}
