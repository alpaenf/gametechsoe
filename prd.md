# AUTOMOTIVE EMPIRE
## Product Requirements Document (PRD)

**Version:** 1.0  
**Product Type:** 3D Vehicle Business & Restoration Simulator  
**Platform:** Android First, Web Development Environment  
**Development Approach:** Pure Coding  
**Primary Language:** JavaScript / TypeScript  
**Game Engine:** Three.js  
**Packaging:** Capacitor  
**Target Audience:** Casual simulation and tycoon game players

---

# 1. PRODUCT OVERVIEW

## 1.1 Product Description

Automotive Empire adalah game simulasi bisnis otomotif 3D yang memungkinkan pemain membangun bisnis jual beli kendaraan bekas dari nol.

Pemain berperan sebagai pengusaha otomotif yang membeli kendaraan bekas melalui marketplace, pemilik langsung, maupun lelang.

Kendaraan yang dibeli dapat diperiksa, diperbaiki, dimodifikasi, dan direstorasi sebelum dijual kembali melalui showroom milik pemain.

Game mencakup tiga kategori kendaraan utama:

1. Automobile (Mobil).
2. Motorcycle (Motor).
3. Commercial Vehicle (Truk).

Pemain harus mengelola modal, biaya perbaikan, persediaan sparepart, harga jual, dan kepuasan pelanggan untuk mengembangkan bisnis.

## 1.2 Product Vision

Menjadi game simulasi bisnis otomotif mobile yang memberikan pengalaman mengelola usaha jual beli, reparasi, dan restorasi berbagai jenis kendaraan dalam satu ekosistem permainan.

## 1.3 Core Value Proposition

- Menggabungkan simulasi bisnis dan mekanik otomotif.
- Menyediakan berbagai kategori kendaraan.
- Memberikan pengalaman reparasi yang interaktif.
- Menghadirkan sistem ekonomi dan negosiasi.
- Memberikan kebebasan kepada pemain untuk mengembangkan bisnis.
- Memiliki visual 3D stylized yang ringan untuk smartphone.

---

# 2. PRODUCT OBJECTIVES

Tujuan pengembangan:

1. Menghasilkan game mobile 3D yang dapat dimainkan secara offline.
2. Menghadirkan sistem jual beli kendaraan yang memiliki konsekuensi ekonomi.
3. Menghadirkan mekanik reparasi kendaraan yang interaktif.
4. Mengembangkan sistem bisnis yang memiliki progres.
5. Mengoptimalkan performa untuk smartphone kelas menengah.
6. Membangun fondasi yang memungkinkan penambahan kendaraan, lokasi, dan fitur baru.

## 2.1 Success Metrics

Target awal setelah MVP:

- Seluruh fitur utama MVP dapat digunakan tanpa error kritis.
- Semua transaksi menghasilkan perubahan saldo yang benar.
- Progres permainan dapat disimpan dan dimuat kembali.
- Game dapat dimainkan pada smartphone Android kelas menengah yang menjadi target pengujian.
- Target performa 30 FPS pada perangkat pengujian minimum.
- Tidak ada kehilangan data progres akibat restart aplikasi dalam skenario normal.

---

# 3. TARGET PLATFORM & DEVICE

## 3.1 Primary Platform

Android Smartphone.

## 3.2 Secondary Platform

Web Browser untuk development, debugging, dan preview.

## 3.3 Screen Orientation

Landscape sebagai orientasi utama.

## 3.4 Device Target

- Android 10 atau lebih baru sebagai baseline pengembangan.
- RAM 4 GB sebagai target minimum awal.
- RAM 6 GB atau lebih sebagai target rekomendasi.
- Mendukung perangkat dengan integrated/mobile GPU kelas menengah.

Persyaratan final perlu ditentukan melalui pengujian perangkat nyata.

---

# 4. GAMEPLAY CONCEPT

## 4.1 Core Gameplay Loop

Alur utama permainan:

1. Mencari kendaraan bekas.
2. Melakukan inspeksi.
3. Membeli kendaraan.
4. Membawa kendaraan ke bengkel.
5. Memperbaiki kerusakan.
6. Melakukan restorasi.
7. Menentukan harga jual.
8. Memajang kendaraan di showroom.
9. Melakukan negosiasi.
10. Mendapatkan keuntungan.
11. Mengembangkan bisnis.

## 4.2 Player Progression

Pemain memulai dari bisnis kecil dengan modal terbatas.

Perkembangan bisnis dibagi menjadi beberapa tahap:

**Level 1: Small Garage**
- Garasi kecil.
- Kapasitas satu kendaraan.
- Fokus pada mobil bekas sederhana.

**Level 2: Growing Dealer**
- Garasi lebih luas.
- Mulai membuka perdagangan motor.
- Kapasitas kendaraan bertambah.

**Level 3: Established Dealer**
- Membuka showroom.
- Membuka perdagangan truk.
- Memiliki beberapa mekanik.

**Level 4: Automotive Business**
- Mengikuti lelang.
- Membuka bengkel spesialis.
- Memiliki beberapa showroom.

**Level 5: Automotive Empire**
- Mengelola bisnis multi-kategori.
- Memiliki jaringan showroom.
- Membuka pasar kendaraan premium dan koleksi.

Level dan persyaratan upgrade harus dapat dikonfigurasi.

---

# 5. VEHICLE SYSTEM

## 5.1 Vehicle Categories

### A. Automobile

Jenis kendaraan:
- Sedan.
- Hatchback.
- SUV.
- MPV.
- Pickup.
- Sports Car.
- Classic Car.

### B. Motorcycle

Jenis kendaraan:
- Scooter.
- Matic.
- Sport Motorcycle.
- Naked Bike.
- Trail.
- Classic Motorcycle.

### C. Commercial Vehicle

Jenis kendaraan:
- Light Truck.
- Pickup Truck.
- Box Truck.
- Dump Truck.
- Heavy Truck.

## 5.2 Vehicle Attributes

Setiap kendaraan mempunyai data:

- Vehicle ID.
- Vehicle Name.
- Category.
- Brand (fiktif atau berlisensi).
- Model.
- Year.
- Purchase Price.
- Market Price.
- Selling Price.
- Engine Condition.
- Body Condition.
- Tire Condition.
- Interior Condition.
- Electrical Condition.
- Overall Condition.
- Mileage.
- Vehicle Status.

## 5.3 Vehicle Condition

Kondisi kendaraan dihitung berdasarkan komponen yang dimiliki.

Kategori kondisi:

- Excellent: 90–100%.
- Good: 70–89%.
- Fair: 50–69%.
- Poor: 30–49%.
- Critical: 0–29%.

Kondisi kendaraan memengaruhi:
- Harga pasar.
- Harga jual.
- Minat pelanggan.
- Biaya reparasi.

---

# 6. MARKETPLACE SYSTEM

## 6.1 Vehicle Marketplace

Pemain dapat mencari kendaraan berdasarkan:

- Kategori.
- Harga.
- Tahun produksi.
- Kondisi.
- Jenis kendaraan.
- Estimasi harga pasar.

## 6.2 Purchase System

Setiap kendaraan mempunyai harga pembelian.

Sebelum membeli, pemain dapat melihat informasi dasar kendaraan dan melakukan inspeksi tambahan.

Validasi:
- Saldo harus mencukupi.
- Kendaraan tidak boleh dibeli dua kali.
- Kendaraan yang berhasil dibeli masuk ke inventory pemain.
- Saldo berkurang sesuai harga transaksi.

## 6.3 Auction System

Sistem lelang menjadi fitur pengembangan lanjutan.

Mekanisme:
- Kendaraan memiliki harga awal.
- Pemain memberikan penawaran.
- Penawaran pemain bersaing dengan NPC.
- Lelang memiliki batas waktu.
- Pemenang memperoleh kendaraan.

---

# 7. VEHICLE INSPECTION SYSTEM

Pemain dapat memeriksa kendaraan sebelum membeli.

Area pemeriksaan:

**Mobil**
- Engine.
- Transmission.
- Tires.
- Body.
- Interior.
- Electrical.

**Motor**
- Engine.
- Tires.
- Chain.
- Brakes.
- Body.
- Electrical.

**Truk**
- Diesel Engine.
- Transmission.
- Brakes.
- Tires.
- Chassis.
- Hydraulic System.

Hasil inspeksi menentukan perkiraan biaya perbaikan.

Tidak semua kerusakan harus langsung terlihat sebelum inspeksi mendalam. Hal ini menciptakan risiko bisnis dalam pembelian kendaraan.

---

# 8. REPAIR & RESTORATION SYSTEM

## 8.1 Repair Categories

- Engine Repair.
- Tire Replacement.
- Body Repair.
- Painting.
- Interior Cleaning.
- Electrical Repair.
- Component Replacement.

## 8.2 Repair Gameplay

Pemain memilih kendaraan, kemudian memilih komponen yang akan diperbaiki.

Setiap aktivitas memiliki:
- Biaya.
- Durasi.
- Kebutuhan sparepart.
- Kondisi sebelum reparasi.
- Kondisi setelah reparasi.

## 8.3 Interactive Repair

Target pengalaman reparasi:

- Memilih komponen kendaraan.
- Melihat kondisi komponen.
- Membongkar komponen.
- Mengganti sparepart.
- Melakukan pengecatan.
- Melihat perubahan visual kendaraan.

Untuk MVP, reparasi dapat menggunakan interaksi sederhana berbasis tombol dan mini-game. Sistem pembongkaran komponen secara detail dikembangkan kemudian.

---

# 9. SPAREPART MANAGEMENT

Kategori sparepart:

- Engine Parts.
- Tires.
- Battery.
- Brake Components.
- Body Parts.
- Paint.
- Electrical Components.
- Motorcycle Components.
- Truck Components.

Fitur:
- Melihat katalog sparepart.
- Membeli sparepart.
- Melihat stok.
- Menggunakan sparepart saat reparasi.
- Menghitung pengeluaran.

---

# 10. SHOWROOM SYSTEM

## 10.1 Showroom Management

Pemain dapat memajang kendaraan yang sudah selesai direstorasi.

Fitur:
- Display kendaraan.
- Mengatur harga jual.
- Melihat kondisi kendaraan.
- Mengelola stok.
- Melihat status penjualan.

## 10.2 Customer System

Pelanggan memiliki karakteristik berbeda.

Contoh:
- Budget Customer.
- Family Customer.
- Business Customer.
- Collector Customer.
- Premium Customer.

Setiap pelanggan mempunyai preferensi kendaraan dan batas anggaran.

## 10.3 Negotiation System

Pelanggan memberikan penawaran.

Pemain dapat:
- Menerima penawaran.
- Menolak penawaran.
- Memberikan harga baru.

Hasil negosiasi dipengaruhi harga pasar, kondisi kendaraan, dan reputasi showroom.

---

# 11. ECONOMY SYSTEM

## 11.1 Starting Capital

Modal awal: Rp100.000.000.

## 11.2 Financial Management

Sistem keuangan meliputi:

- Cash Balance.
- Vehicle Purchase.
- Repair Expenses.
- Sparepart Expenses.
- Selling Revenue.
- Net Profit.
- Transaction History.

## 11.3 Profit Calculation

Net Profit = Selling Price - Purchase Price - Repair Cost - Other Expenses.

## 11.4 Business Reputation

Reputasi dipengaruhi oleh:
- Kualitas kendaraan yang dijual.
- Keberhasilan transaksi.
- Harga jual.
- Kepuasan pelanggan.

Reputasi dapat memengaruhi jumlah pelanggan dan peluang transaksi.

---

# 12. GAME WORLD & ENVIRONMENT

## 12.1 Initial Environment

MVP hanya menggunakan satu lokasi utama:

Small Automotive Garage.

Objek lingkungan:
- Workshop.
- Vehicle Parking Area.
- Repair Station.
- Sparepart Storage.
- Small Showroom.

## 12.2 Future Environment

Pengembangan berikutnya:
- Motorcycle Workshop.
- Truck Workshop.
- Auction Yard.
- Premium Showroom.
- Vehicle Storage.
- Multiple Business Locations.

---

# 13. USER INTERFACE & USER EXPERIENCE

## 13.1 Visual Direction

Style: Low Poly 3D Stylized.

Karakteristik:
- Model kendaraan sederhana.
- Lingkungan 3D bersih.
- Warna modern.
- Lighting ringan.
- UI minimalis.
- Animasi transisi halus.

## 13.2 Main Navigation

Menu utama:

1. Dashboard.
2. Marketplace.
3. Workshop.
4. Sparepart.
5. Showroom.
6. Finance.
7. Settings.

## 13.3 Mobile UX

- Tombol besar dan nyaman disentuh.
- Navigasi sederhana.
- UI tidak menutupi objek kendaraan.
- Mendukung landscape.
- Kamera menggunakan gesture touch.
- Menghindari interaksi yang membutuhkan hover.
- Dialog konfirmasi untuk transaksi penting.

---

# 14. TECHNICAL ARCHITECTURE

## 14.1 Technology Stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| 3D Rendering | Three.js |
| UI | HTML5 + CSS3 |
| Build Tool | Vite |
| Physics | Rapier.js |
| Mobile Packaging | Capacitor |
| Local Database | IndexedDB |
| Preferences | Capacitor Preferences |
| Asset Format | GLB / GLTF |
| Version Control | Git |
| AI Development | Gemini / Antigravity |

## 14.2 Architecture Principles

- Modular architecture.
- Separation of gameplay and presentation.
- Reusable vehicle components.
- Data-driven vehicle configuration.
- Centralized economy management.
- Persistent local storage.
- Mobile-first rendering.
- Performance-oriented asset management.

## 14.3 Proposed Folder Structure

automotive-empire/

src/
- core/
- scenes/
- camera/
- vehicles/
- systems/
- marketplace/
- workshop/
- showroom/
- economy/
- inventory/
- ui/
- data/
- storage/
- audio/
- utils/

public/
- assets/
  - vehicles/
  - environment/
  - textures/
  - audio/
  - icons/

Root files:
- index.html
- package.json
- vite.config.ts
- tsconfig.json

---

# 15. DATA MANAGEMENT

## 15.1 Local Data

Game harus dapat berjalan tanpa koneksi internet.

Data yang disimpan:
- Player Profile.
- Player Balance.
- Vehicle Inventory.
- Vehicle Condition.
- Sparepart Inventory.
- Transaction History.
- Business Level.
- Showroom Inventory.
- Game Settings.

## 15.2 Save System

Gunakan IndexedDB untuk penyimpanan progres utama.

Fitur:
- Auto Save.
- Manual Save.
- Load Game.
- New Game.
- Reset Progress.

Data harus tetap tersedia setelah aplikasi ditutup dan dibuka kembali.

## 15.3 Cloud Save

Cloud Save bukan bagian dari MVP.

Dapat dikembangkan menggunakan backend dan sinkronisasi akun pada versi berikutnya.

---

# 16. NON-FUNCTIONAL REQUIREMENTS

## Performance
- Target 30 FPS pada perangkat Android minimum yang ditentukan.
- Target 60 FPS pada perangkat yang lebih kuat.
- Batasi penggunaan real-time shadows.
- Gunakan texture compression.
- Gunakan asset loading secara bertahap.
- Hindari rendering objek yang tidak terlihat.

## Reliability
- Tidak boleh terjadi transaksi saldo negatif.
- Data inventory harus konsisten.
- Save system harus memiliki validasi.
- Kesalahan penyimpanan tidak boleh merusak seluruh progres.

## Usability
- Mudah dipahami pemain baru.
- Tutorial singkat pada awal permainan.
- Navigasi konsisten.
- Informasi biaya dan keuntungan jelas.

## Compatibility
- Android-first.
- Browser support untuk development.
- Adaptif terhadap berbagai resolusi smartphone.

---

# 17. MVP SCOPE

MVP harus fokus pada satu siklus permainan yang lengkap.

## Included Features

1. Main Menu.
2. Player Dashboard.
3. One 3D Garage.
4. Vehicle Marketplace.
5. Vehicle Purchase.
6. Vehicle Inspection.
7. Basic Repair System.
8. Sparepart Store.
9. Showroom.
10. Vehicle Selling.
11. Basic Customer System.
12. Economy System.
13. Transaction History.
14. Local Save System.

## MVP Vehicle Inventory

- 3 mobil.
- 3 motor.
- 2 truk.

Total awal: 8 kendaraan.

## Excluded From MVP

- Multiplayer.
- Online Auction.
- Cloud Save.
- Open World.
- Realistic driving simulation.
- Multiple cities.
- Advanced employee management.
- Complex component disassembly.
- In-app purchases.
- Advertising integration.

---

# 18. DEVELOPMENT ROADMAP

## Phase 0: Foundation
- Audit existing HTML prototype.
- Setup TypeScript and Vite.
- Setup Three.js.
- Establish project architecture.
- Configure responsive mobile layout.

## Phase 1: 3D Environment
- Create garage environment.
- Setup camera.
- Setup lighting.
- Create vehicle display area.
- Load first vehicle model.

## Phase 2: Vehicle System
- Create vehicle data model.
- Create car, motorcycle, and truck configurations.
- Implement vehicle condition.
- Implement vehicle inventory.

## Phase 3: Marketplace
- Create marketplace UI.
- Implement vehicle filtering.
- Implement inspection.
- Implement purchasing.
- Integrate economy system.

## Phase 4: Workshop
- Create workshop scene.
- Implement component inspection.
- Implement repair system.
- Implement sparepart inventory.
- Implement visual condition changes.

## Phase 5: Showroom
- Create showroom scene.
- Implement vehicle display.
- Implement pricing.
- Implement customers.
- Implement negotiation and selling.

## Phase 6: Business Progression
- Implement business levels.
- Implement upgrades.
- Implement reputation.
- Implement financial reports.

## Phase 7: Persistence
- Implement IndexedDB.
- Implement auto save.
- Implement load game.
- Test data integrity.

## Phase 8: Mobile Conversion
- Integrate Capacitor.
- Configure Android project.
- Implement touch interaction.
- Optimize rendering.
- Test on physical devices.
- Generate APK/AAB.

---

# 19. ACCEPTANCE CRITERIA

MVP dianggap selesai apabila:

1. Pemain dapat memulai permainan.
2. Pemain memiliki modal awal.
3. Pemain dapat membuka marketplace.
4. Pemain dapat membeli kendaraan.
5. Saldo berkurang sesuai harga pembelian.
6. Kendaraan masuk ke inventory.
7. Pemain dapat melakukan inspeksi.
8. Pemain dapat memperbaiki komponen.
9. Kondisi kendaraan berubah setelah reparasi.
10. Pemain dapat membeli sparepart.
11. Kendaraan dapat dipajang di showroom.
12. Pemain dapat menjual kendaraan.
13. Keuntungan dihitung dengan benar.
14. Transaksi tercatat.
15. Progres dapat dimuat kembali.
16. Game dapat di-install dan dijalankan pada Android.
17. Tidak ada error kritis dalam alur utama permainan.

---

# 20. DEVELOPMENT GUIDELINES FOR AI CODING AGENTS

AI coding agents harus mengikuti ketentuan:

1. Audit source code yang sudah tersedia sebelum melakukan perubahan.
2. Jangan menghapus fitur yang sudah berfungsi tanpa alasan teknis.
3. Implementasikan fitur secara bertahap.
4. Jangan membuat seluruh sistem dalam satu file.
5. Gunakan TypeScript untuk sistem utama.
6. Pisahkan data kendaraan dari implementasi visual.
7. Hindari hardcoded business logic.
8. Jangan menggunakan placeholder untuk fitur yang dinyatakan selesai.
9. Setiap fitur harus diuji sebelum melanjutkan.
10. Pastikan kode dapat dijalankan.
11. Dokumentasikan perubahan struktur project.
12. Jangan mengklaim testing berhasil tanpa bukti.

Setiap fase harus menghasilkan deliverable yang bisa diuji.

---

# 21. PRODUCT DEVELOPMENT PRIORITY

Prioritas utama:

**P0 - Critical**
- 3D garage.
- Vehicle system.
- Marketplace.
- Purchase system.
- Repair system.
- Selling system.
- Economy.
- Save system.

**P1 - Important**
- Vehicle customization.
- Auction.
- More vehicle types.
- Customer negotiation.
- Business upgrades.

**P2 - Future Development**
- Multiple locations.
- Employee management.
- Advanced vehicle physics.
- Multiplayer features.
- Online marketplace.
- Cloud synchronization.

---

# 22. FINAL PRODUCT DIRECTION

Automotive Empire bukan hanya game jual beli kendaraan.

Game ini harus memberikan pengalaman membangun bisnis otomotif dari garasi kecil hingga menjadi perusahaan otomotif besar.

Pemain harus merasakan proses:
- Mencari kendaraan yang menguntungkan.
- Mengambil risiko membeli kendaraan rusak.
- Mengelola biaya reparasi.
- Meningkatkan kualitas kendaraan.
- Menjual dengan keuntungan.
- Mengembangkan jaringan bisnis.

Prinsip utama pengembangan:

**Gameplay First. Performance Second. Visual Polish Third.**

Prioritaskan game yang benar-benar bisa dimainkan, ringan, dan memiliki sistem ekonomi yang konsisten sebelum mengejar kualitas visual yang lebih tinggi.