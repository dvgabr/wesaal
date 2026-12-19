// Learn more https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite ships its web engine as a WebAssembly module, and the web worker
// that loads it imports the `.wasm` file directly. Metro only bundles a file it
// recognises as an asset, so `wasm` has to be on that list or the web build
// fails to resolve `wa-sqlite.wasm`. Native builds are unaffected.
config.resolver.assetExts.push('wasm');

module.exports = config;
