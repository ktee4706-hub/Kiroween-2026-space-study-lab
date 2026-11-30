/**
 * src/modules/SpacetimeGrid.js
 * Deformable rubber-sheet mesh representing gravitational potential.
 * Vertex Y-displacement: y = -k * Σ M_i / |r - r_i|
 * k is a display scale factor (dimensionless) — not physical SI.
 */

import * as THREE from '../../vendor/three.module.min.js';

const GRID_SIZE      = 60;    // Three.js scene units (side length)
const GRID_SEGMENTS  = 80;    // mesh subdivisions per side
const DEFORM_K       = 0.08;  // display scale constant
const SINGULARITY_CLAMP = 0.5; // minimum r to avoid division by zero (scene units)

export class SpacetimeGrid {
  constructor() {
    this._masses   = []; // [{ x, z, mass_norm }]  (mass_norm = M / M_SUN, capped)
    this._visible  = false;
    this._geometry = null;
    this._mesh     = null;
    this._group    = new THREE.Group();
    this._build();
  }

  _build() {
    this._geometry = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, GRID_SEGMENTS, GRID_SEGMENTS);
    // Rotate to lie in the XZ plane (Y-up world)
    this._geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshBasicMaterial({
      color:       0x00E5FF,
      wireframe:   true,
      transparent: true,
      opacity:     0.35,
    });

    this._mesh = new THREE.Mesh(this._geometry, material);
    this._mesh.renderOrder = -1; // render behind objects
    this._mesh.visible     = false;
    this._group.add(this._mesh);
  }

  get object3D() { return this._group; }

  /** Show or hide the grid. */
  setVisible(visible) {
    this._visible     = visible;
    this._mesh.visible = visible;
  }

  get visible() { return this._visible; }

  /**
   * Register mass sources for deformation.
   * @param {Array<{x: number, z: number, mass_norm: number}>} masses
   *   mass_norm: mass in solar masses (capped at display max)
   */
  setMasses(masses) {
    this._masses = masses;
  }

  /** Update vertex positions each frame. */
  update() {
    if (!this._visible) return;

    const pos = this._geometry.attributes.position;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);

      let displacement = 0;
      for (const m of this._masses) {
        const dx = vx - m.x;
        const dz = vz - m.z;
        const r  = Math.max(Math.sqrt(dx * dx + dz * dz), SINGULARITY_CLAMP);
        // Gravitational potential well: depth ∝ M/r
        displacement -= DEFORM_K * Math.min(m.mass_norm, 500) / r;
      }

      // Clamp to avoid extreme visual spikes
      pos.setY(i, Math.max(displacement, -GRID_SIZE * 0.4));
    }

    pos.needsUpdate = true;
    this._geometry.computeVertexNormals();
  }

  /** Dispose GPU resources when switching scenes. */
  dispose() {
    this._geometry.dispose();
    this._mesh.material.dispose();
  }
}
