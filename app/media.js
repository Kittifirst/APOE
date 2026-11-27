(() => {
    'use strict';
    let pending = 0;
    async function readImage(file, { maxChars = 100000, maxSide = 512 } = {}) {
        if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('กรุณาเลือกไฟล์ PNG, JPG หรือ WebP');
        if (file.size > 8 * 1024 * 1024) throw new Error('รูปต้องมีขนาดไม่เกิน 8 MB');
        const source = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่ได้ กรุณาเลือกใหม่'));
            reader.readAsDataURL(file);
        });
        const image = await new Promise((resolve, reject) => {
            const image = new Image();
            const timer = setTimeout(() => { image.onload = image.onerror = null; reject(new Error('โหลดรูปไม่สำเร็จ กรุณาลองรูปอื่น')); }, 15000);
            image.onload = () => { clearTimeout(timer); resolve(image); };
            image.onerror = () => { clearTimeout(timer); reject(new Error('ไฟล์นี้เปิดเป็นรูปไม่ได้ กรุณาเลือกรูปใหม่')); };
            image.src = source;
        });
        const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
        if (!width || !height || width > 10000 || height > 10000 || width * height > 40000000) throw new Error('ขนาดภาพใหญ่เกินไป กรุณาใช้ภาพที่เล็กลง');
        const canvas = document.createElement('canvas');
        for (const side of [maxSide, Math.round(maxSide * .75), Math.round(maxSide * .5)]) {
            const scale = Math.min(1, side / Math.max(width, height));
            canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
            for (const quality of [.88, .72, .55, .4]) {
                const data = canvas.toDataURL('image/webp', quality);
                if (window.SiteDesign.isImage(data, maxChars)) return data;
            }
        }
        throw new Error('รูปนี้ยังมีขนาดใหญ่เกินไป กรุณาลดขนาดหรือเลือกรูปอื่น');
    }
    function createImageEditor({ getValue, onChange, label, isCurrent = () => true, onError = () => {}, maxChars = 100000 }) {
        const root = document.createElement('div'); root.className = 'prize-image-editor';
        const thumbnail = document.createElement('img'); thumbnail.className = 'prize-image-thumb'; thumbnail.alt = 'ตัวอย่าง' + label;
        const uploadLabel = document.createElement('label'); uploadLabel.className = 'image-upload-button';
        const text = document.createElement('span');
        const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp'; input.className = 'image-file-input'; input.setAttribute('aria-label', 'อัปโหลด' + label);
        uploadLabel.append(text, input);
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'image-remove-button'; remove.textContent = 'ลบรูป'; remove.setAttribute('aria-label', 'ลบ' + label);
        const status = document.createElement('span'); status.className = 'image-upload-status'; status.setAttribute('role', 'status');
        root.append(thumbnail, uploadLabel, remove, status);
        let token = 0, busy = false;
        function render() {
            const value = getValue() || '';
            thumbnail.hidden = !value; if (value) thumbnail.src = value; else thumbnail.removeAttribute('src');
            remove.hidden = !value; remove.disabled = busy; input.disabled = busy;
            text.textContent = busy ? 'กำลังเตรียมรูป…' : value ? 'เปลี่ยนรูป' : 'เพิ่มรูป';
        }
        input.addEventListener('change', async () => {
            const file = input.files?.[0]; if (!file) return;
            const current = ++token; busy = true; pending += 1; render(); status.textContent = '';
            try {
                const result = await readImage(file, { maxChars });
                if (current !== token || !isCurrent()) return;
                onChange(result); status.textContent = 'เพิ่มรูปแล้ว · กดบันทึกเพื่อใช้งาน';
            } catch (error) { if (current === token && isCurrent()) { status.textContent = error.message; onError(error.message); } }
            finally { pending -= 1; busy = false; input.value = ''; if (current === token) render(); }
        });
        remove.addEventListener('click', () => { if (busy || !isCurrent()) return; token += 1; onChange(''); status.textContent = 'นำรูปออกแล้ว · กดบันทึกเพื่อใช้งาน'; render(); });
        render(); return root;
    }
    function showRewardImage(dialog, source, fallbackSelector) {
        const fallback = dialog.querySelector(fallbackSelector);
        if (!fallback) return;
        let image = dialog.querySelector('.custom-prize-image');
        if (!image) { image = document.createElement('img'); image.className = 'custom-prize-image'; image.alt = 'รูปของรางวัล'; fallback.before(image); }
        const token = String(Number(image.dataset.token || 0) + 1); image.dataset.token = token; image.onerror = null;
        const valid = source && window.SiteDesign.isImage(source, 100000);
        image.hidden = !valid; fallback.toggleAttribute('hidden', Boolean(valid)); dialog.classList.toggle('has-prize-image', Boolean(valid));
        if (!valid) { image.removeAttribute('src'); return; }
        image.onerror = () => {
            if (image.dataset.token !== token) return;
            image.hidden = true; fallback.removeAttribute('hidden'); dialog.classList.remove('has-prize-image');
        };
        image.src = source;
    }
    window.CafeMedia = Object.freeze({ readImage, createImageEditor, showRewardImage, get pending() { return pending; } });
})();
