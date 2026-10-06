// Canary for the Jest transform. Importing any screen pulls in src/store ->
// authStore -> firebase/auth. @firebase/util has no `react-native` export
// condition, so resolution falls through to its ESM build, which Babel must
// transform. If `firebase` drops out of transformIgnorePatterns — or the
// pattern regresses to one that matches nothing — every screen test dies on a
// SyntaxError and screens silently become untestable again.
describe('screens are importable under Jest', () => {
  it('imports ReadingScreen, and therefore firebase/auth, without a transform error', () => {
    expect(() => require('../ReadingScreen')).not.toThrow();
    expect(typeof require('../ReadingScreen').default).toBe('function');
  });
});
