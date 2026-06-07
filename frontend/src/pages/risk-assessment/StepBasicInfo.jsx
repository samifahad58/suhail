import React from 'react';
import { TYPE_KEYS } from './WizardConstants';
import { Field, inputCls } from './WizardShared';

// ─── Step 1 — Document & Asset ─────────────────────────────────────────────────

export function Step1({ state, dispatch, assets, t }) {
  const set = (field) => (e) => dispatch({ field, value: e.target.value });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <Field label={t('assessment.fields.assessmentType')} required>
        <select className={inputCls} value={state.assessmentType} onChange={set('assessmentType')}>
          {TYPE_KEYS.map((k) => (
            <option key={k} value={k}>
              {t(`assessment.types.${k}`)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('assessment.fields.assessmentDate')} required>
        <input
          type="date"
          className={inputCls}
          value={state.assessmentDate}
          onChange={set('assessmentDate')}
        />
      </Field>

      <Field
        label={t('assessment.fields.cyberMember')}
        required
        hint={t('assessment.fields.cyberMemberHint')}
      >
        <input
          type="text"
          className={inputCls}
          placeholder="e.g. Sami AlShammari"
          value={state.cyberMemberName}
          onChange={set('cyberMemberName')}
        />
      </Field>

      <Field label={t('assessment.fields.asset')}>
        <select className={inputCls} value={state.assetId} onChange={set('assetId')}>
          <option value="">{t('assessment.fields.selectAsset')}</option>
          {assets.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name || a.title || `Asset #${a.id}`}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label={t('assessment.fields.assetOwner')}
        required
        hint={t('assessment.fields.assetOwnerHint')}
      >
        <input
          type="text"
          className={inputCls}
          placeholder="e.g. Mohammed Al-Qahtani"
          value={state.assetOwner}
          onChange={set('assetOwner')}
        />
      </Field>

      <Field label={t('assessment.fields.assetDept')} required>
        <input
          type="text"
          className={inputCls}
          placeholder="e.g. Information Technology"
          value={state.assetDepartmentName}
          onChange={set('assetDepartmentName')}
        />
      </Field>
    </div>
  );
}
