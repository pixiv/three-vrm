import { GLTF, GLTFLoaderPlugin, GLTFParser } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMCoreLoaderPluginOptions } from './VRMCoreLoaderPluginOptions.js';
import { VRMExpressionLoaderPlugin } from './expressions/VRMExpressionLoaderPlugin.js';
import { VRMFirstPersonLoaderPlugin } from './firstPerson/VRMFirstPersonLoaderPlugin.js';
import { VRMHumanoidLoaderPlugin } from './humanoid/VRMHumanoidLoaderPlugin.js';
import { VRMMetaLoaderPlugin } from './meta/VRMMetaLoaderPlugin.js';
import { VRMLookAtLoaderPlugin } from './lookAt/VRMLookAtLoaderPlugin.js';
export declare class VRMCoreLoaderPlugin implements GLTFLoaderPlugin {
    get name(): string;
    readonly parser: GLTFParser;
    readonly expressionPlugin: VRMExpressionLoaderPlugin;
    readonly firstPersonPlugin: VRMFirstPersonLoaderPlugin;
    readonly humanoidPlugin: VRMHumanoidLoaderPlugin;
    readonly lookAtPlugin: VRMLookAtLoaderPlugin;
    readonly metaPlugin: VRMMetaLoaderPlugin;
    constructor(parser: GLTFParser, options?: VRMCoreLoaderPluginOptions);
    afterRoot(gltf: GLTF): Promise<void>;
}
