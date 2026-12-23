import type { SpringBoneExtendedColliderShapeCapsule } from './SpringBoneExtendedColliderShapeCapsule';
import type { SpringBoneExtendedColliderShapePlane } from './SpringBoneExtendedColliderShapePlane';
import type { SpringBoneExtendedColliderShapeSphere } from './SpringBoneExtendedColliderShapeSphere';

/**
 * The shape of the collider. One of sphere, capsule, or plane is defined.
 */
export type SpringBoneExtendedColliderShape = {
  extensions?: { [name: string]: any };
  extras?: any;
} & (
  | { sphere: SpringBoneExtendedColliderShapeSphere; capsule?: never; plane?: never }
  | { sphere?: never; capsule: SpringBoneExtendedColliderShapeCapsule; plane?: never }
  | { sphere?: never; capsule?: never; plane: SpringBoneExtendedColliderShapePlane }
);
