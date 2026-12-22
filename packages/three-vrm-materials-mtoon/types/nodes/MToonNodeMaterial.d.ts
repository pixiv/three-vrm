import * as THREE from 'three/webgpu';
import { MToonLightingModel } from './MToonLightingModel.js';
import { MToonMaterialOutlineWidthMode } from '../MToonMaterialOutlineWidthMode.js';
import type { MToonColorNode } from './MToonColorNode.js';
import type { MToonNodeMaterialParameters } from './MToonNodeMaterialParameters.js';
/**
 * MToon is a material specification that has various features.
 * The spec and implementation are originally founded for Unity engine and this is a port of the material.
 *
 * This material is a NodeMaterial variant of {@link MToonMaterial}.
 *
 * See: https://github.com/Santarh/MToon
 */
export declare class MToonNodeMaterial extends THREE.NodeMaterial {
    emissiveNode: THREE.Node | null;
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    emissiveIntensity: number;
    emissiveMap: THREE.Texture | null;
    normalMap: THREE.Texture | null;
    normalScale: THREE.Vector2;
    shadeColorFactor: THREE.Color;
    shadeMultiplyTexture: THREE.Texture | null;
    shadingShiftFactor: number;
    shadingShiftTexture: THREE.Texture | null;
    shadingShiftTextureScale: number;
    shadingToonyFactor: number;
    rimLightingMixFactor: number;
    rimMultiplyTexture: THREE.Texture | null;
    matcapFactor: THREE.Color;
    matcapTexture: THREE.Texture | null;
    parametricRimColorFactor: THREE.Color;
    parametricRimLiftFactor: number;
    parametricRimFresnelPowerFactor: number;
    outlineWidthMode: MToonMaterialOutlineWidthMode;
    outlineWidthMultiplyTexture: THREE.Texture | null;
    outlineWidthFactor: number;
    outlineColorFactor: THREE.Color;
    outlineLightingMixFactor: number;
    uvAnimationScrollXSpeedFactor: number;
    uvAnimationScrollYSpeedFactor: number;
    uvAnimationRotationSpeedFactor: number;
    uvAnimationMaskTexture: THREE.Texture | null;
    shadeColorNode: MToonColorNode | null;
    shadingShiftNode: THREE.Node<'float'> | null;
    shadingToonyNode: THREE.Node<'float'> | null;
    rimLightingMixNode: THREE.Node<'float'> | null;
    rimMultiplyNode: MToonColorNode | null;
    matcapNode: MToonColorNode | null;
    parametricRimColorNode: MToonColorNode | null;
    parametricRimLiftNode: THREE.Node<'float'> | null;
    parametricRimFresnelPowerNode: THREE.Node<'float'> | null;
    uvAnimationScrollXOffset: number;
    uvAnimationScrollYOffset: number;
    uvAnimationRotationPhase: number;
    isOutline: boolean;
    private _animatedUVNode;
    customProgramCacheKey(): string;
    /**
     * Readonly boolean that indicates this is a {@link MToonNodeMaterial}.
     */
    get isMToonNodeMaterial(): true;
    constructor(parameters?: MToonNodeMaterialParameters);
    setupLightingModel(): MToonLightingModel;
    setup(builder: THREE.NodeBuilder): void;
    setupDiffuseColor(builder: THREE.NodeBuilder): void;
    setupVariants(): void;
    setupNormal(): THREE.Node<'vec3'>;
    setupNormal(builder?: THREE.NodeBuilder): THREE.Node<'vec3'>;
    setupLighting(builder: THREE.NodeBuilder): THREE.Node;
    setupOutput(builder: THREE.NodeBuilder, outputNode: THREE.Node<'vec4'>): THREE.Node<'vec4'>;
    setupPosition(builder: THREE.NodeBuilder): THREE.Node<'vec4'>;
    copy(source: MToonNodeMaterial): this;
    update(delta: number): void;
    private _setupShadeColorNode;
    private _setupShadingShiftNode;
    private _setupShadingToonyNode;
    private _setupRimLightingMixNode;
    private _setupRimMultiplyNode;
    private _setupMatcapNode;
    private _setupParametricRimNode;
}
