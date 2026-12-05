<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;

class UploadPhotoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Auth::check();
    }

    public function rules(): array
    {
        $file = [
            'file',
            'image',
            'mimes:jpg,jpeg,png,webp',
            'max:4096',   // 4 MB
            'dimensions:min_width=200,min_height=200,max_width=8000,max_height=8000',
        ];

        // Accepts either a single `photo` (wizard / legacy) or several at once as `photos[]`.
        return [
            'photo'    => array_merge(['required_without:photos'], ['nullable'], $file),
            'photos'   => ['required_without:photo', 'nullable', 'array', 'max:6'],
            'photos.*' => array_merge(['required'], $file),
        ];
    }

    public function messages(): array
    {
        return [
            'photo.required_without'  => __('validation.photo_required'),
            'photos.required_without' => __('validation.photo_required'),
            'photos.*.image'      => __('validation.photo_image'),
            'photos.*.mimes'      => __('validation.photo_mimes'),
            'photos.*.max'        => __('validation.photo_max_size'),
            'photos.*.dimensions' => __('validation.photo_dimensions'),
            'photo.required'   => __('validation.photo_required'),
            'photo.image'      => __('validation.photo_image'),
            'photo.mimes'      => __('validation.photo_mimes'),
            'photo.max'        => __('validation.photo_max_size'),
            'photo.dimensions' => __('validation.photo_dimensions'),
        ];
    }
}
