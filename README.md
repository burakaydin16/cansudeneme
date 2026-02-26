# Santral Karşılaştırma Analizörü

Bu uygulama; Avaya, Nice ve Verint santral sistemlerinden alınan verileri karşılaştırmak ve aralarındaki farklılıkları tespit etmek için geliştirilmiştir.

## Özellikler

- **Modern Tasarım**: Glassmorphism ve premium estetik ile kullanıcı dostu arayüz.
- **Hızlı Karşılaştırma**: Üç farklı sistemden gelen verileri saniyeler içinde eşleştirir.
- **Filtreleme**: Sadece farklılıkları veya tüm kayıtları görüntüleme seçeneği.
- **İstatistikler**: Toplam kayıt, tam uyumlu ve uyumsuz kayıt sayılarını anlık gösterir.

## Veri İşleme Kuralları

1. **Avaya (TXT)**:
   - İlk sütundan ilk 5 karakteri 'extension' olarak alır.
   - 'Name' (veya isim) sütunundaki veriyi 'Ad Soyad' olarak eşleştirir.
2. **Nice (TXT)**:
   - Tab (sekme) ile ayrılmış verilerin 3. sütunundaki değeri alır.
3. **Verint (Excel)**:
   - İlk 6 satırı ve son 3 satırı atlar.
   - Verinin ilk 11 karakterini atlayıp sonraki 5 karakteri 'extension' olarak alır.

## Kurulum ve Çalıştırma (Localhost)

Uygulamayı yerel sunucunuzda çalıştırmak için şu adımları izleyin:

1.  **Bağımlılıkları Yükleyin:**
    ```bash
    npm install
    ```

2.  **Uygulamayı Başlatın:**
    ```bash
    npm run dev
    ```

3.  **Tarayıcıda Açın:**
    Terminalde görünen yerel adresi (genellikle `http://localhost:3000`) tarayıcınızda açın.

---
Geliştirici: Antigravity AI
