/**
 * src/shaders/accretionVertex.glsl.js
 * Vertex shader for the black hole accretion disk.
 * Passes radial distance and azimuth angle to the fragment shader.
 */
export const accretionVertexShader = /* glsl */`
  varying vec2 vUv;
  varying float vRadius;
  varying float vAngle;

  void main() {
    vUv = uv;
    // Radius in object space (disk lies in XZ plane)
    vRadius = length(position.xz);
    vAngle  = atan(position.z, position.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
