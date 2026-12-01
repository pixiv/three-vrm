import * as THREE from 'three/webgpu';
export declare class MToonLightingModel extends THREE.LightingModel {
    constructor();
    direct({ lightDirection, lightColor, reflectedLight }: THREE.LightingModelDirectInput): void;
    indirect(builder: THREE.NodeBuilder): void;
    indirectDiffuse(builder: THREE.NodeBuilder): void;
    indirectSpecular(builder: THREE.NodeBuilder): void;
}
