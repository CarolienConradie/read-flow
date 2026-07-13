import React from 'react';
import { render } from '@testing-library/react-native';
import StatCard from '../StatCard';

describe('StatCard', () => {
  it('renders label and value', async () => {
    const { getByText } = await render(<StatCard label="WPM" value={250} />);
    expect(getByText('WPM')).toBeTruthy();
    expect(getByText('250')).toBeTruthy();
  });

  it('renders unit when provided', async () => {
    const { getByText } = await render(<StatCard label="Speed" value={200} unit="wpm" />);
    expect(getByText('wpm')).toBeTruthy();
  });

  it('renders subtext when provided', async () => {
    const { getByText } = await render(<StatCard label="Streak" value={7} subtext="days" />);
    expect(getByText('days')).toBeTruthy();
  });

  it('renders with accent color', async () => {
    const { getByText } = await render(<StatCard label="Best" value={350} accentColor="#FF0000" />);
    expect(getByText('350')).toBeTruthy();
  });

  it('renders without optional fields', async () => {
    const { toJSON } = await render(<StatCard label="Score" value={85} />);
    expect(toJSON()).toBeTruthy();
  });
});
