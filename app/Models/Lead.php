<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Lead extends Model
{
    protected $fillable = ['business_name', 'phone', 'category', 'status', 'last_contacted_at', 'notes'];
    
    protected $appends = ['formatted_phone'];

    // PHP 8.4 Property Hook for computing formatted phone directly
    public string $formatted_phone {
        get {
            $number = preg_replace('/[^0-9]/', '', $this->phone ?? '');
            if (str_starts_with($number, '0')) {
                return '62' . substr($number, 1);
            } 
            if (str_starts_with($number, '+62')) {
                return '62' . substr($number, 3);
            }
            return $number ?: '';
        }
    }
}
