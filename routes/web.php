<?php

use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;
use App\Http\Controllers\LeadController;

Route::inertia('/', 'welcome', [
    'canRegister' => Features::enabled(Features::registration()),
])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [LeadController::class, 'index'])->name('dashboard');
    Route::post('leads', [LeadController::class, 'store'])->name('leads.store');
    Route::post('leads/import', [LeadController::class, 'import'])->name('leads.import');
    Route::patch('leads/{lead}/status', [LeadController::class, 'updateStatus'])->name('leads.status.update');
});

require __DIR__.'/settings.php';
