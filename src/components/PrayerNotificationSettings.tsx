// components/PrayerNotificationSettings.tsx
import React from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

import Text from './TextWrapper';
import {
  PrayerNotificationSettings,
  PrayerNotificationMode,
  AzanSoundKey,
  PerPrayerNotificationSetting,
} from '../utils/storage';
import {
  openChannelSettings,
  getChannelIdForMode,
} from '../services/prayerNotificationService';

interface Props {
  settings: PrayerNotificationSettings;
  onChange: (next: PrayerNotificationSettings) => void;
  CustomDropdown: React.ComponentType<{
    value: any;
    options: Array<{ label: string; value: any }>;
    onSelect: (val: any) => void;
    placeholder: string;
  }>;
  alarmPermissionGranted: boolean | null;
  onRequestAlarmPermission: () => void;
}

// ─── Modes with icons ────────────────────────────────────────
const MODE_OPTIONS: Array<{
  label: string;
  value: PrayerNotificationMode;
  icon: string;
}> = [
  { label: 'Full', value: 'full_azan', icon: 'volume-2' },
  { label: '30s', value: 'short_azan', icon: 'volume-1' },
  { label: 'Vibrate', value: 'vibrate_wake', icon: 'smartphone' },
  { label: 'Sound', value: 'sound_only', icon: 'bell' },
  { label: 'Silent', value: 'silent', icon: 'bell-off' },
];

const SOUND_OPTIONS: Array<{ label: string; value: AzanSoundKey }> = [
  { label: 'Makkah', value: 'makkah' },
  { label: 'Madinah', value: 'madinah' },
];

const REMINDER_OPTIONS = [
  { label: '5 minutes before', value: 5 },
  { label: '10 minutes before', value: 10 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
];

const VIBRATION_OPTIONS = [
  { label: 'Default', value: 'default' },
  { label: 'Strong', value: 'strong' },
  { label: 'Long', value: 'long' },
];

const PRAYER_ROWS: Array<{
  key: keyof PrayerNotificationSettings['perPrayer'];
  label: string;
}> = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'sunrise', label: 'Sunrise' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
];

// ─── Primitives ──────────────────────────────────────────────
const Divider = () => <View className="h-px bg-gray-100 my-4" />;

const Toggle: React.FC<{ value: boolean; onToggle: () => void }> = ({
  value,
  onToggle,
}) => (
  <TouchableOpacity
    onPress={onToggle}
    activeOpacity={0.8}
    className={`w-12 h-7 rounded-full p-1 ${
      value ? 'bg-black items-end' : 'bg-gray-300 items-start'
    }`}
  >
    <View className="w-5 h-5 bg-white rounded-full shadow-sm" />
  </TouchableOpacity>
);

const Row: React.FC<{
  label: string;
  description?: string;
  right: React.ReactNode;
}> = ({ label, description, right }) => (
  <View className="flex-row justify-between items-center">
    <View className="flex-1 pr-4">
      <Text variant="semibold" className="text-black text-sm">
        {label}
      </Text>
      {description ? (
        <Text className="text-gray-500 text-xs mt-0.5">{description}</Text>
      ) : null}
    </View>
    {right}
  </View>
);

// ─── Icon pill row for mode selection ────────────────────────
const ModePills: React.FC<{
  value: PrayerNotificationMode;
  onChange: (v: PrayerNotificationMode) => void;
}> = ({ value, onChange }) => (
  <View className="flex-row flex-wrap gap-1.5 mt-3">
    {MODE_OPTIONS.map((opt) => {
      const active = value === opt.value;
      return (
        <TouchableOpacity
          key={opt.value}
          onPress={() => onChange(opt.value)}
          activeOpacity={0.7}
          className={`px-3 py-2 rounded-2xl border flex-row items-center ${
            active ? 'bg-black border-black' : 'bg-white border-gray-200'
          }`}
        >
          <Icon
            name={opt.icon as any}
            size={14}
            color={active ? '#FFFFFF' : '#64748B'}
          />
          <Text
            className={`text-[11px] ml-1.5 ${
              active ? 'text-white font-semibold' : 'text-gray-600'
            }`}
          >
            {opt.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);

// ─── Main component ──────────────────────────────────────────
export const PrayerNotificationSettingsPanel: React.FC<Props> = ({
  settings,
  onChange,
  CustomDropdown,
  alarmPermissionGranted,
  onRequestAlarmPermission,
}) => {
  const update = (patch: Partial<PrayerNotificationSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const updatePrayer = (
    key: keyof PrayerNotificationSettings['perPrayer'],
    patch: Partial<PerPrayerNotificationSetting>,
  ) => {
    onChange({
      ...settings,
      perPrayer: {
        ...settings.perPrayer,
        [key]: { ...settings.perPrayer[key], ...patch },
      },
    });
  };

  const setGlobalSound = (sound: AzanSoundKey) => {
    const next = { ...settings.perPrayer };
    (Object.keys(next) as Array<keyof typeof next>).forEach((k) => {
      next[k] = { ...next[k], sound };
    });
    onChange({ ...settings, perPrayer: next });
  };

  const currentGlobalSound = settings.perPrayer.fajr.sound;

  return (
    <View className="mb-6">
      <Text variant="semibold" className="text-gray-700 text-sm mb-3">
        Prayer Notifications
      </Text>

      {/* Alarm permission warning */}
      {alarmPermissionGranted === false && (
        <TouchableOpacity
          onPress={onRequestAlarmPermission}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-3 flex-row items-start"
        >
          <Icon name="alert-triangle" size={18} color="#92400E" />
          <View className="flex-1 ml-2">
            <Text variant="semibold" className="text-amber-900 text-sm">
              Enable Alarms & Reminders
            </Text>
            <Text className="text-amber-800 text-xs mt-0.5">
              For accurate prayer times, allow Hamdoo to set exact alarms.
              Tap to open settings.
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Master toggle */}
      <Row
        label="Enable Notifications"
        description="Customize Azan and sounds for each prayer"
        right={
          <Toggle
            value={settings.masterEnabled}
            onToggle={() => update({ masterEnabled: !settings.masterEnabled })}
          />
        }
      />

      {settings.masterEnabled && (
        <>
          <Divider />

          {/* Azan Reciter */}
          <Text variant="semibold" className="text-gray-700 text-sm mb-2">
            Azan Reciter
          </Text>
          <CustomDropdown
            value={currentGlobalSound}
            options={SOUND_OPTIONS}
            onSelect={(val) => setGlobalSound(val as AzanSoundKey)}
            placeholder="Select Azan Sound"
          />

          <Divider />

          {/* Pre-Azan Reminder */}
          <Row
            label="Pre-Azan Reminder"
            description="Get notified before prayer time"
            right={
              <Toggle
                value={settings.preAzanReminder.enabled}
                onToggle={() =>
                  update({
                    preAzanReminder: {
                      ...settings.preAzanReminder,
                      enabled: !settings.preAzanReminder.enabled,
                    },
                  })
                }
              />
            }
          />
          {settings.preAzanReminder.enabled && (
            <View className="mt-3">
              <CustomDropdown
                value={settings.preAzanReminder.minutesBefore}
                options={REMINDER_OPTIONS}
                onSelect={(val) =>
                  update({
                    preAzanReminder: {
                      ...settings.preAzanReminder,
                      minutesBefore: val as 5 | 10 | 15 | 30,
                    },
                  })
                }
                placeholder="Select reminder time"
              />
            </View>
          )}

          <Divider />

          {/* Vibration */}
          <Row
            label="Vibration"
            description="Vibrate on prayer notification"
            right={
              <Toggle
                value={settings.vibrationEnabled}
                onToggle={() =>
                  update({ vibrationEnabled: !settings.vibrationEnabled })
                }
              />
            }
          />
          {settings.vibrationEnabled && (
            <View className="mt-3">
              <CustomDropdown
                value={settings.vibrationPattern}
                options={VIBRATION_OPTIONS}
                onSelect={(val) =>
                  update({
                    vibrationPattern: val as 'default' | 'strong' | 'long',
                  })
                }
                placeholder="Vibration pattern"
              />
            </View>
          )}

          <Divider />

          {/* Per-prayer */}
          <Text variant="semibold" className="text-gray-700 text-sm mb-1">
            Per Prayer
          </Text>
          <Text className="text-gray-500 text-xs mb-3">
            Choose how each prayer should notify you
          </Text>

          {PRAYER_ROWS.map(({ key, label }, index) => {
            const cfg = settings.perPrayer[key];
            return (
              <View key={key}>
                <Row
                  label={label}
                  right={
                    <Toggle
                      value={cfg.enabled}
                      onToggle={() =>
                        updatePrayer(key, { enabled: !cfg.enabled })
                      }
                    />
                  }
                />
                {cfg.enabled && (
                  <>
                    <ModePills
                      value={cfg.mode}
                      onChange={(v) => updatePrayer(key, { mode: v })}
                    />

                    {(cfg.mode === 'sound_only' ||
                      cfg.mode === 'short_azan') &&
                      Platform.OS === 'android' && (
                        <TouchableOpacity
                          onPress={() =>
                            openChannelSettings(
                              getChannelIdForMode(cfg.mode, cfg.sound),
                            )
                          }
                          className="mt-3 bg-white border border-gray-200 rounded-2xl px-4 py-3 flex-row items-center justify-between"
                        >
                          <View className="flex-row items-center">
                            <Icon
                              name={
                                cfg.mode === 'sound_only' ? 'music' : 'sliders'
                              }
                              size={16}
                              color="#111"
                            />
                            <Text className="text-black text-sm ml-2">
                              {cfg.mode === 'sound_only'
                                ? 'Choose Sound from System'
                                : 'Override Sound / Vibration'}
                            </Text>
                          </View>
                          <Icon
                            name="external-link"
                            size={14}
                            color="#666"
                          />
                        </TouchableOpacity>
                      )}
                  </>
                )}
                {index < PRAYER_ROWS.length - 1 && <Divider />}
              </View>
            );
          })}
        </>
      )}
    </View>
  );
};
