/**
 * An object which maps a eye gaze point to a node.
 */
export interface LookAt {
  /**
   * Represents a single glTF node represents the eye gaze point.
   */
  node: number;

  /**
   * The position offset of the origin of the LookAt from the humanoid head bone
   */
  offsetFromHeadBone?: number[];

  extensions?: { [name: string]: any };
  extras?: any;
}
