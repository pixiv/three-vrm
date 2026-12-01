import { REVISION } from 'three';
import * as TSL from 'three/tsl';

// COMPAT: pre-r178
// Before r178, normalView was the geometry normal and skipped the material's normal map.
const normalViewExport = parseInt(REVISION, 10) >= 178 ? 'normalView' : 'transformedNormalView';

// Look up the export at runtime because transformedNormalView was removed in r187.
export const normalViewCompat = TSL[normalViewExport];
