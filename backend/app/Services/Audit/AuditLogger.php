<?php

namespace App\Services\Audit;

use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AuditLogger
{
    public static function log(
        ?int $userId,
        string $action,
        string $auditableType,
        int $auditableId,
        array $metadata = [],
        ?Request $request = null,
    ): AuditLog {
        $req = $request ?? request();

        return AuditLog::create([
            'user_id' => $userId,
            'action' => $action,
            'auditable_type' => $auditableType,
            'auditable_id' => $auditableId,
            'metadata' => $metadata,
            'ip_address' => $req?->ip(),
            'user_agent' => $req ? Str::limit((string) $req->userAgent(), 500, '') : null,
        ]);
    }

    public static function logAfterResponse(
        ?int $userId,
        string $action,
        string $auditableType,
        int $auditableId,
        array $metadata = [],
        ?Request $request = null,
    ): void {
        $req = $request ?? request();
        $ip = $req?->ip();
        $userAgent = $req ? Str::limit((string) $req->userAgent(), 500, '') : null;

        dispatch(static function () use ($userId, $action, $auditableType, $auditableId, $metadata, $ip, $userAgent): void {
            AuditLog::create([
                'user_id' => $userId,
                'action' => $action,
                'auditable_type' => $auditableType,
                'auditable_id' => $auditableId,
                'metadata' => $metadata,
                'ip_address' => $ip,
                'user_agent' => $userAgent,
            ]);
        })->afterResponse();
    }
}
