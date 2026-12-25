# Projektdokumentation

Die [Projektregeln](../AGENTS.md) gelten für Änderungen im Repository. Lies die ersten drei Einträge für den aktuellen Stand. Die Themenpläne führen bei Bedarf tiefer in eine Welt oder Mechanik.

| Datei | Inhalt |
|---|---|
| [GAMEDESIGN.md](GAMEDESIGN.md) | Mechaniken, Steuerung, Physik, Gegner, Grafik und Musik |
| [LEVEL_PLAN.md](LEVEL_PLAN.md) | Aufbau der 90 Level, Ausbauphasen und Abnahmekriterien |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Anforderungen mit Links zu den zugehörigen Tests |
| [Verbesserungsplan für Milli](LEVEL_PLAN.md#verbesserungsplan-für-milli) | Prioritäten, Spielproben und Entscheidungskriterien für die nächste Überarbeitung |
| [Zaubergarten](MOTIVATION.md#milli-und-der-zaubergarten) | Plan und Umsetzung für 90 Spielmomente, Gartenstücke, Verwandlungen und Spielproben |
| [MOTIVATION.md](MOTIVATION.md) | Entwurf für 90 besondere Spielerlebnisse, Belohnungen, Übergänge und Wiedereinstieg |
| [SIDE_DISCOVERIES.md](SIDE_DISCOVERIES.md) | Eingebaute freiwillige Fundaktionen für alle Level |
| [LEVEL_REGIE.md](LEVEL_REGIE.md) | Designvorschlag für 90 Hauptwege, Bild, Klang, Entdeckungen und Spielproben |
| [WONDER_SPIELPLAN.md](WONDER_SPIELPLAN.md) | Umsetzungsstand und Entwürfe der reaktiven Szenen |
| [WONDER_WELTEN_01_05.md](WONDER_WELTEN_01_05.md) | Szenen der Level 1 bis 30 |
| [WONDER_WELTEN_06_10.md](WONDER_WELTEN_06_10.md) | Szenen der Level 31 bis 60 |
| [WONDER_WELTEN_11_15.md](WONDER_WELTEN_11_15.md) | Szenen der Level 61 bis 90 |
| [LEVEL_VARIETY_ANALYSIS.md](LEVEL_VARIETY_ANALYSIS.md) | Vergleich, Gestaltung der Hauptwege und Messdaten |
| [MARIO_PLAN.md](MARIO_PLAN.md) | Frühere Referenzplanung |
| [SPEC.md](release/SPEC.md) und [MECHANICS.md](release/MECHANICS.md) | Release-Übersicht und Spielregeln des aktuellen Quellstands |

## Entwicklung und Prüfung

Die [Anleitung zur Spielentwicklung](../.agents/skills/jumpnrun-gamedev/SKILL.md) und die [Spieltests](../scripts/playtest/README.md) beschreiben den Ablauf. Für ein Code-Review dienen die [Anforderungen und Testzuordnungen](REQUIREMENTS.md) als Prüfliste.

`npm test` führt auch die Dokumentationsprüfung aus. Mit `npx vitest run tests/Documentation.test.ts` lässt sie sich einzeln starten. Sie prüft lokale Dateilinks, Spieltitel, Weltaufteilung, Fundwege und die Anzahl der Landungen in der Uhrengalerie.
