import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { ClipboardCheck, Copy } from 'lucide-react'
import Modal from './Modal'
import { Button, LinkButton } from './ui'
import { toast } from '../store/toast'

interface Props {
  eventName: string
  link: string
  // Where "Open event" goes.
  eventPath: string
  onClose: () => void
}

// Shown once an event's registration link has been created: tells the organiser a new Applications menu has been switched on
// for collecting applications, and hands them the link to share.
export default function ApplicationsEnabledModal({ eventName, link, eventPath, onClose }: Props) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 320, color: { dark: '#10201B', light: '#FFFFFF' } }).then(setQr, () => setQr(''))
  }, [link])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy', 'Select the link and copy it yourself.')
    }
  }

  return (
    <Modal
      title="Applications is now on your menu"
      description={`${eventName} is ready to collect candidate applications. Share the link below, then approve or reject each one from the new Applications menu.`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Link to={eventPath} onClick={onClose} className="text-sm font-semibold text-brand hover:underline">
            Open {eventName}
          </Link>
          <LinkButton to="/applications" onClick={onClose} className="min-h-11 gap-2">
            <ClipboardCheck size={18} strokeWidth={1.8} aria-hidden="true" />
            Go to Applications
          </LinkButton>
        </>
      }
    >
      <div className="flex flex-wrap items-start gap-6 pb-4 pt-1">
        <div className="min-w-[260px] flex-1 space-y-4">
          <div>
            <div className="mb-1.5 text-sm font-semibold">Registration link</div>
            <div className="flex flex-wrap gap-2">
              <input readOnly aria-label="Registration link" value={link} onFocus={(e) => e.currentTarget.select()} className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-field bg-ground px-3 text-sm font-semibold" />
              <Button variant="secondary" onClick={copy} className="min-h-11 gap-2">
                <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
                Copy
              </Button>
            </div>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-muted">
            <li>Aspirants confirm their phone number with a code before they can apply.</li>
            <li>You and your electoral commission see every application in one place.</li>
            <li>Approving adds them to the ballot and texts them their voting code.</li>
          </ul>
        </div>
        {qr && (
          <div className="mx-auto shrink-0 rounded-[14px] border border-line p-3">
            <img src={qr} alt="QR code for the registration link" width={160} height={160} />
          </div>
        )}
      </div>
    </Modal>
  )
}
