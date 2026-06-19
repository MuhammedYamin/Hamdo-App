import {
    View,
    Dimensions,
    ImageBackground,
    TextInput,
    Pressable,
    ScrollView,
    FlatList,
} from "react-native";
import Animated, {
    SlideInRight,
    SlideInLeft,
} from 'react-native-reanimated';
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { TouchableOpacity } from "react-native";
import {  useState, useEffect, useMemo, useCallback } from "react";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Text from '../../../../components/TextWrapper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { quranDbService } from '../../../../services/quranDbService'; // Adjust path

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type TabType = 'Surah' | 'Juz' | 'Hizb' | 'Editions' ;

interface SurahItem {
    id: number;
    number: number;
    name_ar: string;
    name_en: string;
    name_en_translation: string;
    type: string; 
    total_verses: number; 
}

interface JuzItem {
    id: number;
    juz_number: number;
    name_ar: string;
    start_ayah_id: number;
    end_ayah_id: number;
}

interface HizbItem {
    id: number;
    hizb_number: number;
    juz_id: number;
    name_ar: string;
    start_ayah_id: number;
    end_ayah_id: number;
}

interface EditionItem {
    id: number;
    identifier: string;
    language: string;
    name: string;
    english_name: string;
    format: string;
    type: 'translation' | 'tafsir';
}

interface JuzListItem extends JuzItem {
    surah_names: string[];
}

interface HizbListItem extends HizbItem {
    total_ayahs: number;
}

export default function QuranHomeScreen() {

    const TAB_ORDER = {
        Surah: 0,
        Juz: 1,
        Hizb: 2,
        Editions: 3,
    };




    const [slideDirection, setSlideDirection] = useState(1);
    const navigation = useNavigation();
    console.log('Navigation object:', navigation);
    const [bgImage, setBgImage] = useState(require("../../../../../assets/images/ziker_bg.webp"));

    // State Management
    const [activeTab, setActiveTab] = useState<TabType>('Surah');
    const [searchQuery, setSearchQuery] = useState('');
    const [allSurahs, setAllSurahs] = useState<SurahItem[]>([]);
    const [filteredSurahs, setFilteredSurahs] = useState<SurahItem[]>([]);
    const [quickAccessSurahs, setQuickAccessSurahs] = useState<SurahItem[]>([]);
    const [juzs, setJuzs] = useState<JuzListItem[]>([]);
    const [hizbs, setHizbs] = useState<HizbItem[]>([]);
    const [editions, setEditions] = useState<EditionItem[]>([]);
    const [editionFilter, setEditionFilter] =
        useState<'all' | 'translation' | 'tafsir'>('all');

    // Trigger soft haptic feedback on tab changes/clicks
    const triggerHaptic = () => {
        ReactNativeHapticFeedback.trigger("impactLight", {
            enableVibrateFallback: true,
            ignoreAndroidSystemSettings: false,
        });
    };

    // Load Data from clean SQLite Schema matching tables exactly
    useEffect(() => {
        const fetchQuranData = async () => {
            try {
                const db = quranDbService.connectToDatabase();

                // SURAHS
                const surahResult = await db.execute(`
                SELECT 
                    s.id,
                    s.number,
                    s.name_ar,
                    s.name_en,
                    s.name_en_translation,
                    s.type,
                    COUNT(a.id) as total_verses
                FROM surahs s
                LEFT JOIN ayahs a ON s.id = a.surah_id
                GROUP BY s.id
                ORDER BY s.id ASC;
            `);

                if (surahResult?.rows) {
                    const surahList = surahResult.rows as unknown as SurahItem[];

                    setAllSurahs(surahList);
                    setFilteredSurahs(surahList);

                    const quickIds = [1, 18, 36, 67];
                    setQuickAccessSurahs(
                        surahList.filter(s => quickIds.includes(s.id))
                    );
                }

                // JUZS
                const juzResult = await db.execute(`
             SELECT
                 j.*,
                 GROUP_CONCAT(DISTINCT s.name_en) AS surah_names
                    FROM juzs j
                    LEFT JOIN ayahs a
                        ON a.id BETWEEN j.start_ayah_id AND j.end_ayah_id
                    LEFT JOIN surahs s
                        ON s.id = a.surah_id
                    GROUP BY j.id
                    ORDER BY j.juz_number;
            `);

                if (juzResult?.rows) {
                    const parsedJuzs = (
                        juzResult.rows as unknown as any[]
                    ).map(juz => ({
                        ...juz,
                        surah_names: juz.surah_names
                            ? juz.surah_names.split(',').map((s: string) => s.trim())
                            : [],
                    }));

                    setJuzs(parsedJuzs);
                }

                // HIZBS
                const hizbResult = await db.execute(`
                SELECT *
                FROM hizbs
                ORDER BY hizb_number ASC;
            `);

                if (hizbResult?.rows) {
                    setHizbs(hizbResult.rows as unknown as HizbItem[]);
                }

                // EDITIONS (Translations + Tafsir)
                const editionResult = await db.execute(`
                SELECT *
                FROM editions
                ORDER BY english_name ASC;
            `);

                if (editionResult?.rows) {
                    setEditions(
                        editionResult.rows as unknown as EditionItem[]
                    );
                }

            } catch (error) {
                console.error(
                    '[Quran Home Exact Data Fetch Error]',
                    error
                );
            }
        };

        fetchQuranData();
    }, []);




    useEffect(() => {
        if (searchQuery.trim() === '') {
            setFilteredSurahs(allSurahs);
        } else {
            const query = searchQuery.toLowerCase().trim();
            const filtered = allSurahs.filter(surah =>
                surah.name_en.toLowerCase().includes(query) ||
                surah.name_en_translation.toLowerCase().includes(query) ||
                surah.number.toString() === query
            );
            setFilteredSurahs(filtered);
        }
    }, [searchQuery, allSurahs]);

    // Surah Row Renderer for FlatList
    const renderSurahRow = ({ item }: { item: SurahItem }) => (
        <TouchableOpacity
            onPress={() => (item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
        >
            <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-xl bg-emerald-50 items-center justify-center border border-emerald-100/50">
                    <Text variant="medium" className="text-emerald-700 text-sm">{item.number}</Text>
                </View>

                <View className="ml-4 flex-1 pr-2">
                    <View className="flex-row items-center">
                        <Text variant="medium" className="text-gray-800 text-[16px]">
                            {item.name_en}
                        </Text>
                        <Text className="text-gray-400 text-[11px] ml-1.5 font-light">
                            ({item.type === 'Meccan' ? 'Makki' : 'Madani'})
                        </Text>
                    </View>
                    <Text className="text-gray-400 text-xs mt-0.5" numberOfLines={1}>
                        {item.name_en_translation}
                    </Text>
                </View>
            </View>

            <View className="items-end">
                <Text variant="bold" className="text-emerald-800 text-[19px] font-arabic leading-7">
                    {item.name_ar}
                </Text>
                <Text className="text-gray-400 text-[11px] mt-1 tracking-wide uppercase">
                    {item.total_verses} Ayahs
                </Text>
            </View>
        </TouchableOpacity>
    );

    // Juz Row Renderer for FlatList

    const renderJuzRow = ({ item }: { item: JuzListItem }) => (
        <TouchableOpacity
            onPress={() => (item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
        >
            {/* Left */}
            <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center border border-blue-100/50">
                    <Text
                        variant="medium"
                        className="text-blue-700 text-sm"
                    >
                        {item.juz_number}
                    </Text>
                </View>

                <View className="ml-4 flex-1 pr-2">
                    <Text
                        variant="medium"
                        className="text-gray-800 text-[16px]"
                    >
                        Juz {item.juz_number}
                    </Text>

                    <Text
                        className="text-gray-400 text-xs mt-0.5"
                    >
                        Ayah {item.start_ayah_id} → {item.end_ayah_id}
                    </Text>
                    <View className="flex-row flex-wrap mt-3">
                        {item.surah_names.map((name) => (
                            <View
                                key={name}
                                className="bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1 mr-2 mb-2"
                            >
                                <Text className="text-[11px] text-emerald-700">
                                    {name}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>

            {/* Right */}
            <View className="items-end">
                <Text
                    variant="bold"
                    className="text-blue-800 text-[19px] font-arabic"
                >
                    {item.name_ar}
                </Text>

                <Text className="text-gray-400 text-[11px] mt-1 uppercase tracking-wide">
                    Part {item.juz_number}
                </Text>
            </View>
        </TouchableOpacity>
    );

    // Hizb Row Renderer for FlatList

    const renderHizbRow = ({ item }: { item: HizbItem }) => (
        <TouchableOpacity
            onPress={() => (item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
        >
            <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-xl bg-purple-50 items-center justify-center border border-purple-100/50">
                    <Text
                        variant="medium"
                        className="text-purple-700 text-sm"
                    >
                        {item.hizb_number}
                    </Text>
                </View>

                <View className="ml-4 flex-1 pr-2">
                    <Text
                        variant="medium"
                        className="text-gray-800 text-[16px]"
                    >
                        Hizb {item.hizb_number}
                    </Text>

                    <Text
                        className="text-gray-400 text-xs mt-0.5"
                    >
                        Juz {item.juz_id}
                    </Text>
                </View>
            </View>

            <View className="items-end">
                <Text
                    variant="bold"
                    className="text-purple-800 text-[19px] font-arabic"
                >
                    {item.name_ar}
                </Text>

                <Text className="text-gray-400 text-[11px] mt-1 uppercase tracking-wide">
                    Half Part
                </Text>
            </View>
        </TouchableOpacity>
    );

    // Edition Row Renderer for FlatList

    const renderEditionRow = ({
        item,
    }: {
        item: EditionItem;
    }) => (
        <TouchableOpacity
            onPress={() => (item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
        >
            <View className="flex-row items-center flex-1">
                <View
                    className={`w-10 h-10 rounded-xl items-center justify-center border ${item.type === 'tafsir'
                        ? 'bg-amber-50 border-amber-100'
                        : 'bg-emerald-50 border-emerald-100'
                        }`}
                >
                    <Icon
                        name={
                            item.type === 'tafsir'
                                ? 'book-search-outline'
                                : 'translate'
                        }
                        size={18}
                        color={
                            item.type === 'tafsir'
                                ? '#B45309'
                                : '#047857'
                        }
                    />
                </View>

                <View className="ml-4 flex-1 pr-2">
                    <Text
                        variant="medium"
                        className="text-gray-800 text-[16px]"
                        numberOfLines={1}
                    >
                        {item.english_name}
                    </Text>

                    <Text
                        className="text-gray-400 text-xs mt-0.5"
                        numberOfLines={1}
                    >
                        {item.language.toUpperCase()} • {item.identifier}
                    </Text>
                </View>
            </View>

            <View
                className={`px-3 py-1 rounded-full ${item.type === 'tafsir'
                    ? 'bg-amber-50'
                    : 'bg-emerald-50'
                    }`}
            >
                <Text
                    className={`text-[11px] uppercase tracking-wide ${item.type === 'tafsir'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                        }`}
                >
                    {item.type}
                </Text>
            </View>
        </TouchableOpacity>
    );

    const filteredEditions =
        editionFilter === 'all'
            ? editions
            : editions.filter(
                e => e.type === editionFilter
            );


    const currentData = useMemo(() => {
        switch (activeTab) {
            case 'Surah':
                return filteredSurahs;

            case 'Juz':
                return juzs;

            case 'Hizb':
                return hizbs;

            case 'Editions':
                return filteredEditions;

            default:
                return [];
        }
    }, [
        activeTab,
        filteredSurahs,
        juzs,
        hizbs,
        filteredEditions,
    ]);


    const renderCurrentItem = useCallback(
        ({ item }: any) => {
            switch (activeTab) {
                case 'Surah':
                    return renderSurahRow({ item });

                case 'Juz':
                    return renderJuzRow({ item });

                case 'Hizb':
                    return renderHizbRow({ item });

                case 'Editions':
                    return renderEditionRow({ item });

                default:
                    return null;
            }
        },
        [activeTab]
    );






    return (
        <View className="flex-1 bg-[#121212] ">

            {/* 1. FIXED BACKGROUND */}
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1.2, y: 0.5 }}
                style={{
                    position: 'absolute',
                    left: 0, right: 0, top: 0,
                    height: SCREEN_HEIGHT * 0.6,
                }}
            />


            {/* 2. FIXED HEADER */}
            <SafeAreaView className="flex-1" edges={['top', 'left', 'right']}>
                <View className="flex-row justify-between items-center px-6 mb-6 mt-4">
                    <TouchableOpacity
                        onPress={() => { triggerHaptic(); navigation.goBack(); }}
                        className="w-10 h-10 bg-white/20 rounded-full items-center justify-center border border-white/10"
                    >
                        <Icon name="arrow-left" size={20} color="white" />
                    </TouchableOpacity>
                    <Text variant="medium" className="text-white text-lg tracking-wide">Holy Qur'an</Text>
                    <View className="w-10" />
                </View>

                <View className="flex-1">
                    <View className="bg-white flex-1 rounded-t-[40px] overflow-hidden shadow-2xl">
                        <ImageBackground
                            source={bgImage}
                            resizeMode="cover"
                            className="flex-1 w-full"
                            imageStyle={{ opacity: 0.04 }}
                        >

                            {/* CONTENT WRAPPER FOR CONSISTENT PADDING */}
                            <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>

                                {/* SEARCH BAR */}
                                <View
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        backgroundColor: '#F9FAFB',
                                        borderWidth: 1,
                                        borderColor: '#E5E7EB',
                                        borderRadius: 16,
                                        paddingHorizontal: 14,
                                        paddingVertical: 12,
                                        marginBottom: 14,
                                    }}
                                >
                                    <Icon name="magnify" size={22} color="#9CA3AF" />

                                    <TextInput
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                        placeholder="Search Surah, translation or index..."
                                        placeholderTextColor="#9CA3AF"
                                        style={{
                                            flex: 1,
                                            marginLeft: 10,
                                            padding: 0,
                                            fontSize: 15,
                                            color: '#111827',
                                        }}
                                    />

                                    {searchQuery.length > 0 && (
                                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                                            <Icon name="close-circle" size={18} color="#9CA3AF" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {/* FILTER TABS (PREMIUM UPGRADE - NO LOGIC CHANGE) */}
                                <View
                                    style={{
                                        flexDirection: 'row',
                                        backgroundColor: 'rgba(255,255,255,0.7)',
                                        borderWidth: 1,
                                        borderColor: '#E5E7EB',
                                        borderRadius: 18,
                                        padding: 5,
                                        marginBottom: 16,
                                    }}
                                >
                                    {([
                                        'Surah',
                                        'Juz',
                                        'Hizb',
                                        'Editions',
                                    ] as TabType[]).map((tab) => {
                                        const isActive = activeTab === tab;

                                        return (
                                            <Pressable
                                                key={tab}
                                                onPress={() => {
                                                    const newIndex = TAB_ORDER[tab];
                                                    const currentIndex = TAB_ORDER[activeTab];

                                                    setSlideDirection(
                                                        newIndex > currentIndex ? 1 : -1
                                                    );

                                                    setActiveTab(tab);
                                                }}
                                                style={{
                                                    flexBasis: 0,
                                                    flexGrow: 1,
                                                    flexShrink: 1,
                                                    minWidth: 0,
                                                    paddingVertical: 8,
                                                    borderRadius: 14,
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    backgroundColor: isActive ? '#047857' : 'transparent',
                                                    shadowColor: isActive ? '#047857' : 'transparent',
                                                    shadowOpacity: isActive ? 0.2 : 0,
                                                    shadowRadius: 8,
                                                    elevation: isActive ? 2 : 0,
                                                }}
                                            >
                                                <Text
                                                    numberOfLines={1}
                                                    adjustsFontSizeToFit
                                                    style={{
                                                        color: isActive ? '#FFFFFF' : '#6B7280',
                                                        fontSize: 12,
                                                        fontWeight: isActive ? '600' : '500',
                                                        textAlign: 'center',
                                                        includeFontPadding: false,
                                                    }}
                                                >
                                                    {tab}
                                                </Text>
                                            </Pressable>
                                        );
                                    })}
                                </View>

                                {/* EDITION FILTERS  */}
                                {activeTab === 'Editions' && (
                                    <View
                                        style={{
                                            flexDirection: 'row',
                                            backgroundColor: '#F3F4F6',
                                            padding: 4,
                                            borderRadius: 16,
                                            marginBottom: 16,
                                        }}
                                    >
                                        {(['all', 'translation', 'tafsir'] as const).map((filter) => {
                                            const isActive = editionFilter === filter;

                                            return (
                                                <Pressable
                                                    key={filter}
                                                    onPress={() => setEditionFilter(filter)}
                                                    style={{
                                                        flex: 1,
                                                        paddingVertical: 8,
                                                        borderRadius: 12,
                                                        alignItems: 'center',
                                                        backgroundColor: isActive
                                                            ? '#047857'
                                                            : 'transparent',
                                                    }}
                                                >
                                                    <Text
                                                        style={{
                                                            color: isActive ? '#fff' : '#6B7280',
                                                            fontSize: 12,
                                                            fontWeight: isActive ? '600' : '400',
                                                        }}
                                                    >
                                                        {filter.toUpperCase()}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                )}

                            </View>

                            {/* LIST AREA  */}
                            <Animated.View
                                key={activeTab}
                                entering={
                                    slideDirection === 1
                                        ? SlideInRight.duration(250)
                                        : SlideInLeft.duration(250)
                                }
                                style={{ flex: 1 }}
                            >
                                <FlatList<any>
                                    removeClippedSubviews
                                    maxToRenderPerBatch={10}
                                    initialNumToRender={10}
                                    windowSize={5}
                                    updateCellsBatchingPeriod={50}
                                    key={activeTab}
                                    data={currentData}
                                    keyExtractor={(item) => item.id.toString()}
                                    renderItem={renderCurrentItem}
                                    contentContainerStyle={{
                                        paddingHorizontal: 24,
                                        paddingBottom: 100,
                                    }}
                                    showsVerticalScrollIndicator={false}
                                    ListHeaderComponent={
                                        <View >

                                            {/* QUICK ACCESS  */}
                                            {activeTab === 'Surah' && searchQuery === '' && (
                                                <View className="mb-3">
                                                    <Text variant="medium" className="text-gray-800 text-[15px] mb-3 tracking-wide">
                                                        Quick Access
                                                    </Text>

                                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                        {quickAccessSurahs.map((surah) => (
                                                            <TouchableOpacity
                                                                key={`quick-${surah.id}`}
                                                                onPress={() => (surah.id)}
                                                                className="bg-emerald-800/5 border border-emerald-800/10 rounded-2xl p-4 mr-3 w-[125px]"
                                                            >
                                                                <View className="w-7 h-7 bg-emerald-700 rounded-lg items-center justify-center mb-3">
                                                                    <Icon name="book-open-variant" size={14} color="white" />
                                                                </View>

                                                                <Text
                                                                    variant="medium"
                                                                    className="text-gray-800 text-sm"
                                                                    numberOfLines={1}
                                                                >
                                                                    {surah.name_en}
                                                                </Text>

                                                                <Text className="text-gray-400 text-[10px] mt-0.5 uppercase tracking-wider">
                                                                    {surah.type === 'Meccan' ? 'Makki' : 'Madani'}
                                                                </Text>
                                                            </TouchableOpacity>
                                                        ))}
                                                    </ScrollView>
                                                </View>
                                            )}

                                        </View>
                                    }
                                />
                            </Animated.View>

                        </ImageBackground>
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}