<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Rendez-vous confirmé</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
    <tr>
        <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:10px;overflow:hidden;">
                <tr>
                    <td style="background:#2563eb;padding:20px 24px;color:#ffffff;">
                        <div style="font-size:18px;font-weight:bold;">{{ $cabinet->name ?? config('app.name') }}</div>
                        @if(!empty($cabinet?->doctor_name))
                            <div style="font-size:13px;opacity:.9;">{{ $cabinet->doctor_name }}@if(!empty($cabinet?->specialty)) – {{ $cabinet->specialty }}@endif</div>
                        @endif
                    </td>
                </tr>

                <tr>
                    <td style="padding:24px;">
                        <p style="margin:0 0 14px;font-size:16px;">Bonjour {{ $fullName }},</p>

                        <p style="margin:0 0 18px;font-size:15px;line-height:1.5;">
                            Bonne nouvelle : le médecin a <strong style="color:#16a34a;">accepté votre demande</strong>.
                            Vous pouvez venir au cabinet au créneau suivant :
                        </p>

                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:18px;">
                            <tr>
                                <td style="padding:14px 16px;font-size:15px;line-height:1.7;">
                                    <strong>Date :</strong> {{ ucfirst($date) }}<br>
                                    <strong>Heure :</strong> {{ $time }}
                                    @if($reason)<br><strong>Motif :</strong> {{ $reason }}@endif
                                </td>
                            </tr>
                        </table>

                        @if($doctorNote)
                            <p style="margin:0 0 18px;font-size:14px;line-height:1.5;background:#fffbeb;border-left:4px solid #f59e0b;padding:10px 12px;">
                                <strong>Message du médecin :</strong><br>{{ $doctorNote }}
                            </p>
                        @endif

                        @if(!empty($cabinet?->address))
                            <p style="margin:0 0 6px;font-size:14px;">
                                <strong>Adresse :</strong>
                                {{ $cabinet->address }}@if(!empty($cabinet?->postal_code) || !empty($cabinet?->city)), {{ trim(($cabinet->postal_code ?? '').' '.($cabinet->city ?? '')) }}@endif
                            </p>
                        @endif
                        @if(!empty($cabinet?->phone))
                            <p style="margin:0 0 6px;font-size:14px;">
                                <strong>Téléphone :</strong> {{ $cabinet->phone }}
                            </p>
                        @endif

                        <p style="margin:18px 0 0;font-size:13px;color:#64748b;line-height:1.5;">
                            En cas d’empêchement, merci de prévenir le cabinet au plus tôt.
                            Pensez à vous présenter quelques minutes avant l’heure du rendez-vous.
                        </p>
                    </td>
                </tr>

                <tr>
                    <td style="padding:14px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;">
                        Cet email a été envoyé automatiquement suite à votre demande de rendez-vous en ligne.
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
