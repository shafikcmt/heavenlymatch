/// <reference path="../../../types/ziggy.d.ts" />
import { Head, Link, useForm } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ArrowLeft } from 'lucide-react'

interface Gateway {
  id: number
  name: string
  slug: string
  type: string
  checkout_url: string | null
  merchant_id: string | null
  public_key: string | null
  secret_key_set: boolean
  sandbox: boolean
  instructions: string | null
  is_active: boolean
  is_default: boolean
  sort_order: number
}

interface Props {
  gateway: Gateway | null
  types: string[]
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export default function PaymentGatewayForm({ gateway, types }: Props) {
  const { t } = useTranslation()
  const isEdit = !!gateway
  const [slugTouched, setSlugTouched] = useState(isEdit)

  const { data, setData, post, put, processing, errors } = useForm({
    name:         gateway?.name ?? '',
    slug:         gateway?.slug ?? '',
    type:         gateway?.type ?? 'manual',
    checkout_url: gateway?.checkout_url ?? '',
    merchant_id:  gateway?.merchant_id ?? '',
    public_key:   gateway?.public_key ?? '',
    secret_key:   '',
    sandbox:      gateway?.sandbox ?? false,
    is_active:    gateway?.is_active ?? true,
    is_default:   gateway?.is_default ?? false,
    instructions: gateway?.instructions ?? '',
    sort_order:   gateway?.sort_order ?? 0,
  })

  function onNameChange(value: string) {
    setData(prev => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (isEdit) put(route('admin.payment-gateways.update', gateway!.id))
    else post(route('admin.payment-gateways.store'))
  }

  return (
    <AdminLayout>
      <Head title={isEdit ? t('admin', 'gateway_edit_title') : t('admin', 'gateway_create_title')} />

      <div className="max-w-2xl space-y-5">
        <Link href={route('admin.payment-gateways.index')} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft size={15} /> {t('admin', 'gateways_back')}
        </Link>
        <h1 className="text-xl font-bold text-slate-900">
          {isEdit ? t('admin', 'gateway_edit_title') : t('admin', 'gateway_create_title')}
        </h1>

        <form onSubmit={submit} className="space-y-6">
          {/* Section 1 — Basic Info */}
          <Section title={t('admin', 'gateway_section_basic')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('admin', 'gateway_field_name')}
                value={data.name}
                onChange={e => onNameChange(e.target.value)}
                error={errors.name}
                required
              />
              <Input
                label={t('admin', 'gateway_field_slug')}
                value={data.slug}
                onChange={e => { setSlugTouched(true); setData('slug', slugify(e.target.value)) }}
                error={errors.slug}
                helperText={t('admin', 'gateway_field_slug_hint')}
                required
              />
              <Field label={t('admin', 'gateway_field_type')} error={errors.type}>
                <select value={data.type} onChange={e => setData('type', e.target.value)} className={selectCls}>
                  {types.map(ty => (
                    <option key={ty} value={ty}>{ty}</option>
                  ))}
                </select>
              </Field>
              <Input
                label={t('admin', 'gateway_field_sort_order')}
                type="number"
                min={0}
                value={String(data.sort_order)}
                onChange={e => setData('sort_order', Number(e.target.value) || 0)}
                error={errors.sort_order}
              />
            </div>
          </Section>

          {/* Section 2 — Credentials */}
          <Section title={t('admin', 'gateway_section_credentials')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={t('admin', 'gateway_field_merchant_id')}
                value={data.merchant_id}
                onChange={e => setData('merchant_id', e.target.value)}
                error={errors.merchant_id}
                placeholder="01XXXXXXXXX"
              />
              <Input
                label={t('admin', 'gateway_field_checkout_url')}
                type="url"
                value={data.checkout_url}
                onChange={e => setData('checkout_url', e.target.value)}
                error={errors.checkout_url}
                placeholder="https://…"
              />
              <Input
                label={t('admin', 'gateway_field_public_key')}
                value={data.public_key}
                onChange={e => setData('public_key', e.target.value)}
                error={errors.public_key}
              />
              <Input
                label={t('admin', 'gateway_field_secret_key')}
                type="password"
                value={data.secret_key}
                onChange={e => setData('secret_key', e.target.value)}
                error={errors.secret_key}
                placeholder={gateway?.secret_key_set ? t('admin', 'gateway_secret_placeholder') : ''}
                helperText={gateway?.secret_key_set ? t('admin', 'gateway_secret_hint') : undefined}
                autoComplete="new-password"
              />
            </div>
          </Section>

          {/* Section 3 — Behavior */}
          <Section title={t('admin', 'gateway_section_behavior')}>
            <div className="space-y-4">
              <ToggleRow
                label={t('admin', 'gateway_field_active')}
                hint={t('admin', 'gateway_field_active_hint')}
                on={data.is_active}
                onToggle={() => setData('is_active', !data.is_active)}
              />
              <ToggleRow
                label={t('admin', 'gateway_field_default')}
                hint={t('admin', 'gateway_field_default_hint')}
                on={data.is_default}
                onToggle={() => setData('is_default', !data.is_default)}
              />
              <ToggleRow
                label={t('admin', 'gateway_field_sandbox')}
                hint={t('admin', 'gateway_field_sandbox_hint')}
                on={data.sandbox}
                onColor="bg-amber-500"
                onToggle={() => setData('sandbox', !data.sandbox)}
              />
            </div>
          </Section>

          {/* Section 4 — Instructions */}
          <Section title={t('admin', 'gateway_section_instructions')}>
            <Field label={t('admin', 'gateway_field_instructions')} error={errors.instructions}>
              <textarea
                rows={3}
                value={data.instructions}
                onChange={e => setData('instructions', e.target.value)}
                placeholder={t('admin', 'gateway_field_instructions_hint')}
                className={selectCls}
              />
            </Field>
          </Section>

          <div className="flex justify-end gap-2">
            <Link href={route('admin.payment-gateways.index')}>
              <Button type="button" variant="outline">{t('common', 'cancel') || 'Cancel'}</Button>
            </Link>
            <Button type="submit" isLoading={processing}>
              {isEdit ? t('admin', 'gateway_update_btn') : t('admin', 'gateway_create_btn')}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}

const selectCls = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500'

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
