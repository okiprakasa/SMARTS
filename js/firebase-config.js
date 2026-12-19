// Konfigurasi Firebase untuk login & sinkronisasi data.
//
// Isi dari Firebase Console › Project settings (ikon roda gigi) › General › Your apps › Web app › "SDK setup and configuration" › Config.
// Nilai ini BUKAN rahasia (memang dikirim ke browser); keamanan data diatur oleh firestore.rules.
//
// Biarkan null agar aplikasi berjalan tanpa login (data hanya tersimpan di perangkat).
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAhPXzkaUAmu5DQdNRnyRgBg17qu7czsos",
  authDomain: "sounding-calculator-pwa.firebaseapp.com",
  projectId: "sounding-calculator-pwa",
  storageBucket: "sounding-calculator-pwa.firebasestorage.app",
  messagingSenderId: "173837246979",
  appId: "1:173837246979:web:5445ac4c6fd1a3ac5a2436",
  measurementId: "G-TV1QBZBRT3"
};
/* Contoh:
export const FIREBASE_CONFIG = {
  apiKey: 'AIza...',
  authDomain: 'nama-project.firebaseapp.com',
  projectId: 'nama-project',
  storageBucket: 'nama-project.firebasestorage.app',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef123456',
};
*/

// Siapa yang boleh masuk diatur di firestore.rules: semua email yang sudah diverifikasi dengan kode 6 angka; data & laporan
// hanya untuk email dinas @kemenkeu.go.id
// (Cloud Functions, functions/index.js). Email bertautan bawaan Firebase diblokir server email Kemenkeu.
