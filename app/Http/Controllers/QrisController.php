<?php

namespace App\Http\Controllers;

use App\Services\Qris;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;

class QrisController extends Controller
{
    public function index()
    {
        return Inertia::render('Qris/Index');
    }

    public function etax($id, Qris $qrisService)
    {
        // Decode base64 (mendukung URL-safe base64 jika diperlukan)
        $idbilling = base64_decode(strtr($id, '-_', '+/'), true);

        $validator = Validator::make(compact('idbilling'), [
            'idbilling' => 'required|numeric|digits_between:16,17',
        ]);

        if ($validator->fails()) {
            return Inertia::render('Qris/Index', [
                'initialTab' => 'lainnya',
                'initialError' => 'Kode QR / ID Billing tidak valid atau tidak ditemukan.',
            ]);
        }

        try {
            $qrisResponse = $qrisService->make()->etax($idbilling)->send();

            return Inertia::render('Qris/Index', [
                'initialTab' => 'lainnya',
                'initialIdBilling' => $idbilling,
                'initialQris' => [
                    'qr_string' => data_get($qrisResponse, 'data'),
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('QRIS Direct Etax Error: ' . $e->getMessage());

            return Inertia::render('Qris/Index', [
                'initialTab' => 'lainnya',
                'initialIdBilling' => $idbilling,
                'initialError' => 'Tagihan tidak ditemukan atau sudah lunas.',
            ]);
        }
    }

    public function pbb($id, Qris $qrisService)
    {
        $idbilling = base64_decode(strtr($id, '-_', '+/'), true);

        $validator = Validator::make(compact('idbilling'), [
            'idbilling' => 'required|numeric|min_digits:18|max_digits:20',
        ]);

        if ($validator->fails()) {
            return Inertia::render('Qris/Index', [
                'initialTab' => 'pbb',
                'initialError' => 'Kode QR / NOP PBB tidak valid (harus 20 digit).',
            ]);
        }

        try {
            // $idbilling sudah 20 digit (18 digit NOP + 2 digit tahun)
            $qrisResponse = $qrisService->make()->pbb($idbilling)->send();

            // Ambil 18 digit awal sebagai NOP
            $rawNop = substr($idbilling, 0, 18);

            // Jika 20 digit ambil 2 digit belakang, jika 18 digit gunakan tahun berjalan
            $tahun = strlen($idbilling) === 20
                ? '20' . substr($idbilling, 18, 2)
                : date('Y');
            return Inertia::render('Qris/Index', [
                'initialTab' => 'pbb',
                'initialNop' => $rawNop,
                'initialTahun' => $tahun,
                'initialQris' => [
                    'qr_string' => data_get($qrisResponse, 'data'),
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('QRIS Direct PBB Error: ' . $e->getMessage());

            return Inertia::render('Qris/Index', [
                'initialTab' => 'pbb',
                'initialError' => 'Tagihan PBB tidak ditemukan atau sudah lunas.',
            ]);
        }
    }
}
