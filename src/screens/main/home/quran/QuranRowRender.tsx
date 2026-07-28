import React from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import WebView from 'react-native-webview';
import Text from '../../../../components/TextWrapper'; // Adjust path if needed
import AyahFrame from '../../../../components/AyahFrame';

export interface SurahItem {
    id: number;
    number: number;
    name_ar: string;
    name_en: string;
    total_verses: number;
}

export interface JuzListItem {
    id: number;
    juz_number: number;
    start_page: number;
    end_page: number;
    surah_names: string[];
}


const fontCss = Platform.select({
    android: `
        @font-face {
            font-family: 'surah_names';
            src: url('file:///android_asset/fonts/surah_names.ttf') format('truetype'),
                 url('file:///android_asset/surah_names.ttf') format('truetype');
        }
    `,
    ios: `
        @font-face {
            font-family: 'surah_names';
            src: url('surah_names.ttf') format('truetype');
        }
    `,
});

const getBaseUrl = (): string => {
    return Platform.OS === 'android' ? 'file:///android_asset/' : '';
};

export const SurahRow = React.memo(({ item, onPress }: { item: SurahItem; onPress: (id: number) => void }) => {
    const surahNum = item.number || item.id;
    const surahFontCode = `surah${String(surahNum).padStart(3, '0')}`;

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
            <style>
                ${fontCss}
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body {
                    display: flex;
                    justify-content: flex-end;
                    align-items: center;
                    height: 100vh;
                    background: transparent;
                    overflow: hidden;
                }
                .surah-calligraphy {
                    font-family: 'surah_names' !important;
                    font-size: 35px;
                    margin-right: 10px;
                    color: #065f46;
                    line-height: 1;
                    font-feature-settings: "liga" 1, "dlig" 1;
                    -webkit-font-feature-settings: "liga" 1, "dlig" 1;
                    text-rendering: optimizeLegibility;
                }
            </style>
        </head>
        <body>
            <span class="surah-calligraphy">${surahFontCode}</span>
        </body>
        </html>
    `;

    return (
        <TouchableOpacity
            onPress={() => onPress(item.id)}
            activeOpacity={0.7}
            className="flex-row items-center justify-between py-3 border-b border-gray-100"
        >
          <View className="flex-row items-center flex-1">

              <AyahFrame
                  number={surahNum}
                  size={48}
              />

              <View className="ml-4 flex-1">

                  <Text
                      variant="medium"
                      className="text-[17px] text-zinc-900"
                  >
                      {item.name_en}
                  </Text>

                  <Text className="mt-1 text-[13px] text-zinc-500">
                      Surah {surahNum}
                  </Text>

              </View>

          </View>

            <View className="items-end">
                <View style={{ width: 120, height: 36, justifyContent: 'center' }}>
                    <WebView
                        originWhitelist={['*']}
                        source={{ html: htmlContent, baseUrl: getBaseUrl() }}
                        style={{ backgroundColor: 'transparent' }}
                        scrollEnabled={false}
                        showsVerticalScrollIndicator={false}
                        showsHorizontalScrollIndicator={false}
                        androidLayerType="hardware"
                    />
                </View>
                <Text className="text-gray-400 text-[11px] mt-0.5 tracking-wide uppercase">{item.total_verses} Ayahs</Text>
            </View>
        </TouchableOpacity>
    );
});

// 2. MEMOIZED JUZ ROW
export const JuzRow = React.memo(({ item, onPress }: { item: JuzListItem; onPress: (id: number) => void }) => (
    <TouchableOpacity
        onPress={() => onPress(item.id)}
        activeOpacity={0.7}
        className="flex-row items-center justify-between py-4 border-b border-gray-100"
    >
        <View className="flex-row items-center flex-1">
            <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center border border-blue-100/50">
                <Text variant="medium" className="text-blue-700 text-sm">{item.juz_number}</Text>
            </View>
            <View className="ml-4 flex-1 pr-2">
                <Text variant="medium" className="text-gray-800 text-[16px]">Juz {item.juz_number}</Text>
                <Text className="text-gray-400 text-xs mt-0.5">Pages {item.start_page} → {item.end_page}</Text>
                <View className="flex-row flex-wrap mt-3">
                    {item.surah_names.map((name) => (
                        <View key={name} className="bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1 mr-2 mb-2">
                            <Text className="text-[11px] text-emerald-700">{name}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </View>
        <View className="items-end">
            <Text variant="bold" className="text-blue-800 text-[19px] font-arabic">الجزء {item.juz_number}</Text>
            <Text className="text-gray-400 text-[11px] mt-1 uppercase tracking-wide">Part {item.juz_number}</Text>
        </View>
    </TouchableOpacity>
));
