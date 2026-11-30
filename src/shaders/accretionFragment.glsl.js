/**
 * src/shaders/accretionFragment.glsl.js
 * Fragment shader for accretion disk.
 * - Temperature gradient T(r) ∝ r^(-3/4): blue-white inner → orange-red outer
 * - Special-relativistic Doppler boost: I_obs = I_emit * (1 + β·cosφ)^4
 *   where β = v/c ≈ sqrt(GM/rc²) — approximated here via vRadius
 */
export const accretionFragmentShader = /* glsl */`
  uniform float uTime;
  uniform float uInnerRadius;
  uniform float uOuterRadius;

  varying float vRadius;
  varying float vAngle;

  // Blackbody-ish color ramp: hot (blue-white) → warm (yellow) → cool (red)
  vec3 blackbodyColor(float t) {
    // t in [0,1]: 0 = coolest (outer), 1 = hottest (inner)
    vec3 cool  = vec3(0.8, 0.15, 0.05);
    vec3 warm  = vec3(1.0, 0.65, 0.1);
    vec3 hot   = vec3(0.9, 0.95, 1.0);
    if (t < 0.5) return mix(cool, warm, t * 2.0);
    return mix(warm, hot, (t - 0.5) * 2.0);
  }

  void main() {
    float span = uOuterRadius - uInnerRadius;
    if (span <= 0.0) discard;

    // Normalised radius: 0 at inner edge, 1 at outer
    float rNorm = (vRadius - uInnerRadius) / span;
    rNorm = clamp(rNorm, 0.0, 1.0);

    // Temperature parameter: hotter at smaller radii — T ∝ r^(-3/4)
    // Map: rNorm=0 → t=1 (hottest), rNorm=1 → t=0 (coolest)
    float t = pow(1.0 - rNorm, 0.75);

    vec3 color = blackbodyColor(t);

    // Orbital speed β ≈ sqrt(0.5 * rNorm_inner / rNorm)  (crude Keplerian approx)
    float beta  = 0.3 * sqrt(max(1.0 - rNorm, 0.01));
    // Rotating disk: angular velocity introduces animated Doppler bands
    float phi   = vAngle + uTime * (0.4 / max(rNorm * rNorm, 0.01));
    // Doppler boost: I_obs = I_emit * (1 + β cosφ)^4
    float doppler = pow(1.0 + beta * cos(phi), 4.0);
    doppler = clamp(doppler, 0.1, 6.0);

    // Fade-out toward outer edge
    float edgeFade = 1.0 - smoothstep(0.75, 1.0, rNorm);
    // Fade-in from inner edge (ISCO boundary)
    float innerFade = smoothstep(0.0, 0.08, rNorm);

    float alpha = edgeFade * innerFade * clamp(t * 1.5, 0.0, 1.0);

    gl_FragColor = vec4(color * doppler, alpha);
  }
`;
