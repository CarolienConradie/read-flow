import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import Input from '../Input';

describe('Input', () => {
  it('renders without label', async () => {
    const { getByPlaceholderText } = await render(<Input placeholder="Enter text" />);
    expect(getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('renders with label', async () => {
    const { getByText } = await render(<Input label="Email" placeholder="Enter email" />);
    expect(getByText('Email')).toBeTruthy();
  });

  it('shows error message', async () => {
    const { getByText } = await render(<Input label="Email" error="Invalid email" />);
    expect(getByText('Invalid email')).toBeTruthy();
  });

  it('toggles secure text visibility', async () => {
    const { getByText, findByText } = await render(<Input label="Password" secureToggle secureTextEntry />);
    expect(getByText('Show')).toBeTruthy();
    fireEvent.press(getByText('Show'));
    expect(await findByText('Hide')).toBeTruthy();
  });

  it('calls onChangeText', async () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = await render(
      <Input placeholder="Type here" onChangeText={onChangeText} />
    );
    fireEvent.changeText(getByPlaceholderText('Type here'), 'hello');
    expect(onChangeText).toHaveBeenCalledWith('hello');
  });

  it('does not render toggle when secureToggle is false', async () => {
    const { queryByText } = await render(<Input label="Password" />);
    expect(queryByText('Show')).toBeNull();
    expect(queryByText('Hide')).toBeNull();
  });
});
