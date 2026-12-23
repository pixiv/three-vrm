import * as THREE from 'three/webgpu';
import { EPSILON, float, Fn, positionViewDirection } from 'three/tsl';
import { normalViewCompat } from './normalViewCompat.js';

export const mtoonParametricRim = Fn(
  ({
    parametricRimLift,
    parametricRimFresnelPower,
    parametricRimColor,
  }: {
    parametricRimLift: THREE.Node<'float'>;
    parametricRimFresnelPower: THREE.Node<'float'>;
    parametricRimColor: THREE.Node<'vec3'>;
  }) => {
    const dotNV = normalViewCompat.dot(positionViewDirection);

    const rim = float(1.0).sub(dotNV).add(parametricRimLift).clamp().pow(parametricRimFresnelPower.max(EPSILON));

    return rim.mul(parametricRimColor);
  },
);
