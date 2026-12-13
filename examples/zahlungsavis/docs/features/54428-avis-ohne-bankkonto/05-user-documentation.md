# 05 · Anwenderdokumentation

## Was ist neu?
- **Kein Avis ohne Bankkonto.** "Avis erstellen" bricht mit der Meldung "Für Kreditor … ist kein Bankkonto hinterlegt." ab, wenn beim Kreditor kein Bankkonto erfasst ist. Es wird dann für diese Zahlung kein Avis angelegt.
- **Buchungsdatum im Avis.** Jedes neue Avis zeigt das Buchungsdatum der Zahlung.
- **Druck erforderlich.** Hat ein Kreditor keine Avis-Adresse, bekommt das Avis beim Freigeben den Status "Druck erforderlich", statt unbemerkt liegen zu bleiben.

## So gehen Sie vor
1. Fehlt das Bankkonto: Kreditorenkarte öffnen → Bankkonten → Konto erfassen → "Avis erstellen" erneut ausführen.
2. Avise mit Status "Druck erforderlich" in der Liste "Zahlungsavise" filtern und ausdrucken oder dem Kreditor eine Avis-Adresse hinterlegen.

## Häufige Fragen
- **Warum haben alte Avise kein Buchungsdatum?** Das Datum wird nur für neu erstellte Avise gespeichert.
- **Wird die IBAN geprüft?** Nein, nur ob ein Bankkonto existiert.
