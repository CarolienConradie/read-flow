import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthStackParamList } from '../types';
import { Colors, Typography, Spacing } from '../constants/theme';
import { useAuthStore } from '../store';
import { Button, Input } from '../components/common';

const isWeb = Platform.OS === 'web';

let Google: typeof import('expo-auth-session/providers/google') | null = null;
let WebBrowser: typeof import('expo-web-browser') | null = null;
if (!isWeb) {
  try {
    WebBrowser = require('expo-web-browser');
    Google = require('expo-auth-session/providers/google');
    WebBrowser?.maybeCompleteAuthSession();
  } catch {}
}

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type FormData = z.infer<typeof schema>;

type Nav = NativeStackNavigationProp<AuthStackParamList>;

// Stable hook shape: always call the same underlying hook (or a no-op stub) so
// React's hook order is deterministic across renders regardless of platform.
const useGoogleAuthReal = Google?.useAuthRequest ?? (() => [null, null, async () => ({ type: 'dismiss' } as const)] as const);

function useGoogleAuth() {
  return useGoogleAuthReal({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });
}

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const { login, loginWithGoogleCredential, loginAsDemo, isSubmitting, error, clearError } = useAuthStore();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const [request, response, promptAsync] = useGoogleAuth();

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) loginWithGoogleCredential(idToken);
    }
  }, [response, loginWithGoogleCredential]);

  const onSubmit = async (data: FormData) => {
    clearError();
    await login(data.email, data.password);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>Sign in to continue your reading practice</Text>
            </View>

            <View style={styles.form}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Email"
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onChangeText={onChange}
                    value={value}
                    error={errors.email?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Password"
                    placeholder="••••••••"
                    secureTextEntry
                    secureToggle
                    onChangeText={onChange}
                    value={value}
                    error={errors.password?.message}
                  />
                )}
              />

              {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

              <Button
                label="Sign In"
                onPress={handleSubmit(onSubmit)}
                loading={isSubmitting}
                fullWidth
                size="lg"
                style={styles.submitBtn}
              />

              <TouchableOpacity
                onPress={() => navigation.navigate('ForgotPassword')}
                style={styles.forgotBtn}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            {!isWeb && (
              <>
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity
                  style={styles.googleBtn}
                  onPress={() => promptAsync()}
                  disabled={!request || isSubmitting}
                  activeOpacity={0.75}
                >
                  <Text style={styles.googleIcon}>G</Text>
                  <Text style={styles.googleLabel}>Continue with Google</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.link}>Create one</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={loginAsDemo}
              disabled={isSubmitting}
              activeOpacity={0.7}
              style={styles.demoBtn}
              accessibilityRole="button"
              accessibilityLabel="Try the demo"
              testID="demo-button"
            >
              <Text style={styles.demoText}>Try the demo →</Text>
              <Text style={styles.demoHint}>No sign-up. Explore with sample data.</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing['2xl'],
    paddingTop: Spacing['4xl'],
    paddingBottom: Spacing['3xl'],
  },
  content: {
    gap: Spacing['2xl'],
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  header: { gap: Spacing.sm },
  title: {
    fontSize: Typography.fontSizes['3xl'],
    fontWeight: Typography.fontWeights.bold,
    color: Colors.text,
    letterSpacing: Typography.letterSpacing.tight,
  },
  subtitle: {
    fontSize: Typography.fontSizes.md,
    color: Colors.textSecondary,
    lineHeight: Typography.fontSizes.md * 1.5,
  },
  form: { gap: Spacing.base },
  errorBanner: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.error,
    backgroundColor: Colors.errorLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  submitBtn: { marginTop: Spacing.sm },
  forgotBtn: { alignSelf: 'center', paddingVertical: Spacing.xs },
  forgotText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: -Spacing.sm,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.textSecondary,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.base,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  googleIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.google,
    letterSpacing: -0.5,
  },
  googleLabel: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.text,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: { fontSize: Typography.fontSizes.base, color: Colors.textSecondary },
  link: {
    fontSize: Typography.fontSizes.base,
    color: Colors.accent,
    fontWeight: Typography.fontWeights.semibold,
  },
  demoBtn: {
    marginTop: Spacing.md,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: 2,
  },
  demoText: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.accent,
  },
  demoHint: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textTertiary,
  },
});
