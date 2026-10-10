import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';

// ─── Icon name type — Feather's map ───
type FeatherName = React.ComponentProps<typeof Feather>['name'];

interface SettingItemProps {
  icon: FeatherName;
  title: string;
  value?: string;
  isSwitch?: boolean;
  switchValue?: boolean;
  onValueChange?: (val: boolean) => void;
  onPress?: () => void;
  isLast?: boolean;
  subText?: string;
}

const SettingsScreenInner: React.FC = () => {
  const [isPushEnabled, setIsPushEnabled] = React.useState(true);
  const [isReadingMode, setIsReadingMode] = React.useState(false);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      {/* Header gradient */}
      <LinearGradient
        colors={['#90c292', '#E2EED8', '#F8FAFC']}
        locations={[0, 0.6, 1]}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 220,
        }}
      />

      {/* Header */}
      <View
        style={{ paddingTop: insets.top > 0 ? insets.top : 20 }}
        className="flex-row items-center justify-between px-6 pb-4 mt-5"
      >
        <TouchableOpacity
          className="p-2 bg-white/60 rounded-full border border-white shadow-sm"
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={22} color="#1B5E20" />
        </TouchableOpacity>
        <Text className="text-[#1B5E20] text-xl font-bold">Settings</Text>
        <View className="w-10" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="px-6 mt-4"
      >
        {/* Section 1: User */}
        <SectionHeader title="User Settings" />
        <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
          <SettingItem icon="user" title="Edit Profile" />
          <SettingItem
            icon="shield"
            title="Account Security"
            value="High"
            isLast
          />
        </View>

        {/* Section 2: Experience */}
        <SectionHeader title="Experience" />
        <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
          <SettingItem
            icon="bell"
            title="Push Notifications"
            isSwitch
            switchValue={isPushEnabled}
            onValueChange={setIsPushEnabled}
          />
          <SettingItem
            icon="book-open"
            title="Reading Mode"
            subText="Enhanced contrast for Quran"
            isSwitch
            switchValue={isReadingMode}
            onValueChange={setIsReadingMode}
          />
          <SettingItem icon="moon" title="Theme" value="Light Mode" />
          <SettingItem
            icon="hard-drive"
            title="Downloads & Storage"
            value="1.2 GB"
            isLast
          />
        </View>

        {/* Section 3: System */}
        <SectionHeader title="System Settings" />
        <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
          <SettingItem icon="globe" title="App Language" value="English" />
          <SettingItem
            icon="sliders"
            title="System Settings"
            subText="Adhan & Haptic feedback"
            isLast
          />
        </View>

        {/* Section 4: Legal */}
        <SectionHeader title="About App" />
        <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-8">
          <SettingItem icon="info" title="Version Info" value="v1.0.42" />
          <SettingItem icon="file-text" title="Terms of Service" />
          <SettingItem icon="shield" title="Privacy Policy" isLast />
        </View>

        <Text className="text-slate-400 text-center text-[12px] mb-4 font-medium">
          Emcaret dev
        </Text>
        <Text className="text-slate-400 text-center text-[10px] tracking-[1px] mb-4 font-medium">
          v1.4.2
        </Text>
      </ScrollView>
    </View>
  );
};

const SectionHeader = React.memo<{ title: string }>(({ title }) => (
  <Text className="text-slate-400 text-[11px] font-bold uppercase tracking-[2px] ml-5 mb-3">
    {title}
  </Text>
));
SectionHeader.displayName = 'SectionHeader';

const SettingItem = React.memo<SettingItemProps>(
  ({
    icon,
    title,
    value,
    isSwitch,
    switchValue,
    onValueChange,
    isLast,
    subText,
    onPress,
  }) => (
    <TouchableOpacity
      disabled={isSwitch}
      onPress={onPress}
      activeOpacity={0.6}
      className={`flex-row items-center p-5 ${
        !isLast ? 'border-b border-slate-50' : ''
      }`}
    >
      <View className="bg-[#E2EED8] p-2.5 rounded-2xl mr-4 shadow-sm">
        <Feather name={icon} size={18} color="#1B5E20" />
      </View>

      <View className="flex-1">
        <Text className="text-slate-800 font-bold text-[15px]">{title}</Text>
        {subText && (
          <Text className="text-slate-400 text-[10px] mt-0.5 font-medium">
            {subText}
          </Text>
        )}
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
        <View className="flex-row items-center">
          {value && (
            <Text className="text-slate-400 text-sm mr-2 font-medium">
              {value}
            </Text>
          )}
          <Feather name="chevron-right" size={16} color="#CBD5E1" />
        </View>
      )}
    </TouchableOpacity>
  ),
);
SettingItem.displayName = 'SettingItem';

export default React.memo(SettingsScreenInner);
