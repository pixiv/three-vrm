import type * as V0VRM from '@pixiv/types-vrm-0.0';
import type * as V1SpringBoneSchema from '@pixiv/types-vrmc-springbone-1.0';
import type * as SpringBoneExtendedColliderSchema from '@pixiv/types-vrmc-springbone-extended-collider-1.0';
import type * as SpringBoneLimitSchema from '@pixiv/types-vrmc-springbone-limit-1.0';
import * as THREE from 'three';
import type { GLTF, GLTFLoaderPlugin, GLTFParser } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMSpringBoneColliderHelper, VRMSpringBoneJointHelper } from './helpers/index.js';
import { VRMSpringBoneCollider } from './VRMSpringBoneCollider.js';
import type { VRMSpringBoneColliderGroup } from './VRMSpringBoneColliderGroup.js';
import { VRMSpringBoneColliderShapeCapsule } from './VRMSpringBoneColliderShapeCapsule.js';
import { VRMSpringBoneColliderShapeSphere } from './VRMSpringBoneColliderShapeSphere.js';
import { VRMSpringBoneJoint } from './VRMSpringBoneJoint.js';
import type { VRMSpringBoneLoaderPluginOptions } from './VRMSpringBoneLoaderPluginOptions.js';
import { VRMSpringBoneManager } from './VRMSpringBoneManager.js';
import type { VRMSpringBoneJointSettings } from './VRMSpringBoneJointSettings.js';
import { GLTF as GLTFSchema } from '@gltf-transform/core';
import { VRMSpringBoneColliderShapePlane } from './VRMSpringBoneColliderShapePlane.js';
import { VRMSpringBoneLimit } from './VRMSpringBoneLimit.js';
import { VRMSpringBoneLimitCone } from './VRMSpringBoneLimitCone.js';
import { VRMSpringBoneLimitHelper } from './helpers/VRMSpringBoneLimitHelper.js';
import { VRMSpringBoneLimitHinge } from './VRMSpringBoneLimitHinge.js';
import { VRMSpringBoneLimitSpherical } from './VRMSpringBoneLimitSpherical.js';

const EXTENSION_NAME_EXTENDED_COLLIDER = 'VRMC_springBone_extended_collider';
const EXTENSION_NAME_LIMIT = 'VRMC_springBone_limit';

/**
 * Possible spec versions it recognizes.
 */
const POSSIBLE_SPEC_VERSIONS = new Set(['1.0', '1.0-beta']);

/**
 * Possible spec versions of `VRMC_springBone_extended_collider` it recognizes.
 */
const POSSIBLE_SPEC_VERSIONS_EXTENDED_COLLIDERS = new Set(['1.0']);

/**
 * Possible spec versions of `VRMC_springBone_limit` it recognizes.
 */
const POSSIBLE_SPEC_VERSIONS_LIMIT = new Set(['1.0', '1.0-draft']);

export class VRMSpringBoneLoaderPlugin implements GLTFLoaderPlugin {
  public static readonly EXTENSION_NAME = 'VRMC_springBone';

  /**
   * Specify an Object3D to add {@link VRMSpringBoneJointHelper} s.
   * If not specified, helper will not be created.
   * If `renderOrder` is set to the root, helpers will copy the same `renderOrder` .
   */
  public jointHelperRoot?: THREE.Object3D;

  /**
   * Specify an Object3D to add {@link VRMSpringBoneColliderHelper} s.
   * If not specified, helper will not be created.
   * If `renderOrder` is set to the root, helpers will copy the same `renderOrder` .
   */
  public colliderHelperRoot?: THREE.Object3D;

  /**
   * Specify an Object3D to add {@link VRMSpringBoneLimitHelper} s.
   * If not specified, helper will not be created.
   * If `renderOrder` is set to the root, helpers will copy the same `renderOrder` .
   */
  public limitHelperRoot?: THREE.Object3D;

  /**
   * If true, load colliders defined in `VRMC_springBone_extended_collider`.
   * Set to `false` to disable loading extended colliders and use the fallback behavior.
   * `true` by default.
   */
  public useExtendedColliders: boolean;

  /**
   * If true, load limits defined in `VRMC_springBone_limit`.
   * Set to `false` to disable loading limits and use the fallback behavior.
   * `true` by default.
   */
  public useLimits: boolean;

  public readonly parser: GLTFParser;

  public get name(): string {
    return VRMSpringBoneLoaderPlugin.EXTENSION_NAME;
  }

  public constructor(parser: GLTFParser, options?: VRMSpringBoneLoaderPluginOptions) {
    this.parser = parser;

    this.jointHelperRoot = options?.jointHelperRoot;
    this.colliderHelperRoot = options?.colliderHelperRoot;
    this.limitHelperRoot = options?.limitHelperRoot;
    this.useExtendedColliders = options?.useExtendedColliders ?? true;
    this.useLimits = options?.useLimits ?? true;
  }

  public async afterRoot(gltf: GLTF): Promise<void> {
    gltf.userData.vrmSpringBoneManager = await this._import(gltf);
  }

  /**
   * Import spring bones from a GLTF and return a {@link VRMSpringBoneManager}.
   * It might return `null` instead when it does not need to be created or something go wrong.
   *
   * @param gltf A parsed result of GLTF taken from GLTFLoader
   */
  private async _import(gltf: GLTF): Promise<VRMSpringBoneManager | null> {
    const v1Result = await this._v1Import(gltf);
    if (v1Result != null) {
      return v1Result;
    }

    const v0Result = await this._v0Import(gltf);
    if (v0Result != null) {
      return v0Result;
    }

    return null;
  }

  private async _v1Import(gltf: GLTF): Promise<VRMSpringBoneManager | null> {
    const json = gltf.parser.json as GLTFSchema.IGLTF;

    // early abort if it doesn't use spring bones
    const isSpringBoneUsed = json.extensionsUsed?.indexOf(VRMSpringBoneLoaderPlugin.EXTENSION_NAME) !== -1;
    if (!isSpringBoneUsed) {
      return null;
    }

    const manager = new VRMSpringBoneManager();

    const threeNodes: THREE.Object3D[] = await gltf.parser.getDependencies('node');

    const extension = json.extensions?.[VRMSpringBoneLoaderPlugin.EXTENSION_NAME] as
      V1SpringBoneSchema.VRMCSpringBone | undefined;
    if (!extension) {
      return null;
    }

    const specVersion = extension.specVersion;
    if (!POSSIBLE_SPEC_VERSIONS.has(specVersion)) {
      console.warn(
        `VRMSpringBoneLoaderPlugin: Unknown ${VRMSpringBoneLoaderPlugin.EXTENSION_NAME} specVersion "${specVersion}"`,
      );
      return null;
    }

    const colliders = extension.colliders?.map((schemaCollider, iCollider) => {
      const node = threeNodes[schemaCollider.node!];

      // Some models put `-1` to the node index of colliders
      if (node == null) {
        console.warn(
          `VRMSpringBoneLoaderPlugin: The collider #${iCollider} attempted to reference a node #${schemaCollider.node} but not found. Skipping the collider`,
        );
        return null;
      }

      const schemaShape = schemaCollider.shape!;

      // TODO: separate into several functions

      const schemaExCollider: SpringBoneExtendedColliderSchema.VRMCSpringBoneExtendedCollider | undefined =
        schemaCollider.extensions?.[EXTENSION_NAME_EXTENDED_COLLIDER];

      if (this.useExtendedColliders && schemaExCollider != null) {
        const specVersionExCollider = schemaExCollider.specVersion;
        if (!POSSIBLE_SPEC_VERSIONS_EXTENDED_COLLIDERS.has(specVersionExCollider)) {
          console.warn(
            `VRMSpringBoneLoaderPlugin: Unknown ${EXTENSION_NAME_EXTENDED_COLLIDER} specVersion "${specVersionExCollider}". Fallbacking to the ${VRMSpringBoneLoaderPlugin.EXTENSION_NAME} definition`,
          );
        } else {
          const schemaExShape = schemaExCollider.shape!;
          if (schemaExShape.sphere) {
            return this._importSphereCollider(node, {
              offset: new THREE.Vector3().fromArray(schemaExShape.sphere.offset ?? [0.0, 0.0, 0.0]),
              radius: schemaExShape.sphere.radius ?? 0.0,
              inside: schemaExShape.sphere.inside ?? false,
            });
          } else if (schemaExShape.capsule) {
            return this._importCapsuleCollider(node, {
              offset: new THREE.Vector3().fromArray(schemaExShape.capsule.offset ?? [0.0, 0.0, 0.0]),
              radius: schemaExShape.capsule.radius ?? 0.0,
              tail: new THREE.Vector3().fromArray(schemaExShape.capsule.tail ?? [0.0, 0.0, 0.0]),
              inside: schemaExShape.capsule.inside ?? false,
            });
          } else if (schemaExShape.plane) {
            return this._importPlaneCollider(node, {
              offset: new THREE.Vector3().fromArray(schemaExShape.plane.offset ?? [0.0, 0.0, 0.0]),
              normal: new THREE.Vector3().fromArray(schemaExShape.plane.normal ?? [0.0, 0.0, 1.0]),
            });
          }
        }
      }

      if (schemaShape.sphere) {
        return this._importSphereCollider(node, {
          offset: new THREE.Vector3().fromArray(schemaShape.sphere.offset ?? [0.0, 0.0, 0.0]),
          radius: schemaShape.sphere.radius ?? 0.0,
          inside: false,
        });
      } else if (schemaShape.capsule) {
        return this._importCapsuleCollider(node, {
          offset: new THREE.Vector3().fromArray(schemaShape.capsule.offset ?? [0.0, 0.0, 0.0]),
          radius: schemaShape.capsule.radius ?? 0.0,
          tail: new THREE.Vector3().fromArray(schemaShape.capsule.tail ?? [0.0, 0.0, 0.0]),
          inside: false,
        });
      }

      console.warn(`VRMSpringBoneLoaderPlugin: The collider #${iCollider} has no valid shape. Skipping the collider`);
    });

    const colliderGroups = extension.colliderGroups?.map(
      (schemaColliderGroup, iColliderGroup): VRMSpringBoneColliderGroup => {
        const cols = (schemaColliderGroup.colliders ?? [])
          .map((iCollider) => {
            const col = colliders?.[iCollider];

            if (col == null) {
              console.warn(
                `VRMSpringBoneLoaderPlugin: The collider group #${iColliderGroup} attempted to reference a collider #${iCollider} but not found. Skipping the collider`,
              );
              return null;
            }

            return col;
          })
          .filter((col): col is VRMSpringBoneCollider => col != null);

        return {
          colliders: cols,
          name: schemaColliderGroup.name,
        };
      },
    );

    extension.springs?.forEach((schemaSpring, iSpring) => {
      const schemaJoints = schemaSpring.joints;
      if (schemaJoints == null) {
        console.warn(`VRMSpringBoneLoaderPlugin: The spring #${iSpring} has no joints. Skipping the spring`);
        return;
      }

      // prepare colliders
      const colliderGroupsForSpring = schemaSpring.colliderGroups
        ?.map((iColliderGroup) => {
          const group = colliderGroups?.[iColliderGroup];

          if (group == null) {
            console.warn(
              `VRMSpringBoneLoaderPlugin: The spring #${iSpring} attempted to reference a collider group #${iColliderGroup} but not found. Skipping the collider group`,
            );
            return null;
          }

          return group;
        })
        .filter((group): group is VRMSpringBoneColliderGroup => group != null);

      const center = schemaSpring.center != null ? threeNodes[schemaSpring.center] : undefined;

      let prevSchemaJoint: V1SpringBoneSchema.SpringBoneJoint | undefined;
      schemaJoints.forEach((schemaJoint) => {
        if (prevSchemaJoint) {
          // prepare node
          const nodeIndex = prevSchemaJoint.node;
          const node = threeNodes[nodeIndex];
          const childIndex = schemaJoint.node;
          const child = threeNodes[childIndex];

          // prepare setting
          const setting: Partial<VRMSpringBoneJointSettings> = {
            hitRadius: prevSchemaJoint.hitRadius,
            dragForce: prevSchemaJoint.dragForce ?? 0.5, // the default value defined in the schema
            gravityPower: prevSchemaJoint.gravityPower,
            stiffness: prevSchemaJoint.stiffness,
            gravityDir:
              prevSchemaJoint.gravityDir != null
                ? new THREE.Vector3().fromArray(prevSchemaJoint.gravityDir)
                : undefined,
          };

          // create spring bones
          const joint = this._importJoint(node, child, setting, colliderGroupsForSpring);
          if (center) {
            joint.center = center;
          }

          // import limit
          const limit = this._tryImportLimitFromSchema(joint, prevSchemaJoint);
          if (limit) {
            joint.limit = limit;
          }

          manager.addJoint(joint);
        }

        prevSchemaJoint = schemaJoint;
      });
    });

    // init spring bones
    manager.setInitState();

    return manager;
  }

  private async _v0Import(gltf: GLTF): Promise<VRMSpringBoneManager | null> {
    const json = gltf.parser.json as GLTFSchema.IGLTF;

    // early abort if it doesn't use vrm
    const isVRMUsed = json.extensionsUsed?.indexOf('VRM') !== -1;
    if (!isVRMUsed) {
      return null;
    }

    // early abort if it doesn't have bone groups
    const extension = json.extensions?.['VRM'] as V0VRM.VRM | undefined;
    const schemaSecondaryAnimation = extension?.secondaryAnimation;
    if (!schemaSecondaryAnimation) {
      return null;
    }

    const schemaBoneGroups = schemaSecondaryAnimation?.boneGroups;
    if (!schemaBoneGroups) {
      return null;
    }

    const manager = new VRMSpringBoneManager();

    const threeNodes: THREE.Object3D[] = await gltf.parser.getDependencies('node');

    const colliderGroups = schemaSecondaryAnimation.colliderGroups?.map(
      (schemaColliderGroup, iColliderGroup): VRMSpringBoneColliderGroup | null => {
        const node = threeNodes[schemaColliderGroup.node!];
        if (node == null) {
          console.warn(
            `VRMSpringBoneLoaderPlugin: The collider group #${iColliderGroup} attempted to reference a node #${schemaColliderGroup.node} but not found. Skipping the collider group`,
          );
          return null;
        }

        const colliders = (schemaColliderGroup.colliders ?? []).map((schemaCollider, iCollider) => {
          const offset = new THREE.Vector3(0.0, 0.0, 0.0);
          if (schemaCollider.offset) {
            offset.set(
              schemaCollider.offset.x ?? 0.0,
              schemaCollider.offset.y ?? 0.0,
              schemaCollider.offset.z ? -schemaCollider.offset.z : 0.0, // z is opposite in VRM0.0
            );
          }

          return this._importSphereCollider(node, {
            offset,
            radius: schemaCollider.radius ?? 0.0,
            inside: false,
          });
        });

        return { colliders };
      },
    );

    // import spring bones for each spring bone groups
    schemaBoneGroups?.forEach((schemaBoneGroup, iBoneGroup) => {
      const rootIndices = schemaBoneGroup.bones;
      if (!rootIndices) {
        return;
      }

      rootIndices.forEach((rootIndex) => {
        const root = threeNodes[rootIndex];
        if (root == null) {
          console.warn(
            `VRMSpringBoneLoaderPlugin: The spring bone group #${iBoneGroup} attempted to reference a node #${rootIndex} but not found. Skipping the node`,
          );
          return;
        }

        // prepare setting
        const gravityDir = new THREE.Vector3();
        if (schemaBoneGroup.gravityDir) {
          gravityDir.set(
            schemaBoneGroup.gravityDir.x ?? 0.0,
            schemaBoneGroup.gravityDir.y ?? 0.0,
            schemaBoneGroup.gravityDir.z ?? 0.0,
          );
        } else {
          gravityDir.set(0.0, -1.0, 0.0);
        }

        const center = schemaBoneGroup.center != null ? threeNodes[schemaBoneGroup.center] : undefined;

        const setting: Partial<VRMSpringBoneJointSettings> = {
          hitRadius: schemaBoneGroup.hitRadius,
          dragForce: schemaBoneGroup.dragForce,
          gravityPower: schemaBoneGroup.gravityPower,
          stiffness: schemaBoneGroup.stiffiness,
          gravityDir,
        };

        // prepare colliders
        const colliderGroupsForSpring = schemaBoneGroup.colliderGroups
          ?.map((iColliderGroup) => {
            const group = colliderGroups?.[iColliderGroup];

            if (group == null) {
              console.warn(
                `VRMSpringBoneLoaderPlugin: The spring #${iBoneGroup} attempted to reference a collider group #${iColliderGroup} but not found. Skipping the collider group`,
              );
              return null;
            }

            return group;
          })
          .filter((group): group is VRMSpringBoneColliderGroup => group != null);

        // create spring bones
        root.traverse((node) => {
          const child: THREE.Object3D | null = node.children[0] ?? null;

          const joint = this._importJoint(node, child, setting, colliderGroupsForSpring);
          if (center) {
            joint.center = center;
          }

          manager.addJoint(joint);
        });
      });
    });

    // init spring bones
    gltf.scene.updateMatrixWorld();
    manager.setInitState();

    return manager;
  }

  private _importJoint(
    node: THREE.Object3D,
    child: THREE.Object3D,
    setting?: Partial<VRMSpringBoneJointSettings>,
    colliderGroupsForSpring?: VRMSpringBoneColliderGroup[],
  ): VRMSpringBoneJoint {
    const springBone = new VRMSpringBoneJoint(node, child, setting, colliderGroupsForSpring);

    if (this.jointHelperRoot) {
      const helper = new VRMSpringBoneJointHelper(springBone);
      this.jointHelperRoot.add(helper);
      helper.renderOrder = this.jointHelperRoot.renderOrder;
    }

    return springBone;
  }

  private _importSphereCollider(
    destination: THREE.Object3D,
    params: {
      offset: THREE.Vector3;
      radius: number;
      inside: boolean;
    },
  ): VRMSpringBoneCollider {
    const shape = new VRMSpringBoneColliderShapeSphere(params);

    const collider = new VRMSpringBoneCollider(shape);

    destination.add(collider);

    if (this.colliderHelperRoot) {
      const helper = new VRMSpringBoneColliderHelper(collider);
      this.colliderHelperRoot.add(helper);
      helper.renderOrder = this.colliderHelperRoot.renderOrder;
    }

    return collider;
  }

  private _importCapsuleCollider(
    destination: THREE.Object3D,
    params: {
      offset: THREE.Vector3;
      radius: number;
      tail: THREE.Vector3;
      inside: boolean;
    },
  ): VRMSpringBoneCollider {
    const shape = new VRMSpringBoneColliderShapeCapsule(params);

    const collider = new VRMSpringBoneCollider(shape);

    destination.add(collider);

    if (this.colliderHelperRoot) {
      const helper = new VRMSpringBoneColliderHelper(collider);
      this.colliderHelperRoot.add(helper);
      helper.renderOrder = this.colliderHelperRoot.renderOrder;
    }

    return collider;
  }

  private _importPlaneCollider(
    destination: THREE.Object3D,
    params: {
      offset: THREE.Vector3;
      normal: THREE.Vector3;
    },
  ): VRMSpringBoneCollider {
    const shape = new VRMSpringBoneColliderShapePlane(params);

    const collider = new VRMSpringBoneCollider(shape);

    destination.add(collider);

    if (this.colliderHelperRoot) {
      const helper = new VRMSpringBoneColliderHelper(collider);
      this.colliderHelperRoot.add(helper);
      helper.renderOrder = this.colliderHelperRoot.renderOrder;
    }

    return collider;
  }

  private _importLimitCone(
    joint: VRMSpringBoneJoint,
    params: {
      angle: number;
      rotation?: THREE.Quaternion;
    },
  ): VRMSpringBoneLimitCone {
    const limit = new VRMSpringBoneLimitCone(params);

    if (this.limitHelperRoot) {
      const helper = new VRMSpringBoneLimitHelper(limit, joint);
      this.limitHelperRoot.add(helper);
      helper.renderOrder = this.limitHelperRoot.renderOrder;
    }

    return limit;
  }

  private _importLimitHinge(
    joint: VRMSpringBoneJoint,
    params: {
      angle: number;
      rotation?: THREE.Quaternion;
    },
  ): VRMSpringBoneLimitHinge {
    const limit = new VRMSpringBoneLimitHinge(params);

    if (this.limitHelperRoot) {
      const helper = new VRMSpringBoneLimitHelper(limit, joint);
      this.limitHelperRoot.add(helper);
      helper.renderOrder = this.limitHelperRoot.renderOrder;
    }

    return limit;
  }

  private _importLimitSpherical(
    joint: VRMSpringBoneJoint,
    params: {
      pitch: number;
      yaw: number;
      rotation?: THREE.Quaternion;
    },
  ): VRMSpringBoneLimitSpherical {
    const limit = new VRMSpringBoneLimitSpherical(params);

    if (this.limitHelperRoot) {
      const helper = new VRMSpringBoneLimitHelper(limit, joint);
      this.limitHelperRoot.add(helper);
      helper.renderOrder = this.limitHelperRoot.renderOrder;
    }

    return limit;
  }

  private _tryImportLimitFromSchema(
    joint: VRMSpringBoneJoint,
    schemaJoint: V1SpringBoneSchema.SpringBoneJoint,
  ): VRMSpringBoneLimit | undefined {
    if (!this.useLimits) {
      return undefined;
    }

    const schemaLimit: SpringBoneLimitSchema.VRMCSpringBoneLimit | undefined =
      schemaJoint.extensions?.[EXTENSION_NAME_LIMIT];

    if (schemaLimit != null) {
      const specVersionLimit = schemaLimit.specVersion;
      if (!POSSIBLE_SPEC_VERSIONS_LIMIT.has(specVersionLimit)) {
        console.warn(
          `VRMSpringBoneLoaderPlugin: Unknown ${EXTENSION_NAME_LIMIT} specVersion "${specVersionLimit}". Ignoring the limit`,
        );
      } else {
        if (specVersionLimit === '1.0-draft') {
          console.warn(
            `VRMSpringBoneLoaderPlugin: Using a draft spec version of ${EXTENSION_NAME_LIMIT}: 1.0-draft. Some behaviors may be different. Consider updating the model file.`,
          );
        }

        const schemaLimitLimit = schemaLimit.limit!;
        if (schemaLimitLimit.cone) {
          return this._importLimitCone(joint, {
            angle: schemaLimitLimit.cone.angle,
            rotation: new THREE.Quaternion().fromArray(schemaLimitLimit.cone.rotation ?? [0.0, 0.0, 0.0, 1.0]),
          });
        } else if (schemaLimitLimit.hinge) {
          return this._importLimitHinge(joint, {
            angle: schemaLimitLimit.hinge.angle,
            rotation: new THREE.Quaternion().fromArray(schemaLimitLimit.hinge.rotation ?? [0.0, 0.0, 0.0, 1.0]),
          });
        } else if (schemaLimitLimit.spherical) {
          return this._importLimitSpherical(joint, {
            pitch: schemaLimitLimit.spherical.pitch,
            yaw: schemaLimitLimit.spherical.yaw,
            rotation: new THREE.Quaternion().fromArray(schemaLimitLimit.spherical.rotation ?? [0.0, 0.0, 0.0, 1.0]),
          });
        } else {
          console.warn('VRMSpringBoneLoaderPlugin: Unknown limit type. Ignoring the limit');
          return undefined;
        }
      }
    }
  }
}
