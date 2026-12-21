# Lancar Jaya Rent Car — Group 7
## Integrated website + Google Apps Script + Google Sheets · v1.0

Paket ini mengintegrasikan **website asli dari ZIP tim** (`LancarJaya-RentCar-Group7.new.zip`) dengan backend Google Apps Script dan database Google Sheets. Desain, halaman, navigasi, dan alur utama website tim dipertahankan; file ini **bukan** website alternatif yang sebelumnya dibuat terpisah.

> **Status:** kode dan alur backend sudah diperiksa melalui pemeriksaan aturan serta simulasi integrasi. Aplikasi belum dipasang atau di-deploy ke akun Google Anda. Setelah pemasangan di bawah selesai, lanjutkan ke `QA_Checklist_or_Testing.md`.

## Isi paket

| File | Kegunaan |
|---|---|
| `Index.html` | Website tim yang telah dihubungkan ke `google.script.run`. Pertahankan nama file HTML Apps Script sebagai `Index`. |
| `Code.gs` | Backend server-side, validasi business rules, autentikasi Admin, dan koneksi Google Sheets. |
| `appsscript.json` | Manifest Apps Script dengan timezone `Asia/Jakarta` dan runtime V8. |
| `Database_Schema.md` | Penjelasan tujuh tab dan kolom database. |
| `Requirement_Alignment.md` | Pemetaan keputusan/requirement ke implementasi. |
| `QA_Checklist_or_Testing.md` | Checklist pengujian manual setelah deployment. |
| `Integration_Test_Results.md` | Ringkasan pemeriksaan kode dan simulasi integrasi yang sudah dijalankan. |
| `README_Team_Original.md` | README dari ZIP awal tim, disimpan untuk referensi asal website. |

## A. Pasang database Google Sheets

1. Buat **Google Sheets baru yang kosong** untuk database aplikasi ini. Gunakan spreadsheet khusus agar tidak bercampur dengan file atau skema backend proyek lama.
2. Di spreadsheet tersebut pilih **Extensions → Apps Script**.
3. Pada editor Apps Script, buka `Code.gs`, hapus isi bawaan, lalu salin seluruh isi file `Code.gs` dari paket ini.
4. Klik **+ → HTML**, buat file dengan nama persis `Index` (tanpa menulis `.html`), lalu salin seluruh isi `Index.html` dari paket ini.
5. Pada Apps Script, buka **Project Settings**. Aktifkan tampilan `appsscript.json` bila belum terlihat, lalu ganti isi manifest dengan file `appsscript.json` dari paket ini. Pastikan timezone proyek adalah `Asia/Jakarta`.
6. Simpan semua file. Pilih fungsi `setupDatabase` dari daftar fungsi, lalu klik **Run**. Berikan izin Google yang diminta oleh akun pemilik spreadsheet.
7. Kembali ke spreadsheet. Pastikan tab `Cars`, `Addons`, `Drivers`, `Rentals`, `Customers`, `Reviews`, dan `Settings` tersedia.

`setupDatabase()` membuat header dan data awal yang belum tersedia. Fungsi ini **tidak menghapus baris data yang sudah ada**. Namun, untuk instalasi pertama, gunakan spreadsheet baru yang kosong. Jika tab bernama sama sudah memiliki header yang berbeda, setup akan berhenti dengan pesan ketidaksesuaian dan tidak menimpa isi tab tersebut.

## B. Atur kredensial Admin

Di Apps Script pilih **Project Settings → Script Properties → Add script property**. Tambahkan:

| Property | Value |
|---|---|
| `ADMIN_PIN` | PIN Admin yang Anda tentukan sendiri. Gunakan PIN yang tidak mudah ditebak. Jangan menaruh PIN di Sheet, `Index.html`, atau mengirimkannya melalui chat. |
| `ADMIN_WA` | Opsional. Nomor WhatsApp Admin dalam format internasional angka saja, contoh format `62812...` tanpa tanda `+`. |

`SPREADSHEET_ID` akan diisi otomatis oleh `setupDatabase()`. Jangan mengganti property ini secara manual kecuali memang memindahkan database.

Data awal pengemudi diambil dari website tim (Mas Ujang dan Pak Darto, keduanya Male). Periksa dan sesuaikan nama, gender, dan status aktif langsung di tab `Drivers` sebelum uji BR-10. Data nomor polisi juga mengikuti file website tim dan perlu diverifikasi sebelum penggunaan operasional sebenarnya.

## C. Jalankan pemeriksaan backend awal

1. Di Apps Script pilih fungsi `testBackendRules`.
2. Klik **Run**. Fungsi ini menjalankan pemeriksaan sintetis untuk aturan ketersediaan, harga, denda, driver, status rental, review, dan extra driver hour. Fungsi ini tidak membuat atau mengubah data rental di database.
3. Buka **Execution log**. Hasil pemeriksaan yang diharapkan dari kode paket ini adalah `M1 20/20`, `M2 22/22`, `M3 12/12` (total 54/54).
4. Bila ada error pada tahap setup, jangan lanjutkan deploy sebelum memperbaikinya.

## D. Deploy sebagai Web App

1. Klik **Deploy → New deployment**.
2. Pada jenis deployment pilih **Web app**.
3. **Execute as:** Me (akun pemilik spreadsheet).
4. **Who has access:** pilih opsi yang memungkinkan pelanggan membuka website tanpa login Google (umumnya `Anyone`, bila kebijakan akun kampus mengizinkan). Karena ini membuat URL website dapat diakses publik, jangan memasukkan data pelanggan nyata sebelum pengaturan privasi dan akses diuji.
5. Klik **Deploy**, selesaikan otorisasi bila diminta, lalu salin URL `/exec`.
6. Buka URL tersebut. Website akan dilayani oleh Apps Script HTML Service; `google.script.run` menghubungkan halaman ke backend. **Jangan mengunggah `Index.html` sebagai website statis dan jangan mengisi API URL/fetch manual.**

Jika ada perubahan kode setelah deploy, buka **Deploy → Manage deployments → Edit → New version → Deploy**. URL deployment biasanya tetap sama ketika deployment yang ada diperbarui.

## E. Akses aplikasi

- **Pelanggan:** Home, Fleet, Rent (5 langkah), My Rentals.
- **Admin:** masuk memakai `ADMIN_PIN` dari Script Properties. Admin mengelola status fleet, rental, penugasan driver, harga add-on yang perlu konfirmasi, status rental, dan reports.
- **Project:** daftar 14 user stories, success metrics, tombol pemeriksaan M1/M2, dan penanganan detail yang masih TBD.
- Bila `Index.html` dibuka langsung untuk preview lokal, PIN Admin demo adalah `LOCAL-PREVIEW-ONLY`; PIN ini hanya untuk mode mock/localStorage dan tidak digunakan pada Web App terintegrasi.

## F. Batasan yang perlu diketahui

- Paket ini belum di-deploy ke Google account Anda. Deployment dan pengujian akun/izin Google harus dilakukan oleh pemilik spreadsheet.
- Jika `Index.html` dibuka langsung dari komputer, halaman berjalan dalam **browser preview/localStorage**. Data tersebut bukan database bersama. Gunakan URL Web App `/exec` untuk penggunaan terintegrasi.
- Aplikasi tidak mengirim pesan WhatsApp otomatis. Admin dapat membuka tautan WhatsApp dari dashboard bila diperlukan.
- Add-on child seat dan delivery belum dihitung otomatis karena dasar pembebanannya masih TBD. Admin harus memasukkan nominal final yang disepakati sebelum rental dapat dikonfirmasi.
- Denda keterlambatan lebih dari 24 jam menggunakan satu tarif harian dan ditandai untuk pemeriksaan Admin; sistem tidak mengarang pengulangan tarif harian.
- Roster pengemudi dan nomor polisi contoh harus diperiksa sebelum dipakai untuk transaksi operasional nyata.
- Lookup My Rentals berdasarkan nomor WhatsApp sesuai alur requirement saat ini; sebelum layanan publik produksi, lakukan evaluasi keamanan/validasi kepemilikan nomor agar riwayat pelanggan tidak bisa diakses pihak lain yang mengetahui nomor tersebut.

## Setelah pemasangan

Tahap berikutnya adalah menjalankan seluruh `QA_Checklist_or_Testing.md` menggunakan URL Web App yang telah di-deploy. Jangan menandai QA sebagai selesai hanya berdasarkan pemeriksaan simulasi atau `testBackendRules()`.
