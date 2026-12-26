// Gambar kapal yang bisa dimuati: makin berat, makin dalam. Dipakai di layar pembuka mode coba dan di Panduan (Apa itu draft survey?).
// Angkanya contoh yang disederhanakan: turun lurus 1 m setiap 4.000 MT (TPC 40 MT/cm), tanpa trim.
import { fmt } from './util.js';
import { KAPAL } from './gambar-masuk.js';

const AIR = 112; // letak permukaan air di gambar; 1 m = 10 satuan
const KOSONG = 3; // draft kapal kosong, m
const SEKALI = 4000; // MT sekali muat, satu palka
const URUT = [2, 0, 4, 1, 3]; // palka diisi bergantian supaya kapal tetap rata
const KET = [
  'Kapal masih kosong. Ketuk <b>Tambah Muatan</b> dan lihat badannya turun.',
  'Makin berat, makin dalam. Kapal contoh ini turun 1 m setiap 4.000 MT.',
  'Palka penuh. Dari turunnya kapal, berat muatan bisa dihitung. Itulah draft survey.',
];

export const htmlKapalMuat = () => `<div class="km" data-kapal-muat>
    <svg viewBox="0 0 340 204" role="img" aria-label="Kapal turun saat dimuati"><circle class="km-surya" cx="318" cy="22" r="13"/>
      <g class="km-kapal">${KAPAL}</g>
      <path class="km-air" d="M-40 ${AIR}q10 -5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0V204H-40Z"/>
      <g class="km-ukur"><path d="M314 ${AIR}h12"/><path class="km-tinggi" d="M320 0V10"/><path class="km-dasar" d="M314 0h12"/></g></svg>
    <div class="km-nilai"><span><small>Muatan</small><b data-tetap></b></span><span class="jadi"><small>Draft</small><b data-tetap></b></span></div>
    <div class="km-tombol"><button type="button" class="btn ghost" data-muat="-1">Kurangi</button><button type="button" class="btn" data-muat="1">Tambah Muatan</button></div>
    <p class="km-ket small" role="status"></p></div>`;

export function pasangKapalMuat(root = document) {
  for (const el of root.querySelectorAll('[data-kapal-muat]:not([data-siap])')) {
    el.dataset.siap = '1';
    let isi = 0;
    const [muatan, draft] = el.querySelectorAll('.km-nilai b');
    const gambar = () => {
      const m = KOSONG + isi; const dasar = AIR + m * 10;
      el.querySelector('.km-kapal').style.transform = `translateY(${dasar}px)`;
      el.querySelector('.km-tinggi').style.transform = `translateY(${AIR}px) scaleY(${m})`;
      el.querySelector('.km-dasar').style.transform = `translateY(${dasar}px)`;
      el.querySelectorAll('.km-isi').forEach((p) => p.classList.toggle('ada', URUT.indexOf(+p.dataset.palka) < isi));
      muatan.textContent = `${fmt(isi * SEKALI, 0)} MT`;
      draft.textContent = `${fmt(m, 2)} m`;
      el.querySelector('[data-muat="-1"]').disabled = !isi;
      el.querySelector('[data-muat="1"]').disabled = isi === URUT.length;
      const ket = KET[isi === 0 ? 0 : isi < URUT.length ? 1 : 2]; const p = el.querySelector('.km-ket');
      if (p.dataset.isi !== ket) { p.dataset.isi = ket; p.innerHTML = ket; }
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-muat]');
      if (!b) return;
      isi = Math.max(0, Math.min(URUT.length, isi + +b.dataset.muat));
      navigator.vibrate?.(8);
      gambar();
    });
    gambar();
  }
}
