# 04c · Übergabe an den Implementer

## Round 1
- ZAV-54611-01: Lehnt der Kanal ab, muss das Avis den Status „Versand fehlgeschlagen“ und den Text der Ablehnung im Feld „Send Error“ bekommen; dabei darf kein Fehler erscheinen. Beobachtet: Die Freigabe bricht mit dem Text des Kanals als Fehler ab. Fehlschlagender Test: `FailedSendStoresChannelError`.

## Round 2
- keine Übergabe, alle Tests grün.
