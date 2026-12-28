import { formatCurrency } from '../../../utils/currency'
import { STEP_COLORS } from '../../../utils/calculation-colors'
import type { CalculationExplanation } from './types'

/**
 * Creates a step-by-step explanation of how interest/returns are calculated.
 * Used in the savings phase to show how capital grows through investment returns.
 */
export function createInterestExplanation(
  startkapital: number,
  zinsen: number,
  rendite: number,
  _year: number,
): CalculationExplanation {
  return {
    title: '📈 Zinsen-Berechnung Schritt für Schritt',
    introduction:
      'Die Zinsen werden basierend auf dem Startkapital und der erwarteten Rendite berechnet. Diese Berechnung zeigt, wie sich Ihr Kapital durch Zinsen und Zinseszinsen vermehrt.',
    steps: [
      {
        title: 'Schritt 1: Startkapital ermitteln',
        description: 'Das verfügbare Kapital zu Beginn des Jahres.',
        calculation: `Startkapital = ${formatCurrency(startkapital)}`,
        result: formatCurrency(startkapital),
        ...STEP_COLORS.ORANGE,
      },
      {
        title: 'Schritt 2: Rendite anwenden',
        description: `Die erwartete jährliche Rendite von ${rendite}% wird auf das Startkapital angewendet.`,
        calculation: `Zinsen = Startkapital × Rendite<br/>${formatCurrency(startkapital)} × ${rendite}%`,
        result: formatCurrency(zinsen),
        ...STEP_COLORS.GREEN,
      },
    ],
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Startkapital', value: formatCurrency(startkapital) },
        { label: 'Zinsen/Wertzuwachs', value: formatCurrency(zinsen) },
        { label: 'Rendite', value: `${rendite}%` },
      ],
    },
  }
}

/**
 * Creates a detailed explanation of German tax calculations on investment returns.
 * Includes Vorabpauschale (advance lump-sum taxation), partial exemption
 * (Teilfreistellungsquote), and tax allowance (Sparerpauschbetrag).
 */
export function createTaxExplanation(
  bezahlteSteuer: number,
  vorabpauschaleAmount: number,
  steuersatz: number,
  teilfreistellungsquote: number,
  freibetrag: number,
  _year: number,
): CalculationExplanation {
  const steuerVorFreibetrag = vorabpauschaleAmount * steuersatz * (1 - teilfreistellungsquote)

  return {
    title: '💸 Steuer-Berechnung Schritt für Schritt',
    introduction:
      'Die Steuerberechnung erfolgt basierend auf der Vorabpauschale, dem Steuersatz und dem verfügbaren Freibetrag. Für thesaurierende Fonds wird jährlich die Vorabpauschale besteuert.',
    steps: [
      {
        title: 'Schritt 1: Vorabpauschale ermitteln',
        description: 'Die Vorabpauschale ist der Betrag, der für die Besteuerung relevant ist.',
        calculation: `Vorabpauschale = ${formatCurrency(vorabpauschaleAmount)}`,
        result: formatCurrency(vorabpauschaleAmount),
        ...STEP_COLORS.ORANGE,
      },
      {
        title: 'Schritt 2: Steuer vor Sparerpauschbetrag berechnen',
        description: `Steuer wird mit ${(steuersatz * 100).toFixed(1)}% Steuersatz berechnet, reduziert um ${teilfreistellungsquote * 100}% Teilfreistellung.`,
        calculation: `Steuer = Vorabpauschale × ${(steuersatz * 100).toFixed(1)}% × (1 - ${teilfreistellungsquote * 100}%)<br/>${formatCurrency(vorabpauschaleAmount)} × ${(steuersatz * 100).toFixed(1)}% × ${(1 - teilfreistellungsquote) * 100}%`,
        result: formatCurrency(steuerVorFreibetrag),
        ...STEP_COLORS.GREEN,
      },
      {
        title: 'Schritt 3: Sparerpauschbetrag anwenden',
        description: `Der verfügbare Sparerpauschbetrag von ${formatCurrency(freibetrag)} reduziert die zu zahlende Steuer.`,
        calculation: `Bezahlte Steuer = max(0, Steuer vor Sparerpauschbetrag - Sparerpauschbetrag)<br/>max(0, ${formatCurrency(steuerVorFreibetrag)} - ${formatCurrency(freibetrag)})`,
        result: formatCurrency(bezahlteSteuer),
        ...STEP_COLORS.BLUE,
      },
    ],
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Vorabpauschale', value: formatCurrency(vorabpauschaleAmount) },
        { label: 'Steuer vor Sparerpauschbetrag', value: formatCurrency(steuerVorFreibetrag) },
        { label: 'Genutzter Sparerpauschbetrag', value: formatCurrency(Math.min(freibetrag, steuerVorFreibetrag)) },
        { label: 'Bezahlte Steuer', value: formatCurrency(bezahlteSteuer) },
      ],
    },
  }
}

// Final capital calculation explanation (for savings phase)
function createEndkapitalSteps(
  startkapital: number,
  einzahlung: number,
  zinsen: number,
  bezahlteSteuer: number,
  endkapital: number,
) {
  return [
    {
      title: 'Schritt 1: Startkapital zu Jahresbeginn',
      description: 'Das verfügbare Kapital zu Beginn des Jahres (Endkapital des Vorjahres).',
      calculation: `Startkapital = ${formatCurrency(startkapital)}`,
      result: formatCurrency(startkapital),
      ...STEP_COLORS.ORANGE,
    },
    {
      title: 'Schritt 2: Neue Einzahlungen addieren',
      description: 'Ihre Einzahlungen/Sparraten für das Jahr werden zum Startkapital hinzugefügt.',
      calculation: `Kapital nach Einzahlungen = Startkapital + Einzahlungen<br/>${formatCurrency(startkapital)} + ${formatCurrency(einzahlung)}`,
      result: formatCurrency(startkapital + einzahlung),
      ...STEP_COLORS.GREEN,
    },
    {
      title: 'Schritt 3: Zinserträge/Wertzuwachs berücksichtigen',
      description:
        'Die erwirtschafteten Zinsen und Wertsteigerungen werden hinzugefügt (können auch negativ sein bei Verlusten).',
      calculation: `Kapital nach Zinsen = Kapital nach Einzahlungen + Zinsen<br/>${formatCurrency(startkapital + einzahlung)} + ${formatCurrency(zinsen)}`,
      result: formatCurrency(startkapital + einzahlung + zinsen),
      ...STEP_COLORS.BLUE,
    },
    {
      title: 'Schritt 4: Steuern abziehen',
      description: 'Die für das Jahr anfallenden Steuern (z.B. Vorabpauschale) werden vom Kapital abgezogen.',
      calculation: `Endkapital = Kapital nach Zinsen - Bezahlte Steuern<br/>${formatCurrency(startkapital + einzahlung + zinsen)} - ${formatCurrency(bezahlteSteuer)}`,
      result: formatCurrency(endkapital),
      ...STEP_COLORS.PURPLE,
    },
  ]
}

/**
 * Creates a comprehensive explanation of how the ending capital is calculated.
 */
export function createEndkapitalExplanation(
  endkapital: number,
  startkapital: number,
  einzahlung: number,
  zinsen: number,
  bezahlteSteuer: number,
  year: number,
): CalculationExplanation {
  return {
    title: '🎯 Endkapital-Berechnung Schritt für Schritt',
    introduction: `Die Endkapital-Berechnung für das Jahr ${year} zeigt, wie sich Ihr Portfolio durch Einzahlungen, Zinserträge und Steuern entwickelt. Das Endkapital ist das verfügbare Kapital am Ende des Jahres.`,
    steps: createEndkapitalSteps(startkapital, einzahlung, zinsen, bezahlteSteuer, endkapital),
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Startkapital', value: formatCurrency(startkapital) },
        { label: 'Einzahlungen', value: formatCurrency(einzahlung) },
        { label: 'Zinsen/Wertzuwachs', value: formatCurrency(zinsen) },
        { label: 'Bezahlte Steuern', value: formatCurrency(bezahlteSteuer) },
        { label: 'Endkapital', value: formatCurrency(endkapital) },
      ],
    },
  }
}

/**
 * Creates an explanation of inflation adjustment calculations for withdrawal amounts.
 */
export function createInflationExplanation(
  baseAmount: number,
  inflationRate: number,
  yearsPassed: number,
  inflationAnpassung: number,
): CalculationExplanation {
  const totalInflationMultiplier = Math.pow(1 + inflationRate, yearsPassed)
  const adjustedAmount = baseAmount * totalInflationMultiplier

  return {
    title: '📈 Inflation-Anpassung Schritt für Schritt',
    introduction:
      'Die Inflation-Anpassung sorgt dafür, dass die Kaufkraft der Entnahme über die Jahre erhalten bleibt. Der Entnahmebetrag wird jährlich um die Inflationsrate erhöht.',
    steps: [
      {
        title: 'Schritt 1: Basis-Entnahmebetrag',
        description: 'Der ursprüngliche Entnahmebetrag zu Beginn der Entnahme-Phase.',
        calculation: `Basis-Betrag = ${formatCurrency(baseAmount)}`,
        result: formatCurrency(baseAmount),
        ...STEP_COLORS.ORANGE,
      },
      {
        title: 'Schritt 2: Inflationsrate anwenden',
        description: `Nach ${yearsPassed} Jahr${yearsPassed === 1 ? '' : 'en'} mit ${(inflationRate * 100).toFixed(1)}% jährlicher Inflation.`,
        calculation: `Angepasster Betrag = Basis-Betrag × (1 + Inflation)^Jahre<br/>${formatCurrency(baseAmount)} × (1 + ${(inflationRate * 100).toFixed(1)}%)^${yearsPassed}<br/>${formatCurrency(baseAmount)} × ${totalInflationMultiplier.toFixed(4)}`,
        result: formatCurrency(adjustedAmount),
        ...STEP_COLORS.GREEN,
      },
      {
        title: 'Schritt 3: Inflations-Anpassung berechnen',
        description: 'Die zusätzliche Summe durch die Inflations-Anpassung.',
        calculation: `Inflations-Anpassung = Angepasster Betrag - Basis-Betrag<br/>${formatCurrency(adjustedAmount)} - ${formatCurrency(baseAmount)}`,
        result: formatCurrency(inflationAnpassung),
        ...STEP_COLORS.BLUE,
      },
    ],
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Basis-Entnahmebetrag', value: formatCurrency(baseAmount) },
        { label: 'Inflationsrate', value: `${(inflationRate * 100).toFixed(1)}% p.a.` },
        { label: 'Jahre vergangen', value: yearsPassed.toString() },
        { label: 'Inflations-Anpassung', value: formatCurrency(inflationAnpassung) },
        { label: 'Angepasster Gesamtbetrag', value: formatCurrency(adjustedAmount) },
      ],
    },
  }
}

/**
 * Creates a detailed explanation of income tax calculations for withdrawal phase.
 */
export function createIncomeTaxExplanation(
  entnahme: number,
  grundfreibetrag: number,
  steuersatz: number,
  einkommensteuer: number,
  genutzterGrundfreibetrag: number,
): CalculationExplanation {
  const steuerpflichtigesEinkommen = Math.max(0, entnahme - grundfreibetrag)

  return {
    title: '🏛️ Einkommensteuer-Berechnung Schritt für Schritt',
    introduction:
      'Die Einkommensteuer wird auf die Entnahme angewendet, wobei der Grundfreibetrag steuerfrei bleibt. Dies ist relevant für Rentner ohne weiteres Einkommen.',
    steps: [
      {
        title: 'Schritt 1: Entnahmebetrag ermitteln',
        description: 'Die jährliche Entnahme aus dem Portfolio.',
        calculation: `Jährliche Entnahme = ${formatCurrency(entnahme)}`,
        result: formatCurrency(entnahme),
        ...STEP_COLORS.ORANGE,
      },
      {
        title: 'Schritt 2: Grundfreibetrag anwenden',
        description: `Der Grundfreibetrag von ${formatCurrency(grundfreibetrag)} ist steuerfrei.`,
        calculation: `Steuerpflichtiges Einkommen = max(0, Entnahme - Grundfreibetrag)<br/>max(0, ${formatCurrency(entnahme)} - ${formatCurrency(grundfreibetrag)})`,
        result: formatCurrency(steuerpflichtigesEinkommen),
        ...STEP_COLORS.GREEN,
      },
      {
        title: 'Schritt 3: Einkommensteuer berechnen',
        description: `Steuersatz von ${steuersatz}% auf das steuerpflichtige Einkommen.`,
        calculation: `Einkommensteuer = Steuerpflichtiges Einkommen × ${steuersatz}%<br/>${formatCurrency(steuerpflichtigesEinkommen)} × ${steuersatz}%`,
        result: formatCurrency(einkommensteuer),
        ...STEP_COLORS.BLUE,
      },
    ],
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Jährliche Entnahme', value: formatCurrency(entnahme) },
        { label: 'Grundfreibetrag verfügbar', value: formatCurrency(grundfreibetrag) },
        { label: 'Genutzter Grundfreibetrag', value: formatCurrency(genutzterGrundfreibetrag) },
        { label: 'Steuerpflichtiges Einkommen', value: formatCurrency(steuerpflichtigesEinkommen) },
        { label: 'Einkommensteuer', value: formatCurrency(einkommensteuer) },
      ],
    },
  }
}

/**
 * Creates an explanation of interest/return calculations during the withdrawal phase.
 */
export function createWithdrawalInterestExplanation(
  startkapital: number,
  zinsen: number,
  rendite: number,
  _year: number,
): CalculationExplanation {
  return {
    title: '📈 Zinsen-Berechnung (Entnahme-Phase) Schritt für Schritt',
    introduction:
      'Auch während der Entnahme-Phase erwirtschaftet das verbleibende Kapital weiterhin Zinsen. Diese Zinsen helfen dabei, das Portfolio länger aufrechtzuerhalten.',
    steps: [
      {
        title: 'Schritt 1: Verfügbares Kapital',
        description: 'Das Kapital, das zu Beginn des Jahres zur Verfügung steht.',
        calculation: `Startkapital = ${formatCurrency(startkapital)}`,
        result: formatCurrency(startkapital),
        ...STEP_COLORS.ORANGE,
      },
      {
        title: 'Schritt 2: Rendite erwirtschaften',
        description: `Das Kapital erwirtschaftet eine Rendite von ${rendite}% über das Jahr.`,
        calculation: `Zinsen = Startkapital × Rendite<br/>${formatCurrency(startkapital)} × ${rendite}%`,
        result: formatCurrency(zinsen),
        ...STEP_COLORS.GREEN,
      },
    ],
    finalResult: {
      title: 'Endergebnis',
      values: [
        { label: 'Startkapital', value: formatCurrency(startkapital) },
        { label: 'Erwirtschaftete Zinsen', value: formatCurrency(zinsen) },
        { label: 'Rendite', value: `${rendite}%` },
      ],
    },
  }
}
