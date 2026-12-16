# Pantau Gempa Indonesia

> Dashboard interaktif real-time yang memvisualisasikan tren waktu, sebaran zona seismik, klasifikasi kedalaman, dan hubungan kedalaman terhadap magnitudo gempa bumi di Indonesia (M >= 4.0) menggunakan data terbuka USGS Earthquake Hazards Program.

Demo: `https://[nama-kelompok].vercel.app` (ganti dengan URL hasil deployment Vercel)

## Isi Dashboard
- Chart 1: Tren Aktivitas Gempa (Line Chart): frekuensi kejadian gempa per hari atau per pekan beserta seri gempa signifikan (M >= 5.0).
- Chart 2: Sebaran Zona Seismik (Horizontal Bar Chart): perbandingan jumlah gempa pada 7 zona seismik Indonesia (Bali & Nusa Tenggara, Maluku & Laut Banda, Sumatera, Papua, Sulawesi, Jawa & Selat Sunda, Kalimantan).
- Chart 3: Klasifikasi Kedalaman Episenter (Doughnut Chart): proporsi gempa Dangkal (< 70 km), Menengah (70 - 300 km), dan Dalam (> 300 km).
- Chart 4: Hubungan Kedalaman vs Magnitudo (Scatter Plot): sebaran korelasi kedalaman episenter (km) terhadap kekuatan magnitudo gempa yang dikelompokkan berdasarkan kelas magnitudo.
- Fitur interaktif: tooltip detail saat hover/tap pada seluruh chart, filter dinamis (segmented control periode 30/90/180 hari serta dropdown magnitudo minimum, zona seismik, dan kategori kedalaman), toggle seri data via klik legend, pencarian dan pengurutan katalog kejadian, serta toggle Mode Terang/Gelap bergaya iOS.
- Animasi: animasi entrance Chart.js, animasi count-up angka KPI saat data dimuat, dan animasi transisi CSS (`@keyframes appleReveal`) yang menghormati preferensi `prefers-reduced-motion`.

## Sumber Data
- Nama dataset: USGS Earthquake Hazards Program (FDSN Event Web Service API, format GeoJSON, wilayah koordinat Indonesia 11° LS sampai 6° LU dan 95° BT sampai 141° BT)
- URL sumber: https://earthquake.usgs.gov/fdsnws/event/1/query
- Peta resmi USGS: https://earthquake.usgs.gov/earthquakes/map/

## Cara Jalankan di Lokal
```bash
# Jalur A (static):
# Buka file index.html langsung di browser, atau jalankan ekstensi Live Server di VS Code.

# Alternatif menggunakan server HTTP lokal (Node.js):
npx serve .
```

## Teknologi
- Chart.js 4.4.7 via jsDelivr CDN (visualisasi data interaktif)
- HTML5 + CSS3 + Vanilla JavaScript (frontend static responsif)
- USGS FDSN Event Web Service API (sumber data gempa real-time)
- Vercel (deployment publik)

## Anggota
- [Nama Anggota 1] ([NIM 1])
- [Nama Anggota 2] ([NIM 2])
- [Nama Anggota 3] ([NIM 3])
- [Nama Anggota 4] ([NIM 4])
- [Nama Anggota 5] ([NIM 5])
