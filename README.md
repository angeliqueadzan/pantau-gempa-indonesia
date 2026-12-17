# Pantau Gempa Indonesia

> Dashboard interaktif real-time yang memvisualisasikan tren waktu, sebaran zona seismik, klasifikasi kedalaman, dan hubungan kedalaman terhadap magnitudo gempa bumi di Indonesia (M >= 4.0) menggunakan data terbuka USGS Earthquake Hazards Program.

Demo: https://pantau-gempa-indonesia.vercel.app/

## Isi Dashboard
- Peta Episenter (Leaflet): sebaran lokasi gempa di peta Indonesia; ukuran dan warna titik mengikuti magnitudo, dengan tombol "Putar Ulang Kronologi" yang memunculkan gempa satu per satu sesuai urutan waktu.
- Chart 1: Tren Aktivitas Gempa (Line Chart): frekuensi kejadian gempa per hari atau per pekan beserta seri gempa signifikan (M >= 5.0).
- Chart 2: Sebaran Zona Seismik (Horizontal Bar Chart): perbandingan jumlah gempa pada 7 zona seismik Indonesia (Bali & Nusa Tenggara, Maluku & Laut Banda, Sumatera, Papua, Sulawesi, Jawa & Selat Sunda, Kalimantan).
- Chart 3: Klasifikasi Kedalaman Episenter (Doughnut Chart): proporsi gempa Dangkal (< 70 km), Menengah (70 - 300 km), dan Dalam (> 300 km).
- Chart 4: Hubungan Kedalaman vs Magnitudo (Scatter Plot): sebaran korelasi kedalaman episenter (km) terhadap kekuatan magnitudo gempa yang dikelompokkan berdasarkan kelas magnitudo.
- Ringkasan visual tambahan: radar posisi 40 gempa terakhir, kartu kelas magnitudo, timeline 4 gempa terkuat pada periode terpilih, dan carousel gempa signifikan (M >= 5.0) terbaru.
- Fitur interaktif: tooltip detail saat hover/tap pada seluruh chart, filter dinamis (segmented control periode 30/90/180 hari serta dropdown magnitudo minimum, zona seismik, dan kategori kedalaman), toggle seri data via klik legend, pencarian dan pengurutan katalog kejadian, serta toggle Mode Gelap/Terang, serta tooltip detail pada setiap titik di peta.
- Animasi: entrance Chart.js yang diputar saat chart masuk layar (garis tergambar bertahap, batang dan titik muncul berurutan), count-up angka KPI, sparkline yang tergambar di kartu KPI, seismograf berjalan dari 40 gempa terakhir, replay kronologi di peta dengan efek denyut pada gempa terbaru dan terkuat, sapuan radar, carousel otomatis, garis cahaya bergerak di latar, serta fade-in panel saat di-scroll (CSS `@keyframes` + IntersectionObserver). Semua animasi menghormati preferensi `prefers-reduced-motion`.

## Sumber Data
- Nama dataset: USGS Earthquake Hazards Program (FDSN Event Web Service API, format GeoJSON, wilayah koordinat Indonesia 11° LS sampai 6° LU dan 95° BT sampai 141° BT)
- URL sumber: https://earthquake.usgs.gov/fdsnws/event/1/query
- Peta resmi USGS: https://earthquake.usgs.gov/earthquakes/map/
- Arsip dataset: [`data/gempa-indonesia-usgs.csv`](data/gempa-indonesia-usgs.csv), 1.512 kejadian gempa M >= 4.0 periode 19 Juni sampai 16 Desember 2026 (diunduh 16 Desember 2026 dari endpoint yang sama dalam format CSV). Dashboard tetap memakai data live dari API; file ini disimpan sebagai arsip untuk laporan.

## Cara Jalankan di Lokal
```bash
# Jalur A (static):
# Buka file index.html langsung di browser, atau jalankan ekstensi Live Server di VS Code.

# Alternatif menggunakan server HTTP lokal (Node.js):
npx serve .
```

## Teknologi
- Chart.js 4.4.7 via jsDelivr CDN (visualisasi data interaktif)
- Leaflet 1.9.4 via unpkg CDN (peta episenter) dengan peta dasar Esri Gray Canvas
- Siluet Indonesia pada radar: SVG lokal dari [Natural Earth Admin 0 Countries 1:50m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) (public domain), diselaraskan dengan koordinat titik gempa.
- HTML5 + CSS3 + Vanilla JavaScript (frontend static responsif)
- USGS FDSN Event Web Service API (sumber data gempa real-time)
- Vercel (deployment publik)

## Anggota
- [Nama Anggota 1] ([NIM 1])
- Danish Felicitia (103012300246)
- [Nama Anggota 3] ([NIM 3])
- [Nama Anggota 4] ([NIM 4])
- [Nama Anggota 5] ([NIM 5])
