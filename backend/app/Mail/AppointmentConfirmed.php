<?php

namespace App\Mail;

use App\Models\AppointmentRequest;
use App\Models\CabinetSetting;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Email envoyé au parent/patient quand le médecin accepte sa demande de rendez-vous.
 */
class AppointmentConfirmed extends Mailable
{
    use SerializesModels;

    public function __construct(
        public AppointmentRequest $appointmentRequest,
        public ?CabinetSetting $cabinet = null,
    ) {
    }

    public function envelope(): Envelope
    {
        $cabinetName = $this->cabinet?->name ?? config('app.name');

        return new Envelope(
            subject: 'Votre rendez-vous est confirmé – '.$cabinetName,
            replyTo: $this->cabinet?->email
                ? [new Address($this->cabinet->email, $cabinetName)]
                : [],
        );
    }

    public function content(): Content
    {
        $request = $this->appointmentRequest;

        return new Content(
            view: 'emails.appointment-confirmed',
            with: [
                'cabinet' => $this->cabinet,
                'fullName' => trim($request->first_name.' '.$request->last_name),
                'date' => $request->requested_date->locale('fr')->translatedFormat('l j F Y'),
                'time' => substr((string) $request->requested_time, 0, 5),
                'reason' => $request->reason,
                'doctorNote' => $request->doctor_note,
            ],
        );
    }
}
