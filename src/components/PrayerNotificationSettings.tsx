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

// Reuse the CustomDropdown from PrayerScreen — import it or re-declare
// For now we'll accept it as a prop to avoid duplication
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

const MODE_OPTIONS: Array<{ label: string; value: PrayerNotificationMode }> = [
  { label: 'Full Azan', value: 'full_azan' },
  { label: '30s Azan', value: 'short_azan' },
  { label: 'Vibrate + Wake', value: 'vibrate_wake' },
  { label: 'Notification Sound', value: 'sound_only' },
  { label: 'Silent', value: 'silent' },
  { label: 'Off', value: 'off' },
];

const SOUND_OPTIONS: Array<{ label: string; value: AzanSoundKey }> = [
  { label: 'Makkah', value: 'makkah' },
  { label: 'Madinah', value: 'madinah' },
];

const REMINDER_OPTIONS: Array<{ label: string; value: 5 | 10 | 15 | 30 }> = [
  { label: '5 minutes before', value: 5 },
  { label: '10 minutes before', value: 10 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
];

const VIBRATION_OPTIONS: Array<{
  label: string;
  value: 'default' | 'strong' | 'long';
}> = [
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

// ─── Small toggle (matches your existing style) ──────────────
const Toggle: React.FC<{ value: boolean; onToggle: () => void }> = ({
  value,
  onToggle,
}) => (
  <TouchableOpacity
    onPress={onToggle}
    className={`w-12 h-7 rounded-full p-1 ${
      value ? 'bg-black items-end' : 'bg-gray-300 items-start'
    }`}
  >
    <View className="w-5 h-5 bg-white rounded-full shadow-sm" />
  </TouchableOpacity>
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

  // Changing global sound updates all prayers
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
      <Text variant="semibold" className="text-gray-700 text-sm mb-2">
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
              For accurate prayer times, allow Hamdoo to set exact alarms. Tap
              to open settings.
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* MASTER TOGGLE */}
      <View className="bg-gray-50 p-4 rounded-3xl border border-gray-100 mb-3">
        <View className="flex-row justify-between items-center mb-3">
          <View className="flex-1 pr-4">
            <Text variant="semibold" className="text-black text-sm">
              Enable Notifications
            </Text>
            <Text className="text-gray-500 text-xs mt-0.5">
              Customize Azan and notification sounds for each prayer
            </Text>
          </View>
          <Toggle
            value={settings.masterEnabled}
            onToggle={() => update({ masterEnabled: !settings.masterEnabled })}
          />
        </View>


      {settings.masterEnabled && (
        <>
          {/* SOUND PICKER */}
          <View className="mb-3">
            <Text variant="semibold" className="text-gray-700 text-xs mb-2">
              Azan Reciter
            </Text>
            <CustomDropdown
              value={currentGlobalSound}
              options={SOUND_OPTIONS}
              onSelect={(val) => setGlobalSound(val as AzanSoundKey)}
              placeholder="Select Azan Sound"
            />
          </View>

          {/* PRE-AZAN REMINDER */}
          <View className="bg-gray-50 p-4 rounded-3xl border border-gray-200 mb-3">
            <View className="flex-row justify-between items-center">
              <View className="flex-1 pr-4">
                <Text variant="semibold" className="text-black text-sm">
                  Pre-Azan Reminder
                </Text>
                <Text className="text-gray-500 text-xs mt-0.5">
                  Get notified before prayer time
                </Text>
              </View>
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
            </View>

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
          </View>

          {/* VIBRATION */}
          <View className="bg-gray-50 p-4 rounded-3xl border border-gray-200 mb-3">
            <View className="flex-row justify-between items-center">
              <View className="flex-1 pr-4">
                <Text variant="semibold" className="text-black text-sm">
                  Vibration
                </Text>
                <Text className="text-gray-500 text-xs mt-0.5">
                  Vibrate on prayer notification
                </Text>
              </View>
              <Toggle
                value={settings.vibrationEnabled}
                onToggle={() =>
                  update({ vibrationEnabled: !settings.vibrationEnabled })
                }
              />
            </View>

            {settings.vibrationEnabled && (
              <View className="mt-3">
                <CustomDropdown
                  value={settings.vibrationPattern}
                  options={VIBRATION_OPTIONS}
                  onSelect={(val) =>
                    update({ vibrationPattern: val as 'default' | 'strong' | 'long' })
                  }
                  placeholder="Vibration pattern"
                />
              </View>
            )}
          </View>

          {/* PER-PRAYER LIST */}
          <Text variant="semibold" className="text-gray-700 text-xs mt-4 mb-2">
            Per Prayer
          </Text>
          {PRAYER_ROWS.map(({ key, label }) => {
            const cfg = settings.perPrayer[key];
            return (
              <View
                key={key}
                className="bg-gray-50 p-4 rounded-3xl border border-gray-200 mb-3"
              >
                <View className="flex-row justify-between items-center">
                  <Text variant="semibold" className="text-black text-sm">
                    {label}
                  </Text>
                  <Toggle
                    value={cfg.enabled}
                    onToggle={() =>
                      updatePrayer(key, { enabled: !cfg.enabled })
                    }
                  />
                </View>

                {cfg.enabled && (
                  <View className="mt-3">
                    <CustomDropdown
                      value={cfg.mode}
                      options={MODE_OPTIONS}
                      onSelect={(val) =>
                        updatePrayer(key, {
                          mode: val as PrayerNotificationMode,
                        })
                      }
                      placeholder="Select mode"

                    />
                  </View>
                )}

                {cfg.enabled && cfg.mode === 'sound_only' && Platform.OS === 'android' && (
                  <TouchableOpacity
                    onPress={() => openChannelSettings(getChannelIdForMode(cfg.mode, cfg.sound))}
                    className="mt-3 bg-white border border-gray-200 rounded-2xl px-4 py-3 flex-row items-center justify-between"
                  >
                    <View className="flex-row items-center">
                      <Icon name="music" size={16} color="#111" />
                      <Text className="text-black text-sm ml-2">
                        Choose Sound from System
                      </Text>
                    </View>
                    <Icon name="external-link" size={14} color="#666" />
                  </TouchableOpacity>
                )}
                {cfg.enabled && cfg.mode === 'short_azan' && Platform.OS === 'android' && (
                  <TouchableOpacity
                    onPress={() => openChannelSettings(getChannelIdForMode(cfg.mode, cfg.sound))}
                    className="mt-3 bg-white border border-gray-200 rounded-2xl px-4 py-3 flex-row items-center justify-between"
                  >
                    <View className="flex-row items-center">
                      <Icon name="sliders" size={16} color="#111" />
                      <Text className="text-black text-sm ml-2">
                        Override Sound / Vibration
                      </Text>
                    </View>
                    <Icon name="external-link" size={14} color="#666" />
                  </TouchableOpacity>
                )}
              </View>

            );
          })}

        </>
        )}
        </View>
    </View>
  );
};
