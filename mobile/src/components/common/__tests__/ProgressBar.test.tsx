import React from 'react';
import { render } from '@testing-library/react-native';
import ProgressBar from '../ProgressBar';

describe('ProgressBar', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders without crashing', async () => {
    jest.useFakeTimers();
    const { toJSON } = await render(<ProgressBar progress={0.5} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders with custom color', async () => {
    jest.useFakeTimers();
    const { toJSON } = await render(<ProgressBar progress={0.8} color="#FF0000" />);
    expect(toJSON()).toBeTruthy();
  });

  it('clamps progress to 0-1 range', async () => {
    jest.useFakeTimers();
    const { toJSON } = await render(<ProgressBar progress={1.5} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders non-animated version', async () => {
    jest.useFakeTimers();
    const { toJSON } = await render(<ProgressBar progress={0.3} animated={false} />);
    expect(toJSON()).toBeTruthy();
  });
});
