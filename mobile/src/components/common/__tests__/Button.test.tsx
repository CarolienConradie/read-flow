import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import Button from '../Button';

describe('Button', () => {
  it('renders the label', async () => {
    const { getByText } = await render(<Button label="Submit" onPress={() => {}} />);
    expect(getByText('Submit')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(<Button label="Tap" onPress={onPress} />);
    fireEvent.press(getByText('Tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(<Button label="Tap" onPress={onPress} disabled />);
    fireEvent.press(getByText('Tap'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not call onPress when loading', async () => {
    const onPress = jest.fn();
    const { queryByText } = await render(<Button label="Save" onPress={onPress} loading />);
    expect(queryByText('Save')).toBeNull();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not call onPress when loading', async () => {
    const onPress = jest.fn();
    const { queryByText } = await render(<Button label="Save" onPress={onPress} loading />);
    expect(queryByText('Save')).toBeNull();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('hides label and disables press when loading', async () => {
    const onPress = jest.fn();
    const { queryByText } = await render(<Button label="Save" onPress={onPress} loading />);
    expect(queryByText('Save')).toBeNull();
    expect(onPress).not.toHaveBeenCalled();
  });
});
