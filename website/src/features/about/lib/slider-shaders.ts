export const vertexShader = `
      attribute vec2 position;
      varying vec2 vUv;
      void main() {
        vUv = position * 0.5 + 0.5;
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;

export const fragmentShader = `
      precision highp float;
      uniform sampler2D uTexture1, uTexture2;
      uniform float uProgress;
      uniform float uTexture2CropScale;
      uniform vec2 uResolution, uTexture1Size, uTexture2Size;
      uniform float uSpeedMultiplier, uDistortionStrength;
      uniform float uGlassRefractionStrength, uGlassChromaticAberration, uGlassBubbleClarity, uGlassEdgeGlow, uGlassLiquidFlow;
      varying vec2 vUv;

      vec2 getCoverUV(vec2 uv, vec2 textureSize) {
        vec2 s = uResolution / textureSize;
        float scale = max(s.x, s.y);
        vec2 scaledSize = textureSize * scale;
        vec2 offset = (uResolution - scaledSize) * 0.5;
        return (uv * uResolution - offset) / scaledSize;
      }

      vec4 glassEffect(vec2 uv, float progress) {
        float time = progress * 5.0 * uSpeedMultiplier;
        vec2 uv1 = getCoverUV(uv, uTexture1Size);
        vec2 uv2 = getCoverUV(uv, uTexture2Size);
        float maxR = length(uResolution) * 0.85;
        float br = progress * maxR;
        vec2 p = uv * uResolution;
        vec2 c = uResolution * 0.5;
        float d = length(p - c);
        float nd = d / max(br, 0.001);
        float param = 1.0 - smoothstep(br - 3.0, br + 3.0, d);
        if (param == 0.0 || progress == 0.0) return texture2D(uTexture1, uv1);
        float ro = 0.08 * uGlassRefractionStrength * uDistortionStrength * pow(smoothstep(0.3 * uGlassBubbleClarity, 1.0, nd), 1.5);
        vec2 cropScale = vec2(uTexture2CropScale, 1.0);
        vec2 dir = (d > 0.0) ? (p - c) / d * cropScale : vec2(0.0);
        vec2 distUV = uv2 - dir * ro;
        distUV += cropScale * vec2(sin(time + nd * 10.0), cos(time * 0.8 + nd * 8.0)) * 0.015 * uGlassLiquidFlow * uSpeedMultiplier * nd * param;
        float ca = 0.02 * uGlassChromaticAberration * pow(smoothstep(0.3, 1.0, nd), 1.2);
        vec4 img = vec4(
          texture2D(uTexture2, distUV + dir * ca * 1.2).r,
          texture2D(uTexture2, distUV + dir * ca * 0.2).g,
          texture2D(uTexture2, distUV - dir * ca * 0.8).b,
          1.0
        );
        if (uGlassEdgeGlow > 0.0) {
          float rim = smoothstep(0.95, 1.0, nd) * (1.0 - smoothstep(1.0, 1.01, nd));
          img.rgb += rim * 0.12 * uGlassEdgeGlow;
        }
        if (progress > 0.95) {
          img = mix(img, texture2D(uTexture2, uv2), (progress - 0.95) / 0.05);
        }
        if (param == 1.0) return img;
        return mix(texture2D(uTexture1, uv1), img, param);
      }

      void main() {
        gl_FragColor = glassEffect(vUv, uProgress);
      }
    `;
