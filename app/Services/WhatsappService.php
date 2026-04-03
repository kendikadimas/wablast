<?php

namespace App\Services;

class WhatsappService
{
    /**
     * Sanitize phone number (08 -> 62)
     */
    public function sanitizePhone(string $phone): string
    {
        $number = preg_replace('/[^0-9]/', '', $phone);
        if (str_starts_with($number, '0')) {
            return '62' . substr($number, 1);
        }
        if (str_starts_with($number, '+62')) {
            return '62' . substr($number, 3);
        }
        return $number;
    }

    /**
     * Generate URL for WhatsApp Web
     */
    public function generateUrl(string $phone, string $businessName, string $templateBody): string
    {
        $formattedPhone = $this->sanitizePhone($phone);
        $message = str_replace('{{name}}', $businessName, $templateBody);
        return "https://web.whatsapp.com/send?phone={$formattedPhone}&text=" . urlencode($message);
    }
}
