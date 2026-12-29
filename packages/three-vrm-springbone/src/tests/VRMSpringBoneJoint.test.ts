import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { VRMSpringBoneJoint } from '../VRMSpringBoneJoint.js';
import { VRMSpringBoneManager } from '../VRMSpringBoneManager.js';
import './matchers/toBeCloseToVector3.js';

describe('VRMSpringBoneJoint', () => {
  it('lets the bone be moved by users after the joint is deleted from the manager', () => {
    const bone = new THREE.Object3D();
    const tail = new THREE.Object3D();
    tail.position.set(0.0, -1.0, 0.0);
    bone.add(tail);

    const joint = new VRMSpringBoneJoint(bone, tail);
    const manager = new VRMSpringBoneManager();
    manager.addJoint(joint);
    manager.setInitState();
    manager.update(1.0 / 60.0);

    manager.deleteJoint(joint);
    bone.rotation.set(0.0, 0.0, 0.5 * Math.PI);

    expect(tail.getWorldPosition(new THREE.Vector3())).toBeCloseToVector3(new THREE.Vector3(1.0, 0.0, 0.0));
  });
});
