import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

// Derived from the library rather than imported from react-test-renderer,
// which ships no type declarations.
type RenderResult = Awaited<ReturnType<typeof render>>;
type Element = ReturnType<RenderResult['getByTestId']>;

// RF-02 regression. A ScrollView whose content fits the viewport is never
// scrolled, so it emits no scroll event at all — end detection cannot live in
// onScroll alone, or the Finish button stays disabled and the session can never
// be completed. All 30 bundled passages are 192-244 words, which fits a desktop
// browser viewport, so this is the deployed PWA's normal case, not an edge case.
//
// Note: in @testing-library/react-native v14 both render() and fireEvent()
// are async and must be awaited, or state updates do not flush and every
// assertion silently sees the pre-event render.

const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace, goBack: jest.fn() }),
  useRoute: () => ({
    params: {
      passage: {
        id: 'p1', title: 'Test passage', text: 'word '.repeat(200),
        wordCount: 200, difficultyLevel: 'beginner', topic: 'science',
        estimatedMinutes: 1,
      },
      questions: [],
    },
  }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../store', () => ({
  useSessionStore: () => ({
    startSession: jest.fn(), endSession: jest.fn(),
    pauseSession: jest.fn(), resumeSession: jest.fn(),
    autoSave: jest.fn(), clearAutoSave: jest.fn().mockResolvedValue(undefined),
    questionsByPassage: {},
  }),
}));

import ReadingScreen from '../ReadingScreen';

const isDisabled = (b: Element) =>
  Boolean((b.props.accessibilityState as { disabled?: boolean } | undefined)?.disabled);

/** Report viewport then content height, as a real ScrollView does on mount. */
async function measure(scroll: Element, viewportH: number, contentH: number) {
  await fireEvent(scroll, 'layout', {
    nativeEvent: { layout: { width: 400, height: viewportH, x: 0, y: 0 } },
  });
  await fireEvent(scroll, 'contentSizeChange', 400, contentH);
}

describe('ReadingScreen end detection', () => {
  beforeEach(() => mockReplace.mockClear());

  it('lets the reader finish a passage that fits the viewport', async () => {
    const { getByTestId, getByText } = await render(<ReadingScreen />);
    await measure(getByTestId('reading-scroll'), 900, 800);

    expect(isDisabled(getByTestId('finish-reading-button'))).toBe(false);
    expect(getByText("I've Finished Reading →")).toBeTruthy();
  });

  it('treats an exact viewport fit as fully read', async () => {
    const { getByTestId } = await render(<ReadingScreen />);
    await measure(getByTestId('reading-scroll'), 900, 900);

    expect(isDisabled(getByTestId('finish-reading-button'))).toBe(false);
  });

  it('still requires reaching the end when the passage IS scrollable', async () => {
    const { getByTestId, getByText } = await render(<ReadingScreen />);
    await measure(getByTestId('reading-scroll'), 900, 2000);

    expect(isDisabled(getByTestId('finish-reading-button'))).toBe(true);
    expect(getByText('Read to the end to continue')).toBeTruthy();
  });

  it('enables finishing once a scrollable passage is scrolled to the end', async () => {
    const { getByTestId } = await render(<ReadingScreen />);
    const scroll = getByTestId('reading-scroll');
    await measure(scroll, 900, 2000);

    await fireEvent.scroll(scroll, {
      nativeEvent: {
        contentOffset: { y: 1100 },
        contentSize: { height: 2000, width: 400 },
        layoutMeasurement: { height: 900, width: 400 },
      },
    });

    expect(isDisabled(getByTestId('finish-reading-button'))).toBe(false);
  });

  // RF-23: these controls are glyph-only (✕, ▶, Aa). Without labels a screen
  // reader announces "multiplication x" and "black right-pointing triangle",
  // and the full-screen tap target reads as a giant unlabelled button.
  describe('accessibility', () => {
    it('labels the finish button, and says why it is unavailable', async () => {
      const { getByTestId } = await render(<ReadingScreen />);
      const btn = getByTestId('finish-reading-button');
      expect(btn.props.accessibilityRole).toBe('button');
      expect(String(btn.props.accessibilityLabel)).toMatch(/read to the end/i);

      await measure(getByTestId('reading-scroll'), 900, 800);
      expect(String(getByTestId('finish-reading-button').props.accessibilityLabel))
        .toMatch(/finished reading/i);
    });

    it('gives every interactive control a non-glyph name', async () => {
      const { getByLabelText } = await render(<ReadingScreen />);
      expect(getByLabelText('Exit reading session')).toBeTruthy();
      expect(getByLabelText(/Reading for .*\. Pause/)).toBeTruthy();
      expect(getByLabelText('Text size')).toBeTruthy();
      expect(getByLabelText('Text size 1 of 4')).toBeTruthy();
    });

    it('meets the 44pt minimum touch target on the icon buttons', async () => {
      const { getByLabelText } = await render(<ReadingScreen />);
      for (const name of ['Exit reading session', 'Text size']) {
        const style = StyleSheet.flatten(getByLabelText(name).props.style);
        expect(style.width).toBeGreaterThanOrEqual(44);
        expect(style.height).toBeGreaterThanOrEqual(44);
      }
    });
  });
});
