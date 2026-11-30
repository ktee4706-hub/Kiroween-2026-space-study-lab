/**
 * src/shaders/starVertex.glsl.js
 * Point-sprite star vertex shader.
 * Screen size is clamped so distant stars never disappear below 1 px
 * and nearby ones never go so large they look square.
 */
export const starVertexShader = /* glsl */`
  attribute float size;
  attribute float brightness;
  attribute vec3  color;

  varying float vBrightness;
  varying vec3  vColor;

  void main() {
    vBrightness = brightness;
    vColor      = color;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

    // Distance-attenuated size — 300 / depth gives natural perspective.
    // Clamp: min 1.0 (always at least 1 px wide), max 5.0 (never blocky).
    float dist = -mvPosition.z;
    gl_PointSize = clamp(size * (300.0 / max(dist, 1.0)), 1.0, 5.0);

    gl_Position = projectionMatrix * mvPosition;
  }
`;
