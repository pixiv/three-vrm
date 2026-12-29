import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { VRMSpringBoneJoint } from '../VRMSpringBoneJoint.js';
import { VRMSpringBoneManager } from '../VRMSpringBoneManager.js';

const DELTA = 1.0 / 60.0;
const IDENTITY_ROTATION = new THREE.Quaternion();

describe('VRMSpringBoneManager', () => {
  let scene: THREE.Object3D;
  let head: THREE.Object3D;
  let bones: THREE.Object3D[];
  let manager: VRMSpringBoneManager;

  /**
   * Run the simulation and return the largest rotation of the bones from their initial state, in radians.
   */
  function simulateMaxSwing(): number {
    let maxSwing = 0.0;
    for (let i = 0; i < 60; i++) {
      manager.update(DELTA);
      for (const bone of bones) {
        maxSwing = Math.max(maxSwing, bone.quaternion.angleTo(IDENTITY_ROTATION));
      }
    }
    return maxSwing;
  }

  // scene - head - bones[0] - bones[1] - tail
  beforeEach(() => {
    scene = new THREE.Object3D();
    head = new THREE.Object3D();
    head.position.set(0.0, 1.5, 0.0);
    scene.add(head);

    bones = [new THREE.Object3D(), new THREE.Object3D()];
    const tail = new THREE.Object3D();
    bones[0].position.set(0.0, 0.0, -0.1);
    bones[1].position.set(0.0, -0.1, 0.0);
    tail.position.set(0.0, -0.1, 0.0);
    head.add(bones[0]);
    bones[0].add(bones[1]);
    bones[1].add(tail);

    manager = new VRMSpringBoneManager();
    manager.addJoint(new VRMSpringBoneJoint(bones[0], bones[1]));
    manager.addJoint(new VRMSpringBoneJoint(bones[1], tail));
  });

  describe.each([false, true])('when the presence of a center is %s', (hasCenter) => {
    beforeEach(() => {
      if (hasCenter) {
        manager.joints.forEach((joint) => (joint.center = head));
      }
    });

    it('stays at rest when setInitState is called before the world matrices are updated', () => {
      manager.setInitState();

      expect(simulateMaxSwing()).toBeCloseTo(0.0);
    });

    it('stays at rest when reset is called after the model is moved', () => {
      scene.updateMatrixWorld();
      manager.setInitState();

      scene.position.set(5.0, 0.0, 0.0);
      manager.reset();

      expect(simulateMaxSwing()).toBeCloseTo(0.0);
    });
  });
});
