import { CalculationMethod } from './storage';

export interface DistrictConfig {
  label: string;
  latitude: number;
  longitude: number;
  offsets: {
    fajr: number;
    sunrise: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
  };
  timezone?: string;
  method?: CalculationMethod;
}

export interface StateConfig {
  [districtName: string]: DistrictConfig;
}

export interface CountryConfig {
  hasSubRegions: boolean;
  latitude?: number;
  longitude?: number;
  offsets?: {
    fajr: number;
    sunrise: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
  };
  defaultMethod?: CalculationMethod;
  timezone?: string;
  states?: {
    [stateName: string]: {
      states?: any;
      hasSubRegions?: boolean;
      [districtName: string]: any;
    };
  };
}

export const REGIONAL_LOCATION_DATA: { [countryName: string]: CountryConfig } = {
  "India": {
    hasSubRegions: true,
    timezone: "Asia/Kolkata",
    defaultMethod: CalculationMethod['University of Islamic Sciences, Karachi'], // Standard default for India/Pakistan calculations
    states: {
      "Karnataka": {
        "Bagalkot": { label: "Bagalkot", latitude: 16.1817, longitude: 75.6958, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ballari": { label: "Ballari (Bellary)", latitude: 15.1394, longitude: 76.9214, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Belagavi": { label: "Belagavi (Belgaum)", latitude: 15.8497, longitude: 74.4977, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Bengaluru Rural": { label: "Bengaluru Rural", latitude: 13.2118, longitude: 77.7114, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Bengaluru Urban": { label: "Bengaluru Urban", latitude: 12.9716, longitude: 77.5946, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Bidar": { label: "Bidar", latitude: 17.9104, longitude: 77.5199, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Chamarajanagar": { label: "Chamarajanagar", latitude: 11.9261, longitude: 76.9437, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Chikkaballapur": { label: "Chikkaballapur", latitude: 13.4324, longitude: 77.7275, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Chikkamagaluru": { label: "Chikkamagaluru", latitude: 13.3153, longitude: 75.7754, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Chitradurga": { label: "Chitradurga", latitude: 14.2251, longitude: 76.3980, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Dakshina Kannada": {
          label: "Dakshina Kannada",
          latitude: 12.9141,
          longitude: 74.8560,
          offsets: { fajr: 1, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 1, isha: 1 }
        },
        "Davanagere": { label: "Davanagere", latitude: 14.4644, longitude: 75.9218, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Dharwad": { label: "Dharwad", latitude: 15.4589, longitude: 75.0078, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Gadag": { label: "Gadag", latitude: 15.4293, longitude: 75.6322, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Hassan": { label: "Hassan", latitude: 13.0082, longitude: 76.1017, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Haveri": { label: "Haveri", latitude: 14.7954, longitude: 75.4014, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kalaburagi": { label: "Kalaburagi (Gulbarga)", latitude: 17.3297, longitude: 76.8343, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kodagu": { label: "Kodagu (Coorg)", latitude: 12.4244, longitude: 75.7382, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kolar": { label: "Kolar", latitude: 13.1367, longitude: 78.1292, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Koppal": { label: "Koppal", latitude: 15.3486, longitude: 76.1553, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Mandya": { label: "Mandya", latitude: 12.5242, longitude: 76.8973, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Mysuru": { label: "Mysuru (Mysore)", latitude: 12.2958, longitude: 76.6394, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Raichur": { label: "Raichur", latitude: 16.2061, longitude: 77.3571, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ramanagara": { label: "Ramanagara", latitude: 12.7247, longitude: 77.2913, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Shivamogga": { label: "Shivamogga (Shimoga)", latitude: 13.9299, longitude: 75.5681, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Tumakuru": { label: "Tumakuru (Tumkur)", latitude: 13.3422, longitude: 77.1017, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Udupi": {
          label: "Udupi",
          latitude: 13.3409,
          longitude: 74.7421,
          offsets: { fajr: 1, sunrise: 1, dhuhr: 0, asr: 0, maghrib: 1, isha: 0 }
        },
        "Uttara Kannada": { label: "Uttara Kannada (Karwar)", latitude: 14.8083, longitude: 74.1300, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Vijayanagara": { label: "Vijayanagara (Hospet)", latitude: 15.2683, longitude: 76.3909, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Vijayapura": { label: "Vijayapura (Bijapur)", latitude: 16.8302, longitude: 75.7100, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Yadgir": { label: "Yadgir", latitude: 16.7686, longitude: 77.1377, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Kerala": {
        "Alappuzha": { label: "Alappuzha (Alleppey)", latitude: 9.4981, longitude: 76.3388, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ernakulam": { label: "Ernakulam (Kochi)", latitude: 9.9816, longitude: 76.2999, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Idukki": { label: "Idukki", latitude: 9.9189, longitude: 77.1025, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kannur": { label: "Kannur", latitude: 11.8745, longitude: 75.3704, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kasaragod": {
          label: "Kasaragod",
          latitude: 12.5103,
          longitude: 74.9852,
          offsets: { fajr: 2, sunrise: 0, dhuhr: 1, asr: 0, maghrib: 1, isha: 1 }
        },
        "Kollam": { label: "Kollam (Quilon)", latitude: 8.8932, longitude: 76.6141, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kottayam": { label: "Kottayam", latitude: 9.5916, longitude: 76.5221, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Kozhikode": { label: "Kozhikode (Calicut)", latitude: 11.2588, longitude: 75.7804, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Malappuram": { label: "Malappuram", latitude: 11.0735, longitude: 76.0740, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Palakkad": { label: "Palakkad (Palghat)", latitude: 10.7867, longitude: 76.6547, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Pathanamthitta": { label: "Pathanamthitta", latitude: 9.2648, longitude: 76.7870, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Thiruvananthapuram": { label: "Thiruvananthapuram (Trivandrum)", latitude: 8.5241, longitude: 76.9366, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Thrissur": { label: "Thrissur (Trichur)", latitude: 10.5276, longitude: 76.2144, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Wayanad": { label: "Wayanad (Kalpetta)", latitude: 11.6050, longitude: 76.0830, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      }
    }
  },
  "Saudi Arabia": {
    hasSubRegions: true,
    timezone: "Asia/Riyadh",
    defaultMethod: CalculationMethod['Umm Al-Qura University, Makkah'],
    states: {
      "Riyadh Region": {
        "Riyadh": { label: "Riyadh", latitude: 24.7136, longitude: 46.6753, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Al-Kharj": { label: "Al-Kharj", latitude: 24.1503, longitude: 47.3345, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Wadi Al-Dawasir": { label: "Wadi Al-Dawasir", latitude: 20.4497, longitude: 44.8219, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Makkah Region": {
        "Makkah": { label: "Makkah Al-Mukarrama", latitude: 21.4267, longitude: 39.8262, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Jeddah": { label: "Jeddah", latitude: 21.5433, longitude: 39.1728, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Taif": { label: "Taif", latitude: 21.2808, longitude: 40.4258, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Madinah Region": {
        "Madinah": { label: "Madinah Al-Munawwarah", latitude: 24.4673, longitude: 39.6111, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Yanbu": { label: "Yanbu", latitude: 24.0891, longitude: 38.0637, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Eastern Province": {
        "Dammam": { label: "Dammam", latitude: 26.4328, longitude: 50.1084, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Khobar": { label: "Al Khobar", latitude: 26.2172, longitude: 50.1971, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Al-Ahsa": { label: "Al-Ahsa (Hofuf)", latitude: 25.3833, longitude: 49.5833, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Jubail": { label: "Al Jubail", latitude: 27.0112, longitude: 49.6583, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Asir Region": {
        "Abha": { label: "Abha", latitude: 18.2164, longitude: 42.5053, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Khamis Mushait": { label: "Khamis Mushait", latitude: 18.3064, longitude: 42.7292, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Tabuk Region": {
        "Tabuk": { label: "Tabuk", latitude: 28.3835, longitude: 36.5662, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Qassim Region": {
        "Buraidah": { label: "Buraidah", latitude: 26.3260, longitude: 43.9750, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Unaizah": { label: "Unaizah", latitude: 26.0854, longitude: 43.9901, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Hail Region": {
        "Hail": { label: "Hail", latitude: 27.5219, longitude: 41.6961, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Jazan Region": {
        "Jazan": { label: "Jazan", latitude: 16.8894, longitude: 42.5511, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Najran Region": {
        "Najran": { label: "Najran", latitude: 17.4933, longitude: 44.1277, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Northern Borders": {
        "Arar": { label: "Arar", latitude: 30.9753, longitude: 41.0381, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Al Jouf Region": {
        "Sakakah": { label: "Sakakah", latitude: 29.9697, longitude: 40.2064, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Al Bahah Region": {
        "Al Bahah": { label: "Al Bahah", latitude: 20.0129, longitude: 41.4677, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      }
    }
  },
  "United Arab Emirates": {
    hasSubRegions: true,
    timezone: "Asia/Dubai",
    defaultMethod: CalculationMethod['Dubai Islamic Affairs and Charitable Activities Department'],
    states: {
      "Emirates": {
        "Abu Dhabi": { label: "Abu Dhabi", latitude: 24.4539, longitude: 54.3773, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Al Ain": { label: "Al Ain", latitude: 24.1302, longitude: 55.8023, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Dubai": { label: "Dubai", latitude: 25.2048, longitude: 55.2708, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Sharjah": { label: "Sharjah", latitude: 25.3463, longitude: 55.4209, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ajman": { label: "Ajman", latitude: 25.4111, longitude: 55.4350, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ras Al Khaimah": { label: "Ras Al Khaimah", latitude: 25.7895, longitude: 55.9432, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Fujairah": { label: "Fujairah", latitude: 25.1288, longitude: 56.3265, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Umm Al Quwain": { label: "Umm Al Quwain", latitude: 25.5647, longitude: 55.5534, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      }
    }
  },
  "Kuwait": {
    hasSubRegions: false,
    latitude: 29.3759,      // Kuwait City
    longitude: 47.9774,
    timezone: "Asia/Kuwait",
    defaultMethod: CalculationMethod['Ministry of Awqaf and Islamic Affairs, Kuwait'],
    offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
  },
  "Qatar": {
    hasSubRegions: false,
    latitude: 25.2854,      // Doha
    longitude: 51.5310,
    timezone: "Asia/Qatar",
    defaultMethod: CalculationMethod['Ministry of Endowments and Islamic Affairs, Qatar'], // Official calculation parameter configuration
    offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
  },
  "Bahrain": {
    hasSubRegions: false,
    latitude: 26.2285,      // Manama
    longitude: 50.5860,
    timezone: "Asia/Bahrain",
    defaultMethod: CalculationMethod['Umm Al-Qura University, Makkah'], // Bahrain officially aligns calculation angles with Umm Al-Qura parameters
    offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
  },
 "Oman": {
    hasSubRegions: true,
    timezone: "Asia/Muscat",
    defaultMethod: CalculationMethod['Umm Al-Qura University, Makkah'], // Standard regional reference parameter alignment
    states: {
      "Capital & Northern Governorates": {
        "Muscat": { label: "Muscat", latitude: 23.5859, longitude: 58.4059, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Sohar": { label: "Sohar (Al Batinah North)", latitude: 24.3461, longitude: 56.7075, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Rustaq": { label: "Rustaq (Al Batinah South)", latitude: 23.3908, longitude: 57.4244, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Khasab": { label: "Khasab (Musandam)", latitude: 26.1788, longitude: 56.2429, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Buraimi": { label: "Al Buraimi", latitude: 24.2542, longitude: 55.7917, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Interior & Eastern Governorates": {
        "Nizwa": { label: "Nizwa (Ad Dakhiliyah)", latitude: 22.9333, longitude: 57.5333, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Sur": { label: "Sur (Ash Sharqiyah South)", latitude: 22.5667, longitude: 59.5289, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ibra": { label: "Ibra (Ash Sharqiyah North)", latitude: 22.6903, longitude: 58.5332, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ibri": { label: "Ibri (Ad Dhahirah)", latitude: 23.2270, longitude: 56.5160, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Haima": { label: "Haima (Al Wusta)", latitude: 19.9575, longitude: 56.2778, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Dhofar Governorate": {
        "Salalah": { label: "Salalah", latitude: 17.0151, longitude: 54.0924, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      }
    }
  },
  "Yemen": {
    hasSubRegions: true,
    timezone: "Asia/Aden",
    defaultMethod: CalculationMethod['Egyptian General Authority of Survey'], // Official standard parameter setup for Yemen
    states: {
      "Western & Central Governorates": {
        "Sana'a": { label: "Sana'a", latitude: 15.3694, longitude: 44.1910, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Aden": { label: "Aden", latitude: 12.7855, longitude: 45.0186, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Taiz": { label: "Taiz", latitude: 13.5795, longitude: 44.0206, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Hodeidah": { label: "Al Hodeidah", latitude: 14.7979, longitude: 42.9530, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ibb": { label: "Ibb", latitude: 13.9669, longitude: 44.1823, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Dhamar": { label: "Dhamar", latitude: 14.5425, longitude: 44.2403, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ma'rib": { label: "Ma'rib", latitude: 15.4631, longitude: 45.3253, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Eastern Governorates": {
        "Mukalla": { label: "Al Mukalla (Hadhramaut)", latitude: 14.5422, longitude: 49.1242, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Seiyun": { label: "Seiyun (Hadhramaut Interior)", latitude: 15.9431, longitude: 48.7836, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Al Ghaydah": { label: "Al Ghaydah (Al Mahrah)", latitude: 16.2136, longitude: 52.1764, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
        "Ataq": { label: "Ataq (Shabwah)", latitude: 14.5378, longitude: 46.8319, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      },
      "Island Archipelago": {
        "Hadibu": { label: "Hadibu (Socotra Island)", latitude: 12.6519, longitude: 54.0225, offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }
      }
    }
  },
  "Malaysia": {
    hasSubRegions: false,
    latitude: 3.1390,       // Kuala Lumpur
    longitude: 101.6869,
    timezone: "Asia/Kuala_Lumpur",
    defaultMethod: CalculationMethod['Majlis Ugama Islam Singapura'], // Closest matching official strategy for MABIMS/Malaysia region
    offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
  },
  "Pakistan": {
    hasSubRegions: false,
    latitude: 24.8607,      // Karachi
    longitude: 67.0011,
    timezone: "Asia/Karachi",
    defaultMethod: CalculationMethod['University of Islamic Sciences, Karachi'],
    offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
  }
};