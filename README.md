# Kronk Game

3D-Lernspiel für den Unterricht. Vierzehn Minispiele laufen als Show hintereinander, am Ende zählt die Gesamtzeit. In jedem Spiel treten Computerfiguren mit an, und jede Runde endet mit einem Platz:

- **Glasbrücke:** Nur die richtige Platte trägt.
- **Türenlauf:** Alle rennen gleichzeitig auf die Türen zu. Nur die richtige geht auf.
- **Dünnes Eis:** Frei über das Eis laufen. Nur Schollen mit richtigen Antworten halten.
- **Sprungturm:** Das richtige Trampolin katapultiert ein Stockwerk höher.
- **Rotes Licht:** Unten steht ein Satz, darüber die Frage dazu. Je nach Frage auf „Richtig“ oder „Falsch“ oder auf „Ja“ oder „Nein“ tippen. Jede richtige Antwort bringt ein Feld, nach einem Fehler wird man nass.
- **Rollende Kugeln:** Bergauf laufen, richtige Wörter einsammeln und falschen Kugeln ausweichen.
- **Irrgarten:** Wettlauf durch Hecken und Sackgassen, während das Wasser steigt. Der richtige Weg ist der schnellste. Aufgaben können hier aufeinander aufbauen.
- **Brückenbauer:** Teile in die richtige Reihenfolge bringen, dann über die Brücke rennen.
- **Kommasprung:** Wort für Wort über einen Satz laufen und genau dort springen, wo ein Komma steht. Bei Wörtern wie „das“ und „dass“ auch die Schreibung wählen.
- **Eierjagd:** Frei durch eine Arena laufen, beschriftete Eier aufheben und ins passende Nest bringen. Drei Computerfiguren spielen mit.
- **Zeitsprung:** Ein neues Ereignis in die richtige Lücke der Zeitleiste tragen. Mit jeder Lösung wird sie länger.
- **Kippinsel:** Auf das Feld laufen, zu dem eine Aussage gehört. Dann kippt die Insel, und wer falsch steht, rutscht ins Wasser.
- **Nebelinsel:** Eine Person, einen Ort oder einen Begriff aus Hinweisen erraten und durch das richtige Tor laufen.
- **Schleusenspiel:** Zu einer Aussage alle passenden Becken füllen, zum Beispiel eines, zwei oder alle drei.
- **Paarsprung:** Erst auf einen Begriff springen, dann auf das, was dazugehört. Jedes Paar wird ein Stück Brücke.
- **Fehlersucher:** In einem kurzen Text auf die falschen Wörter springen und sie verbessern.
- **Kronenturm:** Finale mit Aufgaben aus allen Runden der Show. Laufen, springen, Hindernissen ausweichen, Tore durch Lösen öffnen und oben die schwingende Krone greifen.

Jedes Thema lässt sich auch einzeln üben. Der Brückenbauer braucht dafür Aufgaben mit Reihenfolgen, der Kommasprung Sätze, Eierjagd und Kippinsel Nester, der Zeitsprung Ereignisse mit Jahreszahl und die Nebelinsel Rätsel mit Hinweisen, das Schleusenspiel Aussagen mit ihren Becken, der Paarsprung Paare und der Fehlersucher kurze Texte mit Fehlern. Ohne eigene Texte nimmt der Fehlersucher Sätze mit Lücke. Fehlen die Nester, entstehen sie aus den Aufgaben, wenn sich Antworten wiederholen.

**Spielen:** https://simfischer.github.io/Kronk-Game/

Alle nutzen denselben Link und wählen Fach und Klasse. Direktlinks zeigen nur eine Show oder ein Thema:

- https://simfischer.github.io/Kronk-Game/#grammatik-show
- https://simfischer.github.io/Kronk-Game/#grosse-grammatik-show (Oberstufe, elf Spiele)
- https://simfischer.github.io/Kronk-Game/#urgemeinde-konstantin-show (Religion, Klasse 7)
- https://simfischer.github.io/Kronk-Game/#praeteritum
- https://simfischer.github.io/Kronk-Game/#das-oder-dass

## Eigene Aufgaben veröffentlichen

1. Den [Editor](https://simfischer.github.io/Kronk-Game/#editor) öffnen (im Startmenü „Für Lehrkräfte“), Klasse und Fach wählen, ein Thema anlegen, Aufgaben eintragen und ausprobieren. Neue Themen sind zuerst versteckt. Der Schalter „Sichtbar“ gibt sie für die Klasse frei.
2. Im Schritt „Freigeben“ auf „Datei speichern“ tippen. Es entsteht die Datei `aufgaben.json`.
3. Die [Upload-Seite für den Ordner `inhalte`](https://github.com/SimFischer/Kronk-Game/upload/main/inhalte) öffnen, die Datei hineinziehen und mit „Commit changes“ bestätigen. Der Dateiname muss genau `aufgaben.json` lauten.
4. Nach wenigen Minuten ist der neue Stand online.

Die Datei ist öffentlich. Sie darf keine Namen oder andere Daten von Schülerinnen und Schülern enthalten.

## Aufgaben mit KI erstellen

Im Editor auf „Neues Thema“ und dann auf „Mit KI erstellen“ tippen, das Thema eintragen und den Auftrag in eine KI kopieren. Die Antwort wird im selben Fenster eingefügt. Daraus entstehen vier Themen und eine fertige Show. Die Aufgaben vor der Freigabe prüfen, denn eine KI macht Fehler.

## Eigene Figur und Klassenraum

Für richtige Antworten, fehlerfreie Runden und neue Bestzeiten gibt es Sterne. Sie schalten Farben, Muster, Hüte, Brillen, Umhänge, Flügel, Rucksäcke und Jubelposen frei. Alles ist reine Optik, niemand wird dadurch schneller.

Im Klassenraum spielt eine Klasse dieselbe Show mit gemeinsamer Bestenliste: Die Lehrkraft tippt auf „Klassenraum“, dann auf „Raum öffnen“ und zeigt den Raumcode am Beamer. Die Klasse gibt ihn ein und wartet auf den Start.

- **Live-Show:** Nach einem gemeinsamen Countdown zeigt die Ansicht der Lehrkraft eine Rennstrecke mit allen Figuren, gedacht für Beamer oder Smartboard. Jede gelöste Aufgabe bringt eine Figur voran. Auf Wunsch sind nur die ersten fünf zu sehen.
- **Gegner** sind im Klassenraum die Mitschüler mit ihrem Aussehen. Ihr Tempo richtet sich nach ihrem echten Stand, der alle paar Sekunden abgefragt wird. Zusammenstöße und Wege sind nachgespielt. Fehlen Mitschüler, springen Computerfiguren ein.
- **Teams:** Beim Öffnen oder im Warteraum lassen sich zwei bis vier Teams einschalten. Die Verteilung ist zufällig und gleichmäßig, wer später kommt, landet im kleinsten Team. Es zählt, wie weit ein Team im Durchschnitt ist. Sind alle im Ziel, entscheidet die Durchschnittszeit. Am Smartboard gibt es dazu die Ansicht „Nur Teams“.
- **Nicknames** bestehen aus zwei Wörtern einer festen Liste.
- **Eigene Namen** sind aus, bis die Lehrkraft sie im Raum mit „Eigene Namen erlauben“ einschaltet. Sie haben höchstens 16 Zeichen, gelten nur in diesem Raum und werden mit ihm gelöscht. Mit dem × neben einem Namen entfernt die Lehrkraft ihn. Diese Figur kann dann in diesem Raum keinen eigenen Namen mehr eingeben.
- **Gespeichert** werden Nickname, Aussehen, Sterne und die Ergebnisse im Raum, und zwar erst, wenn jemand einen Raum betritt oder einen Spielercode anfordert. Räume werden nach einem Tag gelöscht, unbenutzte Figuren nach sechs Monaten, jeweils sobald danach wieder jemand einen Raum öffnet oder eine Figur anlegt. Unter „Meine Figur“ und „Spielercode“ lässt sich alles sofort löschen.
- **Der Spielercode** holt Figur und Sterne auf ein anderes Gerät.
- **Zeiten und Sterne** misst das Gerät. Sie sind für den Spaß gedacht, nicht für Noten.

**Einrichtung:** In einem Supabase-Projekt den Inhalt von `server/einrichten.sql` im SQL Editor ausführen und vorher den Lehrkräftecode eintragen. Danach Adresse und öffentlichen Schlüssel oben in `raum.js` eintragen. Der geheime Schlüssel und das Datenbank-Passwort gehören nicht ins Repository. Der Code zum Öffnen eines Raums ist vom Code des Editors unabhängig. Wer ihn ändern will, führt die Datei mit dem neuen Code noch einmal aus.

## Lehrkräftecode

Der Code wird im Editor unter „Einstellungen“ festgelegt und gilt, sobald die gespeicherte Datei hochgeladen ist. In der Datei steht nur ein Prüfwert, nicht der Code.

Der Code hält Schülerinnen und Schüler vom Editor fern, ist aber kein echter Zugriffsschutz: Die Aufgaben und Lösungen sind in diesem Repository öffentlich lesbar. Ändern kann sie nur, wer Schreibrechte für das Repository hat.

Code vergessen? In `inhalte/aufgaben.json` den Eintrag `lehrercode` löschen und danach einen neuen festlegen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `inhalte/aufgaben.json` | alle Shows, Themen und Aufgaben |
| `spiel.js` | Spielregeln, Zeitmessung, Menü |
| `spiele.js` | Glasbrücke, Dünnes Eis, Sprungturm, Startbild |
| `spiele-mehr.js` | Brückenbauer, Rotes Licht |
| `rennen.js` | Türenlauf, Rollende Kugeln, Irrgarten |
| `wissen.js` | Zeitsprung, Kippinsel, Nebelinsel |
| `wissen-mehr.js` | Schleusenspiel, Paarsprung, Fehlersucher |
| `kommasprung.js` | Kommasprung |
| `eierjagd.js` | Eierjagd |
| `kronenturm.js` | Kronenturm |
| `welt.js` | 3D-Welt |
| `strecke.js` | Rennstrecke der Live-Show |
| `gefuehl.js` | Gefühle der Figuren: Angst, Schreck, Abschütteln, Freude |
| `raum.js`, `raum.css` | eigene Figur, Sterne, Klassenraum und Bestenliste |
| `oberflaechen.js` | Besondere Farben wie Lava, Eiskristall, Galaxie und Neon |
| `paket.js`, `drei.js` | Gebündelte Fassung, die die Seite lädt. Erzeugt mit `werkzeuge/paket.mjs`, nicht von Hand ändern |
| `sw.js` | Zwischenspeicher auf dem Gerät |
| `zubehoer.js` | Weitere Hüte, Brillen und Rückenteile |
| `figur.js` | Gelenke, Farben, Kleidung und Jubelposen der Figuren |
| `kronk.js` | Kronks Körperform in drei Feinheiten: eigene Figur, Gegner, Publikum. Nachgebaut nach den Zeichnungen eines Kollegen, Verwendung mit seiner Erlaubnis |
| `stil.js` | Namen und Preise der Accessoires, Nicknames |
| `server/einrichten.sql` | Datenbank für den Klassenraum |
| `editor.js`, `editor.css` | Editor für Lehrkräfte |
| `aufgaben.js` | Einlesen und Prüfen der Aufgabendatei |
| `modelle.js`, `modelle/` | 3D-Modelle in einer kompakten Datei |
| `werkzeuge/` | Umwandlung der Modelle; Auswahl in `modelle.json` |
| `vendor/` | Three.js ([MIT-Lizenz](vendor/three-LICENSE.txt)) |

**Nach jeder Änderung an einer `.js`-Datei:** Nummer hinter `?v=` überall um eins erhöhen und `node --expose-internals werkzeuge/paket.mjs` ausführen. Sonst läuft weiter das alte Paket. Für neue Aufgaben (`inhalte/aufgaben.json`) ist das nicht nötig. Mit `?quelle` in der Adresse lädt die Seite die einzelnen Dateien.

## 3D-Modelle

Alle Modelle stehen unter [CC0](https://creativecommons.org/publicdomain/zero/1.0/):

- Nature Kit und Castle Kit von [Kenney](https://kenney.nl)
- KayKit Platformer Pack von [Kay Lousberg](https://kaylousberg.com)

## Hinweise

Das Spiel hat bewusst weder Musik noch Töne, damit es im Klassenraum mit vielen Geräten leise bleibt.

Bestzeiten und Entwürfe bleiben im Browser des jeweiligen Geräts. Das Spiel lädt keine Dateien von anderen Anbietern.

Nach Änderungen an `.js`- oder `.css`-Dateien muss die Versionsnummer `?v=…` in `index.html` und allen `.js`-Dateien im Hauptordner überall gleich erhöht werden. Sonst mischen Browser bis zu 10 Minuten lang alte und neue Dateien. Für `aufgaben.json` ist das nicht nötig.
