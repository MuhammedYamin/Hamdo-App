import axios from 'axios';
import Config from 'react-native-config';

// 1. Create the instance once using the Env variable
const api = axios.create({
    baseURL: Config.BASE_URL,
    timeout: 15000,
    headers: {
        'Accept': 'application/json',
    }
});

export const getHijriCalendar = async (month: number, year: number, lat: number, lng: number) => {
    try {
        /**
         * 2. IMPORTANT: Use a RELATIVE path. 
         * Axios automatically combines Config.BASE_URL + this path.
         */
        const response = await api.get('/api/calendar/hijri', {
            params: { month, year, lat, lng },
        });

        if (console.tron) {
            console.tron.log(" Calendar Data Fetched", response.data);
        }

        return response.data;
    } catch (err: any) {
        // Detailed logging for your ASUS/Linux terminal
        console.log("❌ API ERROR:", err.message);
        
        if (console.tron) {
            console.tron.error("CALENDAR_API_FAILED", err.message);
        }
        throw err; 
    }
};