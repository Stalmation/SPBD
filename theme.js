(function () {
    const SUPABASE_URL = 'https://xwtcasfvetisjaiijtsj.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dGNhc2Z2ZXRpc2phaWlqdHNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyMTA5OTMsImV4cCI6MjA3Mzc4Njk5M30.b8ScpPxBx6K0HmWynqppBLSxxuENNmOJR7Kcl6hIo2s';

    const SEASONS = {
        autumn: { bg1: '#ff8f00', bg2: '#ff5f00', dot: 'rgba(255,64,0,0.6)', hue: 0, select: '#ffd700', nameHi: '#fff8c4' },
        winter: { bg1: '#0095ff', bg2: '#0080dc', dot: 'rgba(0,120,220,0.6)', hue: 171, select: '#82d3ff', nameHi: '#e5f6ff' },
        spring: { bg1: '#00ff15', bg2: '#00dc12', dot: 'rgba(0,150,40,0.6)', hue: 91, select: '#c8ff7a', nameHi: '#eaffd6' },
        summer: { bg1: '#ffd500', bg2: '#ffa500', dot: 'rgba(220,140,0,0.6)', hue: 16, select: '#fff1a3', nameHi: '#fff8d0' }
    };

    function hueOf(hex) {
        const value = String(hex || '').replace('#', '');
        if (value.length !== 6) return 33;
        const r = parseInt(value.slice(0, 2), 16) / 255;
        const g = parseInt(value.slice(2, 4), 16) / 255;
        const b = parseInt(value.slice(4, 6), 16) / 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;
        if (delta === 0) return 33;
        let hue = 0;
        if (max === r) hue = ((g - b) / delta) % 6;
        else if (max === g) hue = (b - r) / delta + 2;
        else hue = (r - g) / delta + 4;
        hue *= 60;
        if (hue < 0) hue += 360;
        return hue;
    }

    function seasonByDate(date) {
        const month = (date || new Date()).getMonth();
        if (month >= 2 && month <= 4) return 'spring';
        if (month >= 5 && month <= 7) return 'summer';
        if (month >= 8 && month <= 10) return 'autumn';
        return 'winter';
    }

    function hexToDot(hex) {
        const value = String(hex || '').replace('#', '');
        if (value.length !== 6) return 'rgba(255,64,0,0.6)';
        const r = parseInt(value.slice(0, 2), 16);
        const g = parseInt(value.slice(2, 4), 16);
        const b = parseInt(value.slice(4, 6), 16);
        return 'rgba(' + r + ',' + g + ',' + b + ',0.6)';
    }

    function hexToRgb(hex) {
        const value = String(hex || '').replace('#', '');
        return [
            parseInt(value.slice(0, 2), 16),
            parseInt(value.slice(2, 4), 16),
            parseInt(value.slice(4, 6), 16)
        ];
    }

    function rgbToHex(rgb) {
        return '#' + rgb.map(function (channel) {
            const value = Math.max(0, Math.min(255, Math.round(channel)));
            return value.toString(16).padStart(2, '0');
        }).join('');
    }

    function hueRotate(hex, deg) {
        const rgb = hexToRgb(hex);
        const angle = deg * Math.PI / 180;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const matrix = [
            [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
            [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283],
            [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]
        ];
        return rgbToHex(matrix.map(function (row) {
            return row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2];
        }));
    }

    function highlightFromCenter(bg1) {
        const delta = hueOf(bg1) - hueOf('#ff8f00');
        return {
            select: hueRotate('#ffd700', delta),
            nameHi: hueRotate('#fff8c4', delta)
        };
    }

    function applyTheme(theme) {
        const root = document.documentElement;
        root.dataset.theme = theme.mode;
        root.dataset.season = theme.season || '';
        root.style.setProperty('--bg-1', theme.bg1);
        root.style.setProperty('--bg-2', theme.bg2);
        root.style.setProperty('--dot', theme.dot);
        root.style.setProperty('--tile-hue', (theme.hue || 0) + 'deg');
        root.style.setProperty('--select', theme.select);
        root.style.setProperty('--select-glow', hexToDot(theme.select));
        root.style.setProperty('--name-hi', theme.nameHi);
        if (window.Telegram && Telegram.WebApp && Telegram.WebApp.initData && Telegram.WebApp.setHeaderColor) {
            try {
                Telegram.WebApp.setHeaderColor(theme.bg2);
                Telegram.WebApp.setBackgroundColor(theme.bg2);
            } catch (error) {}
        }
        const dots = document.querySelector('.comic-dots-overlay');
        if (dots) {
            const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8' fill='" + theme.dot + "'><circle cx='2' cy='2' r='2'/><circle cx='6' cy='6' r='2'/></svg>";
            dots.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + svg + '")';
        }
        window.SPBD_THEME = theme;
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'spbd-theme', theme: theme }, '*');
        }
    }

    function themeFromSettings(rows) {
        const map = {};
        (rows || []).forEach(function (row) {
            map[row.setting_key] = row.setting_value;
        });
        const mode = map.theme_mode === 'manual' ? 'manual' : 'auto';
        if (mode === 'manual' && /^#[0-9A-Fa-f]{6}$/.test(map.theme_bg_1 || '') && /^#[0-9A-Fa-f]{6}$/.test(map.theme_bg_2 || '')) {
            const highlight = highlightFromCenter(map.theme_bg_1);
            return {
                mode: 'manual',
                season: 'manual',
                bg1: map.theme_bg_1,
                bg2: map.theme_bg_2,
                dot: hexToDot(map.theme_bg_2),
                hue: Math.round(hueOf(map.theme_bg_1) - hueOf('#ff8f00')),
                select: highlight.select,
                nameHi: highlight.nameHi
            };
        }
        const season = seasonByDate();
        const palette = SEASONS[season];
        return {
            mode: 'auto',
            season: season,
            bg1: palette.bg1,
            bg2: palette.bg2,
            dot: palette.dot,
            hue: palette.hue,
            select: palette.select,
            nameHi: palette.nameHi
        };
    }

    async function loadTheme() {
        const fallback = themeFromSettings([]);
        applyTheme(fallback);
        try {
            const response = await fetch(SUPABASE_URL + '/rest/v1/theme_settings?select=setting_key,setting_value', {
                headers: {
                    apikey: SUPABASE_ANON_KEY,
                    Authorization: 'Bearer ' + SUPABASE_ANON_KEY
                }
            });
            if (!response.ok) return fallback;
            const rows = await response.json();
            const theme = themeFromSettings(rows);
            applyTheme(theme);
            return theme;
        } catch (error) {
            return fallback;
        }
    }

    window.SPBDTheme = {
        SEASONS: SEASONS,
        seasonByDate: seasonByDate,
        applyTheme: applyTheme,
        themeFromSettings: themeFromSettings,
        loadTheme: loadTheme,
        supabaseUrl: SUPABASE_URL,
        supabaseKey: SUPABASE_ANON_KEY
    };

    applyTheme(themeFromSettings([]));
    loadTheme();
    document.addEventListener('DOMContentLoaded', function () {
        if (window.SPBD_THEME) applyTheme(window.SPBD_THEME);
    });

    window.addEventListener('message', function (event) {
        if (!event.data || event.data.type !== 'spbd-theme' || !event.data.theme) return;
        applyTheme(event.data.theme);
    });
})();
