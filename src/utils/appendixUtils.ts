/**
 * ==========================================
 * DATEI: utils/appendixUtils.ts
 * ZWECK: Hilfsfunktionen für Standard-Anhänge — JSON laden, Platzhalter
 *        ersetzen, Unterschriftszeilen dynamisch nach Mieteranzahl erzeugen
 * ==========================================
 */
import type { Appendix, CoverPage, InventoryItem } from '../types'
import { replacePlaceholders, markUnfilledPlaceholders } from './placeholderUtils'
import { getDefaultInventar } from '../data/appendices/inventar'

import widerrufJson from '../data/appendices/widerruf.json'
import musterWiderrufJson from '../data/appendices/muster-widerruf.json'
import dsgvoJson from '../data/appendices/dsgvo.json'
import betrkVJson from '../data/appendices/betrkv.json'

// ── Standard-Katalog ─────────────────────────────────────────────────────────

/** Pflicht-Anhänge, die standardmäßig aktiviert sind */
export const DEFAULT_APPENDICES: readonly Appendix[] = [
  widerrufJson as Appendix,
  musterWiderrufJson as Appendix,
  dsgvoJson as Appendix,
  betrkVJson as Appendix,
]

/** Optionale Anhänge (nicht per Default aktiviert, z.B. WG-spezifisch) */
export const OPTIONAL_APPENDICES: readonly Appendix[] = [
  getDefaultInventar(),
]

// ── Unterschriften-Rendering ──────────────────────────────────────────────────

const SIGNATURE_PLACEHOLDER = '<!-- SIGNATURES -->'

/**
 * Erzeugt den HTML-Block für Unterschriftszeilen.
 * Vermieter links, Mieter rechts, je Mieter eine eigene Zeile.
 * @param tenantCount - Anzahl der Mieter (mind. 1)
 * @param landlordName - Name des Vermieters (optional, für Label)
 */
function buildSignatureBlock(tenantCount: number, landlordName?: string): string {
  const count = Math.max(1, tenantCount)
  const landlordLabel = landlordName
    ? `Unterschrift ${landlordName} (Vermieter)`
    : 'Unterschrift Vermieter'

  const rows: string[] = []

  for (let i = 0; i < count; i++) {
    const isFirst = i === 0
    const tenantLabel = count === 1 ? 'Unterschrift Mieter(in)' : `Unterschrift Mieter(in) ${i + 1}`
    const leftContent = isFirst ? landlordLabel : ''
    const leftBorder = isFirst ? ' border-top:1px solid #000; padding-top:4pt;' : ''
    rows.push(`
<table style="width:100%; border-collapse:collapse; margin-top:${isFirst ? '40pt' : '24pt'};">
  <tr>
    <td style="width:45%;${leftBorder} font-size:10pt;">${leftContent}</td>
    <td style="width:10%;"></td>
    <td style="width:45%; border-top:1px solid #000; padding-top:4pt; font-size:10pt;">${tenantLabel}</td>
  </tr>
</table>`)
  }

  // Darunter: Ort/Datum-Zeile
  rows.push(`
<table style="width:100%; border-collapse:collapse; margin-top:8pt;">
  <tr>
    <td style="width:45%; border-top:1px solid #000; padding-top:4pt; font-size:10pt;">Ort, Datum</td>
    <td style="width:10%;"></td>
    <td style="width:45%; border-top:1px solid #000; padding-top:4pt; font-size:10pt;">Ort, Datum</td>
  </tr>
</table>`)

  return rows.join('\n')
}

// ── Inventar-Renderer ────────────────────────────────────────────────────────

/**
 * Berechnet den Restwert eines Inventargegenstands nach linearer AfA (§ 7 EStG).
 * Restwert = Anschaffungswert − (Alter / Nutzungsdauer) × Anschaffungswert
 * Minimum: 1 € (rechtlich relevanter Erinnerungswert)
 */
function calcResidualValue(item: InventoryItem): number {
  if (item.purchaseValue <= 0) return 0
  const ageYears = Math.max(0, new Date().getFullYear() - item.purchaseYear)
  const depreciated = (ageYears / item.usefulLifeYears) * item.purchaseValue
  return Math.max(1, Math.round((item.purchaseValue - depreciated) * 100) / 100)
}

/**
 * Berechnet das Jahr, ab dem ein Ersatzanspruch entstehen kann.
 * = Anschaffungsjahr + Nutzungsdauer
 */
function calcReplacementYear(item: InventoryItem): number {
  return item.purchaseYear + item.usefulLifeYears
}

/**
 * Rendert das Inventarverzeichnis als HTML-Tabelle.
 * Gesetzeskonform nach § 535 BGB (Erhaltungspflicht Vermieter) und AfA-Tabellen.
 */
export function renderInventarHtml(items: InventoryItem[], coverPage: CoverPage): string {
  const includedItems = items.filter((i) => i.included)
  if (includedItems.length === 0) {
    return '<p style="font-style:italic;">Kein Inventar eingetragen.</p>'
  }

  const conditionLabel: Record<InventoryItem['condition'], string> = {
    neu: 'neu',
    gut: 'gebraucht – gut',
    gebraucht: 'gebraucht',
  }

  const rows = includedItems.map((item) => {
    const residual = calcResidualValue(item)
    const replacementYear = calcReplacementYear(item)
    const notesCell = item.notes ? `<br><span style="font-size:9pt;color:#555;">${item.notes}</span>` : ''
    const valueDisplay = item.purchaseValue > 0
      ? `${item.purchaseValue.toFixed(2).replace('.', ',')} €`
      : '—'
    const residualDisplay = item.purchaseValue > 0
      ? `${residual.toFixed(2).replace('.', ',')} €`
      : '—'

    return `
<tr style="border-bottom:1px solid #ccc;">
  <td style="padding:4pt 6pt;">${item.name}${notesCell}</td>
  <td style="padding:4pt 6pt;text-align:center;">${item.quantity}</td>
  <td style="padding:4pt 6pt;text-align:center;">${conditionLabel[item.condition]}</td>
  <td style="padding:4pt 6pt;text-align:right;">${valueDisplay}</td>
  <td style="padding:4pt 6pt;text-align:center;">${item.purchaseYear}</td>
  <td style="padding:4pt 6pt;text-align:center;">${item.usefulLifeYears}</td>
  <td style="padding:4pt 6pt;text-align:right;">${residualDisplay}</td>
  <td style="padding:4pt 6pt;text-align:center;">${replacementYear}</td>
</tr>`
  }).join('\n')

  const landlord = coverPage.landlordName || '_______________'

  return `
<h2 style="text-align:center;font-size:13pt;font-weight:bold;margin-bottom:6pt;">Inventarverzeichnis</h2>
<p style="margin-bottom:12pt;font-size:10pt;">
  Dieses Verzeichnis dokumentiert das vom Vermieter gestellte Inventar der Mietsache gemäß § 535 BGB.
  Es wird zum Zeitpunkt der Wohnungsübergabe gemeinsam aufgenommen und von beiden Parteien unterzeichnet.
  Der Mieter bestätigt mit seiner Unterschrift den aufgeführten Zustand.
  Ein Ersatzanspruch entsteht frühestens nach Ablauf der angegebenen Nutzungsdauer (Richtwerte nach
  AfA-Tabellen des BMF, § 7 EStG).
</p>
<table style="width:100%;border-collapse:collapse;font-size:10pt;border:1px solid #999;">
  <thead>
    <tr style="background:#f0f0f0;border-bottom:2px solid #999;">
      <th style="padding:4pt 6pt;text-align:left;">Gegenstand</th>
      <th style="padding:4pt 6pt;text-align:center;">Anz.</th>
      <th style="padding:4pt 6pt;text-align:center;">Zustand</th>
      <th style="padding:4pt 6pt;text-align:right;">Ansch.-Wert</th>
      <th style="padding:4pt 6pt;text-align:center;">Ansch.-Jahr</th>
      <th style="padding:4pt 6pt;text-align:center;">Nutzungsdauer</th>
      <th style="padding:4pt 6pt;text-align:right;">Restwert heute</th>
      <th style="padding:4pt 6pt;text-align:center;">Ersatz ab</th>
    </tr>
  </thead>
  <tbody>
    ${rows}
  </tbody>
</table>
<p style="font-size:9pt;color:#555;margin-top:6pt;">
  * Restwert berechnet nach linearer AfA (§ 7 EStG), Mindestwert 1,00 €.
  Ein Ersatzanspruch entsteht nicht automatisch; der Vermieter entscheidet nach Billigkeit und Verschleiß.
</p>
<p style="margin-top:30pt;font-size:10pt;">
  Das vorstehende Inventarverzeichnis wurde gemeinsam bei der Wohnungsübergabe aufgenommen und von
  beiden Parteien als zutreffend anerkannt.
</p>
${buildSignatureBlock(coverPage.tenants.length, landlord)}
`
}

// ── Haupt-Render-Funktion ────────────────────────────────────────────────────

/**
 * Rendert den finalen HTML-Inhalt eines Anhangs.
 * Ersetzt {{TOKEN}}-Platzhalter und passt Unterschriftszeilen an die Mieteranzahl an.
 * Verbleibende offene Platzhalter werden visuell hervorgehoben.
 * @param appendix - Der Anhang mit rohem content
 * @param values - Aufgelöste Platzhalter-Werte (aus dem Formular)
 * @param coverPage - Deckblatt-Daten (für Vermieter/Mieter-Tokens)
 * @returns Fertiger HTML-String für dangerouslySetInnerHTML
 */
export function renderAppendixContent(
  appendix: Appendix,
  values: Record<string, string>,
  coverPage: CoverPage,
): string {
  const tenantCount = coverPage.tenants.length

  // CoverPage-Felder in die values-Map einmischen (haben Vorrang vor Formular-Werten)
  const mergedValues: Record<string, string> = {
    ...values,
    VermieterName: coverPage.landlordName,
    VermieterAdresse: coverPage.landlordAddress,
  }

  // Mieter-Token: bei einem Mieter → {{MieterName}} = "Vorname Nachname"
  //               bei mehreren    → {{Mieter1Name}}, {{Mieter2Name}}, ...
  if (tenantCount === 1) {
    const t = coverPage.tenants[0]
    mergedValues['MieterName'] = `${t.firstName} ${t.lastName}`.trim()
    mergedValues['MieterAdresse'] = t.address
  } else {
    coverPage.tenants.forEach((t, i) => {
      mergedValues[`Mieter${i + 1}Name`] = `${t.firstName} ${t.lastName}`.trim()
      mergedValues[`Mieter${i + 1}Adresse`] = t.address
    })
    // Fallback: {{MieterName}} → alle Namen kommagetrennt
    mergedValues['MieterName'] = coverPage.tenants
      .map((t) => `${t.firstName} ${t.lastName}`.trim())
      .join(', ')
    mergedValues['MieterAdresse'] = coverPage.tenants
      .map((t) => t.address)
      .join(' / ')
  }

  // Inventarverzeichnis separat rendern
  if (appendix.type === 'inventar') {
    return renderInventarHtml(appendix.inventoryItems ?? [], coverPage)
  }

  // Bild-Anhang: Datei direkt einbetten
  if (appendix.type === 'image' && appendix.fileDataUrl) {
    const title = appendix.title ? `<h2 style="text-align:center;font-size:13pt;font-weight:bold;margin-bottom:12pt;">${appendix.title}</h2>` : ''
    return `${title}<img src="${appendix.fileDataUrl}" style="max-width:100%;height:auto;" alt="${appendix.title}" />`
  }

  // Platzhalter ersetzen
  let html = replacePlaceholders(appendix.content, mergedValues)

  // Unterschriften-Block einsetzen (falls Marker vorhanden) oder am Ende anhängen
  const sigBlock = buildSignatureBlock(tenantCount)
  if (html.includes(SIGNATURE_PLACEHOLDER)) {
    html = html.replace(SIGNATURE_PLACEHOLDER, sigBlock)
  }

  return markUnfilledPlaceholders(html)
}
