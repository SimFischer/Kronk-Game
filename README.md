# Glasbrücke

3D-Lernspiel für den Deutschunterricht in der Unterstufe. Die Spielfigur springt über eine Brücke aus Glasplatten, und nur die richtige Antwort trägt.

**Spielen:** https://simfischer.github.io/Kronk-Game/

Alle nutzen denselben Link und wählen Fach, Klasse und Thema. Direktlinks zeigen nur ein Thema:

- https://simfischer.github.io/Kronk-Game/#praeteritum
- https://simfischer.github.io/Kronk-Game/#das-oder-dass

## Eigene Aufgaben veröffentlichen

1. Den [Editor](https://simfischer.github.io/Kronk-Game/#editor) öffnen (im Startmenü „Für Lehrkräfte“), Aufgaben eintragen und probespielen.
2. Auf „Datei speichern“ tippen. Es entsteht die Datei `aufgaben.json`.
3. Die [Upload-Seite für den Ordner `inhalte`](https://github.com/SimFischer/Kronk-Game/upload/main/inhalte) öffnen, die Datei hineinziehen und mit „Commit changes“ bestätigen. Der Dateiname muss genau `aufgaben.json` lauten.
4. Nach wenigen Minuten ist der neue Stand online.

Die Datei ist öffentlich. Sie darf keine Namen oder andere Daten von Schülerinnen und Schülern enthalten.

## Lehrkräftecode

Der Code wird im Editor unter „Lehrkräftecode“ festgelegt und gilt, sobald die gespeicherte Datei hochgeladen ist. In der Datei steht nur ein Prüfwert, nicht der Code.

Der Code hält Schülerinnen und Schüler vom Editor fern, ist aber kein echter Zugriffsschutz: Die Aufgaben und Lösungen sind in diesem Repository öffentlich lesbar. Ändern kann sie nur, wer Schreibrechte für das Repository hat.

Code vergessen? In `inhalte/aufgaben.json` den Eintrag `lehrercode` löschen und danach einen neuen festlegen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `inhalte/aufgaben.json` | alle Themen und Aufgaben |
| `spiel.js` | Spielregeln, Zeitmessung, Menü |
| `welt.js` | 3D-Welt und Spielfigur |
| `editor.js`, `editor.css` | Editor für Lehrkräfte |
| `aufgaben.js` | Einlesen und Prüfen der Aufgabendatei |
| `modelle.js`, `modelle/` | 3D-Modelle in einer kompakten Datei |
| `werkzeuge/` | Umwandlung der Modelle; Auswahl in `modelle.json` |
| `vendor/` | Three.js ([MIT-Lizenz](vendor/three-LICENSE.txt)) |

## 3D-Modelle

Alle Modelle stehen unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/):

- Nature Kit und Castle Kit von [Kenney](https://kenney.nl)
- KayKit Platformer Pack von [Kay Lousberg](https://kaylousberg.com)

## Hinweise

Das Spiel hat bewusst weder Musik noch Töne, damit es im Klassenraum mit vielen Geräten leise bleibt.

Bestzeiten und Entwürfe bleiben im Browser des jeweiligen Geräts. Das Spiel lädt keine Dateien von anderen Anbietern.

Nach Änderungen an `.js`- oder `.css`-Dateien muss die Versionsnummer `?v=…` in `index.html`, `spiel.js`, `welt.js` und `editor.js` überall gleich erhöht werden. Sonst mischen Browser bis zu 10 Minuten lang alte und neue Dateien. Für `aufgaben.json` ist das nicht nötig.
