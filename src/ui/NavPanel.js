/**
 * src/ui/NavPanel.js
 * Scene selector sidebar.
 * Calls back when the user selects a new scene.
 */

export class NavPanel {
  /**
   * @param {function} onSceneSelect — called with (sceneId: string)
   */
  constructor(onSceneSelect) {
    this._onSelect = onSceneSelect ?? (() => {});
    this._activeId = 'galactic';
    this._buttons  = document.querySelectorAll('.nav-btn[data-scene]');
    this._bind();
  }

  _bind() {
    this._buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const scene = btn.dataset.scene;
        this.setActive(scene);
        this._onSelect(scene);
      });
    });
  }

  /** Programmatically set the active scene highlight. */
  setActive(sceneId) {
    this._activeId = sceneId;
    this._buttons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.scene === sceneId);
    });
  }

  get activeScene() { return this._activeId; }
}
