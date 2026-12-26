import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { mockAuthService } from '../services/api/mockAuthService';
import { useAppStore } from '../store/useAppStore';
import { OnboardingStackParamList } from '../navigation/types';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'OtpLogin'>;

export const OtpLoginScreen = ({ navigation }: Props) => {
  const role = useAppStore((state) => state.role);
  const setOtpHint = useAppStore((state) => state.setOtpHint);
  const setPhone = useAppStore((state) => state.setPhone);
  const setEmail = useAppStore((state) => state.setEmail);
  const setAuthenticated = useAppStore((state) => state.setAuthenticated);
  const [phone, updatePhone] = useState('+91 9');
  const [email, setEmailInput] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(false);
  const [emailHint, setEmailHint] = useState('');

  const isValidEmail = (value: string) => /\S+@\S+\.\S+/.test(value.trim());

  const requestCode = async () => {
    if (!role) {
      Alert.alert('Role required', 'Please select a field role first.');
      navigation.goBack();
      return;
    }

    if (!phone.trim()) {
      Alert.alert('Phone required', 'Enter your phone number to continue.');
      return;
    }

    if (!isValidEmail(email)) {
      Alert.alert('Valid email required', 'Enter the email address that should receive the OTP.');
      return;
    }

    setLoading(true);
    try {
      const response = await mockAuthService.requestOtp(phone, email, role);
      setOtpHint(response.otpHint);
      setEmailHint(response.emailHint);
      setPhone(phone);
      setEmail(email.trim().toLowerCase());
      setRequested(true);
    } catch (error) {
      const message =
        error instanceof Error && error.message === 'Network request failed'
          ? 'Unable to reach the OTP server. Start `npm run otp-server` and make sure your phone and computer are on the same Wi-Fi.'
          : error instanceof Error
            ? error.message
            : 'Please check phone and email details.';
      Alert.alert('Unable to send OTP', message);
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    if (!otp.trim()) {
      Alert.alert('OTP required', 'Enter the OTP sent to your email inbox.');
      return;
    }

    setLoading(true);
    try {
      const ok = await mockAuthService.verifyOtp(phone, email, otp);
      if (!ok) {
        Alert.alert('Invalid code', 'The OTP could not be verified.');
        return;
      }
      setAuthenticated(true);
      navigation.navigate('VesselRegistration');
    } catch (error) {
      const message =
        error instanceof Error && error.message === 'Network request failed'
          ? 'Unable to reach the OTP server. Start `npm run otp-server` and make sure your phone and computer are on the same Wi-Fi.'
          : error instanceof Error
            ? error.message
            : 'Please try again.';
      Alert.alert('Verification failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow={role ?? 'OceanMind'}
        title="Secure access login"
        subtitle="Enter your phone number and email. The OTP will be sent to the entered email address."
      />
      <View style={styles.field}>
        <Text style={styles.label}>Phone number</Text>
        <TextInput
          value={phone}
          onChangeText={updatePhone}
          style={styles.input}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          placeholderTextColor={theme.colors.textMuted}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Email address</Text>
        <TextInput
          value={email}
          onChangeText={setEmailInput}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="captain@bluewave.app"
          placeholderTextColor={theme.colors.textMuted}
        />
      </View>
      <PrimaryButton label="Send OTP" onPress={requestCode} loading={loading && !requested} />
      {requested ? (
        <>
          <View style={styles.mailCard}>
            <Text style={styles.mailEyebrow}>OTP delivery</Text>
            <Text style={styles.mailValue}>Code sent to {emailHint || email.trim().toLowerCase()}</Text>
            <Text style={styles.mailCopy}>Use the OTP sent to your email inbox to continue.</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Enter email OTP</Text>
            <TextInput
              value={otp}
              onChangeText={setOtp}
              style={styles.input}
              keyboardType="number-pad"
              placeholder="2406"
              placeholderTextColor={theme.colors.textMuted}
              maxLength={6}
            />
          </View>
          <PrimaryButton label="Verify and continue" onPress={verifyCode} loading={loading && requested} />
        </>
      ) : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  field: {
    gap: 8,
  },
  label: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    height: 58,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    fontSize: 16,
    color: theme.colors.text,
  },
  hintCard: {
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    ...theme.shadows.card,
  },
  mailCard: {
    borderRadius: theme.radius.card,
    backgroundColor: 'rgba(255,255,255,0.88)',
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.soft,
  },
  mailEyebrow: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  mailValue: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  mailCopy: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
});
