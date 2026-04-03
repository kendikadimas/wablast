<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Lead;
use App\Models\MessageTemplate;
use App\Services\WhatsappService;

class LeadController extends Controller
{
    public function index(Request $request)
    {
        $leads = Lead::query()
            ->when($request->category, fn($q) => $q->where('category', $request->category))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->latest()
            ->get();

        $categories = Lead::distinct()->pluck('category');
        $templates = MessageTemplate::latest()->get();

        return \Inertia\Inertia::render('dashboard', [
            'leads' => $leads,
            'categories' => $categories,
            'templates' => $templates
        ]);
    }

    public function store(Request $request, WhatsappService $whatsappService)
    {
        $validated = $request->validate([
            'business_name' => 'required|string|max:255',
            'phone' => 'required|string|unique:leads,phone,',
            'category' => 'required|string|max:255',
        ]);

        $validated['phone'] = $whatsappService->sanitizePhone($validated['phone']);
        $validated['status'] = 'pending';

        Lead::create($validated);

        return redirect()->back()->with('message', 'Lead added manually successfully!');
    }

    public function import(Request $request, WhatsappService $whatsappService)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx',
            'category' => 'required|string|max:255'
        ]);

        $file = $request->file('file');
        $category = $request->input('category');
        $imported = 0;

        if (($handle = fopen($file->getRealPath(), 'r')) !== false) {
            fgetcsv($handle); // skip header
            
            while (($row = fgetcsv($handle)) !== false) {
                if (!isset($row[0], $row[1])) continue;

                $businessName = trim($row[0]);
                $phone = $whatsappService->sanitizePhone(trim($row[1]));

                if ($phone && $businessName) {
                    Lead::updateOrCreate(
                        ['phone' => $phone],
                        [
                            'business_name' => $businessName,
                            'category' => $category,
                            'status' => 'pending' // ensure status is pending on re-import
                        ]
                    );
                    $imported++;
                }
            }
            fclose($handle);
        }

        return redirect()->back()->with('message', "Successfully imported {$imported} leads");
    }

    public function updateStatus(Lead $lead, Request $request)
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,sent,replied'
        ]);
        
        $lead->update($validated);
        
        return redirect()->back();
    }
}
