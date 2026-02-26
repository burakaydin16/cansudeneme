// XLSX kütüphanesi index.html üzerinden yüklenmektedir.

document.addEventListener('DOMContentLoaded', () => {
    const files = {
        avaya: null,
        nice: null,
        verint: null
    };

    const data = {
        avaya: {}, // { extension: name }
        nice: new Set(),
        verint: new Set()
    };

    const elements = {
        fileInputs: {
            avaya: document.getElementById('file-avaya'),
            nice: document.getElementById('file-nice'),
            verint: document.getElementById('file-verint')
        },
        fileNames: {
            avaya: document.getElementById('name-avaya'),
            nice: document.getElementById('name-nice'),
            verint: document.getElementById('name-verint')
        },
        btnCompare: document.getElementById('btn-compare'),
        btnAutoLoad: document.getElementById('btn-auto-load'),
        resultsSection: document.getElementById('results-section'),
        resultsBody: document.getElementById('results-body'),
        filterBtns: document.querySelectorAll('.filter-btn'),
        // Modal Elements
        folderModal: document.getElementById('folder-modal'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        btnDefaultFolder: document.getElementById('btn-default-folder'),
        btnCustomFolder: document.getElementById('btn-custom-folder'),
        folderPicker: document.getElementById('folder-picker')
    };

    // Handle file selection
    Object.keys(elements.fileInputs).forEach(key => {
        elements.fileInputs[key].addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                files[key] = file;
                elements.fileNames[key].textContent = file.name;
                checkReady();
            }
        });
    });

    function checkReady() {
        if (files.avaya && files.nice && files.verint) {
            elements.btnCompare.disabled = false;
        }
    }

    elements.btnCompare.addEventListener('click', async () => {
        elements.btnCompare.textContent = 'İşleniyor...';
        elements.btnCompare.disabled = true;

        // Reset data before new comparison
        data.avaya = {};
        data.nice = new Set();
        data.verint = new Set();

        try {
            await Promise.all([
                processAvaya(files.avaya),
                processNice(files.nice),
                processVerint(files.verint)
            ]);

            calculateStats();
            renderResults();
            elements.resultsSection.classList.remove('hidden');
            elements.resultsSection.scrollIntoView({ behavior: 'smooth' });
        } catch (error) {
            console.error(error);
            alert('Dosya işleme sırasında hata oluştu: ' + error.message);
        } finally {
            elements.btnCompare.textContent = 'Karşılaştırmayı Başlat';
            elements.btnCompare.disabled = false;
        }
    });

    elements.btnAutoLoad.addEventListener('click', () => {
        elements.folderModal.classList.remove('hidden');
    });

    elements.btnCloseModal.addEventListener('click', () => {
        elements.folderModal.classList.add('hidden');
    });

    // Close modal when clicking outside
    elements.folderModal.addEventListener('click', (e) => {
        if (e.target === elements.folderModal) {
            elements.folderModal.classList.add('hidden');
        }
    });

    elements.btnDefaultFolder.addEventListener('click', async () => {
        elements.folderModal.classList.add('hidden');
        await loadFromDefaultFolder();
    });

    elements.btnCustomFolder.addEventListener('click', () => {
        elements.folderModal.classList.add('hidden');
        elements.folderPicker.click();
    });

    elements.folderPicker.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            await handleFolderFiles(files);
        }
    });

    async function loadFromDefaultFolder() {
        console.log('Varsayılan klasörden yükleme başlatıldı...');
        elements.btnAutoLoad.textContent = 'Dosyalar Okunuyor...';
        elements.btnAutoLoad.disabled = true;

        // Reset data
        data.avaya = {};
        data.nice = new Set();
        data.verint = new Set();

        try {
            console.log('API call: /api/auto-load');
            const response = await fetch('/api/auto-load');
            const result = await response.json();
            console.log('API response received:', result);

            if (result.error) throw new Error(result.error);
            if (!result.avaya || !result.nice || !result.verint) {
                const missing = [];
                if (!result.avaya) missing.push('avaya.txt');
                if (!result.nice) missing.push('nice.txt');
                if (!result.verint) missing.push('verint.xlsx');
                alert(`Varsayılan klasörde şu dosyalar eksik veya bulunamadı: ${missing.join(', ')}`);
                return;
            }

            console.log('Dosya içerikleri işleniyor...');
            await processAvayaData(result.avaya.content);
            processNiceData(result.nice.content);
            await processVerintData(result.verint.content, true);

            console.log('Veri işleme tamamlandı. Arayüz güncelleniyor.');
            elements.fileNames.avaya.textContent = result.avaya.name + ' (Oto)';
            elements.fileNames.nice.textContent = result.nice.name + ' (Oto)';
            elements.fileNames.verint.textContent = result.verint.name + ' (Oto)';

            calculateStats();
            renderResults();
            elements.resultsSection.classList.remove('hidden');
            elements.resultsSection.scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('Hata detayı:', error);
            alert('Otomatik yükleme hatası: ' + error.message);
        } finally {
            elements.btnAutoLoad.textContent = 'Klasörden Otomatik Getir';
            elements.btnAutoLoad.disabled = false;
        }
    }

    async function handleFolderFiles(fileList) {
        console.log('Seçilen klasördeki dosyalar işleniyor...');
        elements.btnAutoLoad.textContent = 'Dosyalar Okunuyor...';
        elements.btnAutoLoad.disabled = true;

        // Reset data
        data.avaya = {};
        data.nice = new Set();
        data.verint = new Set();

        let found = { avaya: null, nice: null, verint: null };

        fileList.forEach(file => {
            const lowerFile = file.name.toLowerCase();
            if (lowerFile.includes('avaya') && lowerFile.endsWith('.txt')) found.avaya = file;
            else if (lowerFile.includes('nice') && lowerFile.endsWith('.txt')) found.nice = file;
            else if (lowerFile.includes('verint') && (lowerFile.endsWith('.xlsx') || lowerFile.endsWith('.xls'))) found.verint = file;
        });

        if (!found.avaya || !found.nice || !found.verint) {
            const missing = [];
            if (!found.avaya) missing.push('avaya.txt');
            if (!found.nice) missing.push('nice.txt');
            if (!found.verint) missing.push('verint.xlsx');
            alert(`Seçilen klasörde şu dosyalar eksik veya bulunamadı: ${missing.join(', ')}\n\nLütfen dosya isimlerinin 'avaya', 'nice' ve 'verint' kelimelerini içerdiğinden emin olun.`);
            elements.btnAutoLoad.textContent = 'Klasörden Otomatik Getir';
            elements.btnAutoLoad.disabled = false;
            return;
        }

        try {
            const avayaText = await found.avaya.text();
            const niceText = await found.nice.text();

            await processAvayaData(avayaText);
            processNiceData(niceText);

            // Verint read as binary
            const verintData = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target.result);
                reader.onerror = reject;
                reader.readAsBinaryString(found.verint);
            });
            await processVerintData(verintData, false);

            elements.fileNames.avaya.textContent = found.avaya.name + ' (Seçilen)';
            elements.fileNames.nice.textContent = found.nice.name + ' (Seçilen)';
            elements.fileNames.verint.textContent = found.verint.name + ' (Seçilen)';

            calculateStats();
            renderResults();
            elements.resultsSection.classList.remove('hidden');
            elements.resultsSection.scrollIntoView({ behavior: 'smooth' });
        } catch (error) {
            console.error('Hata:', error);
            alert('Klasör işleme hatası: ' + error.message);
        } finally {
            elements.btnAutoLoad.textContent = 'Klasörden Otomatik Getir';
            elements.btnAutoLoad.disabled = false;
        }
    }

    async function processAvaya(file) {
        const text = await file.text();
        await processAvayaData(text);
    }

    async function processAvayaData(text) {
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length === 0) return;

        // Skip header if it exists
        const firstLine = lines[0].toLowerCase();
        let startIndex = 0;
        if (firstLine.includes('extension') || firstLine.includes('dahili')) {
            startIndex = 1;
        }

        for (let i = startIndex; i < lines.length; i++) {
            const cols = lines[i].split('\t');
            if (cols.length < 1) continue;

            // Avaya: 1st column (index 0) is extension, 2nd column (index 1) is name
            const ext = cols[0].trim();
            const name = cols.length > 1 ? cols[1].trim() : '-';

            if (ext) {
                data.avaya[ext] = name;
            }
        }
    }

    async function processNice(file) {
        const text = await file.text();
        processNiceData(text);
    }

    function processNiceData(text) {
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        lines.forEach(line => {
            const cols = line.split('\t');
            // Nice Rule: 3rd column (index 2) is extension
            if (cols.length >= 3) {
                const val = cols[2].trim();
                if (val) data.nice.add(val);
            }
        });
    }

    async function processVerint(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => processVerintData(e.target.result).then(resolve).catch(reject);
            reader.onerror = reject;
            reader.readAsBinaryString(file);
        });
    }

    async function processVerintData(content, isBase64 = false) {
        try {
            const workbook = XLSX.read(content, { type: isBase64 ? 'base64' : 'binary' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

            // Verint Rule: Skip first 6, skip last 3
            const targetRows = rows.slice(6, rows.length - (rows.length > 9 ? 3 : 0));

            targetRows.forEach(row => {
                const val = row.find(cell => cell !== null && cell !== undefined && cell !== '');
                if (val !== undefined) {
                    const sVal = String(val);
                    // Verint Rule: 10 karakterden sonraki 5 dijit (index 10 start, length 5)
                    if (sVal.length >= 15) {
                        const ext = sVal.substring(10, 15);
                        if (ext) data.verint.add(ext.trim());
                    }
                }
            });
        } catch (err) {
            throw err;
        }
    }

    function calculateStats() {
        const allExtensions = new Set([
            ...Object.keys(data.avaya),
            ...data.nice,
            ...data.verint
        ]);

        let matches = 0;
        let diffs = 0;

        allExtensions.forEach(ext => {
            const inAvaya = data.avaya[ext] !== undefined;
            const inNice = data.nice.has(ext);
            const inVerint = data.verint.has(ext);

            if (inAvaya && inNice && inVerint) matches++;
            else diffs++;
        });

        const statsHtml = `
            <div class="stat-card">
                <span class="stat-label">Toplam Extension</span>
                <span class="stat-value">${allExtensions.size}</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">Tam Uyumlu</span>
                <span class="stat-value text-success">${matches}</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">Uyumsuz (Farklılık)</span>
                <span class="stat-value text-danger">${diffs}</span>
            </div>
        `;

        let statsContainer = document.getElementById('stats-summary');
        if (!statsContainer) {
            statsContainer = document.createElement('div');
            statsContainer.id = 'stats-summary';
            statsContainer.className = 'stats-summary';
            const resultsCard = document.querySelector('.results-card');
            resultsCard.insertBefore(statsContainer, resultsCard.querySelector('.results-header'));
        }
        statsContainer.innerHTML = statsHtml;
    }

    function renderResults(filter = 'all') {
        elements.resultsBody.innerHTML = '';

        const allExtensions = new Set([
            ...Object.keys(data.avaya),
            ...data.nice,
            ...data.verint
        ]);

        const sortedExtensions = Array.from(allExtensions).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        sortedExtensions.forEach(ext => {
            const inAvaya = data.avaya[ext] !== undefined;
            const inNice = data.nice.has(ext);
            const inVerint = data.verint.has(ext);
            const name = data.avaya[ext] || '-';

            const isDifferent = !(inAvaya && inNice && inVerint);

            if (filter === 'diff' && !isDifferent) return;

            // Determine detailed status
            let statusText = 'Uyumlu';
            let statusClass = 'stat-success';

            if (isDifferent) {
                statusClass = 'stat-danger';
                const missing = [];
                if (!inAvaya) missing.push('Avaya');
                if (!inNice) missing.push('Nice');
                if (!inVerint) missing.push('Verint');
                statusText = missing.join(', ') + ' Eksik';
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${ext}</strong></td>
                <td>${name}</td>
                <td class="exist-cell ${inAvaya ? 'exist-yes' : 'exist-no'}">${inAvaya ? '✓' : '✗'}</td>
                <td class="exist-cell ${inNice ? 'exist-yes' : 'exist-no'}">${inNice ? '✓' : '✗'}</td>
                <td class="exist-cell ${inVerint ? 'exist-yes' : 'exist-no'}">${inVerint ? '✓' : '✗'}</td>
                <td>
                    <span class="stat-chip ${statusClass}">
                        ${statusText}
                    </span>
                </td>
            `;
            elements.resultsBody.appendChild(tr);
        });

        if (elements.resultsBody.rows.length === 0) {
            elements.resultsBody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 2rem;">Kayıt bulunamadı.</td></tr>';
        }
    }

    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderResults(btn.dataset.filter);
        });
    });
});
