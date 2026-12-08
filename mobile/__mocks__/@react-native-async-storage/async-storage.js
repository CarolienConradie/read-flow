// AsyncStorage has no native module under Jest, so importing it throws
// "NativeModule: AsyncStorage is null" — which made every screen untestable,
// since screens reach it through src/store. Jest picks up __mocks__ adjacent to
// the project root automatically for node_modules packages, so this applies
// everywhere without per-file boilerplate. Individual tests can still call
// jest.mock() to override it.
module.exports = require('@react-native-async-storage/async-storage/jest/async-storage-mock');
