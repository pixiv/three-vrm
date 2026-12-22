export interface VRMExpressionLoaderPluginOptions {
    /**
     * Whether VRM 0.x blend shape groups with `presetName: "unknown"` and a name that matches `Surprised`
     * (case-insensitive) are loaded as the VRM 1.0 `surprised` preset, as UniVRM does when it migrates VRM 0.x models.
     * Other `unknown` groups stay custom expressions.
     *
     * @default false
     */
    migrateV0Surprised?: boolean;
}
