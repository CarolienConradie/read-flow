import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { impactLight } from '../utils/haptics';
import { RootStackParamList } from '../types';
import { Colors, Typography, Spacing, Radii, Shadows } from '../constants/theme';
import { Button } from '../components/common';
import { usePreferencesStore } from '../store';

const useNativeDriver = Platform.OS !== 'web';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SLIDES = [
  {
    id: '1',
    icon: '📖',
    title: 'Read Better, Remember More',
    body: 'Short, focused sessions that build comprehension and retention — speed follows once you understand what you read.',
    accent: Colors.accent,
    stats: [
      { value: '10 min', label: 'a day' },
      { value: 'Recall', label: 'over racing' },
    ],
  },
  {
    id: '2',
    icon: '📈',
    title: 'See Honest Progress',
    body: 'Effective reading speed, comprehension, and consistency — measured truthfully, with no vanity numbers.',
    accent: Colors.success,
    stats: [
      { value: 'Effective', label: 'WPM' },
      { value: 'Daily', label: 'tracking' },
    ],
  },
  {
    id: '3',
    icon: '🔥',
    title: 'Build the Habit',
    body: 'Daily goals, gentle reminders, and difficulty that adapts to how you actually read.',
    accent: Colors.streak,
    stats: [
      { value: 'Daily', label: 'goal' },
      { value: 'Adaptive', label: 'difficulty' },
    ],
  },
];

export default function OnboardingScreen() {
  const navigation = useNavigation<Nav>();
  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);
  const [activeIndex, setActiveIndex] = useState(0);

  const goToAuth = async () => {
    await completeOnboarding();
    navigation.navigate('Auth');
  };

  // Per-slide animation refs
  const fadeAnim  = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const dotWidthsRef = useRef<Animated.Value[]>(
    SLIDES.map((_, i) => new Animated.Value(i === 0 ? 24 : 6))
  );
  const dotWidths = dotWidthsRef.current;

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 320, useNativeDriver }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 8, useNativeDriver }),
    ]).start();
  };

  const animateDots = (index: number) => {
    SLIDES.forEach((_, i) => {
      Animated.timing(dotWidths[i], {
        toValue: i === index ? 24 : 6,
        duration: 250,
        useNativeDriver,
      }).start();
    });
  };

  useEffect(() => {
    animateIn();
    // Fires only once on mount — animateIn re-runs are triggered explicitly by goTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (index: number) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver }).start(() => {
      setActiveIndex(index);
      animateDots(index);
      animateIn();
    });
  };

  const handleNext = async () => {
    await impactLight();
    if (activeIndex < SLIDES.length - 1) {
      goTo(activeIndex + 1);
    } else {
      goToAuth();
    }
  };

  const slide = SLIDES[activeIndex];
  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      {/* Skip */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.navigate('Auth')}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Slide content */}
      <Animated.View
        style={[styles.slide, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
      >
        {/* Icon ring */}
        <View style={[styles.iconRing, { borderColor: slide.accent + '40' }]}>
          <View style={[styles.iconBg, { backgroundColor: slide.accent + '18' }]}>
            <Text style={styles.icon}>{slide.icon}</Text>
          </View>
        </View>

        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>

        {/* Mini stats */}
        <View style={styles.statsRow}>
          {slide.stats.map((s, i) => (
            <View key={i} style={[styles.statPill, { borderColor: slide.accent + '30' }]}>
              <Text style={[styles.statValue, { color: slide.accent }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Footer */}
      <View style={styles.footer}>
        {/* Progress dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => i < activeIndex && goTo(i)}>
              <Animated.View
                style={[
                  styles.dot,
                  {
                    width: dotWidths[i],
                    backgroundColor: i === activeIndex ? Colors.primary : Colors.border,
                  },
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Button
          label={isLast ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          fullWidth
          size="lg"
        />

        {isLast && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Auth')}
            style={styles.loginLink}
          >
            <Text style={styles.loginText}>
              Already have an account?{' '}
              <Text style={styles.loginBold}>Log in</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  topBar: {
    alignItems: 'flex-end',
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing.base,
  },
  skipText: {
    fontSize: Typography.fontSizes.base,
    color: Colors.textTertiary,
  },

  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing['2xl'],
    gap: Spacing.lg,
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
  },

  iconRing: {
    width: 120,
    height: 120,
    borderRadius: Radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  iconBg: {
    width: 96,
    height: 96,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 44 },

  title: {
    fontSize: Typography.fontSizes['2xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    textAlign: 'center',
    letterSpacing: Typography.letterSpacing.tight,
  },
  body: {
    fontSize: Typography.fontSizes.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: Typography.fontSizes.md * 1.65,
    maxWidth: 300,
  },

  statsRow: { flexDirection: 'row', gap: Spacing.base, marginTop: Spacing.sm },
  statPill: {
    minWidth: 120,
    alignItems: 'center',
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    backgroundColor: Colors.surface,
    gap: 4,
    ...Shadows.sm,
  },
  statValue: { fontSize: Typography.fontSizes.lg, fontWeight: Typography.fontWeights.bold },
  statLabel: { fontSize: Typography.fontSizes.sm, color: Colors.textTertiary, textAlign: 'center' },

  footer: {
    paddingHorizontal: Spacing['2xl'],
    paddingBottom: Spacing['3xl'],
    gap: Spacing.lg,
    alignItems: 'center',
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
  },
  dots: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  dot: { height: 6, borderRadius: Radii.full },

  loginLink: { marginTop: Spacing.xs },
  loginText: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  loginBold: { color: Colors.text, fontWeight: Typography.fontWeights.semibold },
});
