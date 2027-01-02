# Zinseszins-Simulation - Potenzielle Features

Diese Dokumentation listet potenzielle zukünftige Erweiterungen und explizit nicht umzusetzende Features für den deutschen Zinseszins-Rechner auf.

## 🔮 Potenzielle zukünftige Features

### Konkrete implementierbare Features (Hoch ⭐⭐⭐)

#### Steueroptimierung & Finanzplanung

(Einzel- vs. Gemeinschaftsdepot Vergleich, Kapitalertragsteuer-Vorauszahlungen, Progressionsvorbehalt, Verlusttopf-Management, Unternehmensverkauf-Simulation (§ 16 EStG-Freibetrag, Fünftelregelung und exakter § 32a-Einkommensteuertarif je Veranlagungsjahr über `src/domain/income-tax-tariff.ts`), Sozialversicherungs-Optimierung für Grenzfälle, Tax Loss Harvesting Tracker, Kirchensteuer-Optimierung (ermäßigter Abgeltungsteuersatz nach § 32d Abs. 1 EStG und Sparer-Pauschbetrag in `src/domain/kirchensteuer-optimization.ts`), Freistellungsauftrag-Management, Automatische Steueroptimierungsvorschläge, Kryptowährung-Steuerregeln als Rechenmodul `src/domain/crypto-tax.ts` (FIFO, 1-Jahres-Haltefrist mit Warnung, Freigrenze 600 € bis 2023 und 1.000 € ab 2024, Einkommensteuer) bereits implementiert; Besteuerungsanteil der gesetzlichen Rente und EM-Rente nach Rentenbeginn (§ 22 EStG inkl. Wachstumschancengesetz) mit festem Rentenfreibetrag in Euro ab dem Jahr nach Rentenbeginn und manueller Überschreibung sowie Werbungskosten-Pauschbetrag für Renten (102 € pro Person und Jahr nach § 9a Satz 1 Nr. 3 EStG für gesetzliche Rente, EM-Rente und Betriebsrente) bereits implementiert; Kranken- und Pflegeversicherungsbeiträge auf Kapitalerträge für freiwillig gesetzlich Versicherte bis zur Beitragsbemessungsgrenze in Abgrenzung zur KVdR sowie Kinderabschlag in der Pflegeversicherung (§ 55 Abs. 3 SGB XI / PUEG: −0,25 Prozentpunkte je Kind vom 2. bis 5. Kind unter 25 Jahren, max. −1,00 Prozentpunkte je Person) in `src/domain/health-care-insurance.ts` und `src/features/insurance/health-insurance/` bereits implementiert; Altersentlastungsbetrag (§ 24a EStG inkl. Wachstumschancengesetz) ab dem Jahr nach dem 64. Lebensjahr auf Nicht-Renteneinkünfte in `src/domain/altersentlastungsbetrag.ts`, `src/domain/other-income.ts` und `src/domain/withdrawal.ts` bereits implementiert; Spenden-Optimierung (§ 10b EStG mit 20%-Höchstbetrag des Gesamtbetrags der Einkünfte, Spendenvortrag in Folgejahre sowie Vergleich Einmalspende vs. mehrjährige Verteilung in `src/domain/donation-optimization.ts` und `src/domain/tax-constants.ts`) bereits implementiert; Arbeitnehmersparzulage für vermögenswirksame Leistungen (VL) im Aktienfonds-Sparplan (§ 13 5. VermBG inkl. Zukunftsfinanzierungsgesetz 2024: 20 % auf max. 400 €/Jahr = max. 80 €/Jahr, Einkommensgrenze 40.000 € Einzelveranlagung / 80.000 € Zusammenveranlagung) in `src/domain/arbeitnehmersparzulage.ts` und `src/features/savings-plan/sparplan-forms/` bereits implementiert)

##### Neue implementierbare Features

(Einmalanlage vs. Sparplan-Staffelung in `src/domain/lump-sum-vs-dca.ts`, Depot- & Ordergebühren-Vergleich in `src/domain/fee-comparison.ts`, Gold- & ETC-Haltefrist-Steuerrechner in `src/domain/gold-etc-tax.ts`, Sabbatical- & Auszeit-Planer in `src/domain/sabbatical-planner.ts`, Sondertilgung vs. ETF in `src/domain/sondertilgung-vs-etf.ts`, Kindergeld vs. Kinderfreibetrag in `src/domain/kinderfreibetrag.ts`, Bausparvertrag vs. ETF in `src/domain/bauspar.ts`, Kaufkraft-Zeitverlauf in `src/domain/purchasing-power.ts`, Vorabpauschale Januar-Liquiditätsplaner in `src/domain/vorabpauschale-liquidity.ts`, Teilbare URL-Konfiguration in `src/infrastructure/storage/url-config.ts`, Szenario-Diff-Vergleich in `src/domain/scenario-diff.ts`, Cashflow-Rebalancing in `src/domain/cashflow-rebalancing.ts`, SolZ-/Kirchensteuer-Aufschlüsselung in `src/domain/tax-rate-breakdown.ts`, Vorruhestand-Überbrückungsrechner in `src/domain/bridge-phase.ts`, Riester/Rürup/bAV/ETF-Vergleich in `src/domain/pension-three-way-comparison.ts`, Druck-Stylesheet & Tastatur-/ARIA-Unterstützung, Batch-Szenario-Export in `src/infrastructure/export/batch-export.ts`, Steuer-Jahrestabellen 2024–2027 in `src/domain/tax-year-presets.ts`, GKV-Familienversicherung-Prüfer in `src/domain/health-care-insurance/family-coinsurance.ts`, Wohnungsbauprämie (§ 2 WoPG) in `src/domain/wohnungsbaupraemie.ts` und `src/features/savings-plan/WohnungsbaupraemieCard.tsx`, PKV-Altersrückstellungen & Beitragsentlastungstarif-Vergleich in `src/domain/health-care-insurance/pkv-entlastung.ts` und `src/features/insurance/PkvEntlastungCard.tsx`, ETF-Replikation & Tracking-Difference-Nettorechner in `src/domain/etf-tracking-difference.ts` und `src/features/return-config/EtfTrackingDifferenceCard.tsx`, Flexirente & Rentenaufschub (§ 77 SGB VI) in `src/domain/statutory-pension-flexirente.ts` und `src/features/pension/FlexirenteCard.tsx`, Riester-Kündigung & Rückforderung (§ 93 EStG) in `src/domain/riester-clawback.ts` und `src/features/pension/RiesterClawbackCard.tsx`, 10-Jahres-Spekulationsfrist (§ 23 EStG) in `src/domain/immobilien-speculation.ts` und `src/features/real-estate/ImmobilienSpeculationCard.tsx`, bAV-Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG) in `src/domain/bav-breakeven.ts` und `src/features/comparison/BavBreakevenCard.tsx`, Ehegattensplitting vs. Einzelveranlagung (§ 32a Abs. 5 EStG) in `src/domain/splitting-comparison.ts` und `src/features/tax/SplittingComparisonCard.tsx`, Rentenabschlags-Ausgleich (§ 187a SGB VI) in `src/domain/pension-deduction-offset.ts` und `src/features/pension/PensionDeductionOffsetCard.tsx`, Kinderbetreuungskosten & Spar-Boost (§ 10 EStG) in `src/domain/childcare-tax-relief.ts` und `src/features/tax/ChildcareTaxReliefCard.tsx`, Familienheim-Steuerbefreiung (§ 13 ErbStG) in `src/domain/familienheim-exemption.ts` und `src/features/real-estate/FamilienheimExemptionCard.tsx`, Jahresend-Sparer-Pauschbetrag-Optimierer (§ 20 Abs. 9 EStG) in `src/domain/freibetrag-step-up.ts` und `src/features/tax/FreibetragStepUpCard.tsx`, Riester-Fortführung vs. Beitragsfreistellung vs. Kündigung (§ 93 EStG) in `src/domain/riester-exit-comparison.ts` und `src/features/comparison/RiesterExitComparisonCard.tsx`, Pflegegrad 1–5 Pflegelücken-Rechner (SGB XI) in `src/domain/care-grade-gap.ts` und `src/features/insurance/CareGradeGapCard.tsx`, Thesaurierender vs. ausschüttender ETF (§ 18 InvStG Vorabpauschale) in `src/domain/etf-distribution-comparison.ts` und `src/features/comparison/EtfDistributionComparisonCard.tsx`, Rollierende historische Entnahme-Startjahre in `src/domain/rolling-retirement-windows.ts` und `src/features/withdrawal/RollingRetirementWindowsCard.tsx`, NV-Bescheinigung-Prüfer (§ 44a Abs. 2 EStG) in `src/domain/nv-bescheinigung.ts` und `src/features/tax/NvBescheinigungCard.tsx`, Elternzeit-Sparpause & Aufholrechner in `src/domain/parental-leave-catchup.ts` und `src/features/savings-plan/ParentalLeaveCatchupCard.tsx`, BAföG-Vorzeitige Rückzahlung vs. ETF (§ 18 Abs. 10 BAföG) in `src/domain/bafoeg-repayment.ts` und `src/features/comparison/BafoegRepaymentCard.tsx`, Annuitätendarlehen vs. endfälliges Darlehen mit ETF-Tilgungsaussetzung in `src/domain/bullet-vs-annuity-loan.ts` und `src/features/real-estate/BulletVsAnnuityLoanCard.tsx`, Edelmetall-Kostenrechner (§ 25c UStG / § 23 EStG) in `src/domain/precious-metals-cost.ts` und `src/features/tax/PreciousMetalsCostCard.tsx`, Toleranzband- vs. Kalender-Rebalancing-Steuervergleich in `src/domain/rebalancing-band-comparison.ts` und `src/features/comparison/RebalancingBandComparisonCard.tsx`, Stiftungs-Vermögensstock-Planer (§ 10b Abs. 1a EStG) in `src/domain/stiftung-deduction.ts` und `src/features/tax/StiftungDeductionCard.tsx`, Dienstwagen 1 % vs. 0,25 % E-Auto → ETF-Sparplan (§ 6 Abs. 1 Nr. 4 EStG) in `src/domain/company-car-etf.ts` und `src/features/savings-plan/CompanyCarEtfCard.tsx`, Ausländische Quellensteuer & Anrechnungs-Drag (§ 32d Abs. 5 EStG) in `src/domain/foreign-withholding-drag.ts` und `src/features/tax/ForeignWithholdingDragCard.tsx`, Kirchensteuer-Kappung nach Bundesland in `src/domain/kirchensteuer-kappung.ts` und `src/features/tax/KirchensteuerKappungCard.tsx`, Versionierte JSON-Schema-Validierung für Parameter-Import/Export in `src/infrastructure/export/parameter-schema.ts` sowie Bundle-Chunk-Optimierung bereits implementiert)

### Erweiterte Finanzplanung

#### Asset Allocation & Portfolio-Management

(Faktor-Investing/Smart Beta Strategien bereits vollständig implementiert)

#### Entnahmestrategien & Kapitalplanung

(Riester-Rente Rechner inkl. Wohn-Riester/Eigenheimrente bereits implementiert)

(Rürup/Basisrente Integration inkl. Vergleich mit ETF-Sparplan bereits implementiert)

(Beamtenpension/Versorgungsbezug mit Versorgungsfreibetrag und Zuschlag nach § 19 Abs. 2 EStG in `src/domain/versorgungsfreibetrag.ts`, `src/domain/other-income/versorgungsbezug.ts` und `src/features/pension/VersorgungsbezugCard.tsx` bereits implementiert)

(Hinterbliebenenrente/Witwenrente mit Einkommensanrechnung nach § 97 SGB VI und Besteuerungsanteil der Folgerente nach § 22 EStG (große Witwenrente nach neuem Recht, 55 %; ohne kleine Witwenrente, 60-%-Regel und Sterbevierteljahr) in `src/domain/survivor-pension.ts`, `src/domain/other-income/survivor-pension.ts` und `src/features/pension/SurvivorPensionCard.tsx` bereits implementiert)

(Dynamische Ausgabenanpassung im Ruhestand bereits implementiert)

(Anschlussfinanzierung nach Ende der Zinsbindung mit optionaler Zinsbindungsfrist und Anschlusszinssatz in `src/domain/credit-calculation.ts` und `src/features/real-estate/FollowUpFinancingCalculator.tsx` bereits implementiert)

### Lebenssituationen & Planung

#### Selbstständigkeit & Unternehmertum

(Keine offenen High-Priority Features - Unternehmensverkauf-Simulation bereits implementiert)

#### Familie & Generationen

(Generationenübergreifende Vermögensplanung inkl. Großeltern-Enkel bereits vollständig implementiert)

### Technische Verbesserungen

#### Datenintegration

- **Makroökonomische Indikatoren** - Inflation, Zinsen, BIP-Wachstum
- **Erweiterte APIs** - ECB, Fed, andere Zentralbank-Daten
- **Steuergesetz-Updates** - Automatische Updates bei Gesetzesänderungen

#### Erweiterte Analysen

- **Machine Learning Prognosen** - KI-basierte Renditeprognosen
- **Behavioral Finance** - Berücksichtigung von Anlegerverhalten

#### Reporting & Visualisierung

(3D-Visualisierungen für Zeit-Rendite-Kapital-Zusammenhänge bereits implementiert)

- **Kapitalflussrechnung (Cash Flow Statement)** - Jährliche Tabelle und Diagramm der Geldflüsse mit Einzahlungen, Erträgen, Steuern, Entnahmen und sonstigen Einnahmen (gesetzliche Rente, andere Einkünfte). Jede Kategorie hat eine eigene Farbe. Der Saldo eines Jahres entspricht der Kapitalveränderung des Jahres. Die Ansicht zeigt den kumulierten Betrag und markiert jedes Jahr mit negativem Saldo. Sie ist in der Ansparphase (Tab „Kapitalfluss“ bei den erweiterten Visualisierungen) und in der Entnahmephase verfügbar. Berechnung in `src/utils/cash-flow.ts`, Darstellung in `src/features/visualization/chart/CashFlowStatement.tsx`.

### Beratungs- & Bildungsfeatures

#### Finanzbildung

(Interaktives Finanzbildungs-Quiz bereits implementiert - siehe README.md)

---

## ❌ Explizit NICHT zu entwickelnde Features

Die folgenden Features sollen entsprechend der Anforderung **NICHT** entwickelt werden:

### Ausländische Steuerkalkulationen

**⚠️ WICHTIG: Diese Anwendung ist ausschließlich auf deutsches Steuerrecht ausgerichtet.**

---

- **Ausländische Steuersysteme** - Keine Implementierung von Steuerberechnungen anderer Länder (z.B. Schweiz, Österreich, USA, UK)
- **Internationale Steuerkalkulationen** - Keine Berechnungen nach ausländischem Steuerrecht
- **Multi-Country Tax Planning** - Keine gleichzeitige Steuerplanung für mehrere Länder
- **Foreign Tax Credit Calculations** - Keine Anrechnung ausländischer Steuern
- **Cross-Border Tax Optimization** - Keine grenzüberschreitende Steueroptimierung
- **International Tax Treaties** - Keine Implementierung von Doppelbesteuerungsabkommen (außer als informative Hinweise)

#### Begründung

1. **Fokus auf deutsche Gesetzgebung**: Die Anwendung ist speziell für deutsche Steuerverhältnisse entwickelt
2. **Komplexität**: Internationale Steuersysteme sind sehr komplex und länderspezifisch
3. **Wartbarkeit**: Jedes zusätzliche Steuersystem erhöht den Wartungsaufwand erheblich
4. **Rechtssicherheit**: Nur deutsches Steuerrecht wird korrekt und aktuell abgebildet
5. **Zielgruppe**: Die Anwendung richtet sich an in Deutschland steuerpflichtige Personen

#### Erlaubt: Deutsche Auslandsinvestitionen

Die folgenden Aspekte im Kontext **deutscher Besteuerung** sind **erlaubt**:

- **Ausländische Kapitalerträge unter deutschem Steuerrecht** - Besteuerung von ausländischen Dividenden/Zinsen in Deutschland
- **Quellensteueranrechnung** - Anrechnung ausländischer Quellensteuer auf deutsche Kapitalertragsteuer (soweit für deutsche Steuerpflichtige relevant)
- **Ausschüttungsgleiche Erträge** - Besteuerung von Thesaurierungen ausländischer Fonds nach deutschem Recht
- **Währungsgewinne/-verluste** - Steuerliche Behandlung nach deutschem Steuerrecht

**Wichtig**: Auch bei diesen erlaubten Features gilt: Die Berechnung erfolgt immer nach **deutschem Steuerrecht** für in Deutschland steuerpflichtige Personen.

### Community & Social Features

- **Community-Forum** - Diskussionen zwischen Nutzern
- **Social Sharing** - Teilen von Portfolios oder Ergebnissen
- **User-Generated Content** - Nutzer-erstellte Inhalte oder Strategien
- **Peer Comparisons** - Vergleiche mit anderen Nutzern
- **Rating/Review System** - Bewertungen von Strategien oder Inhalten

### Authentifizierung & Cloud

- **User Accounts** - Registrierung und Login-System
- **Cloud Storage** - Synchronisation über verschiedene Geräte
- **Multi-Device Sync** - Automatische Datensynchronisation
- **Backup-Services** - Cloud-basierte Datensicherung
- **Collaboration Features** - Gemeinsame Bearbeitung von Portfolios

### Gamification

- **Achievement System** - Erfolge und Auszeichnungen
- **Points/Badges** - Belohnungssystem für Aktivitäten
- **Leaderboards** - Ranglisten oder Wettkämpfe
- **Progress Gamification** - Spielerische Fortschrittsanzeigen
- **Financial Challenges** - Gamifizierte Sparziele

### Progressive Web App (PWA)

- **Offline-Functionality** - Funktionalität ohne Internetverbindung
- **Push Notifications** - Mobile Benachrichtigungen
- **App-Store Distribution** - Installation über App Stores
- **Background Sync** - Hintergrundsynchronisation
- **Native Mobile Features** - Kamera, GPS, etc.

---

## 🤖 Entwicklungsrichtlinie: Keine KI/ML-Implementierungen

**Wichtige Klarstellung zur Feature-Entwicklung:**

Diese Anwendung ist ein **transparentes, nachvollziehbares Finanzplanungswerkzeug** für deutsche Steuerverhältnisse. Entsprechend gelten folgende Richtlinien für AI/ML-bezogene Features:

### ❌ NICHT zu entwickeln: Echte KI/ML-Funktionalität

Die folgenden Technologien und Ansätze sollen **NICHT** implementiert werden:

- **Machine Learning Modelle** - Keine neuronalen Netze, keine trainierten ML-Modelle
- **KI-basierte Prognosen** - Keine "intelligenten" Vorhersagemodelle mit ML-Training
- **AI-Algorithmen** - Keine selbstlernenden oder adaptiven Algorithmen
- **Natural Language Processing** - Keine Sprachverarbeitung oder ChatBot-Features
- **Computer Vision** - Keine Bilderkennungs- oder Analysefunktionen
- **Predictive Analytics mit ML** - Keine ML-basierten Vorhersagen
- **Reinforcement Learning** - Keine selbstoptimierenden Agenten
- **Deep Learning** - Keine tiefen neuronalen Netze jeglicher Art

### Begründung

1. **Transparenz**: Alle Berechnungen müssen für Nutzer nachvollziehbar sein
2. **Verlässlichkeit**: Deterministische Berechnungen ohne "Black Box"-Effekte
3. **Datenschutz**: Keine Datensammlung für ML-Training
4. **Komplexität**: Fokus auf bewährte, verständliche Finanzrechenmethoden
5. **Wartbarkeit**: Code bleibt wartbar ohne ML-Infrastruktur

### ✅ Erlaubt: Pseudo-KI und etablierte Algorithmen

Die folgenden Ansätze sind **ausdrücklich erlaubt** und können bei Bedarf verwendet werden:

- **Monte Carlo Simulation** - Statistische Simulation durch Zufallsziehungen (kein ML)
- **Optimierungsalgorithmen** - Mathematische Optimierung (z.B. Portfolio-Allokation)
- **Statistische Analysen** - Varianz, Standardabweichung, Perzentile, etc.
- **Deterministische Regelbasierte Systeme** - Wenn-Dann-Logik ohne maschinelles Lernen
- **Heuristische Algorithmen** - Faustregeln und bewährte Finanzplanungs-Heuristiken
- **Pseudo-KI Marketing-Begriffe** - Begriffe wie "Intelligente Planung" für regelbasierte Logik (optional, nicht erforderlich)

### Betroffene Features in dieser Liste

Die folgenden Features in diesem Dokument sind als "**NICHT zu implementieren**" zu betrachten, wenn sie echte KI/ML erfordern würden:

- **Machine Learning Prognosen** (Zeile 81) - Nur wenn echtes ML gemeint ist; statistische Prognosen erlaubt
- **Behavioral Finance mit ML** (Zeile 82) - Nur regelbasierte Verhaltensmodelle erlaubt, kein ML

**Alternative Umsetzungen** dieser Features ohne KI/ML sind ausdrücklich **möglich und erwünscht**, wenn sie auf etablierten statistischen und mathematischen Methoden basieren.

### Zusammenfassung

- **❌ Keine echten AI/ML-Implementierungen**
- **✅ Statistische und mathematische Methoden ausdrücklich erlaubt**
- **✅ Pseudo-KI Begriffe für Marketing erlaubt (optional)**
- **✅ Transparente, nachvollziehbare Berechnungen im Fokus**

---

## 📊 Priorisierung der zukünftigen Features

### Hoch (⭐⭐⭐)

Direkte Erweiterung der bestehenden Kernfunktionalität.

### Mittel (⭐⭐)

Nützliche Ergänzungen für fortgeschrittene Nutzer:

- **Machine Learning Prognosen** - Kann vorhandene Monte Carlo Analyse ergänzen
- **Versicherungsintegration** - (BU-Versicherung, Risikolebensversicherung und Pflegezusatzversicherung bereits implementiert)

### Niedrig (⭐)

Nice-to-have Features für spezielle Anwendungsfälle:

- **ESG-Integration** - Nachhaltiges Investieren
- **Behavioral Finance Komponenten** - Anlegerpsychologie
- **Erweiterte Bildungsfeatures** - Tutorials und Glossar
- **Makroökonomische Szenarien** - Sehr komplex zu implementieren

---

## 🎯 Strategische Empfehlungen

### Fokus auf Deutsche Finanzplanung

Das Projekt sollte seinen Fokus auf die präzise Abbildung der deutschen Finanzlandschaft beibehalten und entsprechend erweitern.

### Technische Exzellenz vor Feature-Breite

Anstatt viele oberflächliche Features hinzuzufügen, sollten neue Funktionalitäten die bestehende hohe technische Qualität beibehalten.

### Benutzerfreundlichkeit

Neue Features sollten die hohen UX-Standards mit shadcn/ui und responsivem Design beibehalten.
Die Anwendung unterstützt zudem **Dark Mode** mit Theme-Umschalter im Header, automatischer System-Erkennung (`prefers-color-scheme`) und lokaler Speicherung in `localStorage`.

### Offline-First Ansatz

Die bewusste Entscheidung gegen PWA und Cloud-Features zugunsten lokaler Datenhaltung respektiert die Privatsphäre der Nutzer und reduziert Komplexität.

---

## 🔧 Implementierungsaspekte

### Technische Architektur

Neue Features sollten die bestehende Architektur-Prinzipien respektieren:

- **State Management**: Lokale React Hooks für Client-Only Architektur
- **Testing**: Test-Coverage für alle neuen Funktionalitäten
- **Performance**: Client-side Berechnungen für Echtzeit-Updates
- **UI Framework**: Konsistente shadcn/ui Nutzung

### Deutsche Finanzgesetzgebung

Neue steuerliche Features müssen deutsche Gesetzgebung korrekt abbilden:

- **Präzision**: Exakte Umsetzung von Steuerregeln und -berechnungen
- **Aktualität**: Berücksichtigung aktueller und zukünftiger Gesetzesänderungen
- **Vollständigkeit**: Umfassende Abdeckung relevanter Steueraspekte

### Code-Qualitäts-Standards

- **TypeScript-First**: Typsichere Entwicklung für alle neuen Features
- **Test-Driven**: Comprehensive Test-Coverage für neue Funktionalitäten
- **German-Centric**: Deutsche Benutzeroberfläche und Steuergesetzgebung im Fokus
- **Privacy-Focused**: Lokale Datenhaltung ohne externe Services

### Entwicklungsprinzipien für neue Features

1. **Deutsche Gesetzeskonformität** - Alle steuerlichen Features müssen deutsche Gesetzgebung korrekt abbilden
2. **Echtzeit-Berechnungen** - Neue Features sollten sofortige Updates ermöglichen
3. **Test-Coverage** - Minimum 90% Test-Abdeckung für neue Funktionalitäten
4. **Mobile-First** - Responsive Design für alle neuen UI-Komponenten
5. **Accessibility** - shadcn/ui Standards für Barrierefreiheit einhalten

---

**Letzte Aktualisierung:** Dezember 2024  
**Basis:** Vollständige Analyse der copilot-instructions.md und des bestehenden Codes  
**Status:** Katalog mit 90+ potenziellen Features und expliziten Ausschlüssen
