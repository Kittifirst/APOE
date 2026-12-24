// Public configuration: paste the Apps Script Web App URL ending in /exec here.
// Localhost, VS Code Live Server, and file previews always use browser-only demo data.
// Hosted pages and LAN addresses use the shared shop endpoint below.
// Never put passwords, service-account keys, or Google access tokens in this file.
(() => {
    const localPreview = window.location.protocol === 'file:' ||
        ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    window.JAO_CONFIG = Object.freeze({
        googleSheetsUrl: localPreview ? '' : 'https://script.google.com/macros/s/AKfycbwhQsf0NCN_RtWtixReBRs8q9X7hofvzfJ1ERjv0wI5o4do_aXLtUM66nBrd0kmzmCRsA/exec',
        publishedTheme: 'christmas',
        pollIntervalMs: 30000,
        faceLink: Object.freeze({
            mode: 'auto',
            hubUrl: 'http://127.0.0.1:8642/api/faces/present',
            directUrl: 'http://127.0.0.1:8769/present',
            saveToSheetDefault: false,
            // A place set up in the face app; empty = every camera. Each PC can pick another in the game.
            zone: ''
        })
    });
})();
