<?php

namespace App\Services\Media;

use App\Models\Media;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ImageUploadService
{
    private const MAX_DIMENSION = 600;

    private const MAX_OUTPUT_BYTES = 204800; // 200 KB

    private const MAX_UPLOAD_BYTES = 5242880; // 5 MB

    public function storeMenuImage(UploadedFile $file): string
    {
        $realPath = $file->getRealPath();
        if (! $realPath || ! is_file($realPath)) {
            throw ValidationException::withMessages([
                'image' => ['File gambar tidak ditemukan atau tidak valid.'],
            ]);
        }

        $fileSize = filesize($realPath);
        if ($fileSize === false || $fileSize <= 0 || $fileSize > self::MAX_UPLOAD_BYTES) {
            throw ValidationException::withMessages([
                'image' => ['Ukuran gambar harus antara 1 byte hingga 5MB.'],
            ]);
        }

        $imageInfo = @getimagesize($realPath);
        $mime = is_array($imageInfo) && ! empty($imageInfo['mime'])
            ? $imageInfo['mime']
            : $this->detectMime($realPath, $file);

        if (! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            throw ValidationException::withMessages([
                'image' => ['File gambar tidak valid atau format tidak didukung (hanya JPEG, PNG, WebP).'],
            ]);
        }

        if (! extension_loaded('gd')) {
            return $this->storeWithoutGd($realPath, $mime, $fileSize, $imageInfo);
        }

        $source = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($realPath),
            'image/png' => @imagecreatefrompng($realPath),
            'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($realPath) : false,
            default => false,
        };

        if (! $source instanceof GdImage) {
            throw ValidationException::withMessages([
                'image' => ['File gambar tidak valid atau rusak.'],
            ]);
        }

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);
        if ($origWidth <= 0 || $origHeight <= 0) {
            imagedestroy($source);
            throw ValidationException::withMessages([
                'image' => ['Dimensi gambar tidak valid.'],
            ]);
        }

        $resized = $this->resizeToMax($source, $origWidth, $origHeight, self::MAX_DIMENSION);
        imagedestroy($source);

        $targetWidth = imagesx($resized);
        $targetHeight = imagesy($resized);
        [$binary, $outputMime] = $this->encodeUnderLimit($resized, $targetWidth, $targetHeight);
        imagedestroy($resized);

        return $this->persistMedia($binary, $outputMime, $targetWidth, $targetHeight);
    }

    public function deleteByPath(?string $path): void
    {
        if (! $path) {
            return;
        }

        if (preg_match('#^/api/v1/media/([0-9a-fA-F-]{36})$#', $path, $matches)) {
            Media::where('id', $matches[1])->delete();
        }
    }

    private function detectMime(string $realPath, UploadedFile $file): ?string
    {
        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo) {
                $mime = finfo_file($finfo, $realPath);
                finfo_close($finfo);
                if (is_string($mime) && $mime !== '') {
                    return $mime;
                }
            }
        }

        return $file->getMimeType();
    }

    private function storeWithoutGd(string $realPath, string $mime, int $fileSize, mixed $imageInfo): string
    {
        if ($fileSize > self::MAX_OUTPUT_BYTES) {
            throw ValidationException::withMessages([
                'image' => ['Ukuran gambar maksimal 200KB.'],
            ]);
        }

        $binary = file_get_contents($realPath);
        if ($binary === false || $binary === '') {
            throw ValidationException::withMessages([
                'image' => ['Gagal membaca file gambar.'],
            ]);
        }

        $width = is_array($imageInfo) && isset($imageInfo[0]) ? (int) $imageInfo[0] : 0;
        $height = is_array($imageInfo) && isset($imageInfo[1]) ? (int) $imageInfo[1] : 0;

        return $this->persistMedia($binary, $mime, $width, $height);
    }

    private function persistMedia(string $binary, string $mime, int $width, int $height): string
    {
        $media = Media::create([
            'id' => (string) Str::uuid(),
            'mime_type' => $mime,
            'size_bytes' => strlen($binary),
            'width' => $width,
            'height' => $height,
            'data_base64' => base64_encode($binary),
        ]);

        return '/api/v1/media/'.$media->id;
    }

    private function resizeToMax(GdImage $source, int $origWidth, int $origHeight, int $maxDim): GdImage
    {
        $maxSide = max($origWidth, $origHeight);
        if ($maxSide <= $maxDim) {
            $targetWidth = $origWidth;
            $targetHeight = $origHeight;
        } else {
            $ratio = $maxDim / $maxSide;
            $targetWidth = max(1, (int) round($origWidth * $ratio));
            $targetHeight = max(1, (int) round($origHeight * $ratio));
        }

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 255, 255, 255, 127);
        imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $transparent);
        imagealphablending($canvas, true);

        imagecopyresampled(
            $canvas,
            $source,
            0,
            0,
            0,
            0,
            $targetWidth,
            $targetHeight,
            $origWidth,
            $origHeight
        );

        return $canvas;
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function encodeUnderLimit(GdImage $image, int &$width, int &$height): array
    {
        $useWebp = function_exists('imagewebp');
        $mime = $useWebp ? 'image/webp' : 'image/jpeg';

        foreach ([82, 72, 62, 50, 40] as $quality) {
            $binary = $this->encodeImage($image, $useWebp, $quality);
            if ($binary !== null && strlen($binary) <= self::MAX_OUTPUT_BYTES) {
                return [$binary, $mime];
            }
        }

        $smaller = $this->resizeToMax($image, $width, $height, 400);
        $width = imagesx($smaller);
        $height = imagesy($smaller);
        $binary = $this->encodeImage($smaller, $useWebp, 55);
        imagedestroy($smaller);

        if ($binary === null || strlen($binary) > self::MAX_OUTPUT_BYTES) {
            throw ValidationException::withMessages([
                'image' => ['Gambar terlalu kompleks untuk dikompresi di bawah 200KB.'],
            ]);
        }

        return [$binary, $mime];
    }

    private function encodeImage(GdImage $image, bool $useWebp, int $quality): ?string
    {
        ob_start();
        if ($useWebp) {
            imagewebp($image, null, $quality);
        } else {
            imagejpeg($image, null, $quality);
        }
        $binary = ob_get_clean();

        if ($binary === false || $binary === '') {
            return null;
        }

        return $binary;
    }
}
