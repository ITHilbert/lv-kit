{{-- Kit-Component kit::mail-schutz: E-Mail-Link ohne Adresse im HTML; js/mail-schutz.js setzt sie im Browser (Spec mail-schutz). Nie ein Script. --}}
@props(['adresse' => '', 'text' => null, 'betreff' => null, 'fallbackUrl' => null, 'modus' => 'link'])
{{-- AK18: PHP-Block statt Echo-Tag, weil PHP den Umbruch nach dem Block schluckt; sonst stünde im Fließtext ein Leerzeichen vor dem Satzzeichen. --}}
@php
    echo \ITHilbert\LaravelKit\Kit\MailSchutz::element((string) $adresse, $text, $betreff, $fallbackUrl, $attributes, (string) $modus);
@endphp
