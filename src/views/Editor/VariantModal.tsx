import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import styles from './VariantModal.module.css'

export interface VariantItem {
  label: string
  content: string
}

export interface VariantResult {
  type: 'variants'
  variantType: 'audience' | 'product'
  items: VariantItem[]
}

interface Props {
  result: VariantResult
  onClose: () => void
  onUseSingle: (content: string) => void
}

export function VariantModal({ result, onClose, onUseSingle }: Props) {
  const navigate = useNavigate()
  const typeLabel = result.variantType === 'audience' ? 'audience' : 'product'

  function handleOpenAsCampaign() {
    onClose()
    navigate('/campaign/campaign-1')
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.title}>
              {result.items.length} {typeLabel} variants generated
            </span>
            <span className={styles.subtitle}>
              Choose one to use inline, or open as a campaign to manage them separately.
            </span>
          </div>
          <button className={styles.close} onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className={styles.variants}>
          {result.items.map((item, i) => (
            <div key={i} className={styles.variant}>
              <div className={styles.variantHeader}>
                <span className={styles.variantIndex}>{i + 1}</span>
                <span className={styles.variantLabel}>{item.label}</span>
                <button
                  className={styles.useBtn}
                  onClick={() => { onUseSingle(item.content); onClose() }}
                >
                  Use this
                </button>
              </div>
              <p className={styles.variantContent}>{item.content}</p>
            </div>
          ))}
        </div>

        <div className={styles.footer}>
          <button className={styles.campaignBtn} onClick={handleOpenAsCampaign}>
            Open as campaign
          </button>
          <button className={styles.cancelBtn} onClick={onClose}>
            Discard
          </button>
        </div>
      </div>
    </div>
  )
}
