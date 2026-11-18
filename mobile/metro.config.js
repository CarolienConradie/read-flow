// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The app and the public demo are one codebase split by EXPO_PUBLIC_DEMO,
// which is inlined into the transformed source. Metro's transform cache does
// not key on that value, so without this the second build can reuse the first
// one's output and `build:web` could ship the demo to production (or the
// reverse). A separate cache per build keeps both correct without clearing it.
config.cacheVersion = [config.cacheVersion, process.env.EXPO_PUBLIC_DEMO === '1' ? 'demo' : 'app']
  .filter(Boolean)
  .join(':');

module.exports = config;
