import type { SpringBoneColliderSphere } from './SpringBoneColliderSphere';
import type { SpringBoneColliderCapsule } from './SpringBoneColliderCapsule';

/**
 * Shape of collider. Have one of sphere and capsule
 */
export type SpringBoneColliderShape = {
  extensions?: { [name: string]: any };
  extras?: any;
} & ({ sphere: SpringBoneColliderSphere; capsule?: never } | { sphere?: never; capsule: SpringBoneColliderCapsule });
