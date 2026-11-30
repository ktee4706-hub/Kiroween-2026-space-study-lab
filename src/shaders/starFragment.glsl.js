/**
 * src/shaders/starFragment.glsl.js
 * Point-sprite star fragment shader.
 * Draws a smooth circular glow — the gl_PointCoord-based radial falloff
 * is what prevents the square-pixel appearance. Any fragment outside
 * a radius of 0.5 is discarded, leaving a perfect circle.
 *
 * Glow profile:
 *   r < 0.15  → bright core (white-tinted)
 *   r < 0.5   → exponential falloff to colour
 *   r >= 0.5  → discard (hard circle boundary, no square artifacts)
 */
export const starFragmentShader = /* glsl */`
  varying float vBrightness;
  varying vec3  vColor;

  void main() {
    // gl_PointCoord is [0,1] across the point sprite quad.
    // Convert to [-1,1] centred, then get radial distance.
    vec2  cen = gl_PointCoord - vec2(0.5);
    float r   = length(cen) * 2.0;   // 0 at centre, 1 at edge of sprite

    // Hard discard outside the circle — eliminates square corners entirely.
    if (r > 1.0) discard;

    // Tight bright core
    float core = exp(-r * r * 8.0);
    // Wider soft halo
    float halo = exp(-r * r * 2.5) * 0.4;

    float alpha = (core + halo) * vBrightness;
    if (alpha < 0.004) discard;

    // Core is slightly white-shifted for realism; outer halo keeps star colour
    vec3 col = mix(vColor, vec3(1.0), core * 0.35);
    gl_FragColor = vec4(col, alpha);
  }
`;
