import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ─── Color Grading + Vignette 커스텀 셰이더 ───
const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    brightness: { value: 0.02 },
    contrast: { value: 1.1 },
    saturation: { value: 1.15 },
    vignetteIntensity: { value: 0.35 },
    vignetteSize: { value: 0.45 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float brightness;
    uniform float contrast;
    uniform float saturation;
    uniform float vignetteIntensity;
    uniform float vignetteSize;
    varying vec2 vUv;

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);

      // Brightness
      color.rgb += brightness;

      // Contrast
      color.rgb = (color.rgb - 0.5) * contrast + 0.5;

      // Saturation
      float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      color.rgb = mix(vec3(luma), color.rgb, saturation);

      // Vignette
      vec2 center = vUv - 0.5;
      float dist = length(center);
      float vignette = smoothstep(vignetteSize, vignetteSize + 0.4, dist);
      color.rgb *= 1.0 - vignette * vignetteIntensity;

      gl_FragColor = color;
    }
  `,
};

export function createPostProcessing(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);

  // 기본 렌더
  composer.addPass(new RenderPass(scene, camera));

  // Bloom (마법, 네온 빛번짐)
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.4,   // strength
    0.3,   // radius
    0.85   // threshold
  );
  composer.addPass(bloom);

  // Color Grading + Vignette
  const colorGrading = new ShaderPass(ColorGradingShader);
  composer.addPass(colorGrading);

  // FXAA 안티앨리어싱
  const fxaa = new ShaderPass(FXAAShader);
  fxaa.uniforms['resolution'].value.set(1 / window.innerWidth, 1 / window.innerHeight);
  composer.addPass(fxaa);

  // Output
  composer.addPass(new OutputPass());

  // 리사이즈 핸들러
  const onResize = () => {
    composer.setSize(window.innerWidth, window.innerHeight);
    fxaa.uniforms['resolution'].value.set(1 / window.innerWidth, 1 / window.innerHeight);
  };

  return { composer, bloom, colorGrading, fxaa, onResize };
}

// ─── 프로시저럴 스카이 ───
export function createSky(scene) {
  // 큰 구에 그라데이션 셰이더
  const skyGeo = new THREE.SphereGeometry(150, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x4488cc) },
      bottomColor: { value: new THREE.Color(0xccddee) },
      sunColor: { value: new THREE.Color(0xffffee) },
      sunPos: { value: new THREE.Vector3(0.5, 0.4, 0.3) },
      offset: { value: 20 },
      exponent: { value: 0.5 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunColor;
      uniform vec3 sunPos;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = max(0.0, dir.y + 0.1);
        float t = pow(h, exponent);
        vec3 color = mix(bottomColor, topColor, t);

        // 태양 글로우
        float sunDot = max(0.0, dot(dir, normalize(sunPos)));
        color += sunColor * pow(sunDot, 64.0) * 0.6;
        color += sunColor * pow(sunDot, 8.0) * 0.15;

        // 구름 (프로시저럴 노이즈 느낌)
        float cloud = sin(dir.x * 8.0 + dir.z * 6.0) * 0.5 + 0.5;
        cloud *= sin(dir.x * 3.0 - dir.z * 4.0) * 0.5 + 0.5;
        cloud = smoothstep(0.4, 0.7, cloud);
        color = mix(color, vec3(1.0), cloud * 0.25 * smoothstep(0.0, 0.5, dir.y));

        gl_FragColor = vec4(color, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  return sky;
}
