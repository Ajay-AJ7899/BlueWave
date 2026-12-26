import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { mockAuthService } from '../services/api/mockAuthService';
import { useAppStore } from '../store/useAppStore';
import { OnboardingStackParamList } from '../navigation/types';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'VesselRegistration'>;

export const VesselRegistrationScreen = ({ navigation }: Props) => {
  const saveVesselProfile = useAppStore((state) => state.saveVesselProfile);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    vesselName: 'Sea Whisper',
    registrationId: 'TN-09-OM-145',
    vesselType: 'Motorized Gillnetter',
    homePort: 'Chennai Fishing Harbour',
  });

  const handleSubmit = async () => {
    setLoading(true);
    const profile = await mockAuthService.registerVessel(form);
    saveVesselProfile(profile);
    setLoading(false);
    navigation.navigate('LoraPairing');
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="Vessel Setup"
        title="Register the vessel"
        subtitle="This keeps route assignments, sync queues, and emergency relays tied to the right craft."
      />
      {[
        ['Vessel name', 'vesselName'],
        ['Registration ID', 'registrationId'],
        ['Vessel type', 'vesselType'],
        ['Home port', 'homePort'],
      ].map(([label, key]) => (
        <View style={styles.field} key={key}>
          <Text style={styles.label}>{label}</Text>
          <TextInput
            value={form[key as keyof typeof form]}
            onChangeText={(value) => setForm((prev) => ({ ...prev, [key]: value }))}
            style={styles.input}
            placeholderTextColor={theme.colors.textMuted}
          />
        </View>
      ))}
      <PrimaryButton label="Continue to LoRa pairing" onPress={handleSubmit} loading={loading} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.md,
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
});
