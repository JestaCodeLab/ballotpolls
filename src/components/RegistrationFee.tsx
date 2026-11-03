import { APPLICATION_FEES_ENABLED } from '../lib/registration'
import { ghs } from '../lib/format'
import { Input } from './ui'

const PRESETS = [0, 10, 20, 50, 100]

// The application fee: Free or an amount. It is fixed when the link is created. While fees cannot be collected yet, only Free
// can be chosen and the rest say why.
export default function RegistrationFee({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-[15px] font-semibold">Application fee</legend>
      <p className="mb-3 mt-1 text-sm leading-relaxed text-muted">
        {APPLICATION_FEES_ENABLED
          ? 'Aspirants pay it by mobile money when they apply. It cannot change after the link is created.'
          : 'Fees will be available once online checkout is live, so registration is free for now.'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => {
          const off = p > 0 && !APPLICATION_FEES_ENABLED
          return (
            <button
              key={p}
              type="button"
              aria-pressed={value === p}
              disabled={off}
              title={off ? 'Available with online checkout' : undefined}
              onClick={() => onChange(p)}
              className={`min-h-11 rounded-[10px] border-2 px-[18px] text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${value === p ? 'border-brand bg-brand-tint text-[#0b5a43]' : 'border-field bg-white'}`}
            >
              {p === 0 ? 'Free' : ghs(p).replace('.00', '')}
            </button>
          )
        })}
      </div>
      {APPLICATION_FEES_ENABLED && (
        <div className="mt-3 max-w-[220px]">
          <Input label="Amount in GHS" type="number" min="0" step="1" value={String(value)} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
        </div>
      )}
    </fieldset>
  )
}
