import React from 'react';
import { Field, textareaCls } from './WizardShared';

// ─── Step 2 — Risk Identification ─────────────────────────────────────────────

export function Step2({ state, dispatch, t }) {
  const set = (field) => (e) => dispatch({ field, value: e.target.value });
  return (
    <div className="space-y-5">
      <Field
        label={t('assessment.fields.riskScenario')}
        required
        hint={t('assessment.fields.riskScenarioHint')}
      >
        <textarea
          rows={4}
          className={textareaCls}
          placeholder="e.g. Due to missing security controls, an attacker could compromise the environment…"
          value={state.riskScenario}
          onChange={set('riskScenario')}
        />
      </Field>

      <Field
        label={t('assessment.fields.vulnerability')}
        required
        hint={t('assessment.fields.vulnerabilityHint')}
      >
        <textarea
          rows={4}
          className={textareaCls}
          placeholder="e.g. Absence of endpoint security controls, unpatched systems, weak password policies…"
          value={state.vulnerability}
          onChange={set('vulnerability')}
        />
      </Field>

      <Field
        label={t('assessment.fields.threat')}
        required
        hint={t('assessment.fields.threatHint')}
      >
        <textarea
          rows={3}
          className={textareaCls}
          placeholder="e.g. External attacker, ransomware group, malicious insider…"
          value={state.threat}
          onChange={set('threat')}
        />
      </Field>
    </div>
  );
}
