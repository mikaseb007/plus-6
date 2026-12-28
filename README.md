# Plus 6

Eine kleine Web-App für einen Zwölf-Wochen-Trainingsplan zum Zunehmen: Krafttraining mit Kurzhanteln, zwei Läufe pro Woche, täglich zehn Minuten Dehnen und ein Essensplan.

- **Heute:** was ansteht, Mahlzeiten zum Abhaken, Gewicht
- **Woche:** Überblick und Wochen-Check
- **Training:** geführte Einheiten mit Pausen-Timer, zu jeder Übung eine Anleitung mit Bildreihe
- **Essen:** Rezepte und Einkaufsliste
- **Fortschritt:** Gewichtskurve, Wochenfoto, Tests, Sicherung
- **Testwoche:** auf Wunsch vor Woche 1. Das Training läuft schon nach Plan, der Essensplan und die zwölf Wochen zählen ab dem Montag danach.

## Auf dem iPhone installieren

1. Die Adresse der Seite in Safari öffnen.
2. „Teilen“ antippen, dann „Zum Home-Bildschirm“.
3. Die App vom Home-Bildschirm starten und dort einrichten. Einträge aus dem Browser wandern nicht mit.

## Daten

Alle Einträge und Fotos bleiben auf dem Gerät, im Speicher der Web-App. Die Seite lädt nichts von fremden Servern und sendet nichts. Nur der Knopf „Videos dazu auf YouTube suchen“ öffnet YouTube.

Wer die Web-App vom Home-Bildschirm löscht, löscht auch ihre Daten. Vorher unter „Fortschritt“ eine Sicherung kopieren und Fotos einzeln sichern.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | die fertige App in einer Datei, erzeugt von `build.js` |
| `manifest.webmanifest`, `sw.js`, `icons/` | Symbol, Vollbild und Offline-Betrieb |
| `src/shell.html` | Grundgerüst und Gestaltung |
| `src/data.js` | der Plan: Übungen mit Anleitungen, Dehnungen, Mahlzeiten, Rezepte |
| `src/fig.js` | die gezeichneten Übungsfiguren |
| `src/main.js` | Ansichten, Timer, Speicher |

## Ändern

Quelltext in `src/` bearbeiten, dann:

```
node build.js
```

Das setzt `index.html`, `manifest.webmanifest` und `sw.js` neu zusammen. Es braucht nur Node, keine weiteren Pakete.

GitHub Pages liefert den Zweig `gh-pages` aus. Nach dem Commit deshalb beide Zweige pushen:

```
git push origin main main:gh-pages
```

Die neue Fassung ist nach ein paar Minuten online, die App holt sie beim nächsten Öffnen mit Netz.
