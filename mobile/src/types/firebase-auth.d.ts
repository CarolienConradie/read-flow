// Firebase JS SDK v12 ships `getReactNativePersistence` at runtime but omits it
// from the published type exports of 'firebase/auth' (see
// https://github.com/firebase/firebase-js-sdk/issues/7615).
//
// This augmentation restores only the missing type so the React Native auth
// setup in src/config/firebase.ts typechecks. It changes no runtime behaviour.
//
// The top-level `import` is required: it makes this file a module so that
// `declare module` MERGES with (augments) the real 'firebase/auth' types
// rather than replacing them.
import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: unknown): Persistence;
}
