import React, { useState, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import ReCAPTCHA from 'react-google-recaptcha';

interface QrisResponse {
  qr_string: string;
  expired_at: string;
  referensi_id: string;
}

interface QrisIndexProps {
  initialTab?: 'pbb' | 'lainnya';
  initialNop?: string;
  initialTahun?: string;
  initialIdBilling?: string;
  initialQris?: QrisResponse | null;
  initialError?: string | null;
}

export default function QrisIndex({
  initialTab = 'pbb',
  initialNop = '',
  initialTahun = new Date().getFullYear().toString(),
  initialIdBilling = '',
  initialQris = null,
  initialError = null,
}: QrisIndexProps) {
  // Format NOP otomatis: XX.XX.XXX.XXX.XXX-XXXX.X
  const formatNOP = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 18);
    let formatted = digits;
    if (digits.length > 2) formatted = `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length > 4) formatted = `${formatted.slice(0, 5)}.${digits.slice(4)}`;
    if (digits.length > 7) formatted = `${formatted.slice(0, 9)}.${digits.slice(7)}`;
    if (digits.length > 10) formatted = `${formatted.slice(0, 13)}.${digits.slice(10)}`;
    if (digits.length > 13) formatted = `${formatted.slice(0, 17)}-${digits.slice(13)}`;
    if (digits.length > 17) formatted = `${formatted.slice(0, 22)}.${digits.slice(17)}`;
    return formatted;
  };

  const [activeTab, setActiveTab] = useState<'pbb' | 'lainnya'>(initialTab);

  // State Form (terisi otomatis jika diakses melalui scan QR / direct link)
  const [nop, setNop] = useState<string>(initialNop ? formatNOP(initialNop) : '');
  const [tahunPajak, setTahunPajak] = useState<string>(initialTahun);
  const [idBilling, setIdBilling] = useState<string>(initialIdBilling);

  // State reCAPTCHA
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  // Ambil Site Key dari .env Vite
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string;

  // State UI & Response (langsung menampilkan QRIS jika initialQris ada)
  const [loading, setLoading] = useState<boolean>(false);
  const [qrisData, setQrisData] = useState<QrisResponse | null>(initialQris);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const handleTabChange = (tab: 'pbb' | 'lainnya') => {
    setActiveTab(tab);
    setNop('');
    setIdBilling('');
    setErrorMessage(null);
    setQrisData(null);
    setRecaptchaToken(null);
    recaptchaRef.current?.reset();
  };

  const handleGenerateQris = (e: React.FormEvent) => {
    e.preventDefault();

    if (!recaptchaToken) {
      setErrorMessage('Silakan centang reCAPTCHA terlebih dahulu.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const payload = {
      tab: activeTab,
      nop: activeTab === 'pbb' ? nop : idBilling,
      tahun_pajak: activeTab === 'pbb' ? tahunPajak : undefined,
      recaptcha_token: recaptchaToken,
    };

    axios.post<{ status: string; data: QrisResponse }>('/api/qris/generate', payload)
      .then((res) => {
        setQrisData(res.data.data);
      })
      .catch((err) => {
        setErrorMessage(err.response?.data?.message || 'Gagal membuat kode QRIS. Silakan periksa kembali data Anda.');
      })
      .finally(() => {
        setLoading(false);
        recaptchaRef.current?.reset();
        setRecaptchaToken(null);
      });
  };

  const handleReset = () => {
    setQrisData(null);
    setNop('');
    setIdBilling('');
    setErrorMessage(null);
    setRecaptchaToken(null);
    recaptchaRef.current?.reset();
  };

  return (
    <>
      <Head title="QRIS" />

      <div className="min-h-screen bg-gray-50 p-4 sm:p-6 md:p-8 font-sans">
        <div className="max-w-5xl mx-auto space-y-6">

          {/* Top Navigation / Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-200">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                  Layanan Pembayaran QRIS
                </h1>
                <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                  Buat kode QRIS mandiri untuk PBB-P2 dan Pajak Daerah Kota Pekalongan
                </p>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition self-start sm:self-auto"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Kembali ke Dashboard
            </Link>
          </div>

          {/* Main Grid Content (2 Kolom) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* KOLOM KIRI (6/12): FORM INPUT */}
            <div className="lg:col-span-6 bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              
              {/* Tab Switcher */}
              <div className="flex bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60">
                <button
                  type="button"
                  onClick={() => handleTabChange('pbb')}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition ${
                    activeTab === 'pbb'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  PBB-P2
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('lainnya')}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition ${
                    activeTab === 'lainnya'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Pajak Lainnya / Retribusi
                </button>
              </div>

              {errorMessage && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-medium">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleGenerateQris} className="space-y-4">
                {activeTab === 'pbb' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        NOP PBB (18 Digit)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="33.75.000.000.000-0000.0"
                        value={nop}
                        onChange={(e) => setNop(formatNOP(e.target.value))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition font-mono tracking-wide"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Tahun Pajak
                      </label>
                      <input
                        type="number"
                        required
                        min={1990}
                        max={2099}
                        placeholder="2026"
                        value={tahunPajak}
                        onChange={(e) => setTahunPajak(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ID Billing / Kode Billing
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Masukkan ID Billing / Kode Bayar"
                      value={idBilling}
                      onChange={(e) => setIdBilling(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition font-mono"
                    />
                  </div>
                )}

                {/* Widget Google reCAPTCHA v2 */}
                <div className="flex justify-center pt-1">
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    sitekey={siteKey}
                    onChange={(token) => {
                      setRecaptchaToken(token);
                      setErrorMessage(null);
                    }}
                    onExpired={() => setRecaptchaToken(null)}
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  {qrisData && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                    >
                      Reset
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !recaptchaToken}
                    className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-100 transition flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Memproses QRIS...
                      </>
                    ) : (
                      `Generate QRIS ${activeTab === 'pbb' ? 'PBB' : 'Pajak'}`
                    )}
                  </button>
                </div>
              </form>

              {/* Panduan Singkat */}
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <h4 className="text-xs font-bold text-slate-700">Petunjuk Pembayaran:</h4>
                <ol className="text-xs text-slate-500 space-y-1.5 list-decimal list-inside">
                  <li>Pilih jenis tagihan (<strong>PBB-P2</strong> atau <strong>Pajak Lainnya</strong>).</li>
                  <li>Masukkan 18 digit NOP beserta Tahun Pajak, atau ID Billing yang terdaftar.</li>
                  <li>Centang verifikasi <strong>reCAPTCHA</strong> lalu klik <strong>Generate QRIS</strong>.</li>
                  <li>Scan kode QR menggunakan aplikasi m-Banking atau E-Wallet (GoPay, OVO, DANA, ShopeePay, dll).</li>
                </ol>
              </div>
            </div>

            {/* KOLOM KANAN (6/12): AREA HASIL QRIS */}
            <div className="lg:col-span-6 bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center min-h-[520px]">
              {qrisData ? (
                <div className="w-full text-center space-y-4">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                    QRIS Siap Dipindai
                  </div>

                  {/* Cropped Responsive Iframe */}
                  <div className="relative w-full h-[460px] sm:h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner flex justify-center">
                    <iframe
                      src={qrisData.qr_string}
                      title="QRIS Bank Jateng"
                      className="border-0 absolute top-2 sm:top-0 w-[550px] sm:w-full h-[650px] sm:h-full transform scale-[0.65] sm:scale-100 origin-top"
                    />
                  </div>
                </div>
              ) : (
                /* Placeholder saat QRIS belum di-generate */
                <div className="text-center max-w-xs space-y-3 py-12">
                  <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center mx-auto border border-slate-100">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">Kode QRIS Belum Dibuat</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Silakan lengkapi form di samping, centang reCAPTCHA, dan tekan tombol <strong>Generate QRIS</strong> untuk menampilkan kode pembayaran.
                  </p>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </>
  );
}