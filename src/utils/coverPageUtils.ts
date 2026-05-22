/**
 * ==========================================
 * DATEI: utils/coverPageUtils.ts
 * ZWECK: Rendert das Deckblatt als HTML-String (eigene A4-Seite)
 * ==========================================
 */
import type { CoverPage } from '../types'

/**
 * Rendert ein gesetzeskonformes Mietvertrags-Deckblatt als HTML-String.
 *
 * Layout (zentriert, DIN A4):
 *   - Oben: Vertragstitel
 *   - Mitte: Vermieter-Block (Name, Adresse, Bezeichnung)
 *   - Trennlinie
 *   - Mieter-Block (je Mieter: Name + Adresse, zentriert)
 *   - Unten: Hinweis auf Vertragsbestandteile
 *
 * @param coverPage - Deckblatt-Daten
 * @returns HTML-String für dangerouslySetInnerHTML / html2canvas
 */
export function renderCoverPageHtml(coverPage: CoverPage): string {
  const landlordName = coverPage.landlordName || '___________________________'
  const landlordAddress = (coverPage.landlordAddress || '___________________________')
    .replace(/\n/g, '<br>')
  const landlordLabel = coverPage.landlordLabel || 'Vermieter'
  const contractTitle = coverPage.contractTitle || 'Mietvertrag'

  const isGewerbe = coverPage.contractType === 'gewerbe'
  const tenantRoleLabel = isGewerbe ? 'Mieter (Gewerbetreibender)' : `Mieter${coverPage.tenants.length > 1 ? ' (Mitmieter)' : ''}`

  const legalFooter = isGewerbe
    ? 'Dieser Gewerbemietvertrag unterliegt den §§ 535 ff. BGB. Ein gesetzliches Widerrufsrecht besteht nicht. Alle Seiten sind Bestandteil dieses Vertrages.'
    : 'Dieser Wohnraummietvertrag unterliegt den §§ 535 ff. BGB sowie dem Wohnraummietrecht. Alle Seiten sind Bestandteil dieses Vertrages.'

  const tenantBlocks = coverPage.tenants.length > 0
    ? coverPage.tenants.map((t) => {
        const name = `${t.firstName} ${t.lastName}`.trim() || '___________________________'
        const addr = (t.address || '___________________________').replace(/\n/g, '<br>')
        return `
<div style="margin-bottom:16pt;">
  <div style="font-size:12pt;font-weight:bold;">${name}</div>
  <div style="font-size:11pt;margin-top:3pt;">${addr}</div>
</div>`
      }).join('\n')
    : `<div style="font-size:12pt;">___________________________<br><span style="font-size:10pt;color:#555;">Name, Adresse</span></div>`

  return `
<div style="
  font-family: 'Times New Roman', Times, serif;
  font-size: 12pt;
  color: #000;
  text-align: center;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 247mm;
  padding: 0;
  box-sizing: border-box;
">

  <!-- Titel -->
  <div>
    <div style="font-size:22pt;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;margin-bottom:6pt;">
      ${contractTitle}
    </div>
    <div style="width:60px;height:3px;background:#000;margin:0 auto 28pt auto;"></div>
  </div>

  <!-- Vertragsparteien -->
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:0;">

    <!-- Vermieter -->
    <div style="margin-bottom:28pt;">
      <div style="font-size:10pt;color:#555;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:6pt;">
        ${landlordLabel}
      </div>
      <div style="font-size:13pt;font-weight:bold;margin-bottom:4pt;">${landlordName}</div>
      <div style="font-size:11pt;line-height:1.5;">${landlordAddress}</div>
    </div>

    <!-- Trennzeichen -->
    <div style="margin:0 auto 28pt auto;font-size:14pt;color:#999;">— und —</div>

    <!-- Mieter -->
    <div>
      <div style="font-size:10pt;color:#555;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:8pt;">
        ${tenantRoleLabel}
      </div>
      ${tenantBlocks}
    </div>

  </div>

  <!-- Fußzeile -->
  <div style="border-top:1px solid #ccc;padding-top:10pt;font-size:9pt;color:#666;line-height:1.5;">
    ${legalFooter}
  </div>

</div>`
}
