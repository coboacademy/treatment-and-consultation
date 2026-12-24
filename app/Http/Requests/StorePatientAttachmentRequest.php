<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePatientAttachmentRequest extends FormRequest
{
    private const ALLOWED_EXTENSIONS = [
        'jpg', 'jpeg', 'jpe', 'png', 'gif', 'webp', 'bmp', 'svg',
        'tif', 'tiff', 'heic', 'heif', 'avif', 'ico',
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
        'odt', 'ods', 'odp', 'rtf', 'csv', 'txt', 'md', 'json', 'xml',
        'zip', 'rar', '7z', 'tar', 'gz',
    ];

    public function rules(): array
    {
        return [
            'file' => [
                'required',
                'file',
                'max:20480',
                'extensions:'.implode(',', self::ALLOWED_EXTENSIONS),
            ],
            'visit_id' => ['nullable', 'integer', Rule::exists('visits', 'id')->where('patient_id', $this->route('patient')->id)],
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'Please choose a file to upload.',
            'file.max' => 'The file is too large. Maximum allowed size is 20 MB.',
            'file.extensions' => 'This file type is not supported. Allowed types: images, PDF, Office documents, OpenDocument, CSV, TXT, JSON, XML, and archives (ZIP, RAR, 7Z, TAR, GZ).',
        ];
    }
}
