import * as THREE from "three";

/** Compile the actual offscreen scene and effect variants without drawing them. */
export async function prepareSundialPrograms(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera,
  target: THREE.WebGLRenderTarget, materials: THREE.Material[], textures: THREE.Texture[],
) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
  const effects = new THREE.Scene();
  effects.add(new THREE.Mesh(geometry, materials));
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const previous = renderer.getRenderTarget();
  try {
    let pending: Promise<unknown>;
    try {
      // Offscreen programs differ from the screen's tone-mapping/color variant.
      renderer.setRenderTarget(target);
      pending = Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(effects, quadCamera)]);
    } finally {
      renderer.setRenderTarget(previous);
    }
    for (const texture of new Set(textures)) {
      renderer.initTexture(texture);
      // Give the loading UI an opportunity to paint between atlas uploads.
      await new Promise<void>(resolve => window.setTimeout(resolve, 0));
    }
    await pending;
  } finally {
    geometry.dispose();
  }
}

/** A submitted first frame is not proof that the GPU has finished drawing it. */
export function createSundialReadiness(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  let frames = 0;
  let fence: WebGLSync | null = null;
  let ready = false;
  return {
    rendered() {
      if (ready || gl.isContextLost()) return ready;
      if (++frames < 3) return false;
      if (!("fenceSync" in gl)) { ready = true; return true; }
      if (!fence) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        return false;
      }
      const result = gl.clientWaitSync(fence, 0, 0);
      if (result !== gl.ALREADY_SIGNALED && result !== gl.CONDITION_SATISFIED) return false;
      gl.deleteSync(fence);
      fence = null;
      ready = true;
      return true;
    },
    dispose() { if (fence && "deleteSync" in gl) gl.deleteSync(fence); fence = null; },
  };
}
