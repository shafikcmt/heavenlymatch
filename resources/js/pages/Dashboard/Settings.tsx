/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, router, usePage, useForm } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { RadioCard } from '@/components/ui/RadioCard'
import { useTranslation } from '@/lib/i18n'
import {
  CheckCircle, AlertCircle, Shield, Lock, Trash2, UserCog, EyeOff, Ban, XCircle,
  LogOut, ChevronRight, UserCheck,
} from 'lucide-react'
import type { PageProps } from '@/types'

interface UserSettings {
  name: string
  email: string
  mobile?: string
  platform_mode: 'general' | 'islamic'
  photo_visibility: 'public' | 'members_only' | 'blurred' | null
  account_status: string
  registration_id: string
  preferred_language: 'en' | 'bn'
  is_deactivated: boolean
}

interface Listed { registration_id: string; name: string; since?: string }

type Section = 'account' | 'privacy' | 'blocked' | 'ignored' | 'password' | 'visibility' | 'delete'

interface Props { user: UserSettings; section: Section | null; blocked: Listed[]; ignored: Listed[] }

export default function Settings({ user, section, blocked, ignored }: Props) {
  const { t } = useTranslation()
  const { flash } = usePage<PageProps>().props
  // On mobile with no section selected we show the menu; on desktop default to Account.
  const active: Section = section ?? 'account'

  const profileForm = useForm({
    name:               user.name,
    mobile:             user.mobile ?? '',
    platform_mode:      user.platform_mode,
    photo_visibility:   user.photo_visibility,
    preferred_language: user.preferred_language,
  })

  const passwordForm = useForm({
    current_password:      '',
    password:              '',
    password_confirmation: '',
  })

  const deleteForm = useForm({ password: '' })

  const go = (k: Section) => route('settings.index', { section: k })

  const menu: { key: Section; icon: React.ReactNode; danger?: boolean }[] = [
    { key: 'account',    icon: <UserCog size={20} /> },
    { key: 'privacy',    icon: <Shield size={20} /> },
    { key: 'blocked',    icon: <Ban size={20} /> },
    { key: 'ignored',    icon: <XCircle size={20} /> },
    { key: 'password',   icon: <Lock size={20} /> },
    { key: 'visibility', icon: <EyeOff size={20} /> },
    { key: 'delete',     icon: <Trash2 size={20} />, danger: true },
  ]

  return (
    <AppLayout>
      <Head title={t('settings', 'title')} />

      <div className="max-w-5xl mx-auto px-4 py-6 md:py-8">

        <div className="mb-5 flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('settings', 'title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5 hidden sm:block">{t('settings', 'page_subtitle')}</p>
          </div>
        </div>

        <div className="md:grid md:grid-cols-[17rem_1fr] md:gap-6 items-start">

          {/* ── Menu ── */}
          <nav className={`hidden md:block rounded-2xl border border-slate-200 bg-white overflow-hidden mb-6 md:mb-0 md:sticky md:top-20`}>
            {menu.map(m => {
              const on = active === m.key
              return (
                <Link
                  key={m.key}
                  href={go(m.key)}
                  className={`flex items-center gap-3.5 px-4 py-3.5 border-b border-slate-100 transition-colors ${
                    on ? 'md:bg-primary-50 md:text-primary-700' : 'hover:bg-slate-50'
                  } ${m.danger ? 'text-red-600' : 'text-slate-800'}`}
                >
                  <span className={m.danger ? 'text-red-500' : 'text-slate-500'}>{m.icon}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-medium leading-tight">{t('settings', `menu_${m.key}`)}</span>
                    <span className="block text-xs text-slate-400 mt-0.5 truncate">{t('settings', `menu_subtitle_${m.key}`)}</span>
                  </span>
                  <ChevronRight size={16} className="text-slate-300 md:hidden" />
                </Link>
              )
            })}
            <button
              type="button"
              onClick={() => { if (confirm(t('settings', 'logout_confirm'))) router.post(route('logout')) }}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left text-slate-800 hover:bg-slate-50"
            >
              <span className="text-slate-500"><LogOut size={20} /></span>
              <span className="text-[15px] font-medium">{t('settings', 'menu_logout')}</span>
            </button>
          </nav>

          {/* ── Content ── */}
          <div className="space-y-6 min-w-0">

        {user.is_deactivated && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
            <EyeOff size={18} className="text-amber-600 shrink-0" />
            <p className="text-sm text-amber-800 flex-1">{t('settings', 'hidden_banner')}</p>
            <button onClick={() => router.post(route('settings.visibility'), { action: 'show' })} className="text-sm font-semibold text-amber-900 underline">
              {t('settings', 'show_profile')}
            </button>
          </div>
        )}

        {flash.success && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <CheckCircle size={18} className="text-emerald-600 shrink-0" />
            <p className="text-sm text-emerald-800">{flash.success}</p>
          </div>
        )}
        {flash.error && (
          <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertCircle size={18} className="text-red-600 shrink-0" />
            <p className="text-sm text-red-800">{flash.error}</p>
          </div>
        )}

        {/* ── Account Tab ── */}
        {active === 'account' && (
          <form
            onSubmit={e => { e.preventDefault(); profileForm.put(route('settings.profile')) }}
            className="space-y-5"
          >
            {/* Account information */}
            <Section title={t('settings', 'section_account')}>
              {/* Member ID + status (read-only display) */}
              <div className="grid grid-cols-2 gap-4">
                <ReadonlyField label={t('settings', 'registration_id_label')} value={user.registration_id} />
                <ReadonlyField label={t('settings', 'account_status_label')} value={user.account_status} />
              </div>

              <Input
                label={t('settings', 'full_name')}
                value={profileForm.data.name}
                onChange={e => profileForm.setData('name', e.target.value)}
                error={profileForm.errors.name}
                required
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('settings', 'email')}
                </label>
                <input
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed"
                />
                <p className="mt-1 text-xs text-slate-400">{t('settings', 'email_readonly_hint')}</p>
              </div>

              <Input
                label={t('settings', 'mobile_number')}
                value={profileForm.data.mobile}
                onChange={e => profileForm.setData('mobile', e.target.value)}
                error={profileForm.errors.mobile}
                placeholder={t('settings', 'mobile_placeholder')}
              />
            </Section>

            {/* Language preference */}
            <Section title={t('settings', 'section_language')}>
              <div className="grid grid-cols-2 gap-3">
                {(['en', 'bn'] as const).map(lang => (
                  <RadioCard
                    key={lang}
                    name="preferred_language"
                    value={lang}
                    checked={profileForm.data.preferred_language === lang}
                    onChange={() => profileForm.setData('preferred_language', lang)}
                    label={lang === 'en' ? t('settings', 'language_en') : t('settings', 'language_bn')}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-400">{t('settings', 'language_save_hint')}</p>
            </Section>

            {/* Platform mode */}
            <Section title={t('settings', 'section_platform')}>
              <div className="grid grid-cols-2 gap-3">
                {([
                  { value: 'general', label: t('settings', 'platform_general'), desc: t('settings', 'platform_general_desc') },
                  { value: 'islamic', label: t('settings', 'platform_islamic'), desc: t('settings', 'platform_islamic_desc') },
                ] as const).map(m => (
                  <RadioCard
                    key={m.value}
                    name="platform_mode"
                    value={m.value}
                    checked={profileForm.data.platform_mode === m.value}
                    onChange={() => profileForm.setData('platform_mode', m.value)}
                    label={m.label}
                    description={m.desc}
                  />
                ))}
              </div>
            </Section>

            <Button
              type="submit"
              isLoading={profileForm.processing}
              disabled={profileForm.processing}
              className="w-full"
            >
              {t('settings', 'save_account')}
            </Button>
          </form>
        )}

        {/* ── Privacy ── */}
        {active === 'privacy' && (
          <form
            onSubmit={e => { e.preventDefault(); profileForm.put(route('settings.profile')) }}
            className="space-y-5"
          >
            <p className="text-sm text-slate-500">{t('settings', 'privacy_desc')}</p>
            {/* Photo privacy */}
            <Section title={t('settings', 'section_photo')}>
              {!profileForm.data.photo_visibility && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 mb-2" role="alert">
                  <Shield size={15} className="text-red-600 mt-0.5 shrink-0" />
                  <p className="text-xs font-medium text-red-700">{t('settings', 'photo_visibility_unchosen')}</p>
                </div>
              )}
              <div className="flex flex-col gap-2">
                {([
                  { value: 'public',       label: t('settings', 'photo_vis_public'),   desc: t('settings', 'photo_vis_public_desc') },
                  { value: 'members_only', label: t('settings', 'photo_vis_members'),  desc: t('settings', 'photo_vis_members_desc') },
                  { value: 'blurred',      label: t('settings', 'photo_vis_blurred'),  desc: t('settings', 'photo_vis_blurred_desc') },
                ] as const).map(v => (
                  <RadioCard
                    key={v.value}
                    name="photo_visibility"
                    value={v.value}
                    checked={profileForm.data.photo_visibility === v.value}
                    onChange={() => profileForm.setData('photo_visibility', v.value)}
                    label={v.label}
                    description={v.desc}
                  />
                ))}
              </div>

              {profileForm.errors.photo_visibility && (
                <p className="mt-2 text-xs font-medium text-red-600" role="alert">{t('settings', 'photo_visibility_unchosen')}</p>
              )}

              {profileForm.data.platform_mode === 'islamic' && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 mt-2">
                  <Shield size={15} className="text-emerald-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-emerald-800">{t('settings', 'photo_privacy_notice')}</p>
                </div>
              )}
            </Section>

            <Button type="submit" isLoading={profileForm.processing} disabled={profileForm.processing} className="w-full">
              {t('settings', 'save_account')}
            </Button>
          </form>
        )}

        {/* ── Blocked / Ignored ── */}
        {active === 'blocked' && (
          <ProfileList title={t('settings', 'blocked_title')} desc={t('settings', 'blocked_desc')} empty={t('settings', 'blocked_empty')}
            items={blocked} action={t('settings', 'unblock')} sinceLabel={t('settings', 'blocked_since')} />
        )}
        {active === 'ignored' && (
          <ProfileList title={t('settings', 'ignored_title')} desc={t('settings', 'ignored_desc')} empty={t('settings', 'ignored_empty')}
            items={ignored} action={t('settings', 'unignore')} sinceLabel={t('settings', 'blocked_since')} />
        )}

        {/* ── Deactivate / hide ── */}
        {active === 'visibility' && (
          <Section title={t('settings', 'visibility_title')}>
            <div className={`flex items-center gap-3 rounded-xl px-4 py-3 ${user.is_deactivated ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
              {user.is_deactivated ? <EyeOff size={18} /> : <UserCheck size={18} />}
              <span className="text-sm font-semibold">
                {user.is_deactivated ? t('settings', 'visibility_status_hidden') : t('settings', 'visibility_status_active')}
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{t('settings', 'visibility_desc')}</p>
            {user.is_deactivated ? (
              <Button className="w-full" onClick={() => router.post(route('settings.visibility'), { action: 'show' })}>
                {t('settings', 'show_profile')}
              </Button>
            ) : (
              <Button variant="outline" className="w-full" onClick={() => { if (confirm(t('settings', 'hide_confirm'))) router.post(route('settings.visibility'), { action: 'hide' }) }}>
                {t('settings', 'hide_profile')}
              </Button>
            )}
          </Section>
        )}

        {/* ── Password Tab ── */}
        {active === 'password' && (
          <form
            onSubmit={e => {
              e.preventDefault()
              passwordForm.put(route('settings.password'), {
                onSuccess: () => passwordForm.reset(),
              })
            }}
            className="space-y-5"
          >
            <Section title={t('settings', 'section_password')}>
              <Input
                label={t('settings', 'current_password')}
                type="password"
                value={passwordForm.data.current_password}
                onChange={e => passwordForm.setData('current_password', e.target.value)}
                error={passwordForm.errors.current_password}
                required
              />
              <Input
                label={t('settings', 'new_password')}
                type="password"
                value={passwordForm.data.password}
                onChange={e => passwordForm.setData('password', e.target.value)}
                error={passwordForm.errors.password}
                required
                placeholder={t('settings', 'new_password_placeholder')}
              />
              <Input
                label={t('settings', 'confirm_password')}
                type="password"
                value={passwordForm.data.password_confirmation}
                onChange={e => passwordForm.setData('password_confirmation', e.target.value)}
                error={passwordForm.errors.password_confirmation}
                required
              />

              <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <Shield size={15} className="text-slate-400 mt-0.5 shrink-0" />
                <p className="text-xs text-slate-500">{t('settings', 'security_notice')}</p>
              </div>
            </Section>

            <Button
              type="submit"
              isLoading={passwordForm.processing}
              disabled={passwordForm.processing}
              className="w-full"
            >
              {t('settings', 'update_password')}
            </Button>
          </form>
        )}

        {/* ── Danger Zone Tab ── */}
        {active === 'delete' && (
          <form
            onSubmit={e => { e.preventDefault(); deleteForm.delete(route('settings.delete')) }}
            className="space-y-5"
          >
            <div className="rounded-2xl border border-red-200 bg-white p-6 space-y-4">
              <h2 className="text-base font-bold text-red-700">{t('settings', 'section_danger')}</h2>

              <p className="text-sm text-slate-600">{t('settings', 'delete_hint')}</p>
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5">
                <AlertCircle size={15} className="text-red-500 mt-0.5 shrink-0" />
                <p className="text-xs text-red-700">{t('settings', 'danger_warning')}</p>
              </div>

              <Input
                label={t('settings', 'danger_confirm_label')}
                type="password"
                value={deleteForm.data.password}
                onChange={e => deleteForm.setData('password', e.target.value)}
                error={deleteForm.errors.password}
                required
              />

              <Button
                type="submit"
                variant="destructive"
                isLoading={deleteForm.processing}
                disabled={deleteForm.processing || deleteForm.data.password.length < 1}
                className="w-full"
              >
                {t('settings', 'delete_account_btn')}
              </Button>
            </div>

            <p className="text-center text-xs text-slate-400">{t('settings', 'privacy_protected')}</p>
          </form>
        )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function ProfileList({ title, desc, empty, items, action, sinceLabel }: {
  title: string; desc: string; empty: string; items: Listed[]; action: string; sinceLabel: string
}) {
  return (
    <Section title={title}>
      <p className="text-sm text-slate-500">{desc}</p>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">{empty}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map(i => (
            <li key={i.registration_id} className="flex items-center gap-3 py-3">
              <div className="h-10 w-10 rounded-full bg-primary-100 text-primary-700 grid place-items-center font-bold shrink-0">
                {i.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-800 truncate">{i.registration_id}</p>
                {i.since && <p className="text-xs text-slate-400">{sinceLabel}: {i.since}</p>}
              </div>
              <button
                onClick={() => router.delete(route('settings.unmark', i.registration_id), { preserveScroll: true })}
                className="text-sm font-medium text-primary-700 border border-primary-200 rounded-lg px-3 py-1.5 hover:bg-primary-50"
              >
                {action}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
      <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">{title}</h2>
      {children}
    </div>
  )
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
      <p className="text-sm font-semibold text-slate-800 bg-slate-50 rounded-xl px-3 py-2">{value}</p>
    </div>
  )
}
