/**
 * Represents the local transform of a single bone in a pose.
 * Each component is optional.
 */
export interface VRMPoseTransform {
  /**
   * Position of the transform.
   */
  position?: [number, number, number];

  /**
   * Rotation of the transform.
   * Note that it's a quaternion.
   */
  rotation?: [number, number, number, number];

  /**
   * Scale of the transform.
   */
  scale?: [number, number, number];
}
