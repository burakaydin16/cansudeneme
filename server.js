import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_PATH || path.join(__dirname, 'data');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/auto-load', (req, res) => {
    console.log('Otomatik yükleme isteği alındı...');
    try {
        if (!fs.existsSync(DATA_DIR)) {
            console.error(`Dizin bulunamadı: ${DATA_DIR}`);
            return res.status(404).json({ error: `Dizin bulunamadı: ${DATA_DIR}` });
        }

        const files = fs.readdirSync(DATA_DIR);
        console.log(`Klasördeki dosyalar: ${files.join(', ')}`);

        const result = {
            avaya: null,
            nice: null,
            verint: null
        };

        files.forEach(file => {
            const filePath = path.join(DATA_DIR, file);
            const lowerFile = file.toLowerCase();

            if (lowerFile.includes('avaya') && lowerFile.endsWith('.txt')) {
                console.log(`Avaya dosyası bulundu: ${file}`);
                result.avaya = {
                    name: file,
                    content: fs.readFileSync(filePath, 'utf8')
                };
            } else if (lowerFile.includes('nice') && lowerFile.endsWith('.txt')) {
                console.log(`Nice dosyası bulundu: ${file}`);
                result.nice = {
                    name: file,
                    content: fs.readFileSync(filePath, 'utf8')
                };
            } else if (lowerFile.includes('verint') && (lowerFile.endsWith('.xlsx') || lowerFile.endsWith('.xls'))) {
                console.log(`Verint dosyası bulundu: ${file}`);
                result.verint = {
                    name: file,
                    content: fs.readFileSync(filePath).toString('base64')
                };
            }
        });

        if (!result.avaya || !result.nice || !result.verint) {
            console.warn('Bazı dosyalar eksik!', result);
        }

        res.json(result);
    } catch (error) {
        console.error('Klasör okuma hatası:', error);
        res.status(500).json({ error: 'Klasör okunamadı: ' + error.message });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server çalışıyor: http://localhost:${PORT}`);
});
