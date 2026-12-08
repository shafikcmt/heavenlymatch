/// <reference path="../../../types/ziggy.d.ts" />
import { Head, Link, useForm } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ArrowLeft, Plus, X } from 'lucide-react'

interface Plan {
  id: number | null
  name: string
  slug: string
  duration_months: number
  price: number
  currency: string | null
  features: string[] | null
  contact_view_limit: number
  message_limit: number
  shortlist_limit: number
  profile_boost_hours: number
  can_see_photos: boolean
  can_send_interest: boolean
  priority_placement: boolean
  family_support: boolean
  allow_carryover: boolean
  badge: string | null
  color_hex: string | null
  is_popular: boolean
  is_active: boolean
  sort_order: number
}

interface Props {
  plan: Plan | null
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function makeSlug(name: string, months: number): string {
  return slugify(`${name}-${months}-months`)
}

export default function MembershipPlanForm({ plan }: Props) {
  const { t } = useTranslation()
  const isEdit = !!plan?.id
  const [slugTouched, setSlugTouched] = useState(isEdit)

  const { data, setData, post, put, processing, errors } = useForm({
    name:                plan?.name ?? '',
    slug:                plan?.slug ?? '',
    duration_months:     plan?.duration_months ?? 3,
    price:               plan?.price ?? 0,
    currency:            plan?.currency ?? 'BDT',
    features:            plan?.features ?? [],
    contact_view_limit:  plan?.contact_view_limit ?? 0,
    message_limit:       plan?.message_limit ?? 0,
    shortlist_limit:     plan?.shortlist_limit ?? 50,
    profile_boost_hours: plan?.profile_boost_hours ?? 0,
    can_see_photos:      plan?.can_see_photos ?? true,
    can_send_interest:   plan?.can_send_interest ?? true,
    priority_placement:  plan?.priority_placement ?? false,
    family_support:      plan?.family_support ?? false,
    allow_carryover:     plan?.allow_carryover ?? true,
    badge:               plan?.badge ?? '',
    color_hex:           plan?.color_hex ?? '#4F46E5',
    is_popular:          plan?.is_popular ?? false,
    is_active:           plan?.is_active ?? true,
    sort_order:          plan?.sort_order ?? 0,
  })

  // Keep the slug auto-generated from name + duration until the admin edits it.
  function autoSlug(next: { name?: string; duration_months?: number }) {
    if (slugTouched) return
    const name = next.name ?? data.name
    const months = next.duration_months ?? data.duration_months
    setData('slug', makeSlug(name, months))
  }

  function setFeature(i: number, value: string) {
    setData('features', data.features.map((f, idx) => (idx === i ? value : f)))
  }
  function addFeature() { setData('features', [...data.features, '']) }
  function removeFeature(i: number) { setData('features', data.features.filter((_, idx) => idx !== i)) }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (isEdit) put(route('admin.membership-plans.update', plan!.id!))
    else post(route('admin.membership-plans.store'))
  }

  return (
    <AdminLayout>
      <Head title={isEdit ? t('admin', 'plan_edit_title') : t('admin', 'plan_create_title')} />

      <div className="max-w-2xl space-y-5">
        <Link href={route('admin.membership-plans.index')} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft size={15} /> {t('admin', 'plans_back')}
        </Link>
        <h1 className="text-xl font-bold text-slate-900">
          {isEdit ? t('admin', 'plan_edit_title') : t('admin', 'plan_create_title')}
        </h1>

        <form onSubmit={submit} className="space-y-6">
          {/* Section 1 — Basic Info */}
          <Section title={t('admin', 'plan_section_basic')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('admin', 'plan_field_name')}
                value={data.name}
                onChange={e => { setData('name', e.target.value); autoSlug({ name: e.target.value }) }}
                error={errors.name}
                required
              />
              <Input
                label={t('admin', 'plan_field_slug')}
                value={data.slug}
                onChange={e => { setSlugTouched(true); setData('slug', slugify(e.target.value)) }}
                error={errors.slug}
                helperText={t('admin', 'plan_field_slug_hint')}
              />
              <Input
                label={t('admin', 'plan_field_duration')}
                type="number"
                min={1}
                max={60}
                value={String(data.duration_months)}
                onChange={e => { const v = Number(e.target.value) || 1; setData('duration_months', v); autoSlug({ duration_months: v }) }}
                error={errors.duration_months}
                required
              />
              <Input
                label={t('admin', 'plan_field_price')}
                type="number"
                min={0}
                step="0.01"
                value={String(data.price)}
                onChange={e => setData('price', Number(e.target.value) || 0)}
                error={errors.price}
                required
              />
              <Input
                label={t('admin', 'plan_field_currency')}
                value={data.currency}
                onChange={e => setData('currency', e.target.value)}
                error={errors.currency}
                placeholder="BDT"
              />
              <Input
                label={t('admin', 'plan_field_sort_order')}
                type="number"
                min={0}
                value={String(data.sort_order)}
                onChange={e => setData('sort_order', Number(e.target.value) || 0)}
                error={errors.sort_order}
              />
            </div>
          </Section>

          {/* Section 2 — Limits & Quotas */}
          <Section title={t('admin', 'plan_section_limits')}>
            <p className="mb-3 text-xs text-slate-400">{t('admin', 'plan_limit_hint')}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('admin', 'plan_field_contact_limit')} type="number" min={0}
                value={String(data.contact_view_limit)} onChange={e => setData('contact_view_limit', Number(e.target.value) || 0)} error={errors.contact_view_limit} />
              <Input label={t('admin', 'plan_field_message_limit')} type="number" min={0}
                value={String(data.message_limit)} onChange={e => setData('message_limit', Number(e.target.value) || 0)} error={errors.message_limit} />
              <Input label={t('admin', 'plan_field_shortlist_limit')} type="number" min={0}
                value={String(data.shortlist_limit)} onChange={e => setData('shortlist_limit', Number(e.target.value) || 0)} error={errors.shortlist_limit} />
              <Input label={t('admin', 'plan_field_boost_hours')} type="number" min={0}
                value={String(data.profile_boost_hours)} onChange={e => setData('profile_boost_hours', Number(e.target.value) || 0)} error={errors.profile_boost_hours} />
            </div>
          </Section>

          {/* Section 3 — Features */}
          <Section title={t('admin', 'plan_section_features')}>
            <div className="space-y-2">
              {data.features.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={f}
                    onChange={e => setFeature(i, e.target.value)}
                    placeholder={t('admin', 'plan_feature_ph')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(i)}
                    className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                    aria-label={t('common', 'remove') || 'Remove'}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addFeature}>
                <Plus size={14} /> {t('admin', 'plan_feature_add')}
              </Button>
            </div>
          </Section>

          {/* Section 4 — Capabilities */}
          <Section title={t('admin', 'plan_section_capabilities')}>
            <div className="space-y-4">
              <ToggleRow label={t('admin', 'plan_field_can_see_photos')} on={data.can_see_photos} onToggle={() => setData('can_see_photos', !data.can_see_photos)} />
              <ToggleRow label={t('admin', 'plan_field_can_send_interest')} on={data.can_send_interest} onToggle={() => setData('can_send_interest', !data.can_send_interest)} />
              <ToggleRow label={t('admin', 'plan_field_priority')} on={data.priority_placement} onToggle={() => setData('priority_placement', !data.priority_placement)} />
              <ToggleRow label={t('admin', 'plan_field_family_support')} on={data.family_support} onToggle={() => setData('family_support', !data.family_support)} />
              <ToggleRow label={t('admin', 'plan_field_carryover')} hint={t('admin', 'plan_field_carryover_hint')} on={data.allow_carryover} onToggle={() => setData('allow_carryover', !data.allow_carryover)} />
            </div>
          </Section>

          {/* Section 5 — Display */}
          <Section title={t('admin', 'plan_section_display')}>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('admin', 'plan_field_badge')}
                  value={data.badge}
                  onChange={e => setData('badge', e.target.value)}
                  error={errors.badge}
                  helperText={t('admin', 'plan_field_badge_hint')}
                />
                <Field label={t('admin', 'plan_field_color')} error={errors.color_hex}>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(data.color_hex) ? data.color_hex : '#4F46E5'}
                      onChange={e => setData('color_hex', e.target.value)}
                      className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      value={data.color_hex}
                      onChange={e => setData('color_hex', e.target.value)}
                      placeholder="#4F46E5"
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                </Field>
              </div>
              <ToggleRow label={t('admin', 'plan_field_popular')} hint={t('admin', 'plan_field_popular_hint')} on={data.is_popular} onColor="bg-gold-500" onToggle={() => setData('is_popular', !data.is_popular)} />
              <ToggleRow label={t('admin', 'plan_field_active')} hint={t('admin', 'plan_field_active_hint')} on={data.is_active} onToggle={() => setData('is_active', !data.is_active)} />
            </div>
          </Section>

          <div className="flex justify-end gap-2">
            <Link href={route('admin.membership-plans.index')}>
              <Button type="button" variant="outline">{t('common', 'cancel') || 'Cancel'}</Button>
            </Link>
            <Button type="submit" isLoading={processing}>
              {isEdit ? t('admin', 'plan_update_btn') : t('admin', 'plan_create_btn')}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

function ToggleRow({
  label, hint, on, onToggle, onColor = 'bg-emerald-500',
}: {
  label: string
  hint?: string
  on: boolean
  onToggle: () => void
  onColor?: string
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-700">{label}</span>
        {hint && <span className="block text-xs text-slate-400">{hint}</span>}
      </span>
      <span
        role="switch"
        aria-checked={on}
        onClick={onToggle}
        className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', on ? onColor : 'bg-slate-300')}
      >
        <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', on ? 'translate-x-6' : 'translate-x-1')} />
      </span>
    </label>
  )
}
