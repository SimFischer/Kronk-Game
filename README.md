# Glasbrücke

3D-Lernspiel für den Deutschunterricht in der Unterstufe. Die Spielfigur springt über eine Brücke aus Glasplatten, und nur die richtige Antwort trägt.

**Spielen:** https://simfischer.github.io/Kronk-Game/

Direktlinks zu einzelnen Aufgabensätzen:

- https://simfischer.github.io/Kronk-Game/#praeteritum
- https://simfischer.github.io/Kronk-Game/#das-oder-dass

## Eigene Aufgaben veröffentlichen

1. Den [Editor](https://simfischer.github.io/Kronk-Game/#editor) öffnen, Aufgaben eintragen und probespielen.
2. Auf „Datei speichern“ tippen. Es entsteht die Datei `aufgaben.json`.
3. Die [Upload-Seite für den Ordner `inhalte`](https://github.com/SimFischer/Kronk-Game/upload/main/inhalte) öffnen, die Datei hineinziehen und mit „Commit changes“ bestätigen. Der Dateiname muss genau `aufgaben.json` lauten.
4. Nach wenigen Minuten ist der neue Stand online.

Die Datei ist öffentlich. Sie darf keine Namen oder andere Daten von Schülerinnen und Schülern enthalten.

## Aufbau

| Datei | Inhalt |
|---|---|
| `inhalte/aufgaben.json` | alle Aufgabensätze |
| `spiel.js` | Spielregeln, Zeitmessung, Menü |
| `welt.js` | 3D-Welt und Spielfigur |
| `editor.js`, `editor.css` | Editor für Lehrkräfte |
| `aufgaben.js` | Einlesen und Prüfen der Aufgabendatei |
| `vendor/` | Three.js ([MIT-Lizenz](vendor/three-LICENSE.txt)) |

Bestzeiten und Entwürfe bleiben im Browser des jeweiligen Geräts. Das Spiel lädt keine Dateien von anderen Anbietern.
