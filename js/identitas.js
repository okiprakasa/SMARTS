// Identitas pemilik akun: nama & NIP yang pertama kali didaftarkan terikat ke email akun dan tidak bisa diubah.
// Golongan, jabatan, dan kantor tetap bisa diubah. Salinannya ada di users/{uid}/meta/identitas (lihat sync.js).
// Memperbaiki salah ketik: admin menghapus dokumen itu di Firebase Console, lalu aplikasi menanyakan ulang (FIREBASE.md).

/** Isi yang dikunci dari rekaman petugas. Golongan/jabatan/kantor hanya cadangan bila rekamannya hilang. */
export const buatIdentitas = (p) => ({ id: p.id, nama: p.nama, nip: p.nip, gol: p.gol, jabatan: p.jabatan, kantorId: p.kantorId });

/**
 * Rekaman petugas milik pemilik akun yang harus ditulis ulang agar sesuai identitas, atau null bila sudah sesuai.
 * Perubahan bisa datang dari file cadangan, versi aplikasi lama, atau perangkat lain.
 */
export function perbaikanProfil(ident, pegawai) {
  if (!ident) return null;
  const ada = pegawai.find((p) => p.id === ident.id);
  if (ada && ada.nama === ident.nama && ada.nip === ident.nip) return null;
  return ada ? { ...ada, nama: ident.nama, nip: ident.nip } : buatIdentitas(ident);
}
