import React, { useState } from 'react';
import { riskAPI } from '../services/api';

export default function RiskRegisterForm({ onSaved }) {
  const [form, setForm] = useState({
    assets: [],
    associated_threats: '',
    associated_vulnerability: '',
    risk_title: '',
    risk_area: '',
    tactical_risk: '',
    description: '',
    threat_source: '',
    inherent_impact: '',
    inherent_likelihood: '',
    inherent_evaluation_status: '',
    current_control_description: '',
    current_control_type: '',
    control_effectiveness: '',
    residual_impact: '',
    residual_likelihood: '',
    residual_evaluation_status: '',
    assessed_by_primary: '',
    assessed_by_secondary: '',
    owner_primary: '',
    owner_secondary: '',
    action_plan: '',
    treatment_strategy: '',
    treatment_control_type: '',
    start_date: '',
    risk_id: '',
    due_date: '',
    implementation_status: '',
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    // minimal payload; backend computes scores
    try {
      const payload = { ...form };
      // convert empty strings to null
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') payload[k] = null;
      });
      const res = await riskAPI.createRisk(payload);
      if (onSaved) onSaved(res.data);
      alert('Saved');
    } catch (err) {
      console.error(err);
      alert('Save failed');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <section>
        <h3>1. Risk Identification</h3>
        <input
          placeholder="Risk Title"
          value={form.risk_title}
          onChange={set('risk_title')}
          required
        />
        <input
          placeholder="Assets (IDs comma separated)"
          value={form.assets}
          onChange={(e) =>
            setForm({
              ...form,
              assets: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />
        <textarea
          placeholder="Associated Threats"
          value={form.associated_threats}
          onChange={set('associated_threats')}
        />
        <textarea
          placeholder="Associated Vulnerability"
          value={form.associated_vulnerability}
          onChange={set('associated_vulnerability')}
        />
        <input placeholder="Risk Area" value={form.risk_area} onChange={set('risk_area')} />
        <input
          placeholder="Tactical Risk"
          value={form.tactical_risk}
          onChange={set('tactical_risk')}
        />
        <input
          placeholder="Threat Source"
          value={form.threat_source}
          onChange={set('threat_source')}
        />
      </section>

      <section>
        <h3>2. Inherent Risk Analysis</h3>
        <input
          placeholder="Inherent Impact (value id)"
          value={form.inherent_impact}
          onChange={set('inherent_impact')}
        />
        <input
          placeholder="Inherent Likelihood (value id)"
          value={form.inherent_likelihood}
          onChange={set('inherent_likelihood')}
        />
        <input
          placeholder="Inherent Evaluation Status"
          value={form.inherent_evaluation_status}
          onChange={set('inherent_evaluation_status')}
        />
      </section>

      <section>
        <h3>3. Current Control</h3>
        <textarea
          placeholder="Current Control Description"
          value={form.current_control_description}
          onChange={set('current_control_description')}
        />
        <input
          placeholder="Current Control Type"
          value={form.current_control_type}
          onChange={set('current_control_type')}
        />
        <input
          placeholder="Control Effectiveness (0-100)"
          value={form.control_effectiveness}
          onChange={set('control_effectiveness')}
        />
      </section>

      <section>
        <h3>4. Residual Risk Analysis</h3>
        <input
          placeholder="Residual Impact (value id)"
          value={form.residual_impact}
          onChange={set('residual_impact')}
        />
        <input
          placeholder="Residual Likelihood (value id)"
          value={form.residual_likelihood}
          onChange={set('residual_likelihood')}
        />
        <input
          placeholder="Residual Evaluation Status"
          value={form.residual_evaluation_status}
          onChange={set('residual_evaluation_status')}
        />
      </section>

      <section>
        <h3>5. Risk Assessor</h3>
        <input
          placeholder="Assessed By Primary (user id)"
          value={form.assessed_by_primary}
          onChange={set('assessed_by_primary')}
        />
        <input
          placeholder="Assessed By Secondary (user id)"
          value={form.assessed_by_secondary}
          onChange={set('assessed_by_secondary')}
        />
      </section>

      <section>
        <h3>6. Risk Owner</h3>
        <input
          placeholder="Owner Primary (user id)"
          value={form.owner_primary}
          onChange={set('owner_primary')}
        />
        <input
          placeholder="Owner Secondary (user id)"
          value={form.owner_secondary}
          onChange={set('owner_secondary')}
        />
      </section>

      <section>
        <h3>7. Treatment Plan</h3>
        <textarea
          placeholder="Action Plan"
          value={form.action_plan}
          onChange={set('action_plan')}
        />
        <input
          placeholder="Treatment Strategy"
          value={form.treatment_strategy}
          onChange={set('treatment_strategy')}
        />
        <input
          placeholder="Treatment Control Type"
          value={form.treatment_control_type}
          onChange={set('treatment_control_type')}
        />
        <input type="date" value={form.start_date} onChange={set('start_date')} />
      </section>

      <section>
        <h3>8. Metadata</h3>
        <input placeholder="Risk ID (optional)" value={form.risk_id} onChange={set('risk_id')} />
        <input type="date" value={form.due_date} onChange={set('due_date')} />
        <input
          placeholder="Implementation Status"
          value={form.implementation_status}
          onChange={set('implementation_status')}
        />
      </section>

      <button type="submit">Save Risk</button>
    </form>
  );
}
