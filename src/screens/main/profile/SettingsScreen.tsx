import React from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
    Switch,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    ChevronLeft,
    User,
    Moon,
    Bell,
    BookOpen,
    Globe,
    Sliders,
    Info,
    FileText,
    ShieldCheck,
    Database,
    ChevronRight,
    LucideIcon,
    Navigation,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

// --- Interfaces ---
interface SettingItemProps {
    icon: LucideIcon;
    title: string;
    value?: string;
    isSwitch?: boolean;
    switchValue?: boolean;
    onValueChange?: (val: boolean) => void;
    onPress?: () => void;
    isLast?: boolean;
    subText?: string;
}

const SettingsScreen: React.FC = () => {
    const [isPushEnabled, setIsPushEnabled] = React.useState(true);
    const [isReadingMode, setIsReadingMode] = React.useState(false);
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();

    return (
        <View className="flex-1 bg-[#F8FAFC]"> 

            {/* 1. HEADER GRADIENT (Lighter version of your colors) */}
            <LinearGradient
                colors={['#90c292', '#E2EED8', '#F8FAFC']} 
                locations={[0, 0.6, 1]}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 220 }}
            />

            {/* HEADER WITH DYNAMIC TOP MARGIN */}
            <View
                style={{ paddingTop: insets.top > 0 ? insets.top : 20 }}
                className="flex-row items-center justify-between px-6 pb-4 mt-5"
            >
                {/* 2. HEADER NAVIGATION */}
                <TouchableOpacity
                    className="p-2 bg-white/60 rounded-full border border-white shadow-sm"
                    onPress={() => navigation.goBack()}
                >
                    <ChevronLeft size={22} color="#1B5E20" />
                </TouchableOpacity>
                <Text className="text-[#1B5E20] text-xl font-bold">Settings</Text>
                <View className="w-10" />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                className="px-6 mt-4"
            >
                {/* SECTION 1: USER */}
                <SectionHeader title="User Settings" />
                <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
                    <SettingItem icon={User} title="Edit Profile" />
                    <SettingItem icon={ShieldCheck} title="Account Security" value="High" isLast />
                </View>

                {/* SECTION 2: EXPERIENCE */}
                <SectionHeader title="Experience" />
                <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
                    <SettingItem
                        icon={Bell}
                        title="Push Notifications"
                        isSwitch
                        switchValue={isPushEnabled}
                        onValueChange={setIsPushEnabled}
                    />
                    <SettingItem
                        icon={BookOpen}
                        title="Reading Mode"
                        subText="Enhanced contrast for Quran"
                        isSwitch
                        switchValue={isReadingMode}
                        onValueChange={setIsReadingMode}
                    />
                    <SettingItem icon={Moon} title="Theme" value="Light Mode" />
                    <SettingItem icon={Database} title="Downloads & Storage" value="1.2 GB" isLast />
                </View>

                {/* SECTION 3: SYSTEM */}
                <SectionHeader title="System Settings" />
                <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-6">
                    <SettingItem icon={Globe} title="App Language" value="English" />
                    <SettingItem icon={Sliders} title="System Settings" subText="Adhan & Haptic feedback" isLast />
                </View>

                {/* SECTION 4: LEGAL */}
                <SectionHeader title="About App" />
                <View className="bg-white rounded-[30px] border border-slate-100 shadow-sm overflow-hidden mb-8">
                    <SettingItem icon={Info} title="Version Info" value="v1.0.42" />
                    <SettingItem icon={FileText} title="Terms of Service" />
                    <SettingItem icon={ShieldCheck} title="Privacy Policy" isLast />
                </View>

                <Text className="text-slate-400 text-center text-[12px]   mb-4 font-medium">
                    Made with ❤️ for the Ummah
                </Text>
                <Text className="text-slate-400 text-center text-[10px]  tracking-[1px] mb-4 font-medium">
                    v1.4.2
                </Text>
            </ScrollView>
        </View>
    );
};


const SectionHeader = ({ title }: { title: string }) => (
    <Text className="text-slate-400 text-[11px] font-bold uppercase tracking-[2px] ml-5 mb-3">
        {title}
    </Text>
);

const SettingItem: React.FC<SettingItemProps> = ({
    icon: Icon, title, value, isSwitch, switchValue, onValueChange, isLast, subText, onPress
}) => (
    <TouchableOpacity
        disabled={isSwitch}
        onPress={onPress}
        activeOpacity={0.6}
        className={`flex-row items-center p-5 ${!isLast ? 'border-b border-slate-50' : ''}`}
    >
        <View className="bg-[#E2EED8] p-2.5 rounded-2xl mr-4 shadow-sm">
            <Icon size={18} color="#1B5E20" strokeWidth={2.5} />
        </View>

        <View className="flex-1">
            <Text className="text-slate-800 font-bold text-[15px]">{title}</Text>
            {subText && <Text className="text-slate-400 text-[10px] mt-0.5 font-medium">{subText}</Text>}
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
                {value && <Text className="text-slate-400 text-sm mr-2 font-medium">{value}</Text>}
                <ChevronRight size={16} color="#CBD5E1" strokeWidth={3} />
            </View>
        )}
    </TouchableOpacity>
);

export default SettingsScreen;