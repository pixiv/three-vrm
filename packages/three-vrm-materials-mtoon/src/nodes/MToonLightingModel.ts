import * as THREE from 'three/webgpu';
import { BRDF_Lambert, diffuseColor, float, Fn, mix, vec3 } from 'three/tsl';
import { normalViewCompat } from './normalViewCompat.js';
import {
  matcap,
  parametricRim,
  rimLightingMix,
  rimMultiply,
  shadeColor,
  shadingShift,
  shadingToony,
} from './propertyNodes.js';

const linearstep = Fn(({ a, b, t }: { a: THREE.Node<'float'>; b: THREE.Node<'float'>; t: THREE.Node<'float'> }) => {
  const top = t.sub(a);
  const bottom = b.sub(a);
  return top.div(bottom).clamp();
});

/**
 * Convert NdotL into toon shading factor using shadingShift and shadingToony
 */
const getShading = Fn(({ dotNL, shadow }: { dotNL: THREE.Node<'float'>; shadow: THREE.Node<'float'> }) => {
  const feather = float(1.0).sub(shadingToony);

  let shading = dotNL.add(shadingShift);
  shading = linearstep({
    a: feather.negate(),
    b: feather,
    t: shading,
  });
  shading = shading.mul(shadow);
  return shading;
});

/**
 * Mix diffuseColor and shadeColor using shading factor and light color
 */
const getDiffuse = Fn(({ shading, lightColor }: { shading: THREE.Node<'float'>; lightColor: THREE.Node<'vec3'> }) => {
  const feathered = mix(shadeColor, diffuseColor.rgb, shading);
  const col = lightColor.mul(BRDF_Lambert({ diffuseColor: feathered }));

  return col;
});

/**
 * Shadow related members of AnalyticLightNode, which are not in @types/three
 * TODO: Add these members to the upstream three-ts-types side
 */
type AnalyticLightNodeWithShadow = THREE.AnalyticLightNode<THREE.Light> & {
  colorNode: THREE.Node;
  baseColorNode: THREE.Node | null;
  shadowNode: THREE.Node | null;
};

/**
 * Separate the shadow from the light color, so the shadow can be applied in getShading
 */
function splitShadow(
  lightNode: AnalyticLightNodeWithShadow | undefined,
  lightColor: THREE.Node<'vec3'>,
  builder: THREE.NodeBuilder,
): { lightColor: THREE.Node<'vec3'>; shadow: THREE.Node<'float'> } {
  const baseColorNode = lightNode?.baseColorNode;
  const shadowNode = lightNode?.shadowNode;

  if (
    lightNode == null ||
    baseColorNode == null ||
    shadowNode == null ||
    lightNode.colorNode === baseColorNode || // no shadow applied for this object
    (builder.context as { getShadow?: unknown }).getShadow // keep the custom shadow
  ) {
    return { lightColor, shadow: float(1.0) };
  }

  // Three.js already set `colorNode` to `baseColorNode * shadowNode`
  // before its initial call to `setupDirect`
  const savedColorNode = lightNode.colorNode;
  let unshadowedLightColor: THREE.Node<'vec3'> | undefined;

  try {
    // Re-run setupDirect with the pre-shadow color
    // The result still includes distance falloff, spot attenuation, and projected maps
    lightNode.colorNode = baseColorNode;
    unshadowedLightColor = lightNode.setupDirect(builder)?.lightColor as THREE.Node<'vec3'> | undefined;
  } finally {
    lightNode.colorNode = savedColorNode;
  }

  if (unshadowedLightColor == null) {
    return { lightColor, shadow: float(1.0) };
  }

  return {
    lightColor: unshadowedLightColor,
    shadow: shadowNode as THREE.Node<'float'>,
  };
}

export class MToonLightingModel extends THREE.LightingModel {
  constructor() {
    super();
  }

  direct(
    { lightDirection, lightColor: shadowedLightColor, lightNode, reflectedLight }: THREE.LightingModelDirectInput,
    builder: THREE.NodeBuilder,
  ) {
    const dotNL = normalViewCompat.dot(lightDirection as THREE.Node<'vec3'>).clamp(-1.0, 1.0);

    const { lightColor, shadow } = splitShadow(
      lightNode as AnalyticLightNodeWithShadow | undefined,
      shadowedLightColor as THREE.Node<'vec3'>,
      builder,
    );

    // toon diffuse
    const shading = getShading({
      dotNL,
      shadow,
    });

    (reflectedLight.directDiffuse as THREE.Node<'vec3'>).addAssign(
      getDiffuse({
        shading,
        lightColor,
      }),
    );

    // rim
    (reflectedLight.directSpecular as THREE.Node<'vec3'>).addAssign(
      parametricRim
        .add(matcap)
        .mul(rimMultiply)
        .mul(mix(vec3(0.0), BRDF_Lambert({ diffuseColor: lightColor }), rimLightingMix)),
    );
  }

  indirect(builder: THREE.NodeBuilder) {
    this.indirectDiffuse(builder);
    this.indirectSpecular(builder);
  }

  indirectDiffuse(builder: THREE.NodeBuilder) {
    const context = builder.context as THREE.LightingContext;
    const { irradiance, reflectedLight } = context;

    // indirect irradiance
    (reflectedLight.indirectDiffuse as THREE.Node<'vec3'>).addAssign(
      (irradiance as THREE.Node<'vec3'>).mul(BRDF_Lambert({ diffuseColor: diffuseColor.rgb })),
    );
  }

  indirectSpecular(builder: THREE.NodeBuilder) {
    const context = builder.context as THREE.LightingContext;
    const { irradiance, reflectedLight } = context;

    // rim
    (reflectedLight.indirectSpecular as THREE.Node<'vec3'>).addAssign(
      parametricRim
        .add(matcap)
        .mul(rimMultiply)
        .mul(mix(vec3(1.0), BRDF_Lambert({ diffuseColor: irradiance as THREE.Node<'vec3'> }), rimLightingMix)),
    );
  }
}
