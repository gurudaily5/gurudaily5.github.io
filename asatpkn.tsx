import React, { useState, useMemo, useEffect } from 'react';
import { BookOpen, Users, Download, Printer, ChevronRight, CheckCircle, School, AlertTriangle, Loader2 } from 'lucide-react';

// Data Kriteria Berdasarkan Mata Pelajaran
const SUBJECT_CRITERIA = {
  'PAI (Materi: Thaharah)': [
    'Pemahaman Konsep Thaharah',
    'Hikmah Thaharah',
    'Penerapan dalam Kehidupan',
    'Kesesuaian Isi Video'
  ],
  'Sejarah': [
    'Pemahaman Fakta Sejarah',
    'Analisis Peristiwa Sejarah',
    'Ketepatan Informasi',
    'Penyampaian Narasi Sejarah'
  ],
  'Pendidikan Pancasila': [
    'Pemahaman Nilai Pancasila',
    'Sikap Kerja Sama',
    'Kepedulian Lingkungan',
    'Implementasi Nilai Pancasila'
  ]
};

// Pemetaan Guru ke Mata Pelajaran Otomatis
const TEACHER_SUBJECT_MAP = {
  'Heris Hidayatullah': 'PAI (Materi: Thaharah)',
  'Hamimah': 'Sejarah',
  'D Ervan Fauzan': 'Pendidikan Pancasila'
};

// Fungsi Penentuan Predikat
const getPredikat = (nilai) => {
  if (nilai >= 86) return 'A (Sangat Baik)';
  if (nilai >= 76) return 'B (Baik)';
  if (nilai >= 66) return 'C (Cukup)';
  return 'D (Perlu Bimbingan)';
};

export default function App() {
  const [step, setStep] = useState('setup'); // setup, input, result
  
  // State: Setup
  const [guruName, setGuruName] = useState('');
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [groupName, setGroupName] = useState('');
  
  // State: Input Siswa (Fix 6 Siswa)
  const [students, setStudents] = useState(
    Array.from({ length: 6 }, () => ({
      name: '',
      scores: [0, 0, 0, 0] // 4 kriteria
    }))
  );

  // State: Notifikasi / Validasi Kustom (Pengganti alert)
  const [errorMessage, setErrorMessage] = useState('');
  
  // State: PDF Library Loader
  const [pdfLoaded, setPdfLoaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Memuat pustaka html2pdf.js secara dinamis demi keamanan sandbox
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    script.async = true;
    script.onload = () => setPdfLoaded(true);
    script.onerror = () => console.error('Gagal memuat modul PDF exporter.');
    document.body.appendChild(script);
    return () => {
      // Membersihkan script saat unmount jika diperlukan
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleGuruChange = (e) => {
    const selectedGuru = e.target.value;
    setGuruName(selectedGuru);
    // Otomatis menetapkan mata pelajaran berdasarkan guru yang dipilih
    setSubject(TEACHER_SUBJECT_MAP[selectedGuru] || '');
  };

  const handleSetup = (e) => {
    e.preventDefault();
    if (guruName && subject && className && groupName) {
      setStep('input');
    }
  };

  const handleScoreChange = (studentIndex, criteriaIndex, value) => {
    const newStudents = [...students];
    newStudents[studentIndex].scores[criteriaIndex] = parseInt(value) || 0;
    setStudents(newStudents);
  };

  const handleNameChange = (studentIndex, value) => {
    const newStudents = [...students];
    newStudents[studentIndex].name = value;
    setStudents(newStudents);
  };

  const processResults = () => {
    // Validasi: pastikan nama siswa yang diisi minimal 1
    const activeStudents = students.filter(s => s.name.trim() !== '');
    if (activeStudents.length === 0) {
      setErrorMessage("Mohon isi setidaknya satu nama siswa sebelum melanjutkan penilaian.");
      return;
    }
    setStep('result');
  };

  // Kalkulasi data siswa dan kelompok secara dinamis
  const calculatedData = useMemo(() => {
    const processedStudents = students
      .filter(s => s.name.trim() !== '')
      .map(student => {
        const totalSkor = student.scores.reduce((a, b) => a + b, 0);
        const nilaiAkhir = (totalSkor / 16) * 100;
        return {
          ...student,
          totalSkor,
          nilaiAkhir: Math.round(nilaiAkhir * 10) / 10, // Desimal 1 angka di belakang koma
          predikat: getPredikat(nilaiAkhir)
        };
      });

    const sumNilaiAkhir = processedStudents.reduce((acc, curr) => acc + curr.nilaiAkhir, 0);
    const avgNilaiAkhir = processedStudents.length > 0 
      ? Math.round((sumNilaiAkhir / processedStudents.length) * 10) / 10 
      : 0;

    return {
      students: processedStudents,
      groupScore: avgNilaiAkhir,
      groupPredikat: getPredikat(avgNilaiAkhir)
    };
  }, [students]);

  // Fungsi mengunduh PDF secara instan menggunakan html2pdf
  const handleDownloadPDF = () => {
    if (!pdfLoaded || !window.html2pdf) {
      // Fallback jika CDN lambat memuat
      window.print();
      return;
    }

    setIsGenerating(true);
    const element = document.getElementById('print-area');
    
    // Konfigurasi pembuatan PDF
    const opt = {
      margin:       12,
      filename:     `Laporan_Nilai_${className.replace(/\s+/g, '_')}_${groupName.replace(/\s+/g, '_')}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { 
        scale: 2, 
        useCORS: true,
        letterRendering: true,
        logging: false
      },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Eksekusi pembuatan PDF dan otomatis unduh
    window.html2pdf()
      .set(opt)
      .from(element)
      .save()
      .then(() => {
        setIsGenerating(false);
      })
      .catch((err) => {
        console.error(err);
        setIsGenerating(false);
        // Jika gagal gunakan fallback cetak browser
        window.print();
      });
  };

  const resetApp = () => {
    setStep('setup');
    // Hanya mengosongkan nama kelompok dan siswa agar guru dan kelas tidak perlu diisi ulang
    setGroupName('');
    setStudents(Array.from({ length: 6 }, () => ({ name: '', scores: [0, 0, 0, 0] })));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      
      {/* Modal Dialog Error Kustom */}
      {errorMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 transition-opacity">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full border border-slate-100 transform scale-100 transition-transform">
            <div className="flex items-center gap-3 text-amber-600 mb-4">
              <AlertTriangle size={28} />
              <h3 className="text-lg font-bold text-slate-800">Perhatian</h3>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">
              {errorMessage}
            </p>
            <button 
              onClick={() => setErrorMessage('')}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 rounded-xl transition-colors text-center"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {step === 'setup' && (
        <div className="p-4 md:p-8">
          <div className="max-w-2xl mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-8 border-b pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <School className="text-indigo-600" size={24} /> Pengaturan Penilaian
                </h2>
                <p className="text-slate-500 text-sm">Pilih guru dan lengkapi data kelompok</p>
              </div>
            </div>

            <form onSubmit={handleSetup} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Guru Penilai</label>
                  <select 
                    required
                    value={guruName}
                    onChange={handleGuruChange}
                    className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white appearance-none cursor-pointer"
                  >
                    <option value="" disabled>-- Pilih Guru --</option>
                    {Object.keys(TEACHER_SUBJECT_MAP).map(guru => (
                      <option key={guru} value={guru}>{guru}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Mata Pelajaran (Otomatis)</label>
                  <input 
                    type="text" 
                    readOnly
                    value={subject}
                    className="w-full p-3 border border-slate-200 bg-slate-100 text-slate-600 rounded-xl outline-none cursor-not-allowed font-medium"
                    placeholder="Pilih guru terlebih dahulu..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Kelas</label>
                  <input 
                    type="text" 
                    required
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Contoh: X IPA 1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Kelompok</label>
                  <input 
                    type="text" 
                    required
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Contoh: Kelompok 1"
                  />
                </div>
              </div>
              <div className="pt-4">
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md shadow-indigo-100">
                  Lanjut ke Input Nilai <ChevronRight size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {step === 'input' && (
        <div className="p-4 md:p-8">
          <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Header Info */}
            <div className="bg-indigo-600 p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <BookOpen size={24} /> Input Nilai: {subject}
                </h2>
                <p className="text-indigo-100 mt-1">Guru: {guruName} | Kelas: {className} | {groupName}</p>
              </div>
              <button onClick={() => setStep('setup')} className="text-indigo-100 hover:text-white text-sm border border-indigo-400 hover:border-white px-3 py-1.5 rounded-lg transition-colors">
                Kembali Edit Pengaturan
              </button>
            </div>

            <div className="p-6 overflow-x-auto">
              <p className="text-sm text-slate-600 mb-4 border-l-4 border-amber-400 pl-3 bg-amber-50/70 py-2.5 rounded-r">
                <strong>Petunjuk:</strong> Masukkan nama hingga 6 siswa. Pilih nilai dari 1 (terendah) hingga 4 (tertinggi) untuk setiap kriteria. Baris yang namanya kosong tidak akan dihitung.
              </p>

              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-sm">
                    <th className="p-3 border-b font-semibold w-12 text-center">No</th>
                    <th className="p-3 border-b font-semibold w-64">Nama Siswa</th>
                    {SUBJECT_CRITERIA[subject]?.map((crit, i) => (
                      <th key={i} className="p-3 border-b font-semibold text-center text-xs w-32 leading-tight">
                        {crit} <br/><span className="text-slate-400 font-normal">(1-4)</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, sIdx) => (
                    <tr key={sIdx} className="hover:bg-slate-50 border-b border-slate-100">
                      <td className="p-3 text-slate-400 text-center font-medium">{sIdx + 1}</td>
                      <td className="p-3">
                        <input 
                          type="text" 
                          value={student.name}
                          onChange={(e) => handleNameChange(sIdx, e.target.value)}
                          placeholder={`Nama Siswa ${sIdx + 1}`}
                          className="w-full p-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        />
                      </td>
                      {student.scores.map((score, cIdx) => (
                        <td key={cIdx} className="p-3">
                          <select
                            value={score}
                            onChange={(e) => handleScoreChange(sIdx, cIdx, e.target.value)}
                            disabled={!student.name.trim()} // disabled jika nama kosong
                            className={`w-full p-2.5 border border-slate-200 rounded-lg text-center appearance-none cursor-pointer outline-none transition-all ${!student.name.trim() ? 'bg-slate-100 text-slate-400 border-dashed' : 'bg-white focus:ring-2 focus:ring-indigo-500'}`}
                          >
                            <option value="0">-</option>
                            <option value="1">1</option>
                            <option value="2">2</option>
                            <option value="3">3</option>
                            <option value="4">4</option>
                          </select>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button 
                onClick={processResults}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-8 rounded-xl transition-colors flex items-center gap-2 shadow-sm"
              >
                <CheckCircle size={20} /> Selesai & Hitung Nilai
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'result' && (
        <div className="p-4 md:p-8 print:p-0 print:bg-white print:m-0">
          
          {/* Tombol Aksi - Disembunyikan saat di-print */}
          <div className="max-w-4xl mx-auto mb-6 flex flex-col sm:flex-row gap-3 justify-between items-center print:hidden">
            <button onClick={() => setStep('input')} className="text-slate-600 hover:text-indigo-600 font-medium flex items-center gap-2 transition-colors">
               Kembali Edit Nilai
            </button>
            <div className="flex flex-wrap gap-2 justify-end w-full sm:w-auto">
              <button onClick={resetApp} className="bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 font-semibold py-2.5 px-4 rounded-xl transition-colors text-sm">
                Nilai Kelompok Lain
              </button>
              
              {/* Ekspor PDF Otomatis */}
              <button 
                onClick={handleDownloadPDF} 
                disabled={isGenerating}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2.5 px-6 rounded-xl transition-all flex items-center gap-2 shadow-md shadow-indigo-100 text-sm"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Menyusun PDF...
                  </>
                ) : (
                  <>
                    <Download size={18} />
                    Simpan PDF (Otomatis)
                  </>
                )}
              </button>

              {/* Alternatif Print Sistem Bawaan */}
              <button 
                onClick={() => window.print()} 
                className="bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors flex items-center gap-2 text-sm"
              >
                <Printer size={18} />
                Cetak Manual
              </button>
            </div>
          </div>

          {/* Area Dokumen yang diekspor/diprint */}
          <div id="print-area" className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-slate-200 print:border-none print:shadow-none print:rounded-none print:p-0">
            
            {/* Header Laporan */}
            <div className="border-b-2 border-slate-800 pb-6 mb-8 text-center">
              <h1 className="text-2xl font-bold uppercase tracking-wider text-slate-800">Laporan Penilaian Kelompok</h1>
              <p className="text-indigo-600 mt-2 font-semibold text-lg">{subject}</p>
            </div>

            {/* Info Detail */}
            <div className="grid grid-cols-2 mb-8 gap-4 text-sm border p-4 rounded-xl bg-slate-50 print:bg-white print:border-slate-300">
              <div>
                <p className="text-slate-500 mb-1">Nama Guru Penilai:</p>
                <p className="font-bold text-slate-800 text-base">{guruName}</p>
              </div>
              <div>
                <p className="text-slate-500 mb-1">Kelas / Kelompok:</p>
                <p className="font-bold text-slate-800 text-base">{className} / {groupName}</p>
              </div>
            </div>

            {/* Tabel Hasil Individu */}
            <div className="mb-10">
              <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Users size={18} className="text-indigo-600" /> Rincian Nilai Siswa
              </h3>
              <div className="overflow-hidden border border-slate-200 rounded-xl print:border-slate-400">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-slate-100 print:bg-slate-100 text-slate-700">
                    <tr>
                      <th className="p-3 border-b border-slate-200 print:border-slate-400 font-semibold w-12 text-center">No</th>
                      <th className="p-3 border-b border-slate-200 print:border-slate-400 font-semibold">Nama Siswa</th>
                      <th className="p-3 border-b border-slate-200 print:border-slate-400 font-semibold text-center w-28">Skor Mentah<br/><span className="font-normal text-xs">(Max 16)</span></th>
                      <th className="p-3 border-b border-slate-200 print:border-slate-400 font-semibold text-center w-28">Nilai Akhir<br/><span className="font-normal text-xs">(1-100)</span></th>
                      <th className="p-3 border-b border-slate-200 print:border-slate-400 font-semibold text-center w-40">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculatedData.students.map((student, idx) => (
                      <tr key={idx} className="border-b border-slate-100 print:border-slate-300 hover:bg-slate-50/50">
                        <td className="p-3 text-center text-slate-500">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{student.name}</td>
                        <td className="p-3 text-center font-medium text-slate-700">{student.totalSkor}</td>
                        <td className="p-3 text-center font-bold text-indigo-700 print:text-slate-900">{student.nilaiAkhir}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold print:bg-transparent print:p-0 print:text-slate-800 
                            ${student.predikat.includes('A') ? 'bg-green-100 text-green-700' : 
                              student.predikat.includes('B') ? 'bg-blue-100 text-blue-700' : 
                              student.predikat.includes('C') ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                            {student.predikat}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kesimpulan Nilai Kelompok */}
            <div className="bg-indigo-50/70 border border-indigo-100/80 rounded-2xl p-6 print:bg-white print:border-2 print:border-slate-800">
              <h3 className="text-base font-bold text-indigo-900 print:text-slate-800 border-b border-indigo-100 print:border-slate-800 pb-2 mb-4">
                Rekapitulasi Nilai {groupName}
              </h3>
              <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                <div className="text-center sm:text-left">
                  <p className="text-indigo-600 print:text-slate-600 font-semibold text-sm mb-1">Rata-rata Nilai Akhir Kelompok</p>
                  <div className="text-5xl font-black text-indigo-950 print:text-slate-950">
                    {calculatedData.groupScore}
                  </div>
                </div>
                <div className="text-center sm:text-right">
                  <p className="text-indigo-600 print:text-slate-600 font-semibold text-sm mb-1">Predikat Kelompok</p>
                  <div className="text-xl font-bold text-indigo-900 print:text-slate-900 bg-white print:bg-transparent px-4 py-2 rounded-xl inline-block border border-indigo-100/50 print:border-none print:p-0">
                    {calculatedData.groupPredikat}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-12 text-xs text-slate-400 text-center">
              Dicetak melalui Aplikasi Penilaian Kelompok Otomatis — {new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}