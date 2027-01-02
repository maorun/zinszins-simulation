# Zinseszins-Rechner

Deutscher Zinseszins-Rechner für Sparpläne und Kapitalanlagen mit umfassender Steuerberechnung und Entnahmeplanung.

**Live-Version:** https://zinszins-simulation.vercel.app/

---

## Inhaltsverzeichnis

- [Feature-Übersicht](#feature-übersicht)
- [Detaillierte Feature-Beschreibungen](#detaillierte-feature-beschreibungen)
- [Entwicklung](#entwicklung)

---

## Feature-Übersicht

Der Zinseszins-Rechner bietet umfassende Funktionen für die langfristige Finanzplanung mit Fokus auf deutsches Steuerrecht:

### 🧭 Schritt-für-Schritt-Navigation (Wizard)

Neue Nutzer starten mit einer geführten Schritt-für-Schritt-Navigation, die die wichtigsten Einstellungen übersichtlich abfragt:

1. **Zeitspanne** – Sparphase und Entnahmephase festlegen
2. **Sparplan** – Monatliche Sparrate und Renditeerwartung eingeben
3. **Entnahme-Strategie** – Entnahmestrategie für die Rentenphase wählen
4. **Ergebnis** – Wichtigste Kennzahlen auf einen Blick

Über den Button **„Erweiterte Ansicht"** lassen sich alle Detaileinstellungen (Steuern, Monte-Carlo, Szenarien, Export u.v.m.) aufrufen. Mit **„Zur einfachen Ansicht"** kehrt man jederzeit zum Wizard zurück.

### 🎯 Kern-Features

#### Zeitspanne und Berechnungsmodus

- Flexibler Zeitraum-Selektor für individuelle Planungshorizonte
- Monatliche und jährliche Berechnungsmodi

#### Rendite-Konfigurationen

- **Feste Rendite** - Konstante jährliche Rendite
- **Zufällige Rendite** - Monte Carlo Simulation mit konfigurierbarer Volatilität
- **Variable Rendite** - Jahr-für-Jahr individuell konfigurierbare Renditen
- **Historische Daten** - Backtesting mit realen Marktdaten (DAX, S&P 500, MSCI World)
- **Multi-Asset Portfolio** - Diversifiziertes Portfolio mit 7 Anlageklassen und automatischem Rebalancing
- **Währungsrisiko-Management** - Absicherungsstrategien für internationale Investments
- **Geografische Diversifikation** - Regionale Aufteilung mit automatischer Quellensteuerberechnung
- **ESG-Integration** - Nachhaltigkeitsfilter für ethisch ausgerichtete Portfolios
- **Benchmark-Integration** - Vergleich gegen bekannte Marktindizes
- **Portfolio-Performance Dashboard** - Umfassende KPI-Analyse (Sharpe Ratio, Sortino Ratio, Maximum Drawdown, etc.)

#### Sparplan und Einmalzahlungen

- **Dynamische Sparraten** - Automatische Anpassung an Lebensabschnitte
- **Mehrere Sparpläne** - Unbegrenzte Anzahl paralleler Sparpläne
- **Einmalzahlungen** - Flexible Zusatzeinzahlungen zu beliebigen Zeitpunkten
- **Sonderereignisse** - Erbschaften, Bonuszahlungen, Schenkungen, Steuerrückzahlungen
- **Vermögenswirksame Leistungen (VL) & Arbeitnehmersparzulage** - Optionaler VL-Betrag je Sparplan mit Berechnung der staatlichen Arbeitnehmersparzulage nach § 13 5. VermBG (20 % auf bis zu 400 € jährlich = max. 80 €/Jahr) unter Berücksichtigung der Einkommensgrenzen (40.000 € Einzelveranlagung / 80.000 € Zusammenveranlagung seit 2024)
- **Wohnungsbauprämie (§ 2 WoPG)** - Ausblendbarer Rechner für die staatliche Wohnungsbauprämie (10 % auf 50 € bis 700 € / 1.400 € Sparleistung pro Jahr, Einkommensgrenze 35.000 € / 70.000 € zvE) inklusive Laufzeit-Projektion in `src/domain/wohnungsbaupraemie.ts` und `src/features/savings-plan/WohnungsbaupraemieCard.tsx`

#### Finanzielle Meilensteine

Planbare Lebensereignisse mit automatischer Kapitalberechnung:

- Immobilienkauf, Renovierungen, Fahrzeugkauf
- Ausbildungskosten (Studium, Auslandssemester, Weiterbildung)
- Familienereignisse (Hochzeit, Kinder, Elternzeit)
- Geschäftsgründungen und Sabbaticals

#### Kostenfaktoren

- **Depotgebühren** - Prozentuale und feste jährliche Kosten
- **Verwaltungskosten** - ETF/Fonds-TER (Total Expense Ratio)
- **Ausgabeaufschläge** - Einmalige Kosten beim Kauf

#### Steuerberechnung (Deutsches Steuerrecht)

Vollständige Integration deutscher Steuervorschriften:

- **Vorabpauschale** - Automatische Berechnung nach aktueller Gesetzgebung
- **Freibetrag** - Konfigurierbarer Sparerpauschbetrag (Standard: 2.000 €)
- **Kapitalertragsteuer** - Inklusive Solidaritätszuschlag (Standard: 26,375%)
- **Solidaritätszuschlag** - Berechnung nach § 3 Abs. 3 / § 4 SolzG 1995 mit jährlicher Freigrenze und Gleitzone (2021: 16.956 €, 2023: 17.543 €, 2024: 18.130 €, 2025: 19.950 €, 2026: 20.350 € Einzelveranlagung)
- **Grundfreibetrag je Steuerjahr in der Entnahmephase** - Standardmodus „Offizieller Wert je Steuerjahr“: jedes Entnahmejahr nutzt den amtlichen Grundfreibetrag nach § 32a EStG mal Personenzahl (Einzelperson/Paar); ein manueller Wert bleibt als Option (`src/domain/engine/withdrawal-params.ts`). Gespeicherte Standardwerte 11.604 € und 23.208 € wechseln per Migration in den offiziellen Modus
- **Zentrale Steuerjahrestabelle** - Jährliche Steuerwerte (Grundfreibetrag, Basiszins, Einkommensteuertarif, Solidaritätszuschlag) zentral gebündelt in `src/domain/tax-years.ts`
- **Basiszins-Konfiguration** - Abruf über die Deutsche Bundesbank SDMX-API mit Fallback auf die lokale offizielle BMF-Tabelle (`src/domain/basiszins-table.ts`) sowie sichtbarer Quellenanzeige (`Bundesbank-API`, `Offizielle Tabelle`, `Manuell`) in der Steuerkonfiguration
- **Teilfreistellung** - Für Aktien- und Immobilienfonds
- **Verlusttopf** - Verlustverrechnung und Tax Loss Harvesting
- **Kirchensteuer** - Optional mit Bundesland-spezifischen Sätzen
- **Steueroptimierungsvorschläge** - Regelbasierte Liste mit Titel, Handlungsempfehlung und geschätzter Jahresersparnis (ungenutzter Sparerpauschbetrag, Umverteilung der Freistellungsaufträge), ohne Machine Learning
- **Progressionsvorbehalt** - Für Rentner mit ausländischen Einkünften
- **Grenzfälle** - Sozialversicherungsoptimierung
- **Einzel- vs. Gemeinschaftsdepot** - Steuervergleich für Ehepaare zwischen getrennten Depots (2 × 2.000€) und Gemeinschaftsdepot (1 × 4.000€)
- **Steuerbescheinigung-Simulator** - Vorschau der jährlichen Steuerbescheinigung für Kapitalerträge mit detaillierter Aufschlüsselung von Erträgen, Freibeträgen, Vorabpauschale und gezahlten Steuern. Export-Funktion für Steuererklärung (Anlage KAP)
- **Spenden-Optimierung (§ 10b EStG)** - Berechnung des maximalen Spendenabzugs (20 % des Gesamtbetrags der Einkünfte), zeitlich unbegrenzter Spendenvortrag in Folgejahre sowie Steuerersparnis-Vergleich zwischen Einmalspende und mehrjähriger Verteilung (`src/domain/donation-optimization.ts`, `src/domain/tax-constants.ts`)

### 📊 Planung & Analyse

#### Szenario-Verwaltung

- **Szenario-Bibliothek** - Vordefinierte und eigene Szenarien
- **Was-wäre-wenn Analysen** - Vergleich verschiedener Szenarien
- **Export/Import** - Speicherung und Austausch von Szenarien
- **Parameter-Import und -Export** - Vollständige Konfiguration als JSON-Datei herunterladen und später wieder importieren

#### Interaktive Tutorials

- Schritt-für-Schritt Anleitungen
- Tooltips und Hilfe-Texte
- Glossar mit Fachbegriffen

#### Finanzbildung

- **Finanzbildungs-Quiz** - Interaktives Lernen
- **Behavioral Finance Insights** - Verhaltensökonomische Hinweise
- **Marktpsychologie-Indikatoren** - Fear & Greed Index, VIX, etc.

#### Ziele & Fortschrittsverfolgung

- Definierbare finanzielle Ziele
- Automatische Fortschrittsberechnung
- Visuelle Darstellung des Zielerreichungsgrades

### 💰 Spezielle Planungsszenarien

#### Kryptowährungen: private Veräußerungsgeschäfte (§ 23 EStG)

- Rechenmodul `src/domain/crypto-tax.ts` (`calculateCryptoSaleTax`), deterministisch und nur nach deutschem Steuerrecht
- FIFO-Verrechnung: Die ältesten Käufe werden zuerst verkauft
- Haltefrist von einem Jahr: Verkäufe nach mehr als einem Jahr sind steuerfrei, Verkäufe bis zum Jahrestag sind steuerpflichtig
- Warnung bei Verkauf innerhalb der Haltefrist
- Freigrenze nach Steuerjahr (§ 23 Abs. 3 Satz 5 EStG): 600 € bis einschließlich 2023, 1.000 € ab 2024; ohne Jahresangabe gilt 1.000 €. Ab der Grenze ist der gesamte Gewinn steuerpflichtig
- Berechnung der anfallenden Einkommensteuer mit dem persönlichen Steuersatz. Das Ergebnis `yearIncomeTax` gilt für das ganze Kalenderjahr; frühere Gewinne und Verluste des Jahres gehen über `priorTaxableGainsInYear` ein

#### Liquiditätsreserve / Notfallfonds

- Bedarfsermittlung basierend auf monatlichen Ausgaben
- Aufbaustrategien
- Integration in Gesamtplanung

#### Unterhaltszahlungen

- Kindesunterhalt nach Düsseldorfer Tabelle
- Trennungsunterhalt und nachehelicher Unterhalt
- Automatische Anpassungen

#### Eigenheim vs. Miete

- Vollständiger Kostenvergleich
- Opportunitätskosten-Analyse
- Langfristige Vermögensentwicklung

#### Immobilien-Leverage

- Eigenkapital vs. Fremdkapital-Analyse
- Zinseffekte und Steuervorteile
- Risikobetrachtung

#### Anschlussfinanzierung nach Zinsbindung

- Optionale Zinsbindungsfrist (`zinsbindungYears`) und Anschlusszinssatz (`followUpInterestRate`) in `src/domain/credit-calculation.ts` (`calculateFollowUpFinancing`, `calculateTotalInterest`, `generateAmortizationSchedule`)
- Berechnung der Restschuld am Ende der Zinsbindung über `calculateRemainingBalance` und der neuen monatlichen Rate für die Restlaufzeit
- Interaktiver Rechner in `src/features/real-estate/FollowUpFinancingCalculator.tsx` unter Immobilien-Analysen

#### Globale Planung

- Einzelperson vs. Ehepaar
- Gemeinsame und getrennte Depots
- Steueroptimierung für Paare

### 🎨 Visualisierung & Bedienung

#### Interaktive Visualisierung

- **Charts** - Kapitalentwicklung, Renditeverteilungen, Monte Carlo Simulationen
- **Heatmaps** - Korrelationsmatrizen, Sensitivitätsanalysen
- **3D-Visualisierung** - Dreidimensionale Darstellung von Zeit-Rendite-Kapital-Zusammenhängen mit interaktiven Steuerelementen
- **Datentabellen** - Detaillierte Jahr-für-Jahr Aufschlüsselungen
- **Kapitalflussrechnung** - Jährliche Tabelle und farbcodiertes Diagramm der Geldflüsse (Einzahlungen, Erträge, Steuern, Entnahmen, sonstige Einnahmen) mit kumuliertem Betrag. Jahre mit negativem Saldo sind markiert. Verfügbar in der Ansparphase und in der Entnahmephase

#### Tastaturkürzel

- Schnellzugriff auf häufig genutzte Funktionen
- Effiziente Navigation

#### Dashboard-Anpassung

- Personalisierbare Layouts
- Auswahl relevanter Widgets
- Anpassbare Ansichten
- **Dark Mode** - Umschaltbares helles und dunkles Farbschema im Header mit automatischer System-Erkennung (`prefers-color-scheme`) und `localStorage`-Speicherung

#### Finanz-KPIs & Widgets

- Key Performance Indicators
- Echtzeit-Berechnungen
- Übersichtliche Darstellung
- **Einmalanlage vs. Sparplan-Staffelung** - Vergleich von Sofortinvestment und monatlicher Staffelung inkl. Vorabpauschale (`src/domain/lump-sum-vs-dca.ts`)
- **Depot- & Ordergebühren-Vergleich** - Vergleich von TER, Depot- und Ordergebühren über den Anlagehorizont (`src/domain/fee-comparison.ts`)
- **Gold- & ETC-Haltefrist-Rechner** - Steuervergleich physisch besicherter Gold-ETCs (§ 23 EStG) vs. Swap-ETCs (`src/domain/gold-etc-tax.ts`)
- **Sabbatical- & Auszeit-Planer** - Modellierung von Sparpausen, Entnahmen und freiwilligen GKV-Mindestbeiträgen (`src/domain/sabbatical-planner.ts`)
- **Sondertilgung vs. ETF** - Vergleich von Immobilien-Sondertilgung gegen ETF-Rendite nach Steuern (`src/domain/sondertilgung-vs-etf.ts`)
- **Kindergeld vs. Kinderfreibetrag** - Günstigerprüfung nach § 32 Abs. 6 EStG inkl. Kindergeld-Sparplan (`src/domain/kinderfreibetrag.ts`)
- **Bausparvertrag vs. ETF** - Simulation von Ansparphase (inkl. Wohnungsbauprämie), Zuteilung und Darlehensphase (`src/domain/bauspar.ts`)
- **Kaufkraft-Zeitverlauf** - Übersicht von Nominalkapital, realer Kaufkraft und Kaufkraftverlust je Jahrzehnt (`src/domain/purchasing-power.ts`)
- **Vorabpauschale Januar-Liquidität** - Monatsreserve-Planer für Januar-Steuerabbuchungen (`src/domain/vorabpauschale-liquidity.ts`)
- **Teilbare URL-Konfiguration** - Client-seitige Kodierung der Simulationsparameter in einem URL-Link (`src/infrastructure/storage/url-config.ts`)
- **Szenario-Diff-Vergleich** - Nebeneinander-Vergleich zweier Szenarien inkl. Parameter- und Ergebnis-Deltas (`src/domain/scenario-diff.ts`)
- **Cashflow-Rebalancing** - Rebalancing über monatliche Sparraten ohne steuerpflichtige Verkäufe (`src/domain/cashflow-rebalancing.ts`)
- **Abgeltungsteuer, SolZ & Kirchensteuer** - Aufschlüsselung der effektiven Steuersätze für 0 %, 8 % und 9 % Kirchensteuer (`src/domain/tax-rate-breakdown.ts`)
- **Vorruhestand-Überbrückungsphase** - Zwei-Phasen-Entnahmerechner bis zum gesetzlichen Rentenbeginn (`src/domain/bridge-phase.ts`)
- **Riester vs. Rürup vs. bAV vs. ETF** - Einheitlicher Netto-Vergleich aller vier Vorsorgewege (`src/domain/pension-three-way-comparison.ts`)
- **Druckfreundliches Stylesheet & Barrierefreiheit** - `@media print`-Layout und Tastaturbedienung (`Enter`/`Space`) für einklappbare Bereiche
- **Batch-Szenario-Export (Excel & CSV)** - Export mehrerer Szenarien in eine Arbeitsmappe oder CSV-Übersicht (`src/infrastructure/export/batch-export.ts`)
- **Steuer-Jahrestabellen (2024–2027)** - Zentralisierte Jahres-Presets für Grundfreibetrag, Basiszins und BBG (`src/domain/tax-year-presets.ts`)
- **GKV-Familienversicherung-Prüfer** - Einkommensgrenzen-Check nach § 10 SGB V (`src/domain/health-care-insurance/family-coinsurance.ts`)
- **PKV Altersrückstellungen & Beitragsentlastung** - Vergleich von PKV-Beitragsentlastungstarif (§ 10 Abs. 1 Nr. 3 EStG & AG-Zuschuss) gegen ETF-Anlage (`src/domain/health-care-insurance/pkv-entlastung.ts`, `src/features/insurance/PkvEntlastungCard.tsx`)
- **ETF-Replikation & Tracking-Difference** - Nettorendite-Vergleich zwischen TER und tatsächlicher Tracking Difference inkl. 30 % Teilfreistellung (`src/domain/etf-tracking-difference.ts`, `src/features/return-config/EtfTrackingDifferenceCard.tsx`)
- **Flexirente & Rentenaufschub (§ 77 SGB VI)** - Berechnung des Rentenzuschlags (+0,5 %/Monat) und der Teilrente während des Aufschubs inkl. § 22 EStG Besteuerung (`src/domain/statutory-pension-flexirente.ts`, `src/features/pension/FlexirenteCard.tsx`)
- **Riester-Kündigung & Rückforderung (§ 93 EStG)** - Berechnung von Zulagen-/Steuervorteils-Rückzahlung und Ertragsbesteuerung (§ 22 Nr. 5 EStG) bei schädlicher Verwendung (`src/domain/riester-clawback.ts`, `src/features/pension/RiesterClawbackCard.tsx`)
- **10-Jahres-Spekulationsfrist (§ 23 EStG)** - Vergleich Immobilienverkauf vor vs. nach 10 Jahren Haltedauer inkl. AfA-Rückholung und § 32a EStG Tarif (`src/domain/immobilien-speculation.ts`, `src/features/real-estate/ImmobilienSpeculationCard.tsx`)
- **bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)** - Mindest-AG-Zuschuss für Entgeltumwandlung vs. privaten ETF inkl. GRV-Minderung und GKV/PV im Alter (`src/domain/bav-breakeven.ts`, `src/features/comparison/BavBreakevenCard.tsx`)
- **Ehegattensplitting vs. Einzelveranlagung (§ 32a Abs. 5 EStG)** - Steuervergleich bei gemischten Einkünften und Kapitalerträgen inkl. Günstigerprüfung (`src/domain/splitting-comparison.ts`, `src/features/tax/SplittingComparisonCard.tsx`)
- **Rentenabschlags-Ausgleich (§ 187a SGB VI)** - Freiwillige Ausgleichszahlung ab 50 Jahren inkl. Steuerabzug und Netto-IRR vs. ETF (`src/domain/pension-deduction-offset.ts`, `src/features/pension/PensionDeductionOffsetCard.tsx`)
- **Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)** - Steuerersparnis (80 % bis 4.800 €/Kind ab 2025) und ETF-Anlage der Ersparnis (`src/domain/childcare-tax-relief.ts`, `src/features/tax/ChildcareTaxReliefCard.tsx`)
- **Familienheim-Steuerbefreiung (§ 13 ErbStG)** - Erbschaftsteuer-Prüfer für Ehegatten und Kinder (200-m²-Grenze & 10-Jahres-Selbstnutzung) (`src/domain/familienheim-exemption.ts`, `src/features/real-estate/FamilienheimExemptionCard.tsx`)
- **Jahresend-Sparer-Pauschbetrag-Optimierer (§ 20 Abs. 9 EStG)** - Exakter ETF-Verkaufsbetrag vor dem 31.12. (inkl. Teilfreistellung) zur steuerfreien Nutzung des ungenutzten Freibetrags (`src/domain/freibetrag-step-up.ts`, `src/features/tax/FreibetragStepUpCard.tsx`)
- **Riester: Fortführen vs. Beitragsfrei vs. Kündigung (§ 93 EStG)** - 5–30-Jahres-Nettovergleich zwischen Vertragsfortführung, Beitragsfreistellung und förderschädlicher Kündigung mit ETF-Neuanlage (`src/domain/riester-exit-comparison.ts`, `src/features/comparison/RiesterExitComparisonCard.tsx`)
- **Pflegegrad 1–5 Pflegelücken-Rechner (SGB XI)** - Gesetzliche Pflegekassen-Leistungen (ambulant & stationär) vs. Pflegekosten und monatliche Depot-Entnahme (`src/domain/care-grade-gap.ts`, `src/features/insurance/CareGradeGapCard.tsx`)
- **Thesaurierend vs. Ausschüttend (§ 18 InvStG)** - 10–40-Jahres-Vergleich von Vorabpauschale (Basiszins) vs. Ausschüttungsbesteuerung inkl. Sparer-Pauschbetrag (`src/domain/etf-distribution-comparison.ts`, `src/features/comparison/EtfDistributionComparisonCard.tsx`)
- **Historische Entnahme-Startjahre (Rollierende Fenster)** - Deterministische 20–35-Jahres-Überlebensrate und Endvermögen über alle historischen Startjahre (`src/domain/rolling-retirement-windows.ts`, `src/features/withdrawal/RollingRetirementWindowsCard.tsx`)
- **NV-Bescheinigung & Quellensteuer-Befreiung (§ 44a Abs. 2 EStG)** - Anspruchsprüfung (Grundfreibetrag + Sparer-Pauschbetrag + Sonderausgaben-Pauschbetrag) und vermiedener Steuerabzug (`src/domain/nv-bescheinigung.ts`, `src/features/tax/NvBescheinigungCard.tsx`)
- **Elternzeit-Sparpause & Aufholraten-Rechner** - Endkapitallücke nach 6–36 Monaten Sparpause und exakte Aufhol-Sparrate (`src/domain/parental-leave-catchup.ts`, `src/features/savings-plan/ParentalLeaveCatchupCard.tsx`)
- **BAföG-Vorzeitige Rückzahlung vs. ETF (§ 18 Abs. 10 BAföG)** - Vergleich zwischen vorzeitiger Einmal-Ablöse mit Nachlass und Ratenzahlung bei ETF-Anlage (`src/domain/bafoeg-repayment.ts`, `src/features/comparison/BafoegRepaymentCard.tsx`)
- **Annuitätendarlehen vs. Endfälliges Darlehen + ETF** - Vergleich von klassischer Tilgung vs. Tilgungsaussetzung mit ETF-Anlage nach Abgeltungsteuer (`src/domain/bullet-vs-annuity-loan.ts`, `src/features/real-estate/BulletVsAnnuityLoanCard.tsx`)
- **Edelmetall-Kostenrechner (Gold & Silber)** - Nettorendite nach Spread, Lagergebühr, 19 % MwSt (Silber) vs. § 25c UStG (Gold) und § 23 EStG Haltefrist (`src/domain/precious-metals-cost.ts`, `src/features/tax/PreciousMetalsCostCard.tsx`)
- **Toleranzband- vs. Kalender-Rebalancing** - Vergleich von jährlichem vs. 5%/25%-Toleranzband-Rebalancing inkl. Abgeltungsteuer-Abfluss (`src/domain/rebalancing-band-comparison.ts`, `src/features/comparison/RebalancingBandComparisonCard.tsx`)
- **Stiftungs-Vermögensstock-Planer (§ 10b Abs. 1a EStG)** - 10-Jahres-Verteilung von Zustiftungen (1 Mio. € / 2 Mio. € Höchstbetrag) inklusive Einkommensteuerersparnis (`src/domain/stiftung-deduction.ts`, `src/features/tax/StiftungDeductionCard.tsx`)
- **Dienstwagen 1 % vs. 0,25 % E-Auto → ETF-Sparplan** - Monatliche Netto-Ersparnis beim Wechsel zum E-Dienstwagen (§ 6 Abs. 1 Nr. 4 EStG) als ETF-Sparplan (`src/domain/company-car-etf.ts`, `src/features/savings-plan/CompanyCarEtfCard.tsx`)
- **Ausländische Quellensteuer & Anrechnungs-Drag (§ 32d Abs. 5 EStG)** - Anrechnung bis 15 % auf deutsche Abgeltungsteuer und Erstattungs-Drag für Auslandsdividenden (`src/domain/foreign-withholding-drag.ts`, `src/features/tax/ForeignWithholdingDragCard.tsx`)
- **Kirchensteuer-Kappung nach Bundesland** - Berechnung des Kappungssatzes (2,75 %–4,0 % zvE nach Bundesland vs. unbegrenzt in Bayern) für einkommensstarke Jahre (`src/domain/kirchensteuer-kappung.ts`, `src/features/tax/KirchensteuerKappungCard.tsx`)
- **Versionierte JSON-Schema-Validierung** - Validierung importierter und exportierter JSON-Parameterdateien mit deutschen Feldfehlermeldungen (`src/infrastructure/export/parameter-schema.ts`)
- **Bundle-Optimierung** - Lazy-Splitting & `manualChunks` ohne Chunks über 600 kB (`vite.config.ts`)

### 🎯 Auszahlungsphase (Entnahmeplanung)

Umfassende Planung der Entnahmephase mit deutschen Steuerbesonderheiten:

#### Entnahmestrategien

- **Feste monatliche Beträge** - Mit Inflationsausgleich und Guardrails
- **Prozentuale Entnahmen** - 4%-Regel, 3%-Regel, variable Prozentsätze
- **Dynamische Strategien** - Variable Entnahmen basierend auf Lebenserwartung, Portfolio-Performance oder CAPE-Ratio
- **Guyton-Klinger-Regel** - Anpassungsregeln für nachhaltige Entnahmen
- **Segment-Strategien** - Bucket-Strategie mit zeitbasierten Segmenten
- **Inflation-Adjusted Floor-Ceiling** - Dynamische Anpassung zwischen Unter- und Obergrenze

#### Staatliche Renten

- **Gesetzliche Rente** - Integration der Deutschen Rentenversicherung mit automatischer Berechnung des Besteuerungsanteils nach Rentenbeginn (§ 22 EStG inkl. Wachstumschancengesetz: 82,5 % in 2023, +0,5 Prozentpunkte pro Jahr bis 100 % in 2058) und festem Rentenfreibetrag in Euro ab dem Jahr nach Rentenbeginn (inkl. manueller Überschreibungsmöglichkeit); gleiche Regelung auch für die EM-Rente
- **Betriebsrente** - Direktzusagen, Pensionskassen, Direktversicherungen
- **Riester-Rente** - Mit Zulagen und steuerlicher Förderung
- **Rürup/Basisrente** - Steueroptimiert für Selbstständige
- **Beamtenpension (Versorgungsbezug)** - Einkommensquelle „Beamtenpension" mit Versorgungsfreibetrag und Zuschlag nach der Tabelle des § 19 Abs. 2 EStG für das Jahr der ersten Zahlung (in Euro fest für alle Folgejahre), Werbungskosten-Pauschbetrag von 102 € (einmal je Jahr) und steuerpflichtigem Anteil in der Entnahmephase (`src/domain/versorgungsfreibetrag.ts`, `src/features/pension/VersorgungsbezugCard.tsx`)
- **Hinterbliebenenrente (Witwenrente)** - Einkommensquelle „Witwenrente" für Paare: 55 % der gesetzlichen Rente des verstorbenen Partners (§ 46 SGB VI), Minderung um 40 % des eigenen Nettoeinkommens über dem Freibetrag (26,4 Rentenwerte plus 5,6 je Kind, § 97 SGB VI) und Besteuerungsanteil der ersten Rente des Partners als Folgerente mit festem Rentenfreibetrag (§ 22 EStG) für die Entnahmephase (große Witwenrente nach neuem Recht; ohne kleine Witwenrente, ohne 60-%-Regel des alten Rechts und ohne Sterbevierteljahr; `src/domain/survivor-pension.ts`, `src/domain/other-income/survivor-pension.ts`, `src/features/pension/SurvivorPensionCard.tsx`)

#### Gesundheit & Pflege

- **Krankenversicherung** - GKV (inkl. Unterscheidung zwischen KVdR/Pflichtversicherung ohne und freiwilliger Versicherung mit Beiträgen auf Kapitalerträge bis zur Beitragsbemessungsgrenze) und PKV im Ruhestand
- **Pflegeversicherung** - Pflichtbeiträge (inkl. Beitragszuschlag für Kinderlose sowie Kinderabschlag nach § 55 Abs. 3 SGB XI: −0,25 Prozentpunkte je Kind vom 2. bis 5. Kind unter 25 Jahren, max. −1,00 Prozentpunkte je Person) und Zusatzversicherungen
- **Pflegephasen-Planung** - Erhöhter Kapitalbedarf bei Pflegebedürftigkeit

#### Versicherungen im Ruhestand

- **Lebensversicherungen** - Risikolebensversicherung, Berufsunfähigkeitsversicherung
- **Haftpflicht & Sachversicherungen** - Fortführung relevanter Absicherungen

#### Rentenpunkte-Integration

- **Einzahlungsbasierte Berechnung** - Realistische Rentenprognose
- **Renteneintrittszeitpunkt** - Flexible Altersplanung mit Abschlägen/Zuschlägen
- **Inflation & Rentenanpassung** - Langfristige Kaufkraftbetrachtung

#### Steueroptimierung in der Entnahmephase

- **Alterseinkünftegesetz** - Korrekte Besteuerung von Renten
- **Günstigerprüfung** - Automatischer Vergleich Abgeltungsteuer vs. persönlicher Steuersatz (inkl. Kirchensteuer in der Sparphase)
- **Werbungskosten** - Berücksichtigung für Kapitalerträge sowie Werbungskosten-Pauschbetrag für Renten (102 € einmalig pro Person und Jahr nach § 9a Satz 1 Nr. 3 EStG für gesetzliche Rente, EM-Rente und Betriebsrente, gedeckelt auf den steuerpflichtigen Rentenanteil)
- **Grundfreibetrag** - Steuerfreies Existenzminimum
- **Altersentlastungsbetrag (§ 24a EStG)** - Automatischer Steuerabzug ab dem Kalenderjahr nach Vollendung des 64. Lebensjahres auf positive Nicht-Renteneinkünfte (z. B. Mieteinnahmen, Gewerbe/Nebentätigkeit) nach der gesetzlichen Tabelle inkl. Wachstumschancengesetz (z. B. Kohortenjahr 2025: 13,2 % max. 627 €, Kohortenjahr 2026: 12,8 % max. 608 €, danach bis 2058 um 0,4 Prozentpunkte bzw. 19 € pro Jahr sinkend; festgeschrieben für alle Folgejahre, keine Anwendung auf Renteneinkünfte)

#### Geteilte Entsparphasen

- **Mehrere Phasen** - Unterschiedliche Strategien für verschiedene Lebensabschnitte
- **Übergangsplanung** - Nahtloser Wechsel zwischen Phasen
- **Vergleichsanalysen** - Gegenüberstellung verschiedener Ansätze

### 📈 Analyse und Simulation

#### Monte Carlo Analyse

- Tausende Simulationsläufe
- Erfolgswahrscheinlichkeiten
- Perzentildarstellungen (10%, 50%, 90%)
- Szenarioanalyse (best/worst/median case)

#### Sensitivitätsanalyse

- Auswirkungen von Parameteränderungen
- Robustheit der Planung
- Identifikation kritischer Faktoren

#### Datenexport

- **Parameter-Export** - JSON-Format für Szenarien
- **CSV-Export** - Jahreswerte für Excel-Analysen
- **Markdown-Export** - Dokumentation für Reports

---

## Detaillierte Feature-Beschreibungen

Ausführliche technische Details zu allen Features finden Sie in der separaten Dokumentation:

**➡️ [FEATURE_DETAILS.md](FEATURE_DETAILS.md)** - Vollständige Dokumentation aller Features mit technischen Spezifikationen und Implementierungsdetails

Zusätzliche Dokumentationen:

- **[AGENTS.md](AGENTS.md)** - Kompakter Leitfaden für AI-Coding-Agenten (Architektur, Commands, Regeln)
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** - Schichtarchitektur, Abhängigkeitsregeln und Feature-Struktur
- **[FEATURES.md](FEATURES.md)** - Potenzielle zukünftige Features und Entwicklungsrichtlinien
- **[CODE_QUALITY_IMPROVEMENTS.md](CODE_QUALITY_IMPROVEMENTS.md)** - Code-Qualitätsverbesserungen
- **[TESTING.md](TESTING.md)** - Test-Dokumentation und -Strategie

---

## Entwicklung

### State Management

Das Projekt verwendet einen schlanken, eigenen Store auf Basis von `useSyncExternalStore` in `src/state/` (`SimulationStoreContext`, `SimulationStoreState`):

#### Simulation Store & Slice-Selector-Hooks

- **Zentrale Zustandsverwaltung**: Alle Simulationsparameter, Steuereinstellungen und Berechnungsergebnisse liegen in `SimulationStoreState` (`src/state/`)
- **Slice-Selector-Hooks**: Komponenten abonnieren gezielt nur den benötigten State-Ausschnitt über `useTaxConfig`, `useReturnConfig`, `useScenarioConfig`, `useInflationConfig`, `useSavingsPlan`, `useLifePlanning`, `useWithdrawalConfig`, `useGoalsAndInsurance` und `useSimulationResults`
- **Benutzerdefinierte Selektionen**: `useSimulationSelector(selector, isEqual?)`, `useSimulationUpdate()`, `useSimulationSetters()` und `useSimulationStore()` (`useSimulation()` wurde entfernt)

#### Spezialisierte Hooks

- **`useHomePageLogic`**: Aggregiert Logik und Handler für die HomePage
- **`useAnalysisConfig`**: Stellt Konfigurationen für Sensitivitätsanalyse bereit
- **`useReturnConfiguration`**: Verwaltet Rendite-Konfigurationen
- **Weitere Custom Hooks**: Spezialisierte Hooks für verschiedene Features (Entnahme, Gesundheitsversicherung, Renten, etc.)

#### Vorteile

- **Wartbarkeit**: Geringere Kopplung zwischen Komponenten und gezielte Re-Renders durch flache Selektor-Vergleiche
- **Wiederverwendbarkeit**: Logik in Custom Hooks und puren `@domain/*`-Modulen gekapselt
- **Testbarkeit**: Store, Hooks und Komponenten können isoliert getestet werden
- **Performance**: Optimiert für schnelles Laden und effiziente Updates
  - **Lazy Loading**: Große Komponenten und Export-Bibliotheken (`jspdf`, `@e965/xlsx` via dynamischem `import()`) werden erst bei Bedarf geladen
  - **Code-Splitting**: Automatische Aufteilung in separate Chunks (React-Vendor, UI-Komponenten, Charts, Forms, Export)
  - **React.memo / useMemo / useCallback**: Verhindern unnötige Re-Renders und Neuberechnungen
  - **Suspense Fallbacks**: Nutzerfreundliche Ladezustände während des Komponentenladens

### Code-Qualitätsstandards

Das Projekt verwendet strenge ESLint- und Architektur-Prüfungen:

#### ESLint-Regeln & Architekturgrenzen

- **Code-Komplexität**: Warnungen bei zyklomatischer Komplexität über 8 (`complexity: 8`)
- **Verschachtelungstiefe**: Maximale Verschachtelungstiefe von 5 Ebenen (`max-depth: 5`)
- **Funktionsgröße**: Warnungen bei Funktionen über 50 Zeilen (`max-lines-per-function: 50`)
- **Logging**: `no-console: 'error'` in allen Nicht-Test-Dateien
- **Sicherheit**: Strenge Regeln gegen `eval`, `new Function`, etc.
- **Best Practices**: Durchsetzung von `prefer-const`, `eqeqeq`, keine `eslint-disable`-Kommentare
- **Architekturgrenzen**: Durchgesetzt per `eslint.config.js` und `src/architecture/eslint-boundaries.test.ts` für `src/domain/`, `src/infrastructure/`, `src/state/`, `localStorage` (nur `src/infrastructure/storage/storage-helpers.ts`) sowie dynamische Imports für `jspdf` und `@e965/xlsx`

#### CI/CD Pipeline

Die GitHub Actions Workflows prüfen bei jedem Push und Pull Request (Node `>=22`):

1. **Type Check** - TypeScript-Typenprüfung (`npm run typecheck`)
2. **Lint** - ESLint (`--max-warnings 0`) + automatisches Markdown-Linting (`markdownlint-cli2`)
3. **Test** - Vitest mit 8.300+ Tests across 575+ Testdateien
4. **Build** - Vite Produktions-Build (`npm run build`)

#### Verfügbare Scripts

```bash
npm ci                # Abhängigkeiten deterministisch installieren (Node >=22)
npm run dev           # Entwicklungsserver starten
npm run build         # Produktions-Build erstellen
npm run typecheck     # TypeScript-Typen prüfen
npm run lint          # Typecheck + ESLint (0 Warnungen) + Markdown-Linting ausführen
npm test              # Lint + alle Tests ausführen
npm run test:coverage # Tests mit Coverage
```

**Hinweis:** `npm run lint` führt über `prelint` automatisch `typecheck` und über `postlint` automatisch `markdownlint-cli2` für alle `.md`-Dateien aus.

#### Code-Qualitätsziele

- **0 Fehler & 0 Warnungen**: `--max-warnings 0` in ESLint erzwungen
- **Test-Coverage**: Umfassende Test-Abdeckung mit 8.300+ Tests in 575+ Testdateien
- **TypeScript-Strict**: Strikte TypeScript-Konfiguration aktiviert
- **Schichtentrennung**: Strikte Trennung zwischen `src/domain/`, `src/state/`, `src/infrastructure/` und `src/features/` (siehe [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md))

---

**Autor:** Marco
