import { combineMorphs } from './combineMorphs.js';
import { combineSkeletons } from './combineSkeletons.js';
import { deepDispose } from './deepDispose.js';
import { removeUnnecessaryJoints } from './removeUnnecessaryJoints.js';
import { removeUnnecessaryVertices } from './removeUnnecessaryVertices.js';
import { rotateVRM0 } from './rotateVRM0.js';
export declare class VRMUtils {
    private constructor();
    static combineMorphs: typeof combineMorphs;
    static combineSkeletons: typeof combineSkeletons;
    static deepDispose: typeof deepDispose;
    static removeUnnecessaryJoints: typeof removeUnnecessaryJoints;
    static removeUnnecessaryVertices: typeof removeUnnecessaryVertices;
    static rotateVRM0: typeof rotateVRM0;
}
