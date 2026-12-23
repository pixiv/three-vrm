import { AimConstraint } from './AimConstraint';
import { RollConstraint } from './RollConstraint';
import type { RotationConstraint } from './RotationConstraint';

/**
 * An object contains one of constraints.
 */
export type Constraint = {
  extensions?: { [name: string]: any };
  extras?: any;
} & (
  | { roll: RollConstraint; aim?: never; rotation?: never }
  | { roll?: never; aim: AimConstraint; rotation?: never }
  | { roll?: never; aim?: never; rotation: RotationConstraint }
);
