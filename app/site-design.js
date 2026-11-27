(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.SiteDesign = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const MAX_LOGO_LENGTH = 180000;
    const COPY_FIELDS = Object.freeze({
        welcomeTitle: { label: 'หัวข้อหน้าเข้าใช้งาน', group: 'หน้าเข้าใช้งาน', max: 140, multiline: true },
        welcomeDescription: { label: 'คำต้อนรับ', group: 'หน้าเข้าใช้งาน', max: 500, multiline: true },
        heroQuote: { label: 'ข้อความบนฉากด้านซ้าย', group: 'หน้าเข้าใช้งาน', max: 160, multiline: true },
        lobbyTitle: { label: 'หัวข้อหน้ารวมเกม', group: 'หน้ารวมเกม', max: 180 },
        lobbyDescription: { label: 'คำอธิบายหน้ารวมเกม', group: 'หน้ารวมเกม', max: 500, multiline: true },
        lobbyNote: { label: 'ข้อความท้ายหน้ารวมเกม', group: 'หน้ารวมเกม', max: 240 },
        wheelGameName: { label: 'ชื่อเกมในเมนู', group: 'วงล้อ', max: 60 },
        wheelTitle: { label: 'หัวข้อหน้าเกม', group: 'วงล้อ', max: 180 },
        wheelDescription: { label: 'คำอธิบายหน้าเกม', group: 'วงล้อ', max: 500, multiline: true },
        memoryGameName: { label: 'ชื่อเกมในเมนู', group: 'จับคู่รูปภาพ', max: 60 },
        memoryTitle: { label: 'หัวข้อหน้าเกม', group: 'จับคู่รูปภาพ', max: 180 },
        memoryDescription: { label: 'คำอธิบายหน้าเกม', group: 'จับคู่รูปภาพ', max: 500, multiline: true },
        clawGameName: { label: 'ชื่อเกมในเมนู', group: 'ตู้คีบ', max: 60 },
        clawTitle: { label: 'หัวข้อหน้าเกม', group: 'ตู้คีบ', max: 180 },
        clawDescription: { label: 'คำอธิบายหน้าเกม', group: 'ตู้คีบ', max: 500, multiline: true },
        quizGameName: { label: 'ชื่อเกมในเมนู', group: 'ควิซ', max: 60 },
        quizTitle: { label: 'หัวข้อหน้าเกม', group: 'ควิซ', max: 180 },
        quizDescription: { label: 'คำอธิบายหน้าเกม', group: 'ควิซ', max: 500, multiline: true },
        resultTitle: { label: 'หัวข้อป๊อปอัปรางวัลวงล้อ', group: 'หน้ารับรางวัล', max: 160 },
        resultNote: { label: 'ข้อความใต้รางวัลวงล้อ', group: 'หน้ารับรางวัล', max: 400, multiline: true }
    });
    function isImage(value, limit = MAX_LOGO_LENGTH) {
        return typeof value === 'string' && (value === '' || (value.length <= limit && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)));
    }
    function validate(value) {
        if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || !['halloween', 'christmas', 'valentine', 'songkran'].includes(value.theme)) return false;
        if (value.branding !== undefined) {
            const brand = value.branding;
            if (!brand || typeof brand !== 'object' || Array.isArray(brand) || Object.keys(brand).some(key => !['name', 'logo'].includes(key))) return false;
            if (brand.name !== undefined && (typeof brand.name !== 'string' || Array.from(brand.name).length > 80)) return false;
            if (brand.logo !== undefined && !isImage(brand.logo)) return false;
        }
        if (value.copy !== undefined) {
            if (!value.copy || typeof value.copy !== 'object' || Array.isArray(value.copy)) return false;
            if (!Object.keys(value.copy).every(key => Object.hasOwn(COPY_FIELDS, key) && typeof value.copy[key] === 'string' && Array.from(value.copy[key]).length <= COPY_FIELDS[key].max)) return false;
        }
        return true;
    }
    return Object.freeze({ MAX_LOGO_LENGTH, COPY_FIELDS, isImage, validate });
});
