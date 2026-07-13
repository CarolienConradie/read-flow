import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import Card from '../Card';

describe('Card', () => {
  it('renders children', async () => {
    const { getByText } = await render(<Card><Text>Hello</Text></Card>);
    expect(getByText('Hello')).toBeTruthy();
  });

  it('renders without crashing when empty', async () => {
    const { toJSON } = await render(<Card>{null}</Card>);
    expect(toJSON()).toBeTruthy();
  });
});
