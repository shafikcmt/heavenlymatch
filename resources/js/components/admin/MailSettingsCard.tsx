/// <reference path="../../types/ziggy.d.ts" />
import { useState } from 'react'
import { useForm, router } from '@inertiajs/react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'

export interface MailSettings {
  host: string
  port: string
  username: string
  encryption: string
  has_password: boolean
}

const field =
  'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'

export default function MailSettingsCard({ mail }: { mail: MailSettings }) {
  const { t } = useTranslation()
  const [testTo, setTestTo] = useState('')
  const [testing, setTesting] = useState(false)

  const { data, setData, put, processing, errors } = useForm({
    host: mail.host,
    port: mail.port || '587',
    username: mail.username,
    password: '',
    encryption: mail.encryption || 'tls',
  })

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    put(route('admin.settings.mail.update'), {
      preserveScroll: true,
      onSuccess: () => setData('password', ''),
    })
  }

  const sendTest = () => {
    setTesting(true)
    router.post(route('admin.settings.mail.test'), { to: testTo }, {
      preserveScroll: true,
      onFinish: () => setTesting(false),
    })
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-1 text-sm font-semibold text-slate-900">{t('admin', 'mail_title')}</h2>
      <p className="mb-4 text-xs text-slate-500">{t('admin', 'mail_hint')}</p>

      <form onSubmit={save} className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <label className="col-span-2 text-xs text-slate-600">
            {t('admin', 'mail_host')}
            <input className={field} value={data.host} placeholder="smtp.gmail.com"
              onChange={e => setData('host', e.target.value)} />
            {errors.host && <span className="text-red-600">{errors.host}</span>}
          </label>
          <label className="text-xs text-slate-600">
            {t('admin', 'mail_port')}
            <input className={field} value={data.port} inputMode="numeric"
              onChange={e => setData('port', e.target.value)} />
          </label>
        </div>
        <label className="block text-xs text-slate-600">
          {t('admin', 'mail_user')}
          <input className={field} value={data.username} autoComplete="off"
            onChange={e => setData('username', e.target.value)} />
        </label>
        <label className="block text-xs text-slate-600">
          {t('admin', 'mail_pass')}
          <input className={field} type="password" value={data.password} autoComplete="new-password"
            placeholder={mail.has_password ? t('admin', 'mail_pass_keep') : ''}
            onChange={e => setData('password', e.target.value)} />
        </label>
        <label className="block text-xs text-slate-600">
          {t('admin', 'mail_enc')}
          <select className={field} value={data.encryption} onChange={e => setData('encryption', e.target.value)}>
            <option value="tls">TLS (587)</option>
            <option value="ssl">SSL (465)</option>
            <option value="none">None</option>
          </select>
        </label>
        <Button type="submit" size="sm" isLoading={processing}>{t('admin', 'mail_save')}</Button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <label className="block text-xs text-slate-600">
          {t('admin', 'mail_test_to')}
          <input className={field} type="email" value={testTo} onChange={e => setTestTo(e.target.value)} />
        </label>
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={sendTest} isLoading={testing}>
          {t('admin', 'mail_test_btn')}
        </Button>
      </div>
    </section>
  )
}
