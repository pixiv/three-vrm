import * as THREE from 'three';
import { VRMHumanBoneName, VRMHumanBones } from './index.js';
import { VRMHumanBoneList } from './VRMHumanBoneList.js';
import { VRMHumanBoneParentMap } from './VRMHumanBoneParentMap.js';
import { VRMRig } from './VRMRig.js';

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _mat4A = new THREE.Matrix4();

interface BoneRestTransform {
  rawPosition: THREE.Vector3;
  normalizedPosition: THREE.Vector3;
  rawRotation: THREE.Quaternion;
  rawParentWorldRotation: THREE.Quaternion;
  worldToRawParent: THREE.Matrix3;
  rawWorldAxes: THREE.Matrix4;
}

/**
 * A humanoid rig with world-aligned rest axes that drives the raw VRM bones.
 */
export class VRMHumanoidRig extends VRMRig {
  /**
   * Build a hierarchy of normalized bones with world-aligned rest axes.
   * Each bone keeps its raw rest joint position relative to its nearest available humanoid ancestor.
   */
  private static _buildNormalizedRig(modelRig: VRMRig): { rigBones: VRMHumanBones; root: THREE.Object3D } {
    const root = new THREE.Object3D();
    root.name = 'VRMHumanoidRig';

    const rigBones: Partial<VRMHumanBones> = {};
    for (const boneName of VRMHumanBoneList) {
      const rawBone = modelRig.getBoneNode(boneName);
      if (!rawBone) {
        continue;
      }

      // Find the nearest parent humanoid bone that exists in the rig
      let parentName = VRMHumanBoneParentMap[boneName];
      while (parentName != null && !rigBones[parentName]) {
        parentName = VRMHumanBoneParentMap[parentName];
      }

      rawBone.updateWorldMatrix(true, false);

      // Create a normalized bone and add to the hierarchy
      const normalizedBone = new THREE.Object3D();
      normalizedBone.name = 'Normalized_' + rawBone.name;
      normalizedBone.position.setFromMatrixPosition(rawBone.matrixWorld);
      if (parentName != null) {
        const rawHumanoidParent = modelRig.getBoneNode(parentName)!;
        normalizedBone.position.sub(_v3A.setFromMatrixPosition(rawHumanoidParent.matrixWorld));
        rigBones[parentName]!.node.add(normalizedBone);
      } else {
        root.add(normalizedBone);
      }
      rigBones[boneName] = { node: normalizedBone };
    }

    return { rigBones: rigBones as VRMHumanBones, root };
  }

  /**
   * Capture the rest transforms used to transfer the normalized pose to the raw bones.
   *
   * Call after {@link _buildNormalizedRig}, which updates the raw bones' world matrices.
   */
  private static _captureRestTransforms(
    modelRig: VRMRig,
    rigBones: VRMHumanBones,
  ): Partial<Record<VRMHumanBoneName, BoneRestTransform>> {
    const restTransforms: Partial<Record<VRMHumanBoneName, BoneRestTransform>> = {};
    for (const boneName of VRMHumanBoneList) {
      const rawBone = modelRig.getBoneNode(boneName);
      if (!rawBone) {
        continue;
      }

      // The raw world matrices were updated when building the normalized rig
      // Store the rest transform of the raw bone's direct parent, which may be a non-humanoid node
      const rawParentWorldRotation = new THREE.Quaternion();
      const worldToRawParent = new THREE.Matrix3();
      const rawParent = rawBone.parent;
      if (rawParent) {
        rawParent.matrixWorld.decompose(_v3A, rawParentWorldRotation, _v3B);
        worldToRawParent.setFromMatrix4(rawParent.matrixWorld).invert();
      }

      restTransforms[boneName] = {
        rawPosition: rawBone.position.clone(),
        normalizedPosition: rigBones[boneName]!.node.position.clone(),
        rawRotation: rawBone.quaternion.clone(),
        rawParentWorldRotation,
        worldToRawParent,
        rawWorldAxes: new THREE.Matrix4().extractRotation(rawBone.matrixWorld),
      };
    }

    return restTransforms;
  }

  public readonly original: VRMRig;
  public readonly root: THREE.Object3D;
  private readonly _restTransforms: Partial<Record<VRMHumanBoneName, BoneRestTransform>>;

  public constructor(humanoid: VRMRig) {
    const { rigBones, root } = VRMHumanoidRig._buildNormalizedRig(humanoid);
    const restTransforms = VRMHumanoidRig._captureRestTransforms(humanoid, rigBones);

    super(rigBones);

    this.original = humanoid;
    this.root = root;
    this._restTransforms = restTransforms;
  }

  /**
   * Transfer the normalized pose to the raw humanoid bones.
   */
  public update(): void {
    for (const boneName of VRMHumanBoneList) {
      const rawBone = this.original.getBoneNode(boneName);
      if (!rawBone) {
        continue;
      }

      const normalizedBone = this.getBoneNode(boneName)!;
      const rest = this._restTransforms[boneName]!;

      // Transfer the translation
      if (boneName === 'hips') {
        // Place both hips at the same world position
        const hipsPosition = normalizedBone.getWorldPosition(_v3A);
        const rawParent = rawBone.parent;
        if (rawParent) {
          rawParent.updateWorldMatrix(true, false);
          hipsPosition.applyMatrix4(_mat4A.copy(rawParent.matrixWorld).invert());
        }
        rawBone.position.copy(hipsPosition);
      } else {
        // Transfer the relative translation from the rest
        const translation = _v3A.subVectors(normalizedBone.position, rest.normalizedPosition);
        translation.applyMatrix3(rest.worldToRawParent);
        rawBone.position.copy(rest.rawPosition).add(translation);
      }

      // Transfer the rotation
      const rawParentRotation = rest.rawParentWorldRotation;
      const inverseRawParentRotation = _quatA.copy(rawParentRotation).invert();
      rawBone.quaternion
        .copy(inverseRawParentRotation)
        .multiply(normalizedBone.quaternion)
        .multiply(rawParentRotation)
        .multiply(rest.rawRotation);

      // Transfer the scale
      const { x, y, z } = normalizedBone.scale;
      if (x === y && y === z) {
        // If the scale is uniform, set it directly
        rawBone.scale.setScalar(x);
      } else {
        // Otherwise, approximate non-uniform scale using raw rest axes
        const scaledAxes = _mat4A.makeScale(x, y, z).multiply(rest.rawWorldAxes);
        rawBone.scale.setFromMatrixScale(scaledAxes);
      }

      const restScale = this.original.restPose[boneName]?.scale;
      if (restScale) {
        rawBone.scale.multiply(_v3A.fromArray(restScale));
      }
    }
  }
}
