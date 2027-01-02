/// <reference path="../../types/ziggy.d.ts" />
import { useRef, useState } from 'react'
import { Head, router } from '@inertiajs/react'
import { useForm } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Upload, Trash2, CreditCard, ArrowRight } from 'lucide-react'
import { Link } from '@inertiajs/react'
import MailSettingsCard, { type MailSettings } from '@/components/admin/MailSettingsCard'

interface Props {
  settings: Record<string, string>
  mail: MailSettings
  gatewayCount: number
  mediaUrls: Record<string, string | null>
  appIcon: { url: string; is_custom: boolean }
  logo: string | null
  section: string
}

export default function Settings({ settings, mail, gatewayCount, mediaUrls, appIcon, logo, section }: Props) {
  const { t } = useTranslation()
  const show = (k: string) => section === k
  const NAV = ['general', 'verification', 'email', 'approval', 'payment', 'branding']

  const [uploadBusy, setUploadBusy] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const heroRef = useRef<HTMLInputElement>(null)
  const successRef = useRef<HTMLInputElement>(null)
  const testimonialRef = useRef<HTMLInputElement>(null)
  const appIconRef = useRef<HTMLInputElement>(null)
  const logoRef = useRef<HTMLInputElement>(null)

  const inputRefs: Record<string, React.RefObject<HTMLInputElement | null>> = {
    hero: heroRef,
    success: successRef,
    testimonial: testimonialRef,
    work_wedding: useRef<HTMLInputElement>(null),
    work_photography: useRef<HTMLInputElement>(null),
    work_decor: useRef<HTMLInputElement>(null),
    work_catering: useRef<HTMLInputElement>(null),
    work_car: useRef<HTMLInputElement>(null),
  }

  const uploadImage = (key: string) => {
    const ref = inputRefs[key]
    const file = ref?.current?.files?.[0]
    if (!file) return
    setUploadBusy(key)
    const fd = new FormData()
    fd.append('image', file)
    router.post(route('admin.settings.media.upload', { key }), fd, {
      onFinish: () => {
        setUploadBusy(null)
        if (ref?.current) ref.current.value = ''
      },
    })
  }

  const removeImage = (key: string) => {
    if (!confirm(t('admin', 'image_remove_btn') + '?')) return
    setUploadBusy(key)
    router.delete(route('admin.settings.media.remove', { key }), {
      onFinish: () => setUploadBusy(null),
    })
  }

  const uploadLogo = () => {
    const file = logoRef.current?.files?.[0]
    if (!file) return
    setUploadBusy('logo')
    const fd = new FormData()
    fd.append('image', file)
    router.post(route('admin.settings.logo.upload'), fd, {
      onFinish: () => {
        setUploadBusy(null)
        if (logoRef.current) logoRef.current.value = ''
      },
    })
  }

  const removeLogo = () => {
    if (!confirm(t('admin', 'image_remove_btn') + '?')) return
    setUploadBusy('logo')
    router.delete(route('admin.settings.logo.remove'), { onFinish: () => setUploadBusy(null) })
  }

  const uploadAppIcon = () => {
    const file = appIconRef.current?.files?.[0]
    if (!file) return
    setUploadBusy('app_icon')
    const fd = new FormData()
    fd.append('image', file)
    router.post(route('admin.settings.app-icon.upload'), fd, {
      onFinish: () => {
        setUploadBusy(null)
        if (appIconRef.current) appIconRef.current.value = ''
      },
    })
  }

  const { data, setData, put, processing, errors, recentlySuccessful } = useForm({
    settings: {
      general: {
        site_name:        settings['general.site_name'] ?? '',
        maintenance_mode: settings['general.maintenance_mode'] ?? '0',
        support_email:    settings['general.support_email'] ?? '',
      },
      notification: {
        mail_from_name:    settings['notification.mail_from_name'] ?? '',
        mail_from_address: settings['notification.mail_from_address'] ?? '',
      },
      social: {
        google_enabled:   settings['social.google_enabled'] ?? '1',
        facebook_enabled: settings['social.facebook_enabled'] ?? '1',
      },
      system: {
        profile_approval_required:   settings['system.profile_approval_required'] ?? '1',
        require_email_verification:  settings['system.require_email_verification'] ?? '1',
        require_phone_verification:  settings['system.require_phone_verification'] ?? '1',
        enable_membership_payment:   settings['system.enable_membership_payment'] ?? '1',
      },
      pricing: {
        chat_pass_price:      settings['pricing.chat_pass_price'] || '100',
        contact_single_price: settings['pricing.contact_single_price'] || '200',
      },
    },
  })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    put(route('admin.settings.update'))
  }

  return (
    <AdminLayout>
      <Head title={t('admin', 'settings_title')} />

      <div className="max-w-xl space-y-6">
        <h1 className="text-xl font-bold text-slate-900">{t('admin', 'settings_title')}</h1>

        <nav className="-mx-1 flex flex-wrap gap-1.5" aria-label={t('admin', 'settings_title')}>
          {NAV.map(k => (
            <Link
              key={k}
              href={route('admin.settings.index', { section: k })}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                section === k ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              {t('admin', `settings_nav_${k}`)}
            </Link>
          ))}
        </nav>

        <Link
          href={route('admin.tracking.index')}
          className="flex items-center justify-between rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm font-semibold text-primary-800 hover:bg-primary-100"
        >
          {t('admin', 'settings_nav_tracking')}
          <ArrowRight size={16} />
        </Link>

        {recentlySuccessful && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
            {t('admin', 'settings_saved')}
          </div>
        )}

        {show('email') && <MailSettingsCard mail={mail} />}

        {section !== 'branding' && (
        <form onSubmit={submit} className="space-y-6">
          {/* General settings */}
          {show('general') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              {t('admin', 'settings_group_general')}
            </h2>
            <div className="space-y-4">
              <FormField
                label={t('admin', 'settings_site_name')}
                error={errors['settings.general.site_name']}
              >
                <input
                  type="text"
                  value={data.settings.general.site_name}
                  onChange={e => setData('settings', { ...data.settings, general: { ...data.settings.general, site_name: e.target.value } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </FormField>

              <FormField
                label={t('admin', 'settings_support_email')}
                error={errors['settings.general.support_email']}
              >
                <input
                  type="email"
                  value={data.settings.general.support_email}
                  onChange={e => setData('settings', { ...data.settings, general: { ...data.settings.general, support_email: e.target.value } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </FormField>

              <FormField label={t('admin', 'settings_maintenance')}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      data.settings.general.maintenance_mode === '1' ? 'bg-red-500' : 'bg-slate-300'
                    }`}
                    onClick={() => setData('settings', {
                      ...data.settings,
                      general: {
                        ...data.settings.general,
                        maintenance_mode: data.settings.general.maintenance_mode === '1' ? '0' : '1',
                      },
                    })}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      data.settings.general.maintenance_mode === '1' ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="text-sm text-slate-600">
                    {data.settings.general.maintenance_mode === '1' ? 'On' : 'Off'}
                  </span>
                </label>
              </FormField>
            </div>
          </section>
          )}

          {/* Biodata Approval Control */}
          {show('approval') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {t('admin', 'settings_group_biodata_approval')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_biodata_approval_desc')}</p>
            <FormField label={t('admin', 'settings_require_biodata_approval')}>
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    data.settings.system.profile_approval_required === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  onClick={() => setData('settings', {
                    ...data.settings,
                    system: {
                      ...data.settings.system,
                      profile_approval_required: data.settings.system.profile_approval_required === '1' ? '0' : '1',
                    },
                  })}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    data.settings.system.profile_approval_required === '1' ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </div>
                <span className="text-sm text-slate-600">
                  {data.settings.system.profile_approval_required === '1'
                    ? t('admin', 'settings_approval_enabled')
                    : t('admin', 'settings_approval_disabled')}
                </span>
              </label>
            </FormField>
          </section>
          )}

          {/* User Verification Control */}
          {show('verification') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {t('admin', 'settings_group_verification')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_verification_desc')}</p>
            <div className="space-y-4">
              <FormField label={t('admin', 'settings_require_email_verification')}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      data.settings.system.require_email_verification === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                    onClick={() => setData('settings', {
                      ...data.settings,
                      system: {
                        ...data.settings.system,
                        require_email_verification: data.settings.system.require_email_verification === '1' ? '0' : '1',
                      },
                    })}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      data.settings.system.require_email_verification === '1' ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="text-sm text-slate-600">
                    {data.settings.system.require_email_verification === '1'
                      ? t('admin', 'settings_verification_enabled')
                      : t('admin', 'settings_verification_disabled')}
                  </span>
                </label>
              </FormField>

              <FormField label={t('admin', 'settings_require_phone_verification')}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      data.settings.system.require_phone_verification === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                    onClick={() => setData('settings', {
                      ...data.settings,
                      system: {
                        ...data.settings.system,
                        require_phone_verification: data.settings.system.require_phone_verification === '1' ? '0' : '1',
                      },
                    })}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      data.settings.system.require_phone_verification === '1' ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="text-sm text-slate-600">
                    {data.settings.system.require_phone_verification === '1'
                      ? t('admin', 'settings_verification_enabled')
                      : t('admin', 'settings_verification_disabled')}
                  </span>
                </label>
              </FormField>
            </div>
          </section>
          )}

          {/* Email notification settings */}
          {show('email') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              {t('admin', 'settings_group_notification')}
            </h2>
            <div className="space-y-4">
              <FormField
                label={t('admin', 'settings_mail_from_name')}
                error={errors['settings.notification.mail_from_name']}
              >
                <input
                  type="text"
                  value={data.settings.notification.mail_from_name}
                  onChange={e => setData('settings', { ...data.settings, notification: { ...data.settings.notification, mail_from_name: e.target.value } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </FormField>

              <FormField
                label={t('admin', 'settings_mail_from_address')}
                error={errors['settings.notification.mail_from_address']}
              >
                <input
                  type="email"
                  value={data.settings.notification.mail_from_address}
                  onChange={e => setData('settings', { ...data.settings, notification: { ...data.settings.notification, mail_from_address: e.target.value } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </FormField>
            </div>
          </section>
          )}

          {/* Membership Payment Control — master switch */}
          {show('payment') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {t('admin', 'settings_group_payment_control')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_payment_control_desc')}</p>
            <FormField label={t('admin', 'enable_membership_payment_label')}>
              <label className="flex items-center gap-3 cursor-pointer">
                <Toggle
                  on={data.settings.system.enable_membership_payment === '1'}
                  onToggle={() => setData('settings', {
                    ...data.settings,
                    system: {
                      ...data.settings.system,
                      enable_membership_payment: data.settings.system.enable_membership_payment === '1' ? '0' : '1',
                    },
                  })}
                />
                <span className="text-sm text-slate-600">
                  {data.settings.system.enable_membership_payment === '1'
                    ? t('admin', 'settings_payment_enabled')
                    : t('admin', 'settings_payment_disabled')}
                </span>
              </label>
              <p className="mt-2 text-xs text-slate-400">{t('admin', 'enable_membership_payment_hint')}</p>
            </FormField>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
              {(['chat_pass_price', 'contact_single_price'] as const).map(k => (
                <FormField key={k} label={t('admin', `settings_${k}`)}>
                  <input
                    type="number" min={1} inputMode="numeric"
                    value={data.settings.pricing[k]}
                    onChange={e => setData('settings', { ...data.settings, pricing: { ...data.settings.pricing, [k]: e.target.value } })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                  />
                  <p className="mt-1 text-xs text-slate-400">{t('admin', `settings_${k}_hint`)}</p>
                </FormField>
              ))}
            </div>
          </section>
          )}

          {/* Payment gateways — managed on a dedicated page */}
          {show('payment') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {t('admin', 'settings_group_payment')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_payment_summary_desc')}</p>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200">
                  <CreditCard size={18} className="text-primary-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">{t('admin', 'settings_group_payment')}</p>
                  <p className="text-xs text-slate-400">
                    {t('admin', 'settings_payment_active_count').replace(':count', String(gatewayCount))}
                  </p>
                </div>
              </div>
              <Link href={route('admin.payment-gateways.index')}>
                <Button type="button" variant="outline" size="sm">
                  {t('admin', 'settings_manage_gateways')} <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </section>
          )}

          {/* Social login settings */}
          {show('general') && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {t('admin', 'settings_group_social')}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_social_desc')}</p>
            <div className="space-y-4">
              <FormField label={t('admin', 'settings_social_google')}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      data.settings.social.google_enabled === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                    onClick={() => setData('settings', {
                      ...data.settings,
                      social: { ...data.settings.social, google_enabled: data.settings.social.google_enabled === '1' ? '0' : '1' },
                    })}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      data.settings.social.google_enabled === '1' ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="text-sm text-slate-600">
                    {data.settings.social.google_enabled === '1' ? t('admin', 'status_active') : 'Off'}
                  </span>
                </label>
              </FormField>

              <FormField label={t('admin', 'settings_social_facebook')}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      data.settings.social.facebook_enabled === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                    onClick={() => setData('settings', {
                      ...data.settings,
                      social: { ...data.settings.social, facebook_enabled: data.settings.social.facebook_enabled === '1' ? '0' : '1' },
                    })}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      data.settings.social.facebook_enabled === '1' ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="text-sm text-slate-600">
                    {data.settings.social.facebook_enabled === '1' ? t('admin', 'status_active') : 'Off'}
                  </span>
                </label>
              </FormField>
            </div>
          </section>
          )}

          <Button type="submit" isLoading={processing} className="w-full">
            {t('common', 'save') || 'Save Settings'}
          </Button>
        </form>
        )}

        {/* Homepage images — separate from PUT form */}
        {show('branding') && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 mt-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            {t('admin', 'settings_group_homepage')}
          </h2>
          <div className="space-y-6">
            {([
              { key: 'hero',        labelKey: 'settings_hero_image' },
              { key: 'success',     labelKey: 'settings_success_image' },
              { key: 'testimonial', labelKey: 'settings_testimonial_image' },
              { key: 'work_wedding', labelKey: 'settings_work_wedding' },
              { key: 'work_photography', labelKey: 'settings_work_photography' },
              { key: 'work_decor', labelKey: 'settings_work_decor' },
              { key: 'work_catering', labelKey: 'settings_work_catering' },
              { key: 'work_car', labelKey: 'settings_work_car' },
            ] as const).map(({ key, labelKey }) => (
              <div key={key}>
                <p className="text-sm font-medium text-slate-700 mb-2">{t('admin', labelKey)}</p>
                {mediaUrls[key] ? (
                  <div className="flex items-start gap-3">
                    <img
                      src={mediaUrls[key]!}
                      alt=""
                      className="h-16 w-24 object-cover rounded-lg border border-slate-200"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                    <button
                      type="button"
                      disabled={uploadBusy === key}
                      onClick={() => removeImage(key)}
                      className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      {t('admin', 'image_remove_btn')}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic mb-2">{t('admin', 'no_image_uploaded')}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <input
                    ref={inputRefs[key] as React.RefObject<HTMLInputElement>}
                    type="file"
                    accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
                    className="block text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 hover:file:bg-slate-100 file:cursor-pointer"
                  />
                  <button
                    type="button"
                    disabled={uploadBusy === key}
                    onClick={() => uploadImage(key)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
                  >
                    <Upload size={13} />
                    {uploadBusy === key ? '…' : t('admin', 'image_upload_btn')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* Site logo — shown in headers, sidebars, login and footer */}
        {show('branding') && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 mt-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">{t('admin', 'settings_group_logo')}</h2>
          <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_logo_hint')}</p>
          <div className="flex items-start gap-3">
            <div className="flex h-16 w-32 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
              {logo ? <img src={logo} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-[10px] text-slate-400">—</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="block text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 hover:file:bg-slate-100 file:cursor-pointer"
              />
              <button
                type="button"
                disabled={uploadBusy === 'logo'}
                onClick={uploadLogo}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
              >
                <Upload size={13} />
                {uploadBusy === 'logo' ? '…' : t('admin', 'image_upload_btn')}
              </button>
              {logo && (
                <button type="button" disabled={uploadBusy === 'logo'} onClick={removeLogo} className="text-xs font-semibold text-red-600 hover:underline">
                  {t('admin', 'image_remove_btn')}
                </button>
              )}
            </div>
          </div>
        </section>
        )}

        {/* App icon (PWA) — regenerates /icons/*.png on upload, no code deploy */}
        {show('branding') && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 mt-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">
            {t('admin', 'settings_group_app_icon')}
          </h2>
          <p className="text-xs text-slate-400 mb-4">{t('admin', 'settings_app_icon_hint')}</p>

          <div className="flex items-start gap-3">
            <img
              src={appIcon.url}
              alt=""
              className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
              onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden' }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={appIconRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="block text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50 hover:file:bg-slate-100 file:cursor-pointer"
              />
              <button
                type="button"
                disabled={uploadBusy === 'app_icon'}
                onClick={uploadAppIcon}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
              >
                <Upload size={13} />
                {uploadBusy === 'app_icon' ? '…' : t('admin', 'image_upload_btn')}
              </button>
            </div>
          </div>

          {/* PWA manifest cache caveat — expected behaviour, not a bug */}
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            {t('admin', 'settings_app_icon_cache_note')}
          </p>
        </section>
        )}
      </div>
    </AdminLayout>
  )
}

function Toggle({
  on,
  onToggle,
  onColor = 'bg-emerald-500',
}: {
  on: boolean
  onToggle: () => void
  onColor?: string
}) {
  return (
    <div
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${on ? onColor : 'bg-slate-300'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
    </div>
  )
}

function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
