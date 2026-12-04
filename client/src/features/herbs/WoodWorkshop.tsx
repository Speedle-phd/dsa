import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Hammer, ShoppingBag, TreeDeciduous } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { extendedChecksKey } from '@/features/heroes/extendedCheckApi'
import type { Stats } from '@/features/heroes/statsApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { useHerbReference, woodenArtefact, type ArtefactKind, type ArtefactObject, type Wood, type WoodenArtefactInput } from './herbApi'
import { commissionPrice, materialPrice } from './woodRules'

const signed = (value: number) => (value > 0 ? `+${value}` : value === 0 ? '±0' : `−${Math.abs(value)}`)
// German names of the artefact columns (AdK S. 309–310); no verified English names, so they stay German
const kindLabels: Record<ArtefactKind, string> = {
   alchimistenschale: 'Alchimistenschale', fluggeraet: 'Fluggerät', schelmenspielzeug: 'Schelmenspielzeug', seeleninstrument: 'Seeleninstrument',
   sippenchronik: 'Sippenchronik', zauberinstrument: 'Zauberinstrument', magierstab: 'Magierstab', zauberstecken: 'Zauberstecken',
}
const appKinds: ArtefactKind[] = ['magierstab', 'fluggeraet']

// Magische und magieaffine Hölzer and wooden tradition artefacts (AdK S. 305–312): the wood table, the artefact types,
// and making one (Holzbearbeitung Sammelprobe) or ordering one (about 375 S + material).
export function WoodWorkshop({ stats }: { stats: Stats }) {
   const language = useLanguageStore((state) => state.language)
   const reference = useHerbReference().data
   if (!reference) return null
   return <section className='overview-section'>
      <header className='section-heading'><TreeDeciduous size={19} /><div><p className='eyebrow'>AdK {t('S.', language)} 305–312</p>
         <h2>{t('Magic woods and tradition artefacts', language)}</h2></div></header>
      <p className='combat-note'>{t('The wood of a Magierstab or a witch\'s flying device changes its volume, AsP costs and checks while it is held. Pick the wood of a linked artefact on the Arcana tab; artefacts of other traditions are listed for reference.', language)}</p>
      <ArtefactOrder stats={stats} woods={reference.woods} objects={reference.artefactObjects} craft={reference.artefactCraft} />
      <ul className='herb-grid'>{reference.woods.map((wood) => <li key={wood.key}><WoodCard wood={wood} /></li>)}</ul>
      <details className='herb-more'>
         <summary>{t('Artefact types: interval and complexity (AdK S. 307)', language)}</summary>
         <div className='table-scroll'><table className='talent-table'>
            <thead><tr><th>{t('Artefact', language)}</th><th>{t('Interval', language)}</th><th>{t('Complexity', language)}</th><th>{t('Application', language)}</th></tr></thead>
            <tbody>{reference.artefactObjects.map((object) => <tr key={object.key}>
               <td lang='de' data-label={t('Artefact', language)}>{object.key}</td>
               <td data-label={t('Interval', language)}>{object.intervalHours} h</td>
               <td lang='de' data-label={t('Complexity', language)}>{object.complexity}{object.secretAp ? ` (${object.secretAp} AP)` : ''}</td>
               <td lang='de' data-label={t('Application', language)}>{object.application}</td>
            </tr>)}</tbody>
         </table></div>
         <p className='herb-note'>{t('Primitive: the talent is enough; simple: needs the application (usually a special ability); complex: also a Berufsgeheimnis. The book lists the Flöte as simple on S. 307 and complex on S. 311.', language)}</p>
      </details>
   </section>
}

function WoodCard({ wood }: { wood: Wood }) {
   const language = useLanguageStore((state) => state.language)
   const others = (Object.keys(kindLabels) as ArtefactKind[]).filter((kind) => !appKinds.includes(kind) && wood.reference[kind])
   return <article className='herb-card'>
      <header><h3 lang='de'>{wood.key}</h3><small>AdK {t('S.', language)} {wood.page}, 307–310</small></header>
      <dl className='herb-values'>
         <div><dt>{t('Herstellung-Probe', language)}</dt><dd>{signed(wood.craftModifier)}</dd></div>
         <div><dt>{t('Price per Stein', language)}</dt><dd>{new Intl.NumberFormat(language).format(wood.pricePerStone)} S</dd></div>
         <div><dt>{t('Affinities', language)}</dt><dd lang='de'>{wood.affinities.join(', ')}</dd></div>
      </dl>
      <p className='herb-note'>{wood.properties[language]}</p>
      <dl className='herb-effects'>
         {appKinds.map((kind) => <div key={kind}><dt lang='de'>{kindLabels[kind]}</dt><dd>{wood.reference[kind]?.[language] ?? '—'}</dd></div>)}
      </dl>
      {wood.note && <p className='herb-note'>{wood.note[language]}</p>}
      {others.length > 0 && <details className='herb-more'>
         <summary>{t('Other tradition artefacts', language)}</summary>
         <dl className='herb-effects'>{others.map((kind) => <div key={kind}><dt lang='de'>{kindLabels[kind]}</dt><dd>{wood.reference[kind]?.[language]}</dd></div>)}</dl>
      </details>}
   </article>
}

// source: Archiv der Kräuter, S. 306–308 (Holzbearbeitung Sammelprobe with 7 attempts, the wood's modifier; price per Stein;
// a commissioned artefact about 375 S + material, the agreed price may differ)
function ArtefactOrder({ stats, woods, objects, craft }: {
   stats: Stats; woods: Wood[]; objects: ArtefactObject[]; craft: { attempts: number; talent: string; commissionSurcharge: number }
}) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const craftable = objects.filter((object) => object.role)
   const [objectKey, setObjectKey] = useState(craftable[0]?.key ?? '')
   const [woodKey, setWoodKey] = useState(woods[0]?.key ?? '')
   const [priceDraft, setPriceDraft] = useState<string | null>(null)
   const object = craftable.find((entry) => entry.key === objectKey)
   const wood = woods.find((entry) => entry.key === woodKey)
   const order = useMutation({
      mutationFn: (input: WoodenArtefactInput) => woodenArtefact(stats._id, input),
      onSuccess: ({ stats: next }, input) => {
         queryClient.setQueryData(['stats', stats.charId], next)
         if (input.action === 'craft') {
            void queryClient.invalidateQueries({ queryKey: extendedChecksKey(stats._id) })
            toast.success(t('Sammelprobe started: roll it under Sammelproben on the Talents tab.', language))
         } else toast.success(t('The artefact lies in the inventory (Other).', language))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   if (!object || !wood) return null
   const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 })
   const material = materialPrice(wood, object.weight)
   const suggested = commissionPrice(wood, object.weight, craft.commissionSurcharge)
   const price = priceDraft === null ? suggested : Number(priceDraft)
   const priceValid = priceDraft === null || (priceDraft.trim() !== '' && Number.isFinite(price) && price >= 0)
   const talent = stats.talents.find((entry) => entry.key === craft.talent)?.value ?? 0
   return <div className='arcana-workshop wood-order'>
      <div className='arcana-workshop-grid'>
         <label className='field-group'><span>{t('Artefact', language)}</span>
            <select value={objectKey} onChange={(event) => setObjectKey(event.target.value)}>
               {craftable.map((entry) => <option key={entry.key} value={entry.key}>{entry.key}</option>)}
            </select></label>
         <label className='field-group'><span>{t('Wood', language)}</span>
            <select value={woodKey} onChange={(event) => { setWoodKey(event.target.value); setPriceDraft(null) }}>
               {woods.map((entry) => <option key={entry.key} value={entry.key}>{entry.key}</option>)}
            </select></label>
         <label className='field-group'><span>{t('Agreed price (S)', language)}</span>
            <input type='number' inputMode='decimal' min={0} step={0.01} value={priceDraft ?? String(suggested)}
               aria-describedby='wood-order-price-hint' onChange={(event) => setPriceDraft(event.target.value)} /></label>
      </div>
      <p className='combat-note' id='wood-order-price-hint'>
         {t('Make it: Holzbearbeitung (FW {value}) Sammelprobe, {attempts} attempts every {hours} hours, check {modifier}; the wood costs {material} S and is paid at the start.', language)
            .replace('{value}', String(talent)).replace('{attempts}', String(craft.attempts)).replace('{hours}', String(object.intervalHours))
            .replace('{modifier}', signed(wood.craftModifier)).replace('{material}', number.format(material))}
         <br />{t('Order it: about {surcharge} S + {material} S material = {price} S; enter another agreed price if needed.', language)
            .replace('{surcharge}', String(craft.commissionSurcharge)).replace('{material}', number.format(material)).replace('{price}', number.format(suggested))}
      </p>
      <div className='probe-asp-actions'>
         <button className='quiet-button' type='button' disabled={order.isPending}
            onClick={() => order.mutate({ action: 'craft', object: object.key, wood: wood.key })}>
            <Hammer size={15} aria-hidden='true' />{t('Start crafting ({price} S)', language).replace('{price}', number.format(material))}</button>
         <button className='primary-button' type='button' disabled={order.isPending || !priceValid}
            onClick={() => order.mutate({ action: 'commission', object: object.key, wood: wood.key, price })}>
            <ShoppingBag size={15} aria-hidden='true' />{t('Order ({price} S)', language).replace('{price}', number.format(priceValid ? price : suggested))}</button>
      </div>
      {!priceValid && <p className='field-error'>{t('Enter a price of 0 or more.', language)}</p>}
   </div>
}
