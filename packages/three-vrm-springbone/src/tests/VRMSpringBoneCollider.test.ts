import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { VRMSpringBoneCollider } from '../VRMSpringBoneCollider.js';
import { VRMSpringBoneColliderShapeSphere } from '../VRMSpringBoneColliderShapeSphere.js';
import { VRMSpringBoneJoint } from '../VRMSpringBoneJoint.js';
import { VRMSpringBoneManager } from '../VRMSpringBoneManager.js';
import './matchers/toBeCloseToVector3.js';

describe('VRMSpringBoneCollider', () => {
  it('updates colliderMatrix along with the world matrix of the scene', () => {
    const scene = new THREE.Object3D();
    scene.position.set(1.0, 0.0, 0.0);
    const collider = new VRMSpringBoneCollider(
      new VRMSpringBoneColliderShapeSphere({ offset: new THREE.Vector3(0.0, 0.0, 3.0) }),
    );
    collider.position.set(0.0, 2.0, 0.0);
    scene.add(collider);

    scene.updateMatrixWorld();

    const position = new THREE.Vector3().setFromMatrixPosition(collider.colliderMatrix);
    expect(position).toBeCloseToVector3(new THREE.Vector3(1.0, 2.0, 3.0));
  });

  it('collides with a joint when it is added after the first update of the manager', () => {
    const scene = new THREE.Object3D();
    const bone = new THREE.Object3D();
    const tail = new THREE.Object3D();
    bone.position.set(0.0, 1.0, 0.0);
    tail.position.set(0.0, -0.2, 0.0);
    scene.add(bone);
    bone.add(tail);
    scene.updateMatrixWorld();

    const joint = new VRMSpringBoneJoint(bone, tail, { hitRadius: 0.02 });
    const manager = new VRMSpringBoneManager();
    manager.addJoint(joint);
    manager.setInitState();
    manager.update(1.0 / 60.0);

    const collider = new VRMSpringBoneCollider(new VRMSpringBoneColliderShapeSphere({ radius: 0.1 }));
    collider.position.set(0.05, 0.8, 0.0);
    scene.add(collider);
    joint.colliderGroups.push({ colliders: [collider] });

    for (let i = 0; i < 60; i++) {
      scene.updateMatrixWorld(); // the renderer does this every frame
      manager.update(1.0 / 60.0);
    }

    const distance = tail.getWorldPosition(new THREE.Vector3()).distanceTo(collider.position);
    expect(distance).toBeCloseTo(0.12); // radius + hitRadius
  });
});
