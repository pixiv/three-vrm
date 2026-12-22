import * as THREE from 'three/webgpu';
export declare class MToonLightingModel extends THREE.LightingModel {
    constructor();
    direct({ lightDirection, lightColor: shadowedLightColor, lightNode, reflectedLight }: THREE.LightingModelDirectInput, builder: THREE.NodeBuilder): void;
    indirect(builder: THREE.NodeBuilder): void;
    indirectDiffuse(builder: THREE.NodeBuilder): void;
    indirectSpecular(builder: THREE.NodeBuilder): void;
}
