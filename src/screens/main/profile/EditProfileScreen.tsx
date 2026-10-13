import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Feather from 'react-native-vector-icons/Feather';

import Text from '../../../components/TextWrapper';
import { useAuth } from '../../../hooks/useAuth';
import type { Gender, UpdateMeRequest } from '../../../types/auth.types';
import { ApiError } from '../../../types/api.types';
import { authErrorMessage } from '../../../utils/authErrors';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const BIO_MAX = 200;

const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [dob, setDob] = useState(user?.dob ?? '');
  const [gender, setGender] = useState<Gender | null>(user?.gender ?? null);
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const trimmedPhone = phone.trim();
  const trimmedDob = dob.trim();
  const trimmedBio = bio.trim();

  const isNameValid = trimmedName.length >= 2 && trimmedName.length <= 60;

  const patch = useMemo<UpdateMeRequest>(() => {
    const next: UpdateMeRequest = {};
    if (trimmedName !== (user?.name ?? '')) next.name = trimmedName;
    if (trimmedPhone !== (user?.phone ?? '')) next.phone = trimmedPhone || null;
    if (trimmedDob !== (user?.dob ?? '')) next.dob = trimmedDob || null;
    if (gender !== (user?.gender ?? null)) next.gender = gender;
    if (trimmedBio !== (user?.bio ?? '')) next.bio = trimmedBio || null;
    return next;
  }, [trimmedName, trimmedPhone, trimmedDob, trimmedBio, gender, user]);

  const isDirty = Object.keys(patch).length > 0;
  const canSave = isNameValid && isDirty && !saving;

  const handleSave = useCallback(async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await updateProfile(patch);
      navigation.goBack();
    } catch (err) {
      if (err instanceof ApiError) {
        Alert.alert('Could not save', authErrorMessage(err));
      } else {
        Alert.alert('Could not save', 'Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }, [canSave, patch, updateProfile, navigation]);

  const handleDiscard = useCallback(() => {
    if (!isDirty) {
      navigation.goBack();
      return;
    }
    Alert.alert('Discard changes?', 'Your edits will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  }, [isDirty, navigation]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleDiscard}
            activeOpacity={0.7}
            style={styles.headerBtn}
          >
            <Feather name="chevron-left" size={22} color="#0F172A" />
          </TouchableOpacity>

          <Text variant="semibold" style={styles.headerTitle}>
            Edit Profile
          </Text>

          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            activeOpacity={0.7}
            style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text variant="semibold" style={styles.saveBtnText}>
                Save
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Field label="Name" required>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor="#CBD5E1"
              style={styles.input}
              maxLength={60}
              autoCapitalize="words"
            />
          </Field>

          <Field label="Email" hint="Email cannot be changed">
            <View style={[styles.input, styles.inputDisabled]}>
              <Text variant="regular" style={styles.inputDisabledText}>
                {user?.email ?? ''}
              </Text>
            </View>
          </Field>

          <Field label="Phone">
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              placeholderTextColor="#CBD5E1"
              style={styles.input}
              keyboardType="phone-pad"
              maxLength={20}
            />
          </Field>

          <Field label="Date of Birth" hint="Format: YYYY-MM-DD">
            <TextInput
              value={dob}
              onChangeText={setDob}
              placeholder="1995-08-24"
              placeholderTextColor="#CBD5E1"
              style={styles.input}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
              maxLength={10}
            />
          </Field>

          <Field label="Gender">
            <View style={styles.genderRow}>
              {GENDERS.map((g) => {
                const active = gender === g.value;
                return (
                  <TouchableOpacity
                    key={g.value}
                    activeOpacity={0.85}
                    onPress={() =>
                      setGender((prev) => (prev === g.value ? null : g.value))
                    }
                    style={[styles.genderChip, active && styles.genderChipActive]}
                  >
                    <Text
                      variant={active ? 'semibold' : 'regular'}
                      style={[
                        styles.genderChipText,
                        active && styles.genderChipTextActive,
                      ]}
                    >
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Field>

          <Field
            label="Bio"
            hint={`${bio.length}/${BIO_MAX}`}
          >
            <TextInput
              value={bio}
              onChangeText={(v) => setBio(v.slice(0, BIO_MAX))}
              placeholder="A short line about you"
              placeholderTextColor="#CBD5E1"
              style={[styles.input, styles.inputMultiline]}
              multiline
              numberOfLines={4}
              maxLength={BIO_MAX}
              textAlignVertical="top"
            />
          </Field>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const Field: React.FC<{
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ label, hint, required, children }) => (
  <View style={styles.field}>
    <View style={styles.fieldHeader}>
      <Text variant="semibold" style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {hint ? (
        <Text variant="regular" style={styles.fieldHint}>
          {hint}
        </Text>
      ) : null}
    </View>
    {children}
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  flex: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#0F172A', fontSize: 16, letterSpacing: -0.2 },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#059669',
    minWidth: 66,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: { backgroundColor: '#CBD5E1' },
  saveBtnText: { color: '#FFFFFF', fontSize: 13 },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 60,
  },

  field: { marginBottom: 20 },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  fieldLabel: { color: '#475569', fontSize: 13 },
  required: { color: '#DC2626' },
  fieldHint: { color: '#94A3B8', fontSize: 11 },

  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputMultiline: {
    minHeight: 100,
    paddingTop: 14,
  },
  inputDisabled: {
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
  },
  inputDisabledText: { color: '#94A3B8', fontSize: 15 },

  genderRow: { flexDirection: 'row', gap: 10 },
  genderChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  genderChipActive: { borderColor: '#059669', backgroundColor: '#ECFDF5' },
  genderChipText: { color: '#475569', fontSize: 13 },
  genderChipTextActive: { color: '#047857' },
});

export default EditProfileScreen;
