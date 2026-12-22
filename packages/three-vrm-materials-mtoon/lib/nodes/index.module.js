/*!
 * @pixiv/three-vrm-materials-mtoon v3.7.0
 * MToon (toon material) module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-mtoon is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */

// src/nodes/warningIfUnsupportedRevision.ts
import * as THREE from "three";
var threeRevision = parseInt(THREE.REVISION, 10);
if (threeRevision < 174) {
  console.warn(
    `MToonNodeMaterial requires Three.js r174 or higher (You are using r${threeRevision}). This would not work correctly.`
  );
}

// src/nodes/MToonAnimatedUVNode.ts
import * as THREE2 from "three/webgpu";
import { cos, float, mat2, sin, uv, vec2, vec4 } from "three/tsl";

// src/nodes/materialReferences.ts
import { materialReference } from "three/tsl";
var refColor = materialReference("color", "color");
var refMap = materialReference("map", "texture");
var refNormalMap = materialReference("normalMap", "texture");
var refNormalScale = materialReference("normalScale", "vec2");
var refEmissive = materialReference("emissive", "color");
var refEmissiveIntensity = materialReference("emissiveIntensity", "float");
var refEmissiveMap = materialReference("emissiveMap", "texture");
var refShadeColorFactor = materialReference("shadeColorFactor", "color");
var refShadeMultiplyTexture = materialReference("shadeMultiplyTexture", "texture");
var refShadingShiftFactor = materialReference("shadingShiftFactor", "float");
var refShadingShiftTexture = materialReference("shadingShiftTexture", "texture");
var refShadingShiftTextureScale = materialReference("shadingShiftTextureScale", "float");
var refShadingToonyFactor = materialReference("shadingToonyFactor", "float");
var refRimLightingMixFactor = materialReference("rimLightingMixFactor", "float");
var refRimMultiplyTexture = materialReference("rimMultiplyTexture", "texture");
var refMatcapFactor = materialReference("matcapFactor", "color");
var refMatcapTexture = materialReference("matcapTexture", "texture");
var refParametricRimColorFactor = materialReference("parametricRimColorFactor", "color");
var refParametricRimLiftFactor = materialReference("parametricRimLiftFactor", "float");
var refParametricRimFresnelPowerFactor = materialReference("parametricRimFresnelPowerFactor", "float");
var refOutlineWidthMultiplyTexture = materialReference("outlineWidthMultiplyTexture", "texture");
var refOutlineWidthFactor = materialReference("outlineWidthFactor", "float");
var refOutlineColorFactor = materialReference("outlineColorFactor", "color");
var refOutlineLightingMixFactor = materialReference("outlineLightingMixFactor", "float");
var refUVAnimationMaskTexture = materialReference("uvAnimationMaskTexture", "texture");
var refUVAnimationScrollXOffset = materialReference("uvAnimationScrollXOffset", "float");
var refUVAnimationScrollYOffset = materialReference("uvAnimationScrollYOffset", "float");
var refUVAnimationRotationPhase = materialReference("uvAnimationRotationPhase", "float");

// src/nodes/MToonAnimatedUVNode.ts
var MToonAnimatedUVNode = class extends THREE2.TempNode {
  constructor(hasMaskTexture) {
    super("vec2");
    this.hasMaskTexture = hasMaskTexture;
  }
  setup() {
    let uvAnimationMask = float(1);
    if (this.hasMaskTexture) {
      uvAnimationMask = vec4(refUVAnimationMaskTexture).context({ getUV: () => uv() }).b;
    }
    let animatedUv = uv();
    const phase = refUVAnimationRotationPhase.mul(uvAnimationMask);
    const c = cos(phase);
    const s = sin(phase);
    animatedUv = animatedUv.sub(vec2(0.5, 0.5));
    animatedUv = animatedUv.mul(mat2(c, s, s.negate(), c));
    animatedUv = animatedUv.add(vec2(0.5, 0.5));
    const scroll = vec2(refUVAnimationScrollXOffset, refUVAnimationScrollYOffset).mul(uvAnimationMask);
    animatedUv = animatedUv.add(scroll);
    return animatedUv;
  }
};

// src/nodes/MToonLightingModel.ts
import * as THREE4 from "three/webgpu";
import { BRDF_Lambert, diffuseColor, float as float2, Fn, mix, vec3 } from "three/tsl";

// src/nodes/normalViewCompat.ts
import { REVISION as REVISION2 } from "three";
import * as TSL from "three/tsl";
var normalViewExport = parseInt(REVISION2, 10) >= 178 ? "normalView" : "transformedNormalView";
var normalViewCompat = TSL[normalViewExport];

// src/nodes/propertyNodes.ts
import * as THREE3 from "three/webgpu";
import { nodeImmutable } from "three/tsl";
var shadeColor = nodeImmutable(THREE3.PropertyNode, "vec3", "ShadeColor");
var shadingShift = nodeImmutable(THREE3.PropertyNode, "float", "ShadingShift");
var shadingToony = nodeImmutable(THREE3.PropertyNode, "float", "ShadingToony");
var rimLightingMix = nodeImmutable(THREE3.PropertyNode, "float", "RimLightingMix");
var rimMultiply = nodeImmutable(THREE3.PropertyNode, "vec3", "RimMultiply");
var matcap = nodeImmutable(THREE3.PropertyNode, "vec3", "matcap");
var parametricRim = nodeImmutable(THREE3.PropertyNode, "vec3", "ParametricRim");

// src/nodes/MToonLightingModel.ts
var linearstep = Fn(({ a, b, t }) => {
  const top = t.sub(a);
  const bottom = b.sub(a);
  return top.div(bottom).clamp();
});
var getShading = Fn(({ dotNL, shadow }) => {
  const feather = float2(1).sub(shadingToony);
  let shading = dotNL.add(shadingShift);
  shading = linearstep({
    a: feather.negate(),
    b: feather,
    t: shading
  });
  shading = shading.mul(shadow);
  return shading;
});
var getDiffuse = Fn(({ shading, lightColor }) => {
  const feathered = mix(shadeColor, diffuseColor.rgb, shading);
  const col = lightColor.mul(BRDF_Lambert({ diffuseColor: feathered }));
  return col;
});
function splitShadow(lightNode, lightColor, builder) {
  var _a;
  const baseColorNode = lightNode == null ? void 0 : lightNode.baseColorNode;
  const shadowNode = lightNode == null ? void 0 : lightNode.shadowNode;
  if (lightNode == null || baseColorNode == null || shadowNode == null || lightNode.colorNode === baseColorNode || // no shadow applied for this object
  builder.context.getShadow) {
    return { lightColor, shadow: float2(1) };
  }
  const savedColorNode = lightNode.colorNode;
  let unshadowedLightColor;
  try {
    lightNode.colorNode = baseColorNode;
    unshadowedLightColor = (_a = lightNode.setupDirect(builder)) == null ? void 0 : _a.lightColor;
  } finally {
    lightNode.colorNode = savedColorNode;
  }
  if (unshadowedLightColor == null) {
    return { lightColor, shadow: float2(1) };
  }
  return {
    lightColor: unshadowedLightColor,
    shadow: shadowNode
  };
}
var MToonLightingModel = class extends THREE4.LightingModel {
  constructor() {
    super();
  }
  direct({ lightDirection, lightColor: shadowedLightColor, lightNode, reflectedLight }, builder) {
    const dotNL = normalViewCompat.dot(lightDirection).clamp(-1, 1);
    const { lightColor, shadow } = splitShadow(
      lightNode,
      shadowedLightColor,
      builder
    );
    const shading = getShading({
      dotNL,
      shadow
    });
    reflectedLight.directDiffuse.addAssign(
      getDiffuse({
        shading,
        lightColor
      })
    );
    reflectedLight.directSpecular.addAssign(
      parametricRim.add(matcap).mul(rimMultiply).mul(mix(vec3(0), BRDF_Lambert({ diffuseColor: lightColor }), rimLightingMix))
    );
  }
  indirect(builder) {
    this.indirectDiffuse(builder);
    this.indirectSpecular(builder);
  }
  indirectDiffuse(builder) {
    const context = builder.context;
    const { irradiance, reflectedLight } = context;
    reflectedLight.indirectDiffuse.addAssign(
      irradiance.mul(BRDF_Lambert({ diffuseColor: diffuseColor.rgb }))
    );
  }
  indirectSpecular(builder) {
    const context = builder.context;
    const { irradiance, reflectedLight } = context;
    reflectedLight.indirectSpecular.addAssign(
      parametricRim.add(matcap).mul(rimMultiply).mul(mix(vec3(1), BRDF_Lambert({ diffuseColor: irradiance }), rimLightingMix))
    );
  }
};

// src/nodes/MToonNodeMaterial.ts
import * as THREE5 from "three/webgpu";
import {
  cameraProjectionMatrix,
  diffuseColor as diffuseColor2,
  float as float4,
  length,
  matcapUV,
  materialNormal,
  mix as mix2,
  modelNormalMatrix,
  modelViewMatrix,
  normalLocal,
  normalMap,
  positionLocal,
  vec2 as vec22,
  vec3 as vec32,
  vec4 as vec42
} from "three/tsl";

// src/MToonMaterialOutlineWidthMode.ts
var MToonMaterialOutlineWidthMode = {
  None: "none",
  WorldCoordinates: "worldCoordinates",
  ScreenCoordinates: "screenCoordinates"
};

// src/nodes/mtoonParametricRim.ts
import { float as float3, Fn as Fn2, positionView } from "three/tsl";
var mtoonParametricRim = Fn2(
  ({
    parametricRimLift,
    parametricRimFresnelPower,
    parametricRimColor
  }) => {
    const viewDir = positionView.normalize();
    const dotNV = normalViewCompat.dot(viewDir.negate());
    const rim = float3(1).sub(dotNV).add(parametricRimLift).clamp().pow(parametricRimFresnelPower);
    return rim.mul(parametricRimColor);
  }
);

// src/nodes/MToonNodeMaterial.ts
var MToonNodeMaterial = class extends THREE5.NodeMaterial {
  customProgramCacheKey() {
    let cacheKey = super.customProgramCacheKey();
    cacheKey += `isOutline:${this.isOutline},`;
    return cacheKey;
  }
  /**
   * Readonly boolean that indicates this is a {@link MToonNodeMaterial}.
   */
  get isMToonNodeMaterial() {
    return true;
  }
  constructor(parameters = {}) {
    super();
    if (parameters.transparentWithZWrite) {
      parameters.depthWrite = true;
    }
    delete parameters.transparentWithZWrite;
    delete parameters.giEqualizationFactor;
    delete parameters.v0CompatShade;
    delete parameters.debugMode;
    this.emissiveNode = null;
    this.lights = true;
    this.color = new THREE5.Color(1, 1, 1);
    this.map = null;
    this.emissive = new THREE5.Color(0, 0, 0);
    this.emissiveIntensity = 1;
    this.emissiveMap = null;
    this.normalMap = null;
    this.normalScale = new THREE5.Vector2(1, 1);
    this.shadeColorFactor = new THREE5.Color(0, 0, 0);
    this.shadeMultiplyTexture = null;
    this.shadingShiftFactor = 0;
    this.shadingShiftTexture = null;
    this.shadingShiftTextureScale = 1;
    this.shadingToonyFactor = 0.9;
    this.rimLightingMixFactor = 1;
    this.rimMultiplyTexture = null;
    this.matcapFactor = new THREE5.Color(1, 1, 1);
    this.matcapTexture = null;
    this.parametricRimColorFactor = new THREE5.Color(0, 0, 0);
    this.parametricRimLiftFactor = 0;
    this.parametricRimFresnelPowerFactor = 5;
    this.outlineWidthMode = MToonMaterialOutlineWidthMode.None;
    this.outlineWidthMultiplyTexture = null;
    this.outlineWidthFactor = 0;
    this.outlineColorFactor = new THREE5.Color(0, 0, 0);
    this.outlineLightingMixFactor = 1;
    this.uvAnimationScrollXSpeedFactor = 0;
    this.uvAnimationScrollYSpeedFactor = 0;
    this.uvAnimationRotationSpeedFactor = 0;
    this.uvAnimationMaskTexture = null;
    this.shadeColorNode = null;
    this.shadingShiftNode = null;
    this.shadingToonyNode = null;
    this.rimLightingMixNode = null;
    this.rimMultiplyNode = null;
    this.matcapNode = null;
    this.parametricRimColorNode = null;
    this.parametricRimLiftNode = null;
    this.parametricRimFresnelPowerNode = null;
    this.uvAnimationScrollXOffset = 0;
    this.uvAnimationScrollYOffset = 0;
    this.uvAnimationRotationPhase = 0;
    this.isOutline = false;
    this._animatedUVNode = null;
    this.setValues(parameters);
  }
  setupLightingModel() {
    return new MToonLightingModel();
  }
  setup(builder) {
    var _a;
    this._animatedUVNode = new MToonAnimatedUVNode(
      (_a = this.uvAnimationMaskTexture && this.uvAnimationMaskTexture.isTexture === true) != null ? _a : false
    );
    super.setup(builder);
  }
  setupDiffuseColor(builder) {
    let tempColorNode = null;
    if (this.colorNode == null) {
      tempColorNode = vec42(refColor.rgb, 1);
      if (this.map && this.map.isTexture === true) {
        const map = refMap.context({ getUV: () => this._animatedUVNode });
        tempColorNode = tempColorNode.mul(map);
      }
      this.colorNode = tempColorNode;
    }
    if (this.vertexColors === true && builder.geometry.hasAttribute("color")) {
      console.warn(
        "MToonNodeMaterial: MToon ignores vertex colors. Consider using a model without vertex colors instead."
      );
      this.vertexColors = false;
    }
    super.setupDiffuseColor(builder);
    if (parseInt(THREE5.REVISION, 10) < 166) {
      if (this.transparent === false && this.blending === THREE5.NormalBlending && this.alphaToCoverage === false) {
        diffuseColor2.a.assign(1);
      }
    }
    if (this.colorNode === tempColorNode) {
      this.colorNode = null;
    }
  }
  setupVariants() {
    shadeColor.assign(this._setupShadeColorNode());
    shadingShift.assign(this._setupShadingShiftNode());
    shadingToony.assign(this._setupShadingToonyNode());
    rimLightingMix.assign(this._setupRimLightingMixNode());
    rimMultiply.assign(this._setupRimMultiplyNode());
    matcap.assign(this._setupMatcapNode());
    parametricRim.assign(this._setupParametricRimNode());
  }
  setupNormal(builder) {
    const tempNormalNode = this.normalNode;
    if (this.normalNode == null) {
      this.normalNode = materialNormal;
      if (this.normalMap && this.normalMap.isTexture === true) {
        const map = refNormalMap.context({ getUV: () => this._animatedUVNode });
        this.normalNode = normalMap(map, refNormalScale);
      }
      if (this.isOutline) {
        this.normalNode = this.normalNode.negate();
      }
    }
    const ret = this.normalNode;
    this.normalNode = tempNormalNode;
    return ret;
  }
  setupLighting(builder) {
    let tempEmissiveNode = null;
    if (this.emissiveNode == null) {
      tempEmissiveNode = refEmissive.rgb.mul(refEmissiveIntensity);
      if (this.emissiveMap && this.emissiveMap.isTexture === true) {
        const map = refEmissiveMap.context({ getUV: () => this._animatedUVNode });
        tempEmissiveNode = tempEmissiveNode.mul(map.rgb);
      }
      this.emissiveNode = tempEmissiveNode;
    }
    const ret = super.setupLighting(builder);
    if (this.emissiveNode === tempEmissiveNode) {
      this.emissiveNode = null;
    }
    return ret;
  }
  setupOutput(builder, outputNode) {
    if (this.isOutline && this.outlineWidthMode !== MToonMaterialOutlineWidthMode.None) {
      outputNode = vec42(
        mix2(refOutlineColorFactor, outputNode.xyz.mul(refOutlineColorFactor), refOutlineLightingMixFactor),
        outputNode.w
      );
    }
    return super.setupOutput(builder, outputNode);
  }
  setupPosition(builder) {
    var _a, _b;
    const tempPositionNode = this.positionNode;
    if (this.isOutline && this.outlineWidthMode !== MToonMaterialOutlineWidthMode.None) {
      (_a = this.positionNode) != null ? _a : this.positionNode = positionLocal;
      const normalLocalNormalized = normalLocal.normalize();
      let width = refOutlineWidthFactor;
      if (this.outlineWidthMultiplyTexture && this.outlineWidthMultiplyTexture.isTexture === true) {
        const map = refOutlineWidthMultiplyTexture.context({ getUV: () => this._animatedUVNode });
        width = width.mul(map.g);
      }
      const worldNormalLength = length(modelNormalMatrix.mul(normalLocalNormalized));
      const outlineOffset = width.mul(worldNormalLength).mul(normalLocalNormalized);
      if (this.outlineWidthMode === MToonMaterialOutlineWidthMode.WorldCoordinates) {
        this.positionNode = this.positionNode.add(outlineOffset);
      } else if (this.outlineWidthMode === MToonMaterialOutlineWidthMode.ScreenCoordinates) {
        const clipScale = cameraProjectionMatrix.element(1).y;
        const tempPositionView = modelViewMatrix.mul(positionLocal);
        this.positionNode = this.positionNode.add(
          outlineOffset.div(clipScale).mul(tempPositionView.z.negate())
        );
      }
      (_b = this.positionNode) != null ? _b : this.positionNode = positionLocal;
    }
    const ret = super.setupPosition(builder);
    ret.z.add(ret.w.mul(1e-6));
    this.positionNode = tempPositionNode;
    return ret;
  }
  copy(source) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s;
    this.color.copy(source.color);
    this.map = (_a = source.map) != null ? _a : null;
    this.emissive.copy(source.emissive);
    this.emissiveIntensity = source.emissiveIntensity;
    this.emissiveMap = (_b = source.emissiveMap) != null ? _b : null;
    this.normalMap = (_c = source.normalMap) != null ? _c : null;
    this.normalScale.copy(source.normalScale);
    this.shadeColorFactor.copy(source.shadeColorFactor);
    this.shadeMultiplyTexture = (_d = source.shadeMultiplyTexture) != null ? _d : null;
    this.shadingShiftFactor = source.shadingShiftFactor;
    this.shadingShiftTexture = (_e = source.shadingShiftTexture) != null ? _e : null;
    this.shadingShiftTextureScale = source.shadingShiftTextureScale;
    this.shadingToonyFactor = source.shadingToonyFactor;
    this.rimLightingMixFactor = source.rimLightingMixFactor;
    this.rimMultiplyTexture = (_f = source.rimMultiplyTexture) != null ? _f : null;
    this.matcapFactor.copy(source.matcapFactor);
    this.matcapTexture = (_g = source.matcapTexture) != null ? _g : null;
    this.parametricRimColorFactor.copy(source.parametricRimColorFactor);
    this.parametricRimLiftFactor = source.parametricRimLiftFactor;
    this.parametricRimFresnelPowerFactor = source.parametricRimFresnelPowerFactor;
    this.outlineWidthMode = source.outlineWidthMode;
    this.outlineWidthMultiplyTexture = (_h = source.outlineWidthMultiplyTexture) != null ? _h : null;
    this.outlineWidthFactor = source.outlineWidthFactor;
    this.outlineColorFactor.copy(source.outlineColorFactor);
    this.outlineLightingMixFactor = source.outlineLightingMixFactor;
    this.uvAnimationScrollXSpeedFactor = source.uvAnimationScrollXSpeedFactor;
    this.uvAnimationScrollYSpeedFactor = source.uvAnimationScrollYSpeedFactor;
    this.uvAnimationRotationSpeedFactor = source.uvAnimationRotationSpeedFactor;
    this.uvAnimationMaskTexture = (_i = source.uvAnimationMaskTexture) != null ? _i : null;
    this.shadeColorNode = (_j = source.shadeColorNode) != null ? _j : null;
    this.shadingShiftNode = (_k = source.shadingShiftNode) != null ? _k : null;
    this.shadingToonyNode = (_l = source.shadingToonyNode) != null ? _l : null;
    this.rimLightingMixNode = (_m = source.rimLightingMixNode) != null ? _m : null;
    this.rimMultiplyNode = (_n = source.rimMultiplyNode) != null ? _n : null;
    this.matcapNode = (_o = source.matcapNode) != null ? _o : null;
    this.parametricRimColorNode = (_p = source.parametricRimColorNode) != null ? _p : null;
    this.parametricRimLiftNode = (_q = source.parametricRimLiftNode) != null ? _q : null;
    this.parametricRimFresnelPowerNode = (_r = source.parametricRimFresnelPowerNode) != null ? _r : null;
    this.isOutline = (_s = source.isOutline) != null ? _s : null;
    return super.copy(source);
  }
  update(delta) {
    this.uvAnimationScrollXOffset += delta * this.uvAnimationScrollXSpeedFactor;
    this.uvAnimationScrollYOffset += delta * this.uvAnimationScrollYSpeedFactor;
    this.uvAnimationRotationPhase += delta * this.uvAnimationRotationSpeedFactor;
  }
  _setupShadeColorNode() {
    if (this.shadeColorNode != null) {
      return this.shadeColorNode.rgb;
    }
    let shadeColorNode = refShadeColorFactor.rgb;
    if (this.shadeMultiplyTexture && this.shadeMultiplyTexture.isTexture === true) {
      const map = refShadeMultiplyTexture.context({ getUV: () => this._animatedUVNode });
      shadeColorNode = shadeColorNode.mul(map.rgb);
    }
    return shadeColorNode;
  }
  _setupShadingShiftNode() {
    if (this.shadingShiftNode != null) {
      return float4(this.shadingShiftNode);
    }
    let shadingShiftNode = refShadingShiftFactor;
    if (this.shadingShiftTexture && this.shadingShiftTexture.isTexture === true) {
      const map = refShadingShiftTexture.context({ getUV: () => this._animatedUVNode });
      shadingShiftNode = shadingShiftNode.add(map.r.mul(refShadingShiftTextureScale));
    }
    return shadingShiftNode;
  }
  _setupShadingToonyNode() {
    if (this.shadingToonyNode != null) {
      return float4(this.shadingToonyNode);
    }
    return refShadingToonyFactor;
  }
  _setupRimLightingMixNode() {
    if (this.rimLightingMixNode != null) {
      return float4(this.rimLightingMixNode);
    }
    return refRimLightingMixFactor;
  }
  _setupRimMultiplyNode() {
    if (this.rimMultiplyNode != null) {
      return this.rimMultiplyNode.rgb;
    }
    if (this.rimMultiplyTexture && this.rimMultiplyTexture.isTexture === true) {
      const map = refRimMultiplyTexture.context({ getUV: () => this._animatedUVNode });
      return map.rgb;
    }
    return vec32(1);
  }
  _setupMatcapNode() {
    if (this.matcapNode != null) {
      return this.matcapNode.rgb;
    }
    if (this.matcapTexture && this.matcapTexture.isTexture === true) {
      const map = refMatcapTexture.context({
        getUV: () => matcapUV.mul(vec22(1, -1)).add(vec22(0, 1))
      });
      return map.rgb.mul(refMatcapFactor.rgb);
    }
    return vec32(0);
  }
  _setupParametricRimNode() {
    const parametricRimColor = this.parametricRimColorNode != null ? this.parametricRimColorNode.rgb : refParametricRimColorFactor.rgb;
    const parametricRimLift = this.parametricRimLiftNode != null ? float4(this.parametricRimLiftNode) : refParametricRimLiftFactor;
    const parametricRimFresnelPower = this.parametricRimFresnelPowerNode != null ? float4(this.parametricRimFresnelPowerNode) : refParametricRimFresnelPowerFactor;
    return mtoonParametricRim({
      parametricRimLift,
      parametricRimFresnelPower,
      parametricRimColor
    });
  }
};
export {
  MToonAnimatedUVNode,
  MToonLightingModel,
  MToonNodeMaterial
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vc3JjL25vZGVzL3dhcm5pbmdJZlVuc3VwcG9ydGVkUmV2aXNpb24udHMiLCAiLi4vLi4vc3JjL25vZGVzL01Ub29uQW5pbWF0ZWRVVk5vZGUudHMiLCAiLi4vLi4vc3JjL25vZGVzL21hdGVyaWFsUmVmZXJlbmNlcy50cyIsICIuLi8uLi9zcmMvbm9kZXMvTVRvb25MaWdodGluZ01vZGVsLnRzIiwgIi4uLy4uL3NyYy9ub2Rlcy9ub3JtYWxWaWV3Q29tcGF0LnRzIiwgIi4uLy4uL3NyYy9ub2Rlcy9wcm9wZXJ0eU5vZGVzLnRzIiwgIi4uLy4uL3NyYy9ub2Rlcy9NVG9vbk5vZGVNYXRlcmlhbC50cyIsICIuLi8uLi9zcmMvTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUudHMiLCAiLi4vLi4vc3JjL25vZGVzL210b29uUGFyYW1ldHJpY1JpbS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLy8gVGhpcyBtb2R1bGUgd2lsbCBiZSBpbXBvcnRlZCBhdCB0aGUgYmVnaW5uaW5nIG9mIGB0aHJlZS12cm0tbWF0ZXJpYWxzLW10b29uL25vZGVzYFxuLy8gSWYgdGhlIHZlcnNpb24gb2YgVGhyZWUuanMgaXMgbGVzcyB0aGFuIHIxNzQsIGl0IHdpbGwgd2FybiB0aGF0IGl0IGlzIG5vdCBzdXBwb3J0ZWRcblxuaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuXG5jb25zdCB0aHJlZVJldmlzaW9uID0gcGFyc2VJbnQoVEhSRUUuUkVWSVNJT04sIDEwKTtcbmlmICh0aHJlZVJldmlzaW9uIDwgMTc0KSB7XG4gIGNvbnNvbGUud2FybihcbiAgICBgTVRvb25Ob2RlTWF0ZXJpYWwgcmVxdWlyZXMgVGhyZWUuanMgcjE3NCBvciBoaWdoZXIgKFlvdSBhcmUgdXNpbmcgciR7dGhyZWVSZXZpc2lvbn0pLiBUaGlzIHdvdWxkIG5vdCB3b3JrIGNvcnJlY3RseS5gLFxuICApO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlL3dlYmdwdSc7XG5pbXBvcnQgeyBjb3MsIGZsb2F0LCBtYXQyLCBzaW4sIHV2LCB2ZWMyLCB2ZWM0IH0gZnJvbSAndGhyZWUvdHNsJztcbmltcG9ydCB7XG4gIHJlZlVWQW5pbWF0aW9uTWFza1RleHR1cmUsXG4gIHJlZlVWQW5pbWF0aW9uUm90YXRpb25QaGFzZSxcbiAgcmVmVVZBbmltYXRpb25TY3JvbGxYT2Zmc2V0LFxuICByZWZVVkFuaW1hdGlvblNjcm9sbFlPZmZzZXQsXG59IGZyb20gJy4vbWF0ZXJpYWxSZWZlcmVuY2VzLmpzJztcblxuZXhwb3J0IGNsYXNzIE1Ub29uQW5pbWF0ZWRVVk5vZGUgZXh0ZW5kcyBUSFJFRS5UZW1wTm9kZSB7XG4gIHB1YmxpYyByZWFkb25seSBoYXNNYXNrVGV4dHVyZTogYm9vbGVhbjtcblxuICBwdWJsaWMgY29uc3RydWN0b3IoaGFzTWFza1RleHR1cmU6IGJvb2xlYW4pIHtcbiAgICBzdXBlcigndmVjMicpO1xuXG4gICAgdGhpcy5oYXNNYXNrVGV4dHVyZSA9IGhhc01hc2tUZXh0dXJlO1xuICB9XG5cbiAgcHVibGljIHNldHVwKCk6IFRIUkVFLk5vZGU8J3ZlYzInPiB7XG4gICAgbGV0IHV2QW5pbWF0aW9uTWFzazogVEhSRUUuTm9kZTwnZmxvYXQnPiA9IGZsb2F0KDEuMCk7XG5cbiAgICBpZiAodGhpcy5oYXNNYXNrVGV4dHVyZSkge1xuICAgICAgdXZBbmltYXRpb25NYXNrID0gdmVjNChyZWZVVkFuaW1hdGlvbk1hc2tUZXh0dXJlKS5jb250ZXh0KHsgZ2V0VVY6ICgpID0+IHV2KCkgfSkuYjtcbiAgICB9XG5cbiAgICBsZXQgYW5pbWF0ZWRVdjogVEhSRUUuTm9kZTwndmVjMic+ID0gdXYoKTtcblxuICAgIC8vIHJvdGF0ZVxuICAgIGNvbnN0IHBoYXNlID0gcmVmVVZBbmltYXRpb25Sb3RhdGlvblBoYXNlLm11bCh1dkFuaW1hdGlvbk1hc2spO1xuXG4gICAgLy8gV09SS0FST1VORDogVEhSRUUucm90YXRlVVYgY2F1c2VzIGFuIGlzc3VlIHdpdGggdGhlIG1hc2sgdGV4dHVyZVxuICAgIC8vIFdlIGFyZSBnb2luZyB0byBzcGluIHVzaW5nIGEgMTAwJSBvcmdhbmljIGhhbmRtYWRlIHJvdGF0aW9uIG1hdHJpeFxuICAgIC8vIGFuaW1hdGVkVXYgPSBUSFJFRS5yb3RhdGVVVihhbmltYXRlZFV2LCBwaGFzZSwgVEhSRUUudmVjMigwLjUsIDAuNSkpO1xuXG4gICAgY29uc3QgYyA9IGNvcyhwaGFzZSk7XG4gICAgY29uc3QgcyA9IHNpbihwaGFzZSk7XG4gICAgYW5pbWF0ZWRVdiA9IGFuaW1hdGVkVXYuc3ViKHZlYzIoMC41LCAwLjUpKTtcbiAgICBhbmltYXRlZFV2ID0gYW5pbWF0ZWRVdi5tdWwobWF0MihjLCBzLCBzLm5lZ2F0ZSgpLCBjKSk7XG4gICAgYW5pbWF0ZWRVdiA9IGFuaW1hdGVkVXYuYWRkKHZlYzIoMC41LCAwLjUpKTtcblxuICAgIC8vIHNjcm9sbFxuICAgIGNvbnN0IHNjcm9sbCA9IHZlYzIocmVmVVZBbmltYXRpb25TY3JvbGxYT2Zmc2V0LCByZWZVVkFuaW1hdGlvblNjcm9sbFlPZmZzZXQpLm11bCh1dkFuaW1hdGlvbk1hc2spO1xuICAgIGFuaW1hdGVkVXYgPSBhbmltYXRlZFV2LmFkZChzY3JvbGwpO1xuXG4gICAgcmV0dXJuIGFuaW1hdGVkVXY7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBtYXRlcmlhbFJlZmVyZW5jZSB9IGZyb20gJ3RocmVlL3RzbCc7XG5cbmV4cG9ydCBjb25zdCByZWZDb2xvciA9IG1hdGVyaWFsUmVmZXJlbmNlKCdjb2xvcicsICdjb2xvcicpO1xuZXhwb3J0IGNvbnN0IHJlZk1hcCA9IG1hdGVyaWFsUmVmZXJlbmNlKCdtYXAnLCAndGV4dHVyZScpO1xuZXhwb3J0IGNvbnN0IHJlZk5vcm1hbE1hcCA9IG1hdGVyaWFsUmVmZXJlbmNlKCdub3JtYWxNYXAnLCAndGV4dHVyZScpO1xuZXhwb3J0IGNvbnN0IHJlZk5vcm1hbFNjYWxlID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ25vcm1hbFNjYWxlJywgJ3ZlYzInKTtcbmV4cG9ydCBjb25zdCByZWZFbWlzc2l2ZSA9IG1hdGVyaWFsUmVmZXJlbmNlKCdlbWlzc2l2ZScsICdjb2xvcicpO1xuZXhwb3J0IGNvbnN0IHJlZkVtaXNzaXZlSW50ZW5zaXR5ID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ2VtaXNzaXZlSW50ZW5zaXR5JywgJ2Zsb2F0Jyk7XG5leHBvcnQgY29uc3QgcmVmRW1pc3NpdmVNYXAgPSBtYXRlcmlhbFJlZmVyZW5jZSgnZW1pc3NpdmVNYXAnLCAndGV4dHVyZScpO1xuXG5leHBvcnQgY29uc3QgcmVmU2hhZGVDb2xvckZhY3RvciA9IG1hdGVyaWFsUmVmZXJlbmNlKCdzaGFkZUNvbG9yRmFjdG9yJywgJ2NvbG9yJyk7XG5leHBvcnQgY29uc3QgcmVmU2hhZGVNdWx0aXBseVRleHR1cmUgPSBtYXRlcmlhbFJlZmVyZW5jZSgnc2hhZGVNdWx0aXBseVRleHR1cmUnLCAndGV4dHVyZScpO1xuZXhwb3J0IGNvbnN0IHJlZlNoYWRpbmdTaGlmdEZhY3RvciA9IG1hdGVyaWFsUmVmZXJlbmNlKCdzaGFkaW5nU2hpZnRGYWN0b3InLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZTaGFkaW5nU2hpZnRUZXh0dXJlID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ3NoYWRpbmdTaGlmdFRleHR1cmUnLCAndGV4dHVyZScpO1xuZXhwb3J0IGNvbnN0IHJlZlNoYWRpbmdTaGlmdFRleHR1cmVTY2FsZSA9IG1hdGVyaWFsUmVmZXJlbmNlKCdzaGFkaW5nU2hpZnRUZXh0dXJlU2NhbGUnLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZTaGFkaW5nVG9vbnlGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgnc2hhZGluZ1Rvb255RmFjdG9yJywgJ2Zsb2F0Jyk7XG5leHBvcnQgY29uc3QgcmVmUmltTGlnaHRpbmdNaXhGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgncmltTGlnaHRpbmdNaXhGYWN0b3InLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZSaW1NdWx0aXBseVRleHR1cmUgPSBtYXRlcmlhbFJlZmVyZW5jZSgncmltTXVsdGlwbHlUZXh0dXJlJywgJ3RleHR1cmUnKTtcbmV4cG9ydCBjb25zdCByZWZNYXRjYXBGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgnbWF0Y2FwRmFjdG9yJywgJ2NvbG9yJyk7XG5leHBvcnQgY29uc3QgcmVmTWF0Y2FwVGV4dHVyZSA9IG1hdGVyaWFsUmVmZXJlbmNlKCdtYXRjYXBUZXh0dXJlJywgJ3RleHR1cmUnKTtcbmV4cG9ydCBjb25zdCByZWZQYXJhbWV0cmljUmltQ29sb3JGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgncGFyYW1ldHJpY1JpbUNvbG9yRmFjdG9yJywgJ2NvbG9yJyk7XG5leHBvcnQgY29uc3QgcmVmUGFyYW1ldHJpY1JpbUxpZnRGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgncGFyYW1ldHJpY1JpbUxpZnRGYWN0b3InLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZQYXJhbWV0cmljUmltRnJlc25lbFBvd2VyRmFjdG9yID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ3BhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXJGYWN0b3InLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZPdXRsaW5lV2lkdGhNdWx0aXBseVRleHR1cmUgPSBtYXRlcmlhbFJlZmVyZW5jZSgnb3V0bGluZVdpZHRoTXVsdGlwbHlUZXh0dXJlJywgJ3RleHR1cmUnKTtcbmV4cG9ydCBjb25zdCByZWZPdXRsaW5lV2lkdGhGYWN0b3IgPSBtYXRlcmlhbFJlZmVyZW5jZSgnb3V0bGluZVdpZHRoRmFjdG9yJywgJ2Zsb2F0Jyk7XG5leHBvcnQgY29uc3QgcmVmT3V0bGluZUNvbG9yRmFjdG9yID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ291dGxpbmVDb2xvckZhY3RvcicsICdjb2xvcicpO1xuZXhwb3J0IGNvbnN0IHJlZk91dGxpbmVMaWdodGluZ01peEZhY3RvciA9IG1hdGVyaWFsUmVmZXJlbmNlKCdvdXRsaW5lTGlnaHRpbmdNaXhGYWN0b3InLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZVVkFuaW1hdGlvbk1hc2tUZXh0dXJlID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ3V2QW5pbWF0aW9uTWFza1RleHR1cmUnLCAndGV4dHVyZScpO1xuXG5leHBvcnQgY29uc3QgcmVmVVZBbmltYXRpb25TY3JvbGxYT2Zmc2V0ID0gbWF0ZXJpYWxSZWZlcmVuY2UoJ3V2QW5pbWF0aW9uU2Nyb2xsWE9mZnNldCcsICdmbG9hdCcpO1xuZXhwb3J0IGNvbnN0IHJlZlVWQW5pbWF0aW9uU2Nyb2xsWU9mZnNldCA9IG1hdGVyaWFsUmVmZXJlbmNlKCd1dkFuaW1hdGlvblNjcm9sbFlPZmZzZXQnLCAnZmxvYXQnKTtcbmV4cG9ydCBjb25zdCByZWZVVkFuaW1hdGlvblJvdGF0aW9uUGhhc2UgPSBtYXRlcmlhbFJlZmVyZW5jZSgndXZBbmltYXRpb25Sb3RhdGlvblBoYXNlJywgJ2Zsb2F0Jyk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUvd2ViZ3B1JztcbmltcG9ydCB7IEJSREZfTGFtYmVydCwgZGlmZnVzZUNvbG9yLCBmbG9hdCwgRm4sIG1peCwgdmVjMyB9IGZyb20gJ3RocmVlL3RzbCc7XG5pbXBvcnQgeyBub3JtYWxWaWV3Q29tcGF0IH0gZnJvbSAnLi9ub3JtYWxWaWV3Q29tcGF0LmpzJztcbmltcG9ydCB7XG4gIG1hdGNhcCxcbiAgcGFyYW1ldHJpY1JpbSxcbiAgcmltTGlnaHRpbmdNaXgsXG4gIHJpbU11bHRpcGx5LFxuICBzaGFkZUNvbG9yLFxuICBzaGFkaW5nU2hpZnQsXG4gIHNoYWRpbmdUb29ueSxcbn0gZnJvbSAnLi9wcm9wZXJ0eU5vZGVzLmpzJztcblxuY29uc3QgbGluZWFyc3RlcCA9IEZuKCh7IGEsIGIsIHQgfTogeyBhOiBUSFJFRS5Ob2RlPCdmbG9hdCc+OyBiOiBUSFJFRS5Ob2RlPCdmbG9hdCc+OyB0OiBUSFJFRS5Ob2RlPCdmbG9hdCc+IH0pID0+IHtcbiAgY29uc3QgdG9wID0gdC5zdWIoYSk7XG4gIGNvbnN0IGJvdHRvbSA9IGIuc3ViKGEpO1xuICByZXR1cm4gdG9wLmRpdihib3R0b20pLmNsYW1wKCk7XG59KTtcblxuLyoqXG4gKiBDb252ZXJ0IE5kb3RMIGludG8gdG9vbiBzaGFkaW5nIGZhY3RvciB1c2luZyBzaGFkaW5nU2hpZnQgYW5kIHNoYWRpbmdUb29ueVxuICovXG5jb25zdCBnZXRTaGFkaW5nID0gRm4oKHsgZG90TkwsIHNoYWRvdyB9OiB7IGRvdE5MOiBUSFJFRS5Ob2RlPCdmbG9hdCc+OyBzaGFkb3c6IFRIUkVFLk5vZGU8J2Zsb2F0Jz4gfSkgPT4ge1xuICBjb25zdCBmZWF0aGVyID0gZmxvYXQoMS4wKS5zdWIoc2hhZGluZ1Rvb255KTtcblxuICBsZXQgc2hhZGluZyA9IGRvdE5MLmFkZChzaGFkaW5nU2hpZnQpO1xuICBzaGFkaW5nID0gbGluZWFyc3RlcCh7XG4gICAgYTogZmVhdGhlci5uZWdhdGUoKSxcbiAgICBiOiBmZWF0aGVyLFxuICAgIHQ6IHNoYWRpbmcsXG4gIH0pO1xuICBzaGFkaW5nID0gc2hhZGluZy5tdWwoc2hhZG93KTtcbiAgcmV0dXJuIHNoYWRpbmc7XG59KTtcblxuLyoqXG4gKiBNaXggZGlmZnVzZUNvbG9yIGFuZCBzaGFkZUNvbG9yIHVzaW5nIHNoYWRpbmcgZmFjdG9yIGFuZCBsaWdodCBjb2xvclxuICovXG5jb25zdCBnZXREaWZmdXNlID0gRm4oKHsgc2hhZGluZywgbGlnaHRDb2xvciB9OiB7IHNoYWRpbmc6IFRIUkVFLk5vZGU8J2Zsb2F0Jz47IGxpZ2h0Q29sb3I6IFRIUkVFLk5vZGU8J3ZlYzMnPiB9KSA9PiB7XG4gIGNvbnN0IGZlYXRoZXJlZCA9IG1peChzaGFkZUNvbG9yLCBkaWZmdXNlQ29sb3IucmdiLCBzaGFkaW5nKTtcbiAgY29uc3QgY29sID0gbGlnaHRDb2xvci5tdWwoQlJERl9MYW1iZXJ0KHsgZGlmZnVzZUNvbG9yOiBmZWF0aGVyZWQgfSkpO1xuXG4gIHJldHVybiBjb2w7XG59KTtcblxuLyoqXG4gKiBTaGFkb3cgcmVsYXRlZCBtZW1iZXJzIG9mIEFuYWx5dGljTGlnaHROb2RlLCB3aGljaCBhcmUgbm90IGluIEB0eXBlcy90aHJlZVxuICogVE9ETzogQWRkIHRoZXNlIG1lbWJlcnMgdG8gdGhlIHVwc3RyZWFtIHRocmVlLXRzLXR5cGVzIHNpZGVcbiAqL1xudHlwZSBBbmFseXRpY0xpZ2h0Tm9kZVdpdGhTaGFkb3cgPSBUSFJFRS5BbmFseXRpY0xpZ2h0Tm9kZTxUSFJFRS5MaWdodD4gJiB7XG4gIGNvbG9yTm9kZTogVEhSRUUuTm9kZTtcbiAgYmFzZUNvbG9yTm9kZTogVEhSRUUuTm9kZSB8IG51bGw7XG4gIHNoYWRvd05vZGU6IFRIUkVFLk5vZGUgfCBudWxsO1xufTtcblxuLyoqXG4gKiBTZXBhcmF0ZSB0aGUgc2hhZG93IGZyb20gdGhlIGxpZ2h0IGNvbG9yLCBzbyB0aGUgc2hhZG93IGNhbiBiZSBhcHBsaWVkIGluIGdldFNoYWRpbmdcbiAqL1xuZnVuY3Rpb24gc3BsaXRTaGFkb3coXG4gIGxpZ2h0Tm9kZTogQW5hbHl0aWNMaWdodE5vZGVXaXRoU2hhZG93IHwgdW5kZWZpbmVkLFxuICBsaWdodENvbG9yOiBUSFJFRS5Ob2RlPCd2ZWMzJz4sXG4gIGJ1aWxkZXI6IFRIUkVFLk5vZGVCdWlsZGVyLFxuKTogeyBsaWdodENvbG9yOiBUSFJFRS5Ob2RlPCd2ZWMzJz47IHNoYWRvdzogVEhSRUUuTm9kZTwnZmxvYXQnPiB9IHtcbiAgY29uc3QgYmFzZUNvbG9yTm9kZSA9IGxpZ2h0Tm9kZT8uYmFzZUNvbG9yTm9kZTtcbiAgY29uc3Qgc2hhZG93Tm9kZSA9IGxpZ2h0Tm9kZT8uc2hhZG93Tm9kZTtcblxuICBpZiAoXG4gICAgbGlnaHROb2RlID09IG51bGwgfHxcbiAgICBiYXNlQ29sb3JOb2RlID09IG51bGwgfHxcbiAgICBzaGFkb3dOb2RlID09IG51bGwgfHxcbiAgICBsaWdodE5vZGUuY29sb3JOb2RlID09PSBiYXNlQ29sb3JOb2RlIHx8IC8vIG5vIHNoYWRvdyBhcHBsaWVkIGZvciB0aGlzIG9iamVjdFxuICAgIChidWlsZGVyLmNvbnRleHQgYXMgeyBnZXRTaGFkb3c/OiB1bmtub3duIH0pLmdldFNoYWRvdyAvLyBrZWVwIHRoZSBjdXN0b20gc2hhZG93XG4gICkge1xuICAgIHJldHVybiB7IGxpZ2h0Q29sb3IsIHNoYWRvdzogZmxvYXQoMS4wKSB9O1xuICB9XG5cbiAgLy8gVGhyZWUuanMgYWxyZWFkeSBzZXQgYGNvbG9yTm9kZWAgdG8gYGJhc2VDb2xvck5vZGUgKiBzaGFkb3dOb2RlYFxuICAvLyBiZWZvcmUgaXRzIGluaXRpYWwgY2FsbCB0byBgc2V0dXBEaXJlY3RgXG4gIGNvbnN0IHNhdmVkQ29sb3JOb2RlID0gbGlnaHROb2RlLmNvbG9yTm9kZTtcbiAgbGV0IHVuc2hhZG93ZWRMaWdodENvbG9yOiBUSFJFRS5Ob2RlPCd2ZWMzJz4gfCB1bmRlZmluZWQ7XG5cbiAgdHJ5IHtcbiAgICAvLyBSZS1ydW4gc2V0dXBEaXJlY3Qgd2l0aCB0aGUgcHJlLXNoYWRvdyBjb2xvclxuICAgIC8vIFRoZSByZXN1bHQgc3RpbGwgaW5jbHVkZXMgZGlzdGFuY2UgZmFsbG9mZiwgc3BvdCBhdHRlbnVhdGlvbiwgYW5kIHByb2plY3RlZCBtYXBzXG4gICAgbGlnaHROb2RlLmNvbG9yTm9kZSA9IGJhc2VDb2xvck5vZGU7XG4gICAgdW5zaGFkb3dlZExpZ2h0Q29sb3IgPSBsaWdodE5vZGUuc2V0dXBEaXJlY3QoYnVpbGRlcik/LmxpZ2h0Q29sb3IgYXMgVEhSRUUuTm9kZTwndmVjMyc+IHwgdW5kZWZpbmVkO1xuICB9IGZpbmFsbHkge1xuICAgIGxpZ2h0Tm9kZS5jb2xvck5vZGUgPSBzYXZlZENvbG9yTm9kZTtcbiAgfVxuXG4gIGlmICh1bnNoYWRvd2VkTGlnaHRDb2xvciA9PSBudWxsKSB7XG4gICAgcmV0dXJuIHsgbGlnaHRDb2xvciwgc2hhZG93OiBmbG9hdCgxLjApIH07XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGxpZ2h0Q29sb3I6IHVuc2hhZG93ZWRMaWdodENvbG9yLFxuICAgIHNoYWRvdzogc2hhZG93Tm9kZSBhcyBUSFJFRS5Ob2RlPCdmbG9hdCc+LFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgTVRvb25MaWdodGluZ01vZGVsIGV4dGVuZHMgVEhSRUUuTGlnaHRpbmdNb2RlbCB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCk7XG4gIH1cblxuICBkaXJlY3QoXG4gICAgeyBsaWdodERpcmVjdGlvbiwgbGlnaHRDb2xvcjogc2hhZG93ZWRMaWdodENvbG9yLCBsaWdodE5vZGUsIHJlZmxlY3RlZExpZ2h0IH06IFRIUkVFLkxpZ2h0aW5nTW9kZWxEaXJlY3RJbnB1dCxcbiAgICBidWlsZGVyOiBUSFJFRS5Ob2RlQnVpbGRlcixcbiAgKSB7XG4gICAgY29uc3QgZG90TkwgPSBub3JtYWxWaWV3Q29tcGF0LmRvdChsaWdodERpcmVjdGlvbiBhcyBUSFJFRS5Ob2RlPCd2ZWMzJz4pLmNsYW1wKC0xLjAsIDEuMCk7XG5cbiAgICBjb25zdCB7IGxpZ2h0Q29sb3IsIHNoYWRvdyB9ID0gc3BsaXRTaGFkb3coXG4gICAgICBsaWdodE5vZGUgYXMgQW5hbHl0aWNMaWdodE5vZGVXaXRoU2hhZG93IHwgdW5kZWZpbmVkLFxuICAgICAgc2hhZG93ZWRMaWdodENvbG9yIGFzIFRIUkVFLk5vZGU8J3ZlYzMnPixcbiAgICAgIGJ1aWxkZXIsXG4gICAgKTtcblxuICAgIC8vIHRvb24gZGlmZnVzZVxuICAgIGNvbnN0IHNoYWRpbmcgPSBnZXRTaGFkaW5nKHtcbiAgICAgIGRvdE5MLFxuICAgICAgc2hhZG93LFxuICAgIH0pO1xuXG4gICAgKHJlZmxlY3RlZExpZ2h0LmRpcmVjdERpZmZ1c2UgYXMgVEhSRUUuTm9kZTwndmVjMyc+KS5hZGRBc3NpZ24oXG4gICAgICBnZXREaWZmdXNlKHtcbiAgICAgICAgc2hhZGluZyxcbiAgICAgICAgbGlnaHRDb2xvcixcbiAgICAgIH0pLFxuICAgICk7XG5cbiAgICAvLyByaW1cbiAgICAocmVmbGVjdGVkTGlnaHQuZGlyZWN0U3BlY3VsYXIgYXMgVEhSRUUuTm9kZTwndmVjMyc+KS5hZGRBc3NpZ24oXG4gICAgICBwYXJhbWV0cmljUmltXG4gICAgICAgIC5hZGQobWF0Y2FwKVxuICAgICAgICAubXVsKHJpbU11bHRpcGx5KVxuICAgICAgICAubXVsKG1peCh2ZWMzKDAuMCksIEJSREZfTGFtYmVydCh7IGRpZmZ1c2VDb2xvcjogbGlnaHRDb2xvciB9KSwgcmltTGlnaHRpbmdNaXgpKSxcbiAgICApO1xuICB9XG5cbiAgaW5kaXJlY3QoYnVpbGRlcjogVEhSRUUuTm9kZUJ1aWxkZXIpIHtcbiAgICB0aGlzLmluZGlyZWN0RGlmZnVzZShidWlsZGVyKTtcbiAgICB0aGlzLmluZGlyZWN0U3BlY3VsYXIoYnVpbGRlcik7XG4gIH1cblxuICBpbmRpcmVjdERpZmZ1c2UoYnVpbGRlcjogVEhSRUUuTm9kZUJ1aWxkZXIpIHtcbiAgICBjb25zdCBjb250ZXh0ID0gYnVpbGRlci5jb250ZXh0IGFzIFRIUkVFLkxpZ2h0aW5nQ29udGV4dDtcbiAgICBjb25zdCB7IGlycmFkaWFuY2UsIHJlZmxlY3RlZExpZ2h0IH0gPSBjb250ZXh0O1xuXG4gICAgLy8gaW5kaXJlY3QgaXJyYWRpYW5jZVxuICAgIChyZWZsZWN0ZWRMaWdodC5pbmRpcmVjdERpZmZ1c2UgYXMgVEhSRUUuTm9kZTwndmVjMyc+KS5hZGRBc3NpZ24oXG4gICAgICAoaXJyYWRpYW5jZSBhcyBUSFJFRS5Ob2RlPCd2ZWMzJz4pLm11bChCUkRGX0xhbWJlcnQoeyBkaWZmdXNlQ29sb3I6IGRpZmZ1c2VDb2xvci5yZ2IgfSkpLFxuICAgICk7XG4gIH1cblxuICBpbmRpcmVjdFNwZWN1bGFyKGJ1aWxkZXI6IFRIUkVFLk5vZGVCdWlsZGVyKSB7XG4gICAgY29uc3QgY29udGV4dCA9IGJ1aWxkZXIuY29udGV4dCBhcyBUSFJFRS5MaWdodGluZ0NvbnRleHQ7XG4gICAgY29uc3QgeyBpcnJhZGlhbmNlLCByZWZsZWN0ZWRMaWdodCB9ID0gY29udGV4dDtcblxuICAgIC8vIHJpbVxuICAgIChyZWZsZWN0ZWRMaWdodC5pbmRpcmVjdFNwZWN1bGFyIGFzIFRIUkVFLk5vZGU8J3ZlYzMnPikuYWRkQXNzaWduKFxuICAgICAgcGFyYW1ldHJpY1JpbVxuICAgICAgICAuYWRkKG1hdGNhcClcbiAgICAgICAgLm11bChyaW1NdWx0aXBseSlcbiAgICAgICAgLm11bChtaXgodmVjMygxLjApLCBCUkRGX0xhbWJlcnQoeyBkaWZmdXNlQ29sb3I6IGlycmFkaWFuY2UgYXMgVEhSRUUuTm9kZTwndmVjMyc+IH0pLCByaW1MaWdodGluZ01peCkpLFxuICAgICk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBSRVZJU0lPTiB9IGZyb20gJ3RocmVlJztcbmltcG9ydCAqIGFzIFRTTCBmcm9tICd0aHJlZS90c2wnO1xuXG4vLyBDT01QQVQ6IHByZS1yMTc4XG4vLyBCZWZvcmUgcjE3OCwgbm9ybWFsVmlldyB3YXMgdGhlIGdlb21ldHJ5IG5vcm1hbCBhbmQgc2tpcHBlZCB0aGUgbWF0ZXJpYWwncyBub3JtYWwgbWFwLlxuY29uc3Qgbm9ybWFsVmlld0V4cG9ydCA9IHBhcnNlSW50KFJFVklTSU9OLCAxMCkgPj0gMTc4ID8gJ25vcm1hbFZpZXcnIDogJ3RyYW5zZm9ybWVkTm9ybWFsVmlldyc7XG5cbi8vIExvb2sgdXAgdGhlIGV4cG9ydCBhdCBydW50aW1lIGJlY2F1c2UgdHJhbnNmb3JtZWROb3JtYWxWaWV3IHdhcyByZW1vdmVkIGluIHIxODcuXG5leHBvcnQgY29uc3Qgbm9ybWFsVmlld0NvbXBhdCA9IFRTTFtub3JtYWxWaWV3RXhwb3J0XTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZS93ZWJncHUnO1xuaW1wb3J0IHsgbm9kZUltbXV0YWJsZSB9IGZyb20gJ3RocmVlL3RzbCc7XG5cbmV4cG9ydCBjb25zdCBzaGFkZUNvbG9yID0gbm9kZUltbXV0YWJsZShUSFJFRS5Qcm9wZXJ0eU5vZGU8J3ZlYzMnPiwgJ3ZlYzMnLCAnU2hhZGVDb2xvcicpO1xuZXhwb3J0IGNvbnN0IHNoYWRpbmdTaGlmdCA9IG5vZGVJbW11dGFibGUoVEhSRUUuUHJvcGVydHlOb2RlPCdmbG9hdCc+LCAnZmxvYXQnLCAnU2hhZGluZ1NoaWZ0Jyk7XG5leHBvcnQgY29uc3Qgc2hhZGluZ1Rvb255ID0gbm9kZUltbXV0YWJsZShUSFJFRS5Qcm9wZXJ0eU5vZGU8J2Zsb2F0Jz4sICdmbG9hdCcsICdTaGFkaW5nVG9vbnknKTtcbmV4cG9ydCBjb25zdCByaW1MaWdodGluZ01peCA9IG5vZGVJbW11dGFibGUoVEhSRUUuUHJvcGVydHlOb2RlPCdmbG9hdCc+LCAnZmxvYXQnLCAnUmltTGlnaHRpbmdNaXgnKTtcbmV4cG9ydCBjb25zdCByaW1NdWx0aXBseSA9IG5vZGVJbW11dGFibGUoVEhSRUUuUHJvcGVydHlOb2RlPCd2ZWMzJz4sICd2ZWMzJywgJ1JpbU11bHRpcGx5Jyk7XG5leHBvcnQgY29uc3QgbWF0Y2FwID0gbm9kZUltbXV0YWJsZShUSFJFRS5Qcm9wZXJ0eU5vZGU8J3ZlYzMnPiwgJ3ZlYzMnLCAnbWF0Y2FwJyk7XG5leHBvcnQgY29uc3QgcGFyYW1ldHJpY1JpbSA9IG5vZGVJbW11dGFibGUoVEhSRUUuUHJvcGVydHlOb2RlPCd2ZWMzJz4sICd2ZWMzJywgJ1BhcmFtZXRyaWNSaW0nKTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZS93ZWJncHUnO1xuaW1wb3J0IHtcbiAgY2FtZXJhUHJvamVjdGlvbk1hdHJpeCxcbiAgZGlmZnVzZUNvbG9yLFxuICBmbG9hdCxcbiAgbGVuZ3RoLFxuICBtYXRjYXBVVixcbiAgbWF0ZXJpYWxOb3JtYWwsXG4gIG1peCxcbiAgbW9kZWxOb3JtYWxNYXRyaXgsXG4gIG1vZGVsVmlld01hdHJpeCxcbiAgbm9ybWFsTG9jYWwsXG4gIG5vcm1hbE1hcCxcbiAgcG9zaXRpb25Mb2NhbCxcbiAgdmVjMixcbiAgdmVjMyxcbiAgdmVjNCxcbn0gZnJvbSAndGhyZWUvdHNsJztcblxuaW1wb3J0IHsgTVRvb25MaWdodGluZ01vZGVsIH0gZnJvbSAnLi9NVG9vbkxpZ2h0aW5nTW9kZWwuanMnO1xuaW1wb3J0IHtcbiAgcmltTGlnaHRpbmdNaXgsXG4gIG1hdGNhcCxcbiAgc2hhZGVDb2xvcixcbiAgc2hhZGluZ1NoaWZ0LFxuICBzaGFkaW5nVG9vbnksXG4gIHJpbU11bHRpcGx5LFxuICBwYXJhbWV0cmljUmltLFxufSBmcm9tICcuL3Byb3BlcnR5Tm9kZXMuanMnO1xuaW1wb3J0IHtcbiAgcmVmQ29sb3IsXG4gIHJlZkVtaXNzaXZlLFxuICByZWZFbWlzc2l2ZUludGVuc2l0eSxcbiAgcmVmRW1pc3NpdmVNYXAsXG4gIHJlZk1hcCxcbiAgcmVmTWF0Y2FwRmFjdG9yLFxuICByZWZNYXRjYXBUZXh0dXJlLFxuICByZWZOb3JtYWxNYXAsXG4gIHJlZk5vcm1hbFNjYWxlLFxuICByZWZPdXRsaW5lQ29sb3JGYWN0b3IsXG4gIHJlZk91dGxpbmVMaWdodGluZ01peEZhY3RvcixcbiAgcmVmT3V0bGluZVdpZHRoRmFjdG9yLFxuICByZWZPdXRsaW5lV2lkdGhNdWx0aXBseVRleHR1cmUsXG4gIHJlZlBhcmFtZXRyaWNSaW1Db2xvckZhY3RvcixcbiAgcmVmUGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlckZhY3RvcixcbiAgcmVmUGFyYW1ldHJpY1JpbUxpZnRGYWN0b3IsXG4gIHJlZlJpbUxpZ2h0aW5nTWl4RmFjdG9yLFxuICByZWZSaW1NdWx0aXBseVRleHR1cmUsXG4gIHJlZlNoYWRlQ29sb3JGYWN0b3IsXG4gIHJlZlNoYWRlTXVsdGlwbHlUZXh0dXJlLFxuICByZWZTaGFkaW5nU2hpZnRGYWN0b3IsXG4gIHJlZlNoYWRpbmdTaGlmdFRleHR1cmUsXG4gIHJlZlNoYWRpbmdTaGlmdFRleHR1cmVTY2FsZSxcbiAgcmVmU2hhZGluZ1Rvb255RmFjdG9yLFxufSBmcm9tICcuL21hdGVyaWFsUmVmZXJlbmNlcy5qcyc7XG5pbXBvcnQgeyBNVG9vbkFuaW1hdGVkVVZOb2RlIH0gZnJvbSAnLi9NVG9vbkFuaW1hdGVkVVZOb2RlLmpzJztcbmltcG9ydCB7IE1Ub29uTWF0ZXJpYWxPdXRsaW5lV2lkdGhNb2RlIH0gZnJvbSAnLi4vTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUuanMnO1xuaW1wb3J0IHR5cGUgeyBNVG9vbkNvbG9yTm9kZSB9IGZyb20gJy4vTVRvb25Db2xvck5vZGUuanMnO1xuaW1wb3J0IHR5cGUgeyBNVG9vbk5vZGVNYXRlcmlhbFBhcmFtZXRlcnMgfSBmcm9tICcuL01Ub29uTm9kZU1hdGVyaWFsUGFyYW1ldGVycy5qcyc7XG5pbXBvcnQgeyBtdG9vblBhcmFtZXRyaWNSaW0gfSBmcm9tICcuL210b29uUGFyYW1ldHJpY1JpbS5qcyc7XG5cbi8qKlxuICogTVRvb24gaXMgYSBtYXRlcmlhbCBzcGVjaWZpY2F0aW9uIHRoYXQgaGFzIHZhcmlvdXMgZmVhdHVyZXMuXG4gKiBUaGUgc3BlYyBhbmQgaW1wbGVtZW50YXRpb24gYXJlIG9yaWdpbmFsbHkgZm91bmRlZCBmb3IgVW5pdHkgZW5naW5lIGFuZCB0aGlzIGlzIGEgcG9ydCBvZiB0aGUgbWF0ZXJpYWwuXG4gKlxuICogVGhpcyBtYXRlcmlhbCBpcyBhIE5vZGVNYXRlcmlhbCB2YXJpYW50IG9mIHtAbGluayBNVG9vbk1hdGVyaWFsfS5cbiAqXG4gKiBTZWU6IGh0dHBzOi8vZ2l0aHViLmNvbS9TYW50YXJoL01Ub29uXG4gKi9cbmV4cG9ydCBjbGFzcyBNVG9vbk5vZGVNYXRlcmlhbCBleHRlbmRzIFRIUkVFLk5vZGVNYXRlcmlhbCB7XG4gIHB1YmxpYyBlbWlzc2l2ZU5vZGU6IFRIUkVFLk5vZGUgfCBudWxsO1xuXG4gIHB1YmxpYyBjb2xvcjogVEhSRUUuQ29sb3I7XG4gIHB1YmxpYyBtYXA6IFRIUkVFLlRleHR1cmUgfCBudWxsO1xuICBwdWJsaWMgZW1pc3NpdmU6IFRIUkVFLkNvbG9yO1xuICBwdWJsaWMgZW1pc3NpdmVJbnRlbnNpdHk6IG51bWJlcjtcbiAgcHVibGljIGVtaXNzaXZlTWFwOiBUSFJFRS5UZXh0dXJlIHwgbnVsbDtcbiAgcHVibGljIG5vcm1hbE1hcDogVEhSRUUuVGV4dHVyZSB8IG51bGw7XG4gIHB1YmxpYyBub3JtYWxTY2FsZTogVEhSRUUuVmVjdG9yMjtcblxuICBwdWJsaWMgc2hhZGVDb2xvckZhY3RvcjogVEhSRUUuQ29sb3I7XG4gIHB1YmxpYyBzaGFkZU11bHRpcGx5VGV4dHVyZTogVEhSRUUuVGV4dHVyZSB8IG51bGw7XG4gIHB1YmxpYyBzaGFkaW5nU2hpZnRGYWN0b3I6IG51bWJlcjtcbiAgcHVibGljIHNoYWRpbmdTaGlmdFRleHR1cmU6IFRIUkVFLlRleHR1cmUgfCBudWxsO1xuICBwdWJsaWMgc2hhZGluZ1NoaWZ0VGV4dHVyZVNjYWxlOiBudW1iZXI7XG4gIHB1YmxpYyBzaGFkaW5nVG9vbnlGYWN0b3I6IG51bWJlcjtcbiAgcHVibGljIHJpbUxpZ2h0aW5nTWl4RmFjdG9yOiBudW1iZXI7XG4gIHB1YmxpYyByaW1NdWx0aXBseVRleHR1cmU6IFRIUkVFLlRleHR1cmUgfCBudWxsO1xuICBwdWJsaWMgbWF0Y2FwRmFjdG9yOiBUSFJFRS5Db2xvcjtcbiAgcHVibGljIG1hdGNhcFRleHR1cmU6IFRIUkVFLlRleHR1cmUgfCBudWxsO1xuICBwdWJsaWMgcGFyYW1ldHJpY1JpbUNvbG9yRmFjdG9yOiBUSFJFRS5Db2xvcjtcbiAgcHVibGljIHBhcmFtZXRyaWNSaW1MaWZ0RmFjdG9yOiBudW1iZXI7XG4gIHB1YmxpYyBwYXJhbWV0cmljUmltRnJlc25lbFBvd2VyRmFjdG9yOiBudW1iZXI7XG4gIHB1YmxpYyBvdXRsaW5lV2lkdGhNb2RlOiBNVG9vbk1hdGVyaWFsT3V0bGluZVdpZHRoTW9kZTtcbiAgcHVibGljIG91dGxpbmVXaWR0aE11bHRpcGx5VGV4dHVyZTogVEhSRUUuVGV4dHVyZSB8IG51bGw7XG4gIHB1YmxpYyBvdXRsaW5lV2lkdGhGYWN0b3I6IG51bWJlcjtcbiAgcHVibGljIG91dGxpbmVDb2xvckZhY3RvcjogVEhSRUUuQ29sb3I7XG4gIHB1YmxpYyBvdXRsaW5lTGlnaHRpbmdNaXhGYWN0b3I6IG51bWJlcjtcbiAgcHVibGljIHV2QW5pbWF0aW9uU2Nyb2xsWFNwZWVkRmFjdG9yOiBudW1iZXI7XG4gIHB1YmxpYyB1dkFuaW1hdGlvblNjcm9sbFlTcGVlZEZhY3RvcjogbnVtYmVyO1xuICBwdWJsaWMgdXZBbmltYXRpb25Sb3RhdGlvblNwZWVkRmFjdG9yOiBudW1iZXI7XG4gIHB1YmxpYyB1dkFuaW1hdGlvbk1hc2tUZXh0dXJlOiBUSFJFRS5UZXh0dXJlIHwgbnVsbDtcblxuICBwdWJsaWMgc2hhZGVDb2xvck5vZGU6IE1Ub29uQ29sb3JOb2RlIHwgbnVsbDtcbiAgcHVibGljIHNoYWRpbmdTaGlmdE5vZGU6IFRIUkVFLk5vZGU8J2Zsb2F0Jz4gfCBudWxsO1xuICBwdWJsaWMgc2hhZGluZ1Rvb255Tm9kZTogVEhSRUUuTm9kZTwnZmxvYXQnPiB8IG51bGw7XG4gIHB1YmxpYyByaW1MaWdodGluZ01peE5vZGU6IFRIUkVFLk5vZGU8J2Zsb2F0Jz4gfCBudWxsO1xuICBwdWJsaWMgcmltTXVsdGlwbHlOb2RlOiBNVG9vbkNvbG9yTm9kZSB8IG51bGw7XG4gIHB1YmxpYyBtYXRjYXBOb2RlOiBNVG9vbkNvbG9yTm9kZSB8IG51bGw7XG4gIHB1YmxpYyBwYXJhbWV0cmljUmltQ29sb3JOb2RlOiBNVG9vbkNvbG9yTm9kZSB8IG51bGw7XG4gIHB1YmxpYyBwYXJhbWV0cmljUmltTGlmdE5vZGU6IFRIUkVFLk5vZGU8J2Zsb2F0Jz4gfCBudWxsO1xuICBwdWJsaWMgcGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlck5vZGU6IFRIUkVFLk5vZGU8J2Zsb2F0Jz4gfCBudWxsO1xuXG4gIHB1YmxpYyB1dkFuaW1hdGlvblNjcm9sbFhPZmZzZXQ6IG51bWJlcjtcbiAgcHVibGljIHV2QW5pbWF0aW9uU2Nyb2xsWU9mZnNldDogbnVtYmVyO1xuICBwdWJsaWMgdXZBbmltYXRpb25Sb3RhdGlvblBoYXNlOiBudW1iZXI7XG5cbiAgcHVibGljIGlzT3V0bGluZTogYm9vbGVhbjtcblxuICBwcml2YXRlIF9hbmltYXRlZFVWTm9kZTogTVRvb25BbmltYXRlZFVWTm9kZSB8IG51bGw7XG5cbiAgcHVibGljIGN1c3RvbVByb2dyYW1DYWNoZUtleSgpOiBzdHJpbmcge1xuICAgIGxldCBjYWNoZUtleSA9IHN1cGVyLmN1c3RvbVByb2dyYW1DYWNoZUtleSgpO1xuXG4gICAgY2FjaGVLZXkgKz0gYGlzT3V0bGluZToke3RoaXMuaXNPdXRsaW5lfSxgO1xuXG4gICAgcmV0dXJuIGNhY2hlS2V5O1xuICB9XG5cbiAgLyoqXG4gICAqIFJlYWRvbmx5IGJvb2xlYW4gdGhhdCBpbmRpY2F0ZXMgdGhpcyBpcyBhIHtAbGluayBNVG9vbk5vZGVNYXRlcmlhbH0uXG4gICAqL1xuICBwdWJsaWMgZ2V0IGlzTVRvb25Ob2RlTWF0ZXJpYWwoKTogdHJ1ZSB7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgY29uc3RydWN0b3IocGFyYW1ldGVyczogTVRvb25Ob2RlTWF0ZXJpYWxQYXJhbWV0ZXJzID0ge30pIHtcbiAgICBzdXBlcigpO1xuXG4gICAgaWYgKHBhcmFtZXRlcnMudHJhbnNwYXJlbnRXaXRoWldyaXRlKSB7XG4gICAgICBwYXJhbWV0ZXJzLmRlcHRoV3JpdGUgPSB0cnVlO1xuICAgIH1cbiAgICBkZWxldGUgcGFyYW1ldGVycy50cmFuc3BhcmVudFdpdGhaV3JpdGU7XG5cbiAgICAvLyBgTVRvb25NYXRlcmlhbExvYWRlclBsdWdpbmAgYXNzaWducyB0aGVzZSBwYXJhbWV0ZXJzIHRvIHRoZSBtYXRlcmlhbFxuICAgIC8vIEhvd2V2ZXIsIGBNVG9vbk5vZGVNYXRlcmlhbGAgZG9lcyBub3Qgc3VwcG9ydCB0aGVzZSBwYXJhbWV0ZXJzXG4gICAgLy8gc28gd2UgZGVsZXRlIHRoZW0gaGVyZSB0byBzdXBwcmVzcyB3YXJuaW5nc1xuICAgIGRlbGV0ZSAocGFyYW1ldGVycyBhcyBhbnkpLmdpRXF1YWxpemF0aW9uRmFjdG9yO1xuICAgIGRlbGV0ZSAocGFyYW1ldGVycyBhcyBhbnkpLnYwQ29tcGF0U2hhZGU7XG4gICAgZGVsZXRlIChwYXJhbWV0ZXJzIGFzIGFueSkuZGVidWdNb2RlO1xuXG4gICAgdGhpcy5lbWlzc2l2ZU5vZGUgPSBudWxsO1xuXG4gICAgdGhpcy5saWdodHMgPSB0cnVlO1xuXG4gICAgdGhpcy5jb2xvciA9IG5ldyBUSFJFRS5Db2xvcigxLjAsIDEuMCwgMS4wKTtcbiAgICB0aGlzLm1hcCA9IG51bGw7XG4gICAgdGhpcy5lbWlzc2l2ZSA9IG5ldyBUSFJFRS5Db2xvcigwLjAsIDAuMCwgMC4wKTtcbiAgICB0aGlzLmVtaXNzaXZlSW50ZW5zaXR5ID0gMS4wO1xuICAgIHRoaXMuZW1pc3NpdmVNYXAgPSBudWxsO1xuICAgIHRoaXMubm9ybWFsTWFwID0gbnVsbDtcbiAgICB0aGlzLm5vcm1hbFNjYWxlID0gbmV3IFRIUkVFLlZlY3RvcjIoMS4wLCAxLjApO1xuICAgIHRoaXMuc2hhZGVDb2xvckZhY3RvciA9IG5ldyBUSFJFRS5Db2xvcigwLjAsIDAuMCwgMC4wKTtcbiAgICB0aGlzLnNoYWRlTXVsdGlwbHlUZXh0dXJlID0gbnVsbDtcbiAgICB0aGlzLnNoYWRpbmdTaGlmdEZhY3RvciA9IDAuMDtcbiAgICB0aGlzLnNoYWRpbmdTaGlmdFRleHR1cmUgPSBudWxsO1xuICAgIHRoaXMuc2hhZGluZ1NoaWZ0VGV4dHVyZVNjYWxlID0gMS4wO1xuICAgIHRoaXMuc2hhZGluZ1Rvb255RmFjdG9yID0gMC45O1xuICAgIHRoaXMucmltTGlnaHRpbmdNaXhGYWN0b3IgPSAxLjA7XG4gICAgdGhpcy5yaW1NdWx0aXBseVRleHR1cmUgPSBudWxsO1xuICAgIHRoaXMubWF0Y2FwRmFjdG9yID0gbmV3IFRIUkVFLkNvbG9yKDEuMCwgMS4wLCAxLjApO1xuICAgIHRoaXMubWF0Y2FwVGV4dHVyZSA9IG51bGw7XG4gICAgdGhpcy5wYXJhbWV0cmljUmltQ29sb3JGYWN0b3IgPSBuZXcgVEhSRUUuQ29sb3IoMC4wLCAwLjAsIDAuMCk7XG4gICAgdGhpcy5wYXJhbWV0cmljUmltTGlmdEZhY3RvciA9IDAuMDtcbiAgICB0aGlzLnBhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXJGYWN0b3IgPSA1LjA7XG4gICAgdGhpcy5vdXRsaW5lV2lkdGhNb2RlID0gTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUuTm9uZTtcbiAgICB0aGlzLm91dGxpbmVXaWR0aE11bHRpcGx5VGV4dHVyZSA9IG51bGw7XG4gICAgdGhpcy5vdXRsaW5lV2lkdGhGYWN0b3IgPSAwLjA7XG4gICAgdGhpcy5vdXRsaW5lQ29sb3JGYWN0b3IgPSBuZXcgVEhSRUUuQ29sb3IoMC4wLCAwLjAsIDAuMCk7XG4gICAgdGhpcy5vdXRsaW5lTGlnaHRpbmdNaXhGYWN0b3IgPSAxLjA7XG4gICAgdGhpcy51dkFuaW1hdGlvblNjcm9sbFhTcGVlZEZhY3RvciA9IDAuMDtcbiAgICB0aGlzLnV2QW5pbWF0aW9uU2Nyb2xsWVNwZWVkRmFjdG9yID0gMC4wO1xuICAgIHRoaXMudXZBbmltYXRpb25Sb3RhdGlvblNwZWVkRmFjdG9yID0gMC4wO1xuICAgIHRoaXMudXZBbmltYXRpb25NYXNrVGV4dHVyZSA9IG51bGw7XG5cbiAgICB0aGlzLnNoYWRlQ29sb3JOb2RlID0gbnVsbDtcbiAgICB0aGlzLnNoYWRpbmdTaGlmdE5vZGUgPSBudWxsO1xuICAgIHRoaXMuc2hhZGluZ1Rvb255Tm9kZSA9IG51bGw7XG4gICAgdGhpcy5yaW1MaWdodGluZ01peE5vZGUgPSBudWxsO1xuICAgIHRoaXMucmltTXVsdGlwbHlOb2RlID0gbnVsbDtcbiAgICB0aGlzLm1hdGNhcE5vZGUgPSBudWxsO1xuICAgIHRoaXMucGFyYW1ldHJpY1JpbUNvbG9yTm9kZSA9IG51bGw7XG4gICAgdGhpcy5wYXJhbWV0cmljUmltTGlmdE5vZGUgPSBudWxsO1xuICAgIHRoaXMucGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlck5vZGUgPSBudWxsO1xuXG4gICAgdGhpcy51dkFuaW1hdGlvblNjcm9sbFhPZmZzZXQgPSAwLjA7XG4gICAgdGhpcy51dkFuaW1hdGlvblNjcm9sbFlPZmZzZXQgPSAwLjA7XG4gICAgdGhpcy51dkFuaW1hdGlvblJvdGF0aW9uUGhhc2UgPSAwLjA7XG5cbiAgICB0aGlzLmlzT3V0bGluZSA9IGZhbHNlO1xuXG4gICAgdGhpcy5fYW5pbWF0ZWRVVk5vZGUgPSBudWxsO1xuXG4gICAgdGhpcy5zZXRWYWx1ZXMocGFyYW1ldGVycyk7XG4gIH1cblxuICBwdWJsaWMgc2V0dXBMaWdodGluZ01vZGVsKC8qYnVpbGRlciovKTogTVRvb25MaWdodGluZ01vZGVsIHtcbiAgICByZXR1cm4gbmV3IE1Ub29uTGlnaHRpbmdNb2RlbCgpO1xuICB9XG5cbiAgcHVibGljIHNldHVwKGJ1aWxkZXI6IFRIUkVFLk5vZGVCdWlsZGVyKTogdm9pZCB7XG4gICAgdGhpcy5fYW5pbWF0ZWRVVk5vZGUgPSBuZXcgTVRvb25BbmltYXRlZFVWTm9kZShcbiAgICAgICh0aGlzLnV2QW5pbWF0aW9uTWFza1RleHR1cmUgJiYgdGhpcy51dkFuaW1hdGlvbk1hc2tUZXh0dXJlLmlzVGV4dHVyZSA9PT0gdHJ1ZSkgPz8gZmFsc2UsXG4gICAgKTtcblxuICAgIHN1cGVyLnNldHVwKGJ1aWxkZXIpO1xuICB9XG5cbiAgcHVibGljIHNldHVwRGlmZnVzZUNvbG9yKGJ1aWxkZXI6IFRIUkVFLk5vZGVCdWlsZGVyKTogdm9pZCB7XG4gICAgLy8gd2UgbXVzdCBhcHBseSB1diBzY3JvbGwgdG8gdGhlIG1hcFxuICAgIC8vIHRoaXMuY29sb3JOb2RlIHdpbGwgYmUgdXNlZCBpbiBzdXBlci5zZXR1cERpZmZ1c2VDb2xvcigpIHNvIHdlIHRlbXBvcmFyaWx5IHJlcGxhY2UgaXRcbiAgICBsZXQgdGVtcENvbG9yTm9kZTogVEhSRUUuTm9kZTwndmVjNCc+IHwgbnVsbCA9IG51bGw7XG5cbiAgICBpZiAodGhpcy5jb2xvck5vZGUgPT0gbnVsbCkge1xuICAgICAgdGVtcENvbG9yTm9kZSA9IHZlYzQocmVmQ29sb3IucmdiLCAxLjApO1xuXG4gICAgICBpZiAodGhpcy5tYXAgJiYgdGhpcy5tYXAuaXNUZXh0dXJlID09PSB0cnVlKSB7XG4gICAgICAgIGNvbnN0IG1hcCA9IHJlZk1hcC5jb250ZXh0KHsgZ2V0VVY6ICgpID0+IHRoaXMuX2FuaW1hdGVkVVZOb2RlIH0pO1xuICAgICAgICB0ZW1wQ29sb3JOb2RlID0gdGVtcENvbG9yTm9kZS5tdWwobWFwKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5jb2xvck5vZGUgPSB0ZW1wQ29sb3JOb2RlO1xuICAgIH1cblxuICAgIC8vIE1Ub29uIG11c3QgaWdub3JlIHZlcnRleCBjb2xvciBieSBzcGVjXG4gICAgLy8gU2VlOiBodHRwczovL2dpdGh1Yi5jb20vdnJtLWMvdnJtLXNwZWNpZmljYXRpb24vYmxvYi80MmMwYTkwZTZiNGI3MTAzNTI1Njk5NzhmMTQ5ODBlOWZjOTRiMjVkL3NwZWNpZmljYXRpb24vVlJNQ19tYXRlcmlhbHNfbXRvb24tMS4wL1JFQURNRS5tZCN2ZXJ0ZXgtY29sb3JzXG4gICAgaWYgKHRoaXMudmVydGV4Q29sb3JzID09PSB0cnVlICYmIGJ1aWxkZXIuZ2VvbWV0cnkuaGFzQXR0cmlidXRlKCdjb2xvcicpKSB7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdNVG9vbk5vZGVNYXRlcmlhbDogTVRvb24gaWdub3JlcyB2ZXJ0ZXggY29sb3JzLiBDb25zaWRlciB1c2luZyBhIG1vZGVsIHdpdGhvdXQgdmVydGV4IGNvbG9ycyBpbnN0ZWFkLicsXG4gICAgICApO1xuICAgICAgdGhpcy52ZXJ0ZXhDb2xvcnMgPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyB0aGUgb3JkaW5hcnkgZGlmZnVzZUNvbG9yIHNldHVwXG4gICAgc3VwZXIuc2V0dXBEaWZmdXNlQ29sb3IoYnVpbGRlcik7XG5cbiAgICAvLyBDT01QQVQ6IHByZS1yMTY2XG4gICAgLy8gU2V0IGFscGhhIHRvIDEgaWYgaXQgaXMgb3BhcXVlXG4gICAgLy8gQWRkcmVzc2VkIGluIFRocmVlLmpzIHIxNjYgYnV0IHdlIGxlYXZlIGl0IGhlcmUgZm9yIGNvbXBhdGliaWxpdHlcbiAgICAvLyBTZWU6IGh0dHBzOi8vZ2l0aHViLmNvbS9tcmRvb2IvdGhyZWUuanMvcHVsbC8yODY0NlxuICAgIGlmIChwYXJzZUludChUSFJFRS5SRVZJU0lPTiwgMTApIDwgMTY2KSB7XG4gICAgICBpZiAodGhpcy50cmFuc3BhcmVudCA9PT0gZmFsc2UgJiYgdGhpcy5ibGVuZGluZyA9PT0gVEhSRUUuTm9ybWFsQmxlbmRpbmcgJiYgdGhpcy5hbHBoYVRvQ292ZXJhZ2UgPT09IGZhbHNlKSB7XG4gICAgICAgIGRpZmZ1c2VDb2xvci5hLmFzc2lnbigxLjApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIHJldmVydCB0aGUgY29sb3JOb2RlXG4gICAgaWYgKHRoaXMuY29sb3JOb2RlID09PSB0ZW1wQ29sb3JOb2RlKSB7XG4gICAgICB0aGlzLmNvbG9yTm9kZSA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldHVwVmFyaWFudHMoKTogdm9pZCB7XG4gICAgc2hhZGVDb2xvci5hc3NpZ24odGhpcy5fc2V0dXBTaGFkZUNvbG9yTm9kZSgpKTtcbiAgICBzaGFkaW5nU2hpZnQuYXNzaWduKHRoaXMuX3NldHVwU2hhZGluZ1NoaWZ0Tm9kZSgpKTtcbiAgICBzaGFkaW5nVG9vbnkuYXNzaWduKHRoaXMuX3NldHVwU2hhZGluZ1Rvb255Tm9kZSgpKTtcbiAgICByaW1MaWdodGluZ01peC5hc3NpZ24odGhpcy5fc2V0dXBSaW1MaWdodGluZ01peE5vZGUoKSk7XG4gICAgcmltTXVsdGlwbHkuYXNzaWduKHRoaXMuX3NldHVwUmltTXVsdGlwbHlOb2RlKCkpO1xuICAgIG1hdGNhcC5hc3NpZ24odGhpcy5fc2V0dXBNYXRjYXBOb2RlKCkpO1xuICAgIHBhcmFtZXRyaWNSaW0uYXNzaWduKHRoaXMuX3NldHVwUGFyYW1ldHJpY1JpbU5vZGUoKSk7XG4gIH1cblxuICBwdWJsaWMgc2V0dXBOb3JtYWwoKTogVEhSRUUuTm9kZTwndmVjMyc+O1xuICBwdWJsaWMgc2V0dXBOb3JtYWwoYnVpbGRlcj86IFRIUkVFLk5vZGVCdWlsZGVyKTogVEhSRUUuTm9kZTwndmVjMyc+O1xuICBwdWJsaWMgc2V0dXBOb3JtYWwoYnVpbGRlcj86IFRIUkVFLk5vZGVCdWlsZGVyKTogVEhSRUUuTm9kZTwndmVjMyc+IHtcbiAgICAvLyB3ZSBtdXN0IGFwcGx5IHV2IHNjcm9sbCB0byB0aGUgbm9ybWFsTWFwXG4gICAgLy8gdGhpcy5ub3JtYWxOb2RlIHdpbGwgYmUgdXNlZCBpbiBzdXBlci5zZXR1cE5vcm1hbCgpIHNvIHdlIHRlbXBvcmFyaWx5IHJlcGxhY2UgaXRcbiAgICBjb25zdCB0ZW1wTm9ybWFsTm9kZSA9IHRoaXMubm9ybWFsTm9kZTtcblxuICAgIGlmICh0aGlzLm5vcm1hbE5vZGUgPT0gbnVsbCkge1xuICAgICAgdGhpcy5ub3JtYWxOb2RlID0gbWF0ZXJpYWxOb3JtYWw7XG5cbiAgICAgIGlmICh0aGlzLm5vcm1hbE1hcCAmJiB0aGlzLm5vcm1hbE1hcC5pc1RleHR1cmUgPT09IHRydWUpIHtcbiAgICAgICAgY29uc3QgbWFwID0gcmVmTm9ybWFsTWFwLmNvbnRleHQoeyBnZXRVVjogKCkgPT4gdGhpcy5fYW5pbWF0ZWRVVk5vZGUgfSk7XG4gICAgICAgIHRoaXMubm9ybWFsTm9kZSA9IG5vcm1hbE1hcChtYXAsIHJlZk5vcm1hbFNjYWxlKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuaXNPdXRsaW5lKSB7XG4gICAgICAgIC8vIFNlZSBhYm91dCB0aGUgdHlwZSBhc3NlcnRpb246IGh0dHBzOi8vZ2l0aHViLmNvbS90aHJlZS10eXBlcy90aHJlZS10cy10eXBlcy9wdWxsLzExMjNcbiAgICAgICAgdGhpcy5ub3JtYWxOb2RlID0gKHRoaXMubm9ybWFsTm9kZSBhcyBUSFJFRS5Ob2RlPCd2ZWMzJz4pLm5lZ2F0ZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJldCA9IHRoaXMubm9ybWFsTm9kZSBhcyBUSFJFRS5Ob2RlPCd2ZWMzJz47XG5cbiAgICAvLyByZXZlcnQgdGhlIG5vcm1hbE5vZGVcbiAgICB0aGlzLm5vcm1hbE5vZGUgPSB0ZW1wTm9ybWFsTm9kZTtcblxuICAgIHJldHVybiByZXQ7XG4gIH1cblxuICBwdWJsaWMgc2V0dXBMaWdodGluZyhidWlsZGVyOiBUSFJFRS5Ob2RlQnVpbGRlcik6IFRIUkVFLk5vZGUge1xuICAgIC8vIHdlIG11c3QgYXBwbHkgdXYgc2Nyb2xsIHRvIHRoZSBlbWlzc2l2ZU1hcFxuICAgIC8vIHRoaXMuZW1pc3NpdmVOb2RlIHdpbGwgYmUgdXNlZCBpbiBzdXBlci5zZXR1cExpZ2h0aW5nKCkgc28gd2UgdGVtcG9yYXJpbHkgcmVwbGFjZSBpdFxuICAgIGxldCB0ZW1wRW1pc3NpdmVOb2RlOiBUSFJFRS5Ob2RlPCd2ZWMzJz4gfCBudWxsID0gbnVsbDtcblxuICAgIGlmICh0aGlzLmVtaXNzaXZlTm9kZSA9PSBudWxsKSB7XG4gICAgICB0ZW1wRW1pc3NpdmVOb2RlID0gcmVmRW1pc3NpdmUucmdiLm11bChyZWZFbWlzc2l2ZUludGVuc2l0eSk7XG5cbiAgICAgIGlmICh0aGlzLmVtaXNzaXZlTWFwICYmIHRoaXMuZW1pc3NpdmVNYXAuaXNUZXh0dXJlID09PSB0cnVlKSB7XG4gICAgICAgIGNvbnN0IG1hcCA9IHJlZkVtaXNzaXZlTWFwLmNvbnRleHQoeyBnZXRVVjogKCkgPT4gdGhpcy5fYW5pbWF0ZWRVVk5vZGUgfSk7XG4gICAgICAgIHRlbXBFbWlzc2l2ZU5vZGUgPSB0ZW1wRW1pc3NpdmVOb2RlLm11bChtYXAucmdiKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5lbWlzc2l2ZU5vZGUgPSB0ZW1wRW1pc3NpdmVOb2RlO1xuICAgIH1cblxuICAgIC8vIHRoZSBvcmRpbmFyeSBsaWdodGluZyBzZXR1cFxuICAgIGNvbnN0IHJldCA9IHN1cGVyLnNldHVwTGlnaHRpbmcoYnVpbGRlcik7XG5cbiAgICAvLyByZXZlcnQgdGhlIGVtaXNzaXZlTm9kZVxuICAgIGlmICh0aGlzLmVtaXNzaXZlTm9kZSA9PT0gdGVtcEVtaXNzaXZlTm9kZSkge1xuICAgICAgdGhpcy5lbWlzc2l2ZU5vZGUgPSBudWxsO1xuICAgIH1cblxuICAgIHJldHVybiByZXQ7XG4gIH1cblxuICBwdWJsaWMgc2V0dXBPdXRwdXQoYnVpbGRlcjogVEhSRUUuTm9kZUJ1aWxkZXIsIG91dHB1dE5vZGU6IFRIUkVFLk5vZGU8J3ZlYzQnPik6IFRIUkVFLk5vZGU8J3ZlYzQnPiB7XG4gICAgLy8gbWl4IG9yIHNldCBvdXRsaW5lIGNvbG9yXG4gICAgaWYgKHRoaXMuaXNPdXRsaW5lICYmIHRoaXMub3V0bGluZVdpZHRoTW9kZSAhPT0gTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUuTm9uZSkge1xuICAgICAgb3V0cHV0Tm9kZSA9IHZlYzQoXG4gICAgICAgIG1peChyZWZPdXRsaW5lQ29sb3JGYWN0b3IsIG91dHB1dE5vZGUueHl6Lm11bChyZWZPdXRsaW5lQ29sb3JGYWN0b3IpLCByZWZPdXRsaW5lTGlnaHRpbmdNaXhGYWN0b3IpLFxuICAgICAgICBvdXRwdXROb2RlLncsXG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIHRoZSBvcmRpbmFyeSBvdXRwdXQgc2V0dXBcbiAgICByZXR1cm4gc3VwZXIuc2V0dXBPdXRwdXQoYnVpbGRlciwgb3V0cHV0Tm9kZSkgYXMgVEhSRUUuTm9kZTwndmVjNCc+O1xuICB9XG5cbiAgcHVibGljIHNldHVwUG9zaXRpb24oYnVpbGRlcjogVEhSRUUuTm9kZUJ1aWxkZXIpOiBUSFJFRS5Ob2RlPCd2ZWM0Jz4ge1xuICAgIC8vIHdlIG11c3QgYXBwbHkgb3V0bGluZSBwb3NpdGlvbiBvZmZzZXRcbiAgICAvLyB0aGlzLnBvc2l0aW9uTm9kZSB3aWxsIGJlIHVzZWQgaW4gc3VwZXIuc2V0dXBQb3NpdGlvbigpIHNvIHdlIHRlbXBvcmFyaWx5IHJlcGxhY2UgaXRcbiAgICBjb25zdCB0ZW1wUG9zaXRpb25Ob2RlID0gdGhpcy5wb3NpdGlvbk5vZGU7XG5cbiAgICBpZiAodGhpcy5pc091dGxpbmUgJiYgdGhpcy5vdXRsaW5lV2lkdGhNb2RlICE9PSBNVG9vbk1hdGVyaWFsT3V0bGluZVdpZHRoTW9kZS5Ob25lKSB7XG4gICAgICB0aGlzLnBvc2l0aW9uTm9kZSA/Pz0gcG9zaXRpb25Mb2NhbDtcblxuICAgICAgY29uc3Qgbm9ybWFsTG9jYWxOb3JtYWxpemVkID0gbm9ybWFsTG9jYWwubm9ybWFsaXplKCk7XG5cbiAgICAgIGxldCB3aWR0aDogVEhSRUUuTm9kZTwnZmxvYXQnPiA9IHJlZk91dGxpbmVXaWR0aEZhY3RvcjtcblxuICAgICAgaWYgKHRoaXMub3V0bGluZVdpZHRoTXVsdGlwbHlUZXh0dXJlICYmIHRoaXMub3V0bGluZVdpZHRoTXVsdGlwbHlUZXh0dXJlLmlzVGV4dHVyZSA9PT0gdHJ1ZSkge1xuICAgICAgICBjb25zdCBtYXAgPSByZWZPdXRsaW5lV2lkdGhNdWx0aXBseVRleHR1cmUuY29udGV4dCh7IGdldFVWOiAoKSA9PiB0aGlzLl9hbmltYXRlZFVWTm9kZSB9KTtcbiAgICAgICAgd2lkdGggPSB3aWR0aC5tdWwobWFwLmcpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB3b3JsZE5vcm1hbExlbmd0aCA9IGxlbmd0aChtb2RlbE5vcm1hbE1hdHJpeC5tdWwobm9ybWFsTG9jYWxOb3JtYWxpemVkKSk7XG4gICAgICBjb25zdCBvdXRsaW5lT2Zmc2V0ID0gd2lkdGgubXVsKHdvcmxkTm9ybWFsTGVuZ3RoKS5tdWwobm9ybWFsTG9jYWxOb3JtYWxpemVkKTtcblxuICAgICAgaWYgKHRoaXMub3V0bGluZVdpZHRoTW9kZSA9PT0gTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUuV29ybGRDb29yZGluYXRlcykge1xuICAgICAgICAvLyBTZWUgYWJvdXQgdGhlIHR5cGUgYXNzZXJ0aW9uOiBodHRwczovL2dpdGh1Yi5jb20vdGhyZWUtdHlwZXMvdGhyZWUtdHMtdHlwZXMvcHVsbC8xMTIzXG4gICAgICAgIHRoaXMucG9zaXRpb25Ob2RlID0gKHRoaXMucG9zaXRpb25Ob2RlIGFzIFRIUkVFLk5vZGU8J3ZlYzMnPikuYWRkKG91dGxpbmVPZmZzZXQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm91dGxpbmVXaWR0aE1vZGUgPT09IE1Ub29uTWF0ZXJpYWxPdXRsaW5lV2lkdGhNb2RlLlNjcmVlbkNvb3JkaW5hdGVzKSB7XG4gICAgICAgIGNvbnN0IGNsaXBTY2FsZSA9IChcbiAgICAgICAgICBjYW1lcmFQcm9qZWN0aW9uTWF0cml4IGFzIHVua25vd24gYXMgVEhSRUUuTm9kZTwnbWF0NCc+ICYgeyBlbGVtZW50KGluZGV4OiBudW1iZXIpOiBUSFJFRS5Ob2RlPCd2ZWM0Jz4gfVxuICAgICAgICApLmVsZW1lbnQoMSkueTtcblxuICAgICAgICAvLyBXZSBjYW4ndCB1c2UgYHBvc2l0aW9uVmlld2AgaW4gYHNldHVwUG9zaXRpb25gXG4gICAgICAgIC8vIGJlY2F1c2UgdXNpbmcgYHBvc2l0aW9uVmlld2AgaGVyZSB3aWxsIG1ha2UgaXQgY2FsY3VsYXRlIHRoZSBgcG9zaXRpb25WaWV3YCBlYXJsaWVyXG4gICAgICAgIC8vIGFuZCBpdCB3b24ndCBiZSBjYWxjdWxhdGVkIGFnYWluIGFmdGVyIHNldHRpbmcgdGhlIGBwb3NpdGlvbk5vZGVgXG4gICAgICAgIGNvbnN0IHRlbXBQb3NpdGlvblZpZXcgPSBtb2RlbFZpZXdNYXRyaXgubXVsKHBvc2l0aW9uTG9jYWwpO1xuXG4gICAgICAgIC8vIFNlZSBhYm91dCB0aGUgdHlwZSBhc3NlcnRpb246IGh0dHBzOi8vZ2l0aHViLmNvbS90aHJlZS10eXBlcy90aHJlZS10cy10eXBlcy9wdWxsLzExMjNcbiAgICAgICAgdGhpcy5wb3NpdGlvbk5vZGUgPSAodGhpcy5wb3NpdGlvbk5vZGUgYXMgVEhSRUUuTm9kZTwndmVjMyc+KS5hZGQoXG4gICAgICAgICAgb3V0bGluZU9mZnNldC5kaXYoY2xpcFNjYWxlKS5tdWwodGVtcFBvc2l0aW9uVmlldy56Lm5lZ2F0ZSgpKSxcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5wb3NpdGlvbk5vZGUgPz89IHBvc2l0aW9uTG9jYWw7XG4gICAgfVxuXG4gICAgLy8gdGhlIG9yZGluYXJ5IHBvc2l0aW9uIHNldHVwXG4gICAgY29uc3QgcmV0ID0gc3VwZXIuc2V0dXBQb3NpdGlvbihidWlsZGVyKSBhcyBUSFJFRS5Ob2RlPCd2ZWM0Jz47XG5cbiAgICAvLyBhbnRpIHotZmlnaHRpbmdcbiAgICAvLyBUT0RPOiBXZSBtaWdodCB3YW50IHRvIGFkZHJlc3MgdGhpcyB2aWEgZ2xQb2x5Z29uT2Zmc2V0IGluc3RlYWQ/XG4gICAgcmV0LnouYWRkKHJldC53Lm11bCgxZS02KSk7XG5cbiAgICAvLyByZXZlcnQgdGhlIHBvc2l0aW9uTm9kZVxuICAgIHRoaXMucG9zaXRpb25Ob2RlID0gdGVtcFBvc2l0aW9uTm9kZTtcblxuICAgIHJldHVybiByZXQ7XG4gIH1cblxuICBwdWJsaWMgY29weShzb3VyY2U6IE1Ub29uTm9kZU1hdGVyaWFsKTogdGhpcyB7XG4gICAgdGhpcy5jb2xvci5jb3B5KHNvdXJjZS5jb2xvcik7XG4gICAgdGhpcy5tYXAgPSBzb3VyY2UubWFwID8/IG51bGw7XG4gICAgdGhpcy5lbWlzc2l2ZS5jb3B5KHNvdXJjZS5lbWlzc2l2ZSk7XG4gICAgdGhpcy5lbWlzc2l2ZUludGVuc2l0eSA9IHNvdXJjZS5lbWlzc2l2ZUludGVuc2l0eTtcbiAgICB0aGlzLmVtaXNzaXZlTWFwID0gc291cmNlLmVtaXNzaXZlTWFwID8/IG51bGw7XG4gICAgdGhpcy5ub3JtYWxNYXAgPSBzb3VyY2Uubm9ybWFsTWFwID8/IG51bGw7XG4gICAgdGhpcy5ub3JtYWxTY2FsZS5jb3B5KHNvdXJjZS5ub3JtYWxTY2FsZSk7XG5cbiAgICB0aGlzLnNoYWRlQ29sb3JGYWN0b3IuY29weShzb3VyY2Uuc2hhZGVDb2xvckZhY3Rvcik7XG4gICAgdGhpcy5zaGFkZU11bHRpcGx5VGV4dHVyZSA9IHNvdXJjZS5zaGFkZU11bHRpcGx5VGV4dHVyZSA/PyBudWxsO1xuICAgIHRoaXMuc2hhZGluZ1NoaWZ0RmFjdG9yID0gc291cmNlLnNoYWRpbmdTaGlmdEZhY3RvcjtcbiAgICB0aGlzLnNoYWRpbmdTaGlmdFRleHR1cmUgPSBzb3VyY2Uuc2hhZGluZ1NoaWZ0VGV4dHVyZSA/PyBudWxsO1xuICAgIHRoaXMuc2hhZGluZ1NoaWZ0VGV4dHVyZVNjYWxlID0gc291cmNlLnNoYWRpbmdTaGlmdFRleHR1cmVTY2FsZTtcbiAgICB0aGlzLnNoYWRpbmdUb29ueUZhY3RvciA9IHNvdXJjZS5zaGFkaW5nVG9vbnlGYWN0b3I7XG4gICAgdGhpcy5yaW1MaWdodGluZ01peEZhY3RvciA9IHNvdXJjZS5yaW1MaWdodGluZ01peEZhY3RvcjtcbiAgICB0aGlzLnJpbU11bHRpcGx5VGV4dHVyZSA9IHNvdXJjZS5yaW1NdWx0aXBseVRleHR1cmUgPz8gbnVsbDtcbiAgICB0aGlzLm1hdGNhcEZhY3Rvci5jb3B5KHNvdXJjZS5tYXRjYXBGYWN0b3IpO1xuICAgIHRoaXMubWF0Y2FwVGV4dHVyZSA9IHNvdXJjZS5tYXRjYXBUZXh0dXJlID8/IG51bGw7XG4gICAgdGhpcy5wYXJhbWV0cmljUmltQ29sb3JGYWN0b3IuY29weShzb3VyY2UucGFyYW1ldHJpY1JpbUNvbG9yRmFjdG9yKTtcbiAgICB0aGlzLnBhcmFtZXRyaWNSaW1MaWZ0RmFjdG9yID0gc291cmNlLnBhcmFtZXRyaWNSaW1MaWZ0RmFjdG9yO1xuICAgIHRoaXMucGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlckZhY3RvciA9IHNvdXJjZS5wYXJhbWV0cmljUmltRnJlc25lbFBvd2VyRmFjdG9yO1xuICAgIHRoaXMub3V0bGluZVdpZHRoTW9kZSA9IHNvdXJjZS5vdXRsaW5lV2lkdGhNb2RlO1xuICAgIHRoaXMub3V0bGluZVdpZHRoTXVsdGlwbHlUZXh0dXJlID0gc291cmNlLm91dGxpbmVXaWR0aE11bHRpcGx5VGV4dHVyZSA/PyBudWxsO1xuICAgIHRoaXMub3V0bGluZVdpZHRoRmFjdG9yID0gc291cmNlLm91dGxpbmVXaWR0aEZhY3RvcjtcbiAgICB0aGlzLm91dGxpbmVDb2xvckZhY3Rvci5jb3B5KHNvdXJjZS5vdXRsaW5lQ29sb3JGYWN0b3IpO1xuICAgIHRoaXMub3V0bGluZUxpZ2h0aW5nTWl4RmFjdG9yID0gc291cmNlLm91dGxpbmVMaWdodGluZ01peEZhY3RvcjtcbiAgICB0aGlzLnV2QW5pbWF0aW9uU2Nyb2xsWFNwZWVkRmFjdG9yID0gc291cmNlLnV2QW5pbWF0aW9uU2Nyb2xsWFNwZWVkRmFjdG9yO1xuICAgIHRoaXMudXZBbmltYXRpb25TY3JvbGxZU3BlZWRGYWN0b3IgPSBzb3VyY2UudXZBbmltYXRpb25TY3JvbGxZU3BlZWRGYWN0b3I7XG4gICAgdGhpcy51dkFuaW1hdGlvblJvdGF0aW9uU3BlZWRGYWN0b3IgPSBzb3VyY2UudXZBbmltYXRpb25Sb3RhdGlvblNwZWVkRmFjdG9yO1xuICAgIHRoaXMudXZBbmltYXRpb25NYXNrVGV4dHVyZSA9IHNvdXJjZS51dkFuaW1hdGlvbk1hc2tUZXh0dXJlID8/IG51bGw7XG5cbiAgICB0aGlzLnNoYWRlQ29sb3JOb2RlID0gc291cmNlLnNoYWRlQ29sb3JOb2RlID8/IG51bGw7XG4gICAgdGhpcy5zaGFkaW5nU2hpZnROb2RlID0gc291cmNlLnNoYWRpbmdTaGlmdE5vZGUgPz8gbnVsbDtcbiAgICB0aGlzLnNoYWRpbmdUb29ueU5vZGUgPSBzb3VyY2Uuc2hhZGluZ1Rvb255Tm9kZSA/PyBudWxsO1xuICAgIHRoaXMucmltTGlnaHRpbmdNaXhOb2RlID0gc291cmNlLnJpbUxpZ2h0aW5nTWl4Tm9kZSA/PyBudWxsO1xuICAgIHRoaXMucmltTXVsdGlwbHlOb2RlID0gc291cmNlLnJpbU11bHRpcGx5Tm9kZSA/PyBudWxsO1xuICAgIHRoaXMubWF0Y2FwTm9kZSA9IHNvdXJjZS5tYXRjYXBOb2RlID8/IG51bGw7XG4gICAgdGhpcy5wYXJhbWV0cmljUmltQ29sb3JOb2RlID0gc291cmNlLnBhcmFtZXRyaWNSaW1Db2xvck5vZGUgPz8gbnVsbDtcbiAgICB0aGlzLnBhcmFtZXRyaWNSaW1MaWZ0Tm9kZSA9IHNvdXJjZS5wYXJhbWV0cmljUmltTGlmdE5vZGUgPz8gbnVsbDtcbiAgICB0aGlzLnBhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXJOb2RlID0gc291cmNlLnBhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXJOb2RlID8/IG51bGw7XG5cbiAgICB0aGlzLmlzT3V0bGluZSA9IHNvdXJjZS5pc091dGxpbmUgPz8gbnVsbDtcblxuICAgIHJldHVybiBzdXBlci5jb3B5KHNvdXJjZSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnV2QW5pbWF0aW9uU2Nyb2xsWE9mZnNldCArPSBkZWx0YSAqIHRoaXMudXZBbmltYXRpb25TY3JvbGxYU3BlZWRGYWN0b3I7XG4gICAgdGhpcy51dkFuaW1hdGlvblNjcm9sbFlPZmZzZXQgKz0gZGVsdGEgKiB0aGlzLnV2QW5pbWF0aW9uU2Nyb2xsWVNwZWVkRmFjdG9yO1xuICAgIHRoaXMudXZBbmltYXRpb25Sb3RhdGlvblBoYXNlICs9IGRlbHRhICogdGhpcy51dkFuaW1hdGlvblJvdGF0aW9uU3BlZWRGYWN0b3I7XG4gIH1cblxuICBwcml2YXRlIF9zZXR1cFNoYWRlQ29sb3JOb2RlKCk6IFRIUkVFLk5vZGU8J3ZlYzMnPiB7XG4gICAgaWYgKHRoaXMuc2hhZGVDb2xvck5vZGUgIT0gbnVsbCkge1xuICAgICAgcmV0dXJuIHRoaXMuc2hhZGVDb2xvck5vZGUucmdiO1xuICAgIH1cblxuICAgIGxldCBzaGFkZUNvbG9yTm9kZTogVEhSRUUuTm9kZTwndmVjMyc+ID0gcmVmU2hhZGVDb2xvckZhY3Rvci5yZ2I7XG5cbiAgICBpZiAodGhpcy5zaGFkZU11bHRpcGx5VGV4dHVyZSAmJiB0aGlzLnNoYWRlTXVsdGlwbHlUZXh0dXJlLmlzVGV4dHVyZSA9PT0gdHJ1ZSkge1xuICAgICAgY29uc3QgbWFwID0gcmVmU2hhZGVNdWx0aXBseVRleHR1cmUuY29udGV4dCh7IGdldFVWOiAoKSA9PiB0aGlzLl9hbmltYXRlZFVWTm9kZSB9KTtcbiAgICAgIHNoYWRlQ29sb3JOb2RlID0gc2hhZGVDb2xvck5vZGUubXVsKG1hcC5yZ2IpO1xuICAgIH1cblxuICAgIHJldHVybiBzaGFkZUNvbG9yTm9kZTtcbiAgfVxuXG4gIHByaXZhdGUgX3NldHVwU2hhZGluZ1NoaWZ0Tm9kZSgpOiBUSFJFRS5Ob2RlIHtcbiAgICBpZiAodGhpcy5zaGFkaW5nU2hpZnROb2RlICE9IG51bGwpIHtcbiAgICAgIHJldHVybiBmbG9hdCh0aGlzLnNoYWRpbmdTaGlmdE5vZGUpO1xuICAgIH1cblxuICAgIGxldCBzaGFkaW5nU2hpZnROb2RlOiBUSFJFRS5Ob2RlPCdmbG9hdCc+ID0gcmVmU2hhZGluZ1NoaWZ0RmFjdG9yO1xuXG4gICAgaWYgKHRoaXMuc2hhZGluZ1NoaWZ0VGV4dHVyZSAmJiB0aGlzLnNoYWRpbmdTaGlmdFRleHR1cmUuaXNUZXh0dXJlID09PSB0cnVlKSB7XG4gICAgICBjb25zdCBtYXAgPSByZWZTaGFkaW5nU2hpZnRUZXh0dXJlLmNvbnRleHQoeyBnZXRVVjogKCkgPT4gdGhpcy5fYW5pbWF0ZWRVVk5vZGUgfSk7XG4gICAgICBzaGFkaW5nU2hpZnROb2RlID0gc2hhZGluZ1NoaWZ0Tm9kZS5hZGQobWFwLnIubXVsKHJlZlNoYWRpbmdTaGlmdFRleHR1cmVTY2FsZSkpO1xuICAgIH1cblxuICAgIHJldHVybiBzaGFkaW5nU2hpZnROb2RlO1xuICB9XG5cbiAgcHJpdmF0ZSBfc2V0dXBTaGFkaW5nVG9vbnlOb2RlKCk6IFRIUkVFLk5vZGUge1xuICAgIGlmICh0aGlzLnNoYWRpbmdUb29ueU5vZGUgIT0gbnVsbCkge1xuICAgICAgcmV0dXJuIGZsb2F0KHRoaXMuc2hhZGluZ1Rvb255Tm9kZSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHJlZlNoYWRpbmdUb29ueUZhY3RvcjtcbiAgfVxuXG4gIHByaXZhdGUgX3NldHVwUmltTGlnaHRpbmdNaXhOb2RlKCk6IFRIUkVFLk5vZGUge1xuICAgIGlmICh0aGlzLnJpbUxpZ2h0aW5nTWl4Tm9kZSAhPSBudWxsKSB7XG4gICAgICByZXR1cm4gZmxvYXQodGhpcy5yaW1MaWdodGluZ01peE5vZGUpO1xuICAgIH1cblxuICAgIHJldHVybiByZWZSaW1MaWdodGluZ01peEZhY3RvcjtcbiAgfVxuXG4gIHByaXZhdGUgX3NldHVwUmltTXVsdGlwbHlOb2RlKCk6IFRIUkVFLk5vZGU8J3ZlYzMnPiB7XG4gICAgaWYgKHRoaXMucmltTXVsdGlwbHlOb2RlICE9IG51bGwpIHtcbiAgICAgIHJldHVybiB0aGlzLnJpbU11bHRpcGx5Tm9kZS5yZ2I7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucmltTXVsdGlwbHlUZXh0dXJlICYmIHRoaXMucmltTXVsdGlwbHlUZXh0dXJlLmlzVGV4dHVyZSA9PT0gdHJ1ZSkge1xuICAgICAgY29uc3QgbWFwID0gcmVmUmltTXVsdGlwbHlUZXh0dXJlLmNvbnRleHQoeyBnZXRVVjogKCkgPT4gdGhpcy5fYW5pbWF0ZWRVVk5vZGUgfSk7XG4gICAgICByZXR1cm4gbWFwLnJnYjtcbiAgICB9XG5cbiAgICByZXR1cm4gdmVjMygxLjApO1xuICB9XG5cbiAgcHJpdmF0ZSBfc2V0dXBNYXRjYXBOb2RlKCk6IFRIUkVFLk5vZGU8J3ZlYzMnPiB7XG4gICAgaWYgKHRoaXMubWF0Y2FwTm9kZSAhPSBudWxsKSB7XG4gICAgICByZXR1cm4gdGhpcy5tYXRjYXBOb2RlLnJnYjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tYXRjYXBUZXh0dXJlICYmIHRoaXMubWF0Y2FwVGV4dHVyZS5pc1RleHR1cmUgPT09IHRydWUpIHtcbiAgICAgIGNvbnN0IG1hcCA9IHJlZk1hdGNhcFRleHR1cmUuY29udGV4dCh7XG4gICAgICAgIGdldFVWOiAoKSA9PiAobWF0Y2FwVVYgYXMgVEhSRUUuTm9kZTwndmVjMic+KS5tdWwodmVjMigxLjAsIC0xLjApKS5hZGQodmVjMigwLjAsIDEuMCkpLFxuICAgICAgfSk7XG4gICAgICByZXR1cm4gbWFwLnJnYi5tdWwocmVmTWF0Y2FwRmFjdG9yLnJnYik7XG4gICAgfVxuXG4gICAgcmV0dXJuIHZlYzMoMC4wKTtcbiAgfVxuXG4gIHByaXZhdGUgX3NldHVwUGFyYW1ldHJpY1JpbU5vZGUoKTogVEhSRUUuTm9kZTwndmVjMyc+IHtcbiAgICBjb25zdCBwYXJhbWV0cmljUmltQ29sb3IgPVxuICAgICAgdGhpcy5wYXJhbWV0cmljUmltQ29sb3JOb2RlICE9IG51bGwgPyB0aGlzLnBhcmFtZXRyaWNSaW1Db2xvck5vZGUucmdiIDogcmVmUGFyYW1ldHJpY1JpbUNvbG9yRmFjdG9yLnJnYjtcblxuICAgIGNvbnN0IHBhcmFtZXRyaWNSaW1MaWZ0ID1cbiAgICAgIHRoaXMucGFyYW1ldHJpY1JpbUxpZnROb2RlICE9IG51bGwgPyBmbG9hdCh0aGlzLnBhcmFtZXRyaWNSaW1MaWZ0Tm9kZSkgOiByZWZQYXJhbWV0cmljUmltTGlmdEZhY3RvcjtcblxuICAgIGNvbnN0IHBhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXIgPVxuICAgICAgdGhpcy5wYXJhbWV0cmljUmltRnJlc25lbFBvd2VyTm9kZSAhPSBudWxsXG4gICAgICAgID8gZmxvYXQodGhpcy5wYXJhbWV0cmljUmltRnJlc25lbFBvd2VyTm9kZSlcbiAgICAgICAgOiByZWZQYXJhbWV0cmljUmltRnJlc25lbFBvd2VyRmFjdG9yO1xuXG4gICAgcmV0dXJuIG10b29uUGFyYW1ldHJpY1JpbSh7XG4gICAgICBwYXJhbWV0cmljUmltTGlmdCxcbiAgICAgIHBhcmFtZXRyaWNSaW1GcmVzbmVsUG93ZXIsXG4gICAgICBwYXJhbWV0cmljUmltQ29sb3IsXG4gICAgfSk7XG4gIH1cbn1cbiIsICIvKiBlc2xpbnQtZGlzYWJsZSBAdHlwZXNjcmlwdC1lc2xpbnQvbmFtaW5nLWNvbnZlbnRpb24gKi9cblxuZXhwb3J0IGNvbnN0IE1Ub29uTWF0ZXJpYWxPdXRsaW5lV2lkdGhNb2RlID0ge1xuICBOb25lOiAnbm9uZScsXG4gIFdvcmxkQ29vcmRpbmF0ZXM6ICd3b3JsZENvb3JkaW5hdGVzJyxcbiAgU2NyZWVuQ29vcmRpbmF0ZXM6ICdzY3JlZW5Db29yZGluYXRlcycsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgdHlwZSBNVG9vbk1hdGVyaWFsT3V0bGluZVdpZHRoTW9kZSA9XG4gICh0eXBlb2YgTVRvb25NYXRlcmlhbE91dGxpbmVXaWR0aE1vZGUpW2tleW9mIHR5cGVvZiBNVG9vbk1hdGVyaWFsT3V0bGluZVdpZHRoTW9kZV07XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUvd2ViZ3B1JztcbmltcG9ydCB7IGZsb2F0LCBGbiwgcG9zaXRpb25WaWV3IH0gZnJvbSAndGhyZWUvdHNsJztcbmltcG9ydCB7IG5vcm1hbFZpZXdDb21wYXQgfSBmcm9tICcuL25vcm1hbFZpZXdDb21wYXQuanMnO1xuXG5leHBvcnQgY29uc3QgbXRvb25QYXJhbWV0cmljUmltID0gRm4oXG4gICh7XG4gICAgcGFyYW1ldHJpY1JpbUxpZnQsXG4gICAgcGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlcixcbiAgICBwYXJhbWV0cmljUmltQ29sb3IsXG4gIH06IHtcbiAgICBwYXJhbWV0cmljUmltTGlmdDogVEhSRUUuTm9kZTwnZmxvYXQnPjtcbiAgICBwYXJhbWV0cmljUmltRnJlc25lbFBvd2VyOiBUSFJFRS5Ob2RlPCdmbG9hdCc+O1xuICAgIHBhcmFtZXRyaWNSaW1Db2xvcjogVEhSRUUuTm9kZTwndmVjMyc+O1xuICB9KSA9PiB7XG4gICAgY29uc3Qgdmlld0RpciA9IHBvc2l0aW9uVmlldy5ub3JtYWxpemUoKTtcbiAgICBjb25zdCBkb3ROViA9IG5vcm1hbFZpZXdDb21wYXQuZG90KHZpZXdEaXIubmVnYXRlKCkpO1xuXG4gICAgY29uc3QgcmltID0gZmxvYXQoMS4wKS5zdWIoZG90TlYpLmFkZChwYXJhbWV0cmljUmltTGlmdCkuY2xhbXAoKS5wb3cocGFyYW1ldHJpY1JpbUZyZXNuZWxQb3dlcik7XG5cbiAgICByZXR1cm4gcmltLm11bChwYXJhbWV0cmljUmltQ29sb3IpO1xuICB9LFxuKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7QUFHQSxZQUFZLFdBQVc7QUFFdkIsSUFBTSxnQkFBZ0IsU0FBZSxnQkFBVSxFQUFFO0FBQ2pELElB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O0FBQy9ELFlBQU0sTUFBTSxpQkFBaUIsUUFBUTtBQUFBLFFBQ25DLE9BQU8sTUFBTyxTQUFnQyxJQUFJQyxNQUFLLEdBQUssRUFBSSxDQUFDLEVBQUUsSUFBSUEsTUFBSyxHQUFLLENBQUcsQ0FBQztBQUFBLE1BQ3ZGLENBQUM7QUFDRCxhQUFPLElBQUksSUFBSSxJQUFJLGdCQUFnQixHQUFHO0FBQUEsSUFDeEM7QUFFQSxXQUFPRCxNQUFLLENBQUc7QUFBQSxFQUNqQjtBQUFBLEVBRVEsMEJBQThDO0FBQ3BELFVBQU0scUJBQ0osS0FBSywwQkFBMEIsT0FBTyxLQUFLLHVCQUF1QixNQUFNLDRCQUE0QjtBQUV0RyxVQUFNLG9CQUNKLEtBQUsseUJBQXlCLE9BQU9ELE9BQU0sS0FBSyxxQkFBcUIsSUFBSTtBQUUzRSxVQUFNLDRCQUNKLEtBQUssaUNBQWlDLE9BQ2xDQSxPQUFNLEtBQUssNkJBQTZCLElBQ3hDO0FBRU4sV0FBTyxtQkFBbUI7QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsSUFDRixDQUFDO0FBQUEsRUFDSDtBQUNGOyIsCiAgIm5hbWVzIjogWyJUSFJFRSIsICJUSFJFRSIsICJmbG9hdCIsICJSRVZJU0lPTiIsICJUSFJFRSIsICJmbG9hdCIsICJUSFJFRSIsICJkaWZmdXNlQ29sb3IiLCAiZmxvYXQiLCAibWl4IiwgInZlYzIiLCAidmVjMyIsICJ2ZWM0IiwgImZsb2F0IiwgIkZuIiwgIkZuIiwgImZsb2F0IiwgInZlYzQiLCAiZGlmZnVzZUNvbG9yIiwgIm1peCIsICJmbG9hdCIsICJ2ZWMzIiwgInZlYzIiXQp9Cg==
