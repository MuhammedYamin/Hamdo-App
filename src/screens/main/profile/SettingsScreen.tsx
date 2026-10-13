import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  Linking,
  StyleSheet,
  Alert,
  Modal,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import Text from '../../../components/TextWrapper';
import { useAuth } from '../../../hooks/useAuth';
import type { ProfileStackParamList } from '../../../navigation/types';
import { mmkv } from '../../../utils/storage';
import {
  getAppTheme,
  getPushEnabled,
  getReadingMode,
  setAppTheme,
  setPushEnabled,
  setReadingMode,
  type AppTheme,
} from '../../../services/profile/userPreferences';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;
type FeatherName = React.ComponentProps<typeof Feather>['name'];

const APP_VERSION = (
  require('../../../../package.json') as { version: string }
).version;

// TODO: replace with real URLs
const TERMS_URL = 'https://hamdoo.app/terms-of-service';
const PRIVACY_URL = 'https://hamdoo.app/privacy-policy';
const SUPPORT_EMAIL = 'support@hamdoo.app';

// ─────────────────────────────────────────────────────────────
// Storage size estimation (MMKV-backed; rough but honest)
// ─────────────────────────────────────────────────────────────
const estimateStorageBytes = (): number => {
  try {
    const keys = mmkv.getAllKeys();
    let total = 0;
    for (const k of keys) {
      total += k.length * 2;
      const s = mmkv.getString(k);
      if (typeof s === 'string') {
        total += s.length * 2;
        continue;
      }
      const n = mmkv.getNumber(k);
      if (typeof n === 'number') {
        total += 8;
        continue;
      }
      const b = mmkv.getBoolean(k);
      if (typeof b === 'boolean') total += 1;
    }
    return total;
  } catch {
    return 0;
  }
};

const formatBytes = (b: number): string => {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

const clearAppCache = (): number => {
  try {
    const keys = mmkv.getAllKeys();
    let n = 0;
    for (const k of keys) {
      if (k.startsWith('cache_')) {
        mmkv.delete(k);
        n++;
      }
    }
    return n;
  } catch {
    return 0;
  }
};

// ─────────────────────────────────────────────────────────────
// Dialog state
// ─────────────────────────────────────────────────────────────
type DialogState =
  | { kind: 'none' }
  | { kind: 'signout' }
  | { kind: 'logout-all' }
  | { kind: 'clear-storage' }
  | { kind: 'delete-account'; step: 1 | 2 };

const SettingsScreenInner: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const {
    user,
    isEmailVerified,
    signOut,
    logoutAllDevices,
    resendVerificationOtp,
    refreshUser,
  } = useAuth();

  const [pushEnabled, setPushEnabledState] = useState(() => getPushEnabled());
  const [readingMode, setReadingModeState] = useState(() => getReadingMode());
  const [theme, setThemeState] = useState<AppTheme>(() => getAppTheme());
  const [themeExpanded, setThemeExpanded] = useState(false);
  const [storageBytes, setStorageBytes] = useState(() => estimateStorageBytes());
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [dialogBusy, setDialogBusy] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);

  useEffect(() => {
    setStorageBytes(estimateStorageBytes());
  }, []);

  const onTogglePush = useCallback((v: boolean) => {
    setPushEnabledState(v);
    setPushEnabled(v);
  }, []);

  const onToggleReadingMode = useCallback((v: boolean) => {
    setReadingModeState(v);
    setReadingMode(v);
  }, []);

  const onSelectTheme = useCallback((v: AppTheme) => {
    setThemeState(v);
    setAppTheme(v);
  }, []);

  const openEditProfile = useCallback(() => {
    navigation.navigate('EditProfile');
  }, [navigation]);

  const handleVerifyEmail = useCallback(async () => {
    if (isSendingVerify) return;
    setIsSendingVerify(true);
    try {
      await resendVerificationOtp();
      navigation.navigate('OtpVerification');
    } catch (err: any) {
      if (err?.code === 'ALREADY_VERIFIED') {
        await refreshUser();
        Alert.alert('Already verified', 'Your email is already verified.');
        return;
      }
      Alert.alert('Could not send code', 'Please try again in a moment.');
    } finally {
      setIsSendingVerify(false);
    }
  }, [isSendingVerify, resendVerificationOtp, refreshUser, navigation]);

  const openURL = useCallback((url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert('Could not open link', url),
    );
  }, []);

  // ─── dialog handlers ───
  const closeDialog = useCallback(() => {
    if (dialogBusy) return;
    setDialog({ kind: 'none' });
  }, [dialogBusy]);

  const confirmSignOut = useCallback(async () => {
    setDialogBusy(true);
    try {
      await signOut();
      setDialog({ kind: 'none' });
    } finally {
      setDialogBusy(false);
    }
  }, [signOut]);

  const confirmLogoutAll = useCallback(async () => {
    setDialogBusy(true);
    try {
      await logoutAllDevices();
      setDialog({ kind: 'none' });
    } finally {
      setDialogBusy(false);
    }
  }, [logoutAllDevices]);

  const confirmClearStorage = useCallback(() => {
    const n = clearAppCache();
    setStorageBytes(estimateStorageBytes());
    setDialog({ kind: 'none' });
    Alert.alert(
      'Cache cleared',
      n === 0
        ? 'There was nothing to clear.'
        : `Cleared ${n} item${n === 1 ? '' : 's'}.`,
    );
  }, []);

  const advanceDeleteStep = useCallback(() => {
    setDialog({ kind: 'delete-account', step: 2 });
  }, []);

  const confirmDeleteAccount = useCallback(() => {
    setDialog({ kind: 'none' });
    // TODO: wire to DELETE /api/auth/me once the backend supports it.
    Alert.alert(
      'Not available yet',
      `Account deletion isn\u2019t available in this version. Email ${SUPPORT_EMAIL} to request deletion.`,
    );
  }, []);

  const themeLabel = useMemo(() => {
    switch (theme) {
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      default:
        return 'System';
    }
  }, [theme]);

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#90c292', '#E2EED8', '#F8FAFC']}
        locations={[0, 0.6, 1]}
        style={styles.headerGradient}
      />

      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top > 0 ? insets.top : 20 },
        ]}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Feather name="chevron-left" size={22} color="#1B5E20" />
        </TouchableOpacity>
        <Text variant="semibold" style={styles.headerTitle}>
          Settings
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Account ── */}
        <SectionHeader title="Account" />
        <View style={styles.card}>
          <SettingItem
            icon="user"
            title="Edit Profile"
            subText="Name, phone, date of birth"
            onPress={openEditProfile}
          />

          {!isEmailVerified ? (
            <SettingItem
              icon="mail"
              title="Verify Email"
              subText={user?.email ?? ''}
              value={isSendingVerify ? 'Sending…' : 'Verify'}
              onPress={handleVerifyEmail}
              disabled={isSendingVerify}
            />
          ) : null}

          <SettingItem
            icon="shield"
            title="Email Status"
            value={isEmailVerified ? 'Verified' : 'Unverified'}
            isLast
          />
        </View>

        {/* ── Experience ── */}
        <SectionHeader title="Experience" />
        <View style={styles.card}>
          <SettingItem
            icon="bell"
            title="Push Notifications"
            subText="Prayer times, streaks, reminders"
            isSwitch
            switchValue={pushEnabled}
            onValueChange={onTogglePush}
          />
          <SettingItem
            icon="book-open"
            title="Reading Mode"
            subText="Enhanced contrast for Qur'an"
            isSwitch
            switchValue={readingMode}
            onValueChange={onToggleReadingMode}
          />
          <SettingItem
            icon="moon"
            title="Theme"
            value={themeLabel}
            onPress={() => setThemeExpanded((v) => !v)}
            trailing={
              <Feather
                name={themeExpanded ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#CBD5E1"
              />
            }
          />
          {themeExpanded ? (
            <View style={styles.themeRow}>
              {(['light', 'dark', 'system'] as AppTheme[]).map((t) => {
                const active = theme === t;
                const label =
                  t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'System';
                return (
                  <TouchableOpacity
                    key={t}
                    activeOpacity={0.85}
                    onPress={() => onSelectTheme(t)}
                    style={[
                      styles.themeChip,
                      active && styles.themeChipActive,
                    ]}
                  >
                    <Feather
                      name={
                        t === 'light'
                          ? 'sun'
                          : t === 'dark'
                          ? 'moon'
                          : 'smartphone'
                      }
                      size={14}
                      color={active ? '#047857' : '#6B7280'}
                    />
                    <Text
                      variant={active ? 'semibold' : 'regular'}
                      style={[
                        styles.themeChipText,
                        active && styles.themeChipTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}
          <SettingItem
            icon="hard-drive"
            title="Downloads & Storage"
            subText="Cached data on this device"
            value={formatBytes(storageBytes)}
            onPress={() => setDialog({ kind: 'clear-storage' })}
            isLast
          />
        </View>

        {/* ── About ── */}
        <SectionHeader title="About" />
        <View style={styles.card}>
          <SettingItem
            icon="info"
            title="Version"
            value={`v${APP_VERSION}`}
          />
          <SettingItem
            icon="file-text"
            title="Terms of Service"
            onPress={() => openURL(TERMS_URL)}
          />
          <SettingItem
            icon="lock"
            title="Privacy Policy"
            onPress={() => openURL(PRIVACY_URL)}
            isLast
          />
        </View>

        {/* ── Danger zone ── */}
        <SectionHeader title="Session" />
        <View style={styles.card}>
          <SettingItem
            icon="log-out"
            title="Sign Out"
            destructive
            onPress={() => setDialog({ kind: 'signout' })}
          />
          <SettingItem
            icon="shield-off"
            title="Log Out of All Devices"
            subText="Revoke every active session"
            destructive
            onPress={() => setDialog({ kind: 'logout-all' })}
            isLast
          />
        </View>

        <SectionHeader title="Danger Zone" />
        <View style={styles.card}>
          <SettingItem
            icon="trash-2"
            title="Delete Account"
            subText="Permanently remove your data"
            destructive
            onPress={() => setDialog({ kind: 'delete-account', step: 1 })}
            isLast
          />
        </View>

        <Text variant="regular" style={styles.footerText}>
          Hamdoo · v{APP_VERSION}
        </Text>
      </ScrollView>

      {/* ── Confirm dialog ── */}
      {renderDialog(
        dialog,
        {
          onCancel: closeDialog,
          onSignOut: confirmSignOut,
          onLogoutAll: confirmLogoutAll,
          onClearStorage: confirmClearStorage,
          onAdvanceDelete: advanceDeleteStep,
          onConfirmDelete: confirmDeleteAccount,
          busy: dialogBusy,
        },
      )}
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// Dialog renderer
// ─────────────────────────────────────────────────────────────
type DialogHandlers = {
  onCancel: () => void;
  onSignOut: () => void;
  onLogoutAll: () => void;
  onClearStorage: () => void;
  onAdvanceDelete: () => void;
  onConfirmDelete: () => void;
  busy: boolean;
};

const renderDialog = (state: DialogState, h: DialogHandlers) => {
  if (state.kind === 'none') return null;

  let icon: FeatherName = 'log-out';
  let title = '';
  let body = '';
  let confirmLabel = '';
  let onConfirm: () => void = h.onCancel;
  let destructive = false;

  switch (state.kind) {
    case 'signout':
      icon = 'log-out';
      title = 'Sign out?';
      body = "You'll need to sign back in to continue.";
      confirmLabel = 'Sign out';
      onConfirm = h.onSignOut;
      destructive = true;
      break;
    case 'logout-all':
      icon = 'shield-off';
      title = 'Log out of all devices?';
      body =
        'Every active session on every device will be revoked. You\u2019ll need to sign in again here.';
      confirmLabel = 'Log out all';
      onConfirm = h.onLogoutAll;
      destructive = true;
      break;
    case 'clear-storage':
      icon = 'trash-2';
      title = 'Clear cache?';
      body =
        'Removes cached data only. Your preferences, bookmarks, and reading history are not affected.';
      confirmLabel = 'Clear';
      onConfirm = h.onClearStorage;
      destructive = false;
      break;
    case 'delete-account':
      icon = 'alert-octagon';
      destructive = true;
      if (state.step === 1) {
        title = 'Delete your account?';
        body =
          'This permanently deletes your profile, reading history, and all associated data. This action cannot be undone.';
        confirmLabel = 'Continue';
        onConfirm = h.onAdvanceDelete;
      } else {
        title = 'Are you absolutely sure?';
        body =
          'Once your account is deleted it cannot be recovered. There is no undo.';
        confirmLabel = 'Delete forever';
        onConfirm = h.onConfirmDelete;
      }
      break;
  }

  return (
    <ConfirmDialog
      visible
      icon={icon}
      title={title}
      body={body}
      confirmLabel={confirmLabel}
      destructive={destructive}
      busy={h.busy}
      onCancel={h.onCancel}
      onConfirm={onConfirm}
    />
  );
};

// ─────────────────────────────────────────────────────────────
// Confirm dialog component
// ─────────────────────────────────────────────────────────────
const ConfirmDialog: React.FC<{
  visible: boolean;
  icon: FeatherName;
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  visible,
  icon,
  title,
  body,
  confirmLabel,
  destructive,
  busy,
  onCancel,
  onConfirm,
}) => {
  const backdrop = useSharedValue(0);
  const scale = useSharedValue(0.85);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdrop.value = withTiming(1, { duration: 180 });
      opacity.value = withTiming(1, { duration: 160 });
      scale.value = withSpring(1, { damping: 14, stiffness: 180, mass: 0.9 });
    } else {
      backdrop.value = 0;
      opacity.value = 0;
      scale.value = 0.85;
    }
  }, [visible, backdrop, opacity, scale]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <Animated.View style={[styles.dialogBackdrop, backdropStyle]}>
        <Pressable style={styles.dialogBackdropInner} onPress={onCancel}>
          <Animated.View style={[styles.dialogCard, cardStyle]}>
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View
                style={[
                  styles.dialogIconWrap,
                  destructive && styles.dialogIconWrapDestructive,
                ]}
              >
                <Feather
                  name={icon}
                  size={22}
                  color={destructive ? '#DC2626' : '#047857'}
                />
              </View>

              <Text variant="semibold" style={styles.dialogTitle}>
                {title}
              </Text>
              <Text variant="regular" style={styles.dialogBody}>
                {body}
              </Text>

              <View style={styles.dialogActions}>
                <TouchableOpacity
                  onPress={onCancel}
                  disabled={busy}
                  activeOpacity={0.6}
                  style={styles.dialogCancel}
                >
                  <Text variant="regular" style={styles.dialogCancelText}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <View style={styles.dialogDivider} />

                <TouchableOpacity
                  onPress={onConfirm}
                  disabled={busy}
                  activeOpacity={0.6}
                  style={styles.dialogConfirm}
                >
                  {busy ? (
                    <ActivityIndicator
                      color={destructive ? '#DC2626' : '#047857'}
                    />
                  ) : (
                    <Text
                      variant="semibold"
                      style={[
                        styles.dialogConfirmText,
                        destructive && styles.dialogConfirmTextDestructive,
                      ]}
                    >
                      {confirmLabel}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────
const SectionHeader = React.memo<{ title: string }>(({ title }) => (
  <Text variant="semibold" style={styles.sectionHeader}>
    {title}
  </Text>
));
SectionHeader.displayName = 'SectionHeader';

type SettingItemProps = {
  icon: FeatherName;
  title: string;
  value?: string;
  subText?: string;
  isSwitch?: boolean;
  switchValue?: boolean;
  onValueChange?: (v: boolean) => void;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  isLast?: boolean;
  trailing?: React.ReactNode;
};

const SettingItem = React.memo<SettingItemProps>(
  ({
    icon,
    title,
    value,
    subText,
    isSwitch,
    switchValue,
    onValueChange,
    onPress,
    disabled,
    destructive,
    isLast,
    trailing,
  }) => (
    <TouchableOpacity
      disabled={isSwitch || disabled}
      onPress={onPress}
      activeOpacity={0.6}
      style={[styles.item, !isLast && styles.itemBorder]}
    >
      <View
        style={[
          styles.itemIcon,
          destructive && styles.itemIconDestructive,
        ]}
      >
        <Feather
          name={icon}
          size={18}
          color={destructive ? '#DC2626' : '#1B5E20'}
        />
      </View>

      <View style={styles.itemBody}>
        <Text
          variant="semibold"
          style={[
            styles.itemTitle,
            destructive && styles.itemTitleDestructive,
          ]}
        >
          {title}
        </Text>
        {subText ? (
          <Text variant="regular" style={styles.itemSub}>
            {subText}
          </Text>
        ) : null}
      </View>

      {isSwitch ? (
        <Switch
          trackColor={{ false: '#E2E8F0', true: '#90c292' }}
          thumbColor="#FFFFFF"
          ios_backgroundColor="#E2E8F0"
          onValueChange={onValueChange}
          value={switchValue}
        />
      ) : (
        <View style={styles.itemTrailing}>
          {value ? (
            <Text
              variant="regular"
              style={[
                styles.itemValue,
                destructive && styles.itemValueDestructive,
              ]}
            >
              {value}
            </Text>
          ) : null}
          {trailing ?? (
            <Feather name="chevron-right" size={16} color="#CBD5E1" />
          )}
        </View>
      )}
    </TouchableOpacity>
  ),
);
SettingItem.displayName = 'SettingItem';

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  headerGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 220,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    marginTop: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  headerTitle: { color: '#1B5E20', fontSize: 18, letterSpacing: -0.3 },
  headerSpacer: { width: 40 },

  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 60,
  },

  sectionHeader: {
    color: '#94A3B8',
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginLeft: 4,
    marginBottom: 10,
    marginTop: 8,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#0e3611',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2EED8',
    marginRight: 14,
  },
  itemIconDestructive: { backgroundColor: '#FEF2F2' },
  itemBody: { flex: 1 },
  itemTitle: { color: '#0F172A', fontSize: 15, letterSpacing: -0.2 },
  itemTitleDestructive: { color: '#DC2626' },
  itemSub: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  itemTrailing: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemValue: { color: '#94A3B8', fontSize: 13 },
  itemValueDestructive: { color: '#DC2626' },

  themeRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  themeChipActive: { borderColor: '#059669', backgroundColor: '#ECFDF5' },
  themeChipText: { color: '#6B7280', fontSize: 12 },
  themeChipTextActive: { color: '#047857' },

  footerText: {
    color: '#CBD5E1',
    fontSize: 11,
    textAlign: 'center',
    letterSpacing: 0.4,
    marginTop: 4,
    marginBottom: 8,
  },

  // ── Confirm dialog ──
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  dialogBackdropInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  dialogIconWrap: {
    alignSelf: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dialogIconWrapDestructive: { backgroundColor: '#FEF2F2' },
  dialogTitle: {
    color: '#111827',
    fontSize: 17,
    textAlign: 'center',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  dialogBody: {
    color: '#6B7280',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 22,
  },
  dialogActions: {
    flexDirection: 'row',
    height: 52,
    marginHorizontal: -20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  dialogCancel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogDivider: { width: 1, backgroundColor: '#F3F4F6' },
  dialogConfirm: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogCancelText: { color: '#6B7280', fontSize: 15 },
  dialogConfirmText: { color: '#047857', fontSize: 15 },
  dialogConfirmTextDestructive: { color: '#DC2626' },
});

export default React.memo(SettingsScreenInner);
