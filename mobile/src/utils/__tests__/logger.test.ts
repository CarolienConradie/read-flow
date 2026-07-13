import { logger } from '../logger';

describe('logger', () => {
  const originalConsole = { ...console };

  beforeEach(() => {
    console.debug = jest.fn();
    console.info = jest.fn();
    console.warn = jest.fn();
    console.error = jest.fn();
    console.log = jest.fn();
  });

  afterEach(() => {
    console.debug = originalConsole.debug;
    console.info = originalConsole.info;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
    console.log = originalConsole.log;
  });

  it('warn calls console.warn', () => {
    logger.warn('test warning');
    expect(console.warn).toHaveBeenCalledWith('test warning');
  });

  it('error calls console.error', () => {
    logger.error('test error');
    expect(console.error).toHaveBeenCalledWith('test error');
  });

  it('debug calls console.debug', () => {
    logger.debug('test debug');
    expect(console.debug).toHaveBeenCalledWith('test debug');
  });

  it('info calls console.info', () => {
    logger.info('test info');
    expect(console.info).toHaveBeenCalledWith('test info');
  });
});
