import * as THREE from 'three';

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
] as const;

export interface SharedResourceRegistry {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
}

/**
 * Recursively disposes GPU geometries, materials, and textures attached to an Object3D,
 * skipping any explicitly registered shared caches.
 */
export function disposeObject3D(
  root: THREE.Object3D,
  shared?: SharedResourceRegistry,
): { geometriesDisposed: number; materialsDisposed: number } {
  let geometriesDisposed = 0;
  let materialsDisposed = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !shared?.geometries.has(mesh.geometry)) {
      mesh.geometry.dispose();
      geometriesDisposed += 1;
    }

    const matProp = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (!matProp) return;

    const materials = Array.isArray(matProp) ? matProp : [matProp];
    for (const mat of materials) {
      if (shared?.materials.has(mat)) continue;

      const record = mat as unknown as Record<string, unknown>;
      for (const slot of TEXTURE_SLOTS) {
        const tex = record[slot];
        if (tex instanceof THREE.Texture) {
          tex.dispose();
        }
      }

      mat.dispose();
      materialsDisposed += 1;
    }
  });

  return { geometriesDisposed, materialsDisposed };
}
