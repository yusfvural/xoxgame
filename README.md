# 🧪 XOX Oyunu & Yazılım Test Dokümanları (Multiplayer Tic-Tac-Toe with Software Testing Cases)

This repository is prepared as a **Software Testing & QA project**. It contains the source code for a multiplayer/AI Tic-Tac-Toe (XOX) game along with comprehensive test cases and game documentation.

Bu depo, bir **Yazılım Testi & Kalite Güvence (QA) projesi** olarak hazırlanmıştır. İçerisinde çok oyunculu ve yapay zeka destekli XOX oyununun kaynak kodları ile birlikte, yazılım testi senaryolarını içeren detaylı test case dokümanları yer almaktadır.

---

## 📁 Depo İçeriği (Repository Structure)

* 📄 **[XOX Oyunu.docx](file:///C:/Users/yusfv/Downloads/mikroprojeler/Mikro%20Projeler/XOXGame%20ve%20Dokümanlar/XOX%20Oyunu.docx):** Oyunun genel analiz, tasarım ve gereksinim dokümanı.
* 📝 **Test Senaryoları (Test Cases):**
  * 📄 **[Test Case 1 - Ana Menü Mod Seçimi Eylemi Testi.docx](file:///C:/Users/yusfv/Downloads/mikroprojeler/Mikro%20Projeler/XOXGame%20ve%20Dokümanlar/Test%20Case%201%20-%20Ana%20Menü%20Mod%20Seçimi%20Eylemi%20Testi.docx):** Oyun modları (aynı bilgisayar, yapay zeka, online) ve zorluk seçimi menülerinin fonksiyonel test senaryoları.
  * 📄 **[Test Case 2 - Oyun İçi Hamle ve Hücre İşgali Testi.docx](file:///C:/Users/yusfv/Downloads/mikroprojeler/Mikro%20Projeler/XOXGame%20ve%20Dokümanlar/Test%20Case%202%20-%20Oyun%20İçi%20Hamle%20ve%20Hücre%20İşgali%20Testi.docx):** Sıra takibi, hamlelerin doğruluğu, hücrelerin kilitlenmesi ve süre sınırı test senaryoları.
  * 📄 **[Test Case 3 - Yapay Zeka (Bot) Karar Verme Testi.docx](file:///C:/Users/yusfv/Downloads/mikroprojeler/Mikro%20Projeler/XOXGame%20ve%20Dokümanlar/Test%20Case%203%20-%20Yapay%20Zeka%20(Bot)%20Karar%20Verme%20Testi.docx):** Yapay zeka botunun farklı zorluk seviyelerinde (Kolay, Normal, Zor, İmkansız/Minimax) beklenen hamleleri yapıp yapmadığını ölçen test senaryoları.
* 💻 **[xoxgame/](file:///C:/Users/yusfv/Downloads/mikroprojeler/Mikro%20Projeler/XOXGame%20ve%20Dokümanlar/xoxgame):** Test edilen Node.js/Socket.io tabanlı oyunun kaynak kodları.

---

## 🎮 Test Edilen Uygulama Özellikleri (Tested Application Features)

* **Local Multiplayer:** Aynı cihazdan iki kişilik oyun.
* **Vs AI (Yapay Zeka):** Minimax algoritması ile güçlendirilmiş 4 farklı zorluk seviyesi (Easy, Normal, Hard, Impossible).
* **Online Multiplayer:** Socket.io ile odalı gerçek zamanlı oynanış.
* **Turn Timer:** 10 saniyelik hamle süresi kontrolü.
* **GIF Export:** Oyun sonu hamle geçmişini GIF olarak kaydetme.

---

## 🚀 Uygulamayı Çalıştırma (Running the App)

1. Proje klasörüne gidin:
   ```bash
   cd xoxgame
   ```
2. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
3. Sunucuyu başlatın:
   ```bash
   npm start
   ```
4. Tarayıcıda açın: **`http://localhost:3000`**
