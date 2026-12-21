
import { useState } from 'react';
import type { FormEvent } from 'react';

import { leadsApi } from '../api/leads.api';

import type {
  CreateLeadInput,
  Lead,
  UpdateLeadInput,
} from '../api/types';

interface LeadFormProps {
  lead?: Lead;
  onCancel: () => void;
  onSaved: (lead: Lead) => void;
}

interface FormValues {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
}

function getInitialValues(lead?: Lead): FormValues {
  if (!lead) {
    return {
      name: '',
      email: '',
      phone: '',
      company: '',
      message: '',
    };
  }

  return {
    name: lead.name,
    email: lead.email,
    phone: lead.phone ?? '',
    company: lead.company ?? '',
    message: lead.message,
  };
}

export function LeadForm({ lead, onCancel, onSaved }: LeadFormProps) {
  const isEditing = Boolean(lead);

  const [values, setValues] = useState<FormValues>(
    () => getInitialValues(lead),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(field: keyof FormValues, value: string) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const name = values.name.trim();
    const email = values.email.trim();
    const message = values.message.trim();

    if (!name || !message) {
      setError('Name and message cannot contain only whitespace.');
      return;
    }

    if (!email) {
      setError('Email address is required.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let savedLead: Lead;

      if (lead) {
        const input: UpdateLeadInput = {
          name,
          email,
          phone: values.phone.trim() || null,
          company: values.company.trim() || null,
          message,
        };

        savedLead = await leadsApi.update(lead.id, input);
      } else {
        const input: CreateLeadInput = {
          name,
          email,
          phone: values.phone.trim() || null,
          company: values.company.trim() || null,
          message,
        };

        savedLead = await leadsApi.create(input);
      }

      onSaved(savedLead);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : `Unable to ${isEditing ? 'update' : 'create'} the lead. Please try again.`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="lead-form-card">
      <div className="form-heading">
        <div>
          <h2>{isEditing ? 'Edit Lead Information' : 'Lead Information'}</h2>

          <p>
            {isEditing
              ? 'Update the contact details and requirements of this lead.'
              : 'Enter the contact details and requirements of your prospective customer.'}
          </p>
        </div>
      </div>

      <form
        className="lead-form"
        onSubmit={handleSubmit}
        aria-busy={submitting}
      >
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="lead-name">Full name *</label>

            <input
              id="lead-name"
              type="text"
              value={values.name}
              onChange={(event) => handleChange('name', event.target.value)}
              placeholder="John Smith"
              maxLength={120}
              autoComplete="name"
              required
              disabled={submitting}
              aria-invalid={Boolean(error && !values.name.trim())}
            />
          </div>

          <div className="form-field">
            <label htmlFor="lead-email">Email address *</label>

            <input
              id="lead-email"
              type="email"
              value={values.email}
              onChange={(event) => handleChange('email', event.target.value)}
              placeholder="john@example.com"
              maxLength={254}
              autoComplete="email"
              required
              disabled={submitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="lead-phone">Phone number</label>

            <input
              id="lead-phone"
              type="tel"
              value={values.phone}
              onChange={(event) => handleChange('phone', event.target.value)}
              placeholder="+8801712345678"
              maxLength={30}
              autoComplete="tel"
              disabled={submitting}
            />
          </div>

          <div className="form-field">
            <label htmlFor="lead-company">Company</label>

            <input
              id="lead-company"
              type="text"
              value={values.company}
              onChange={(event) => handleChange('company', event.target.value)}
              placeholder="Acme Corporation"
              maxLength={150}
              autoComplete="organization"
              disabled={submitting}
            />
          </div>

          <div className="form-field form-field-full">
            <label htmlFor="lead-message">Message / Requirements *</label>

            <textarea
              id="lead-message"
              value={values.message}
              onChange={(event) => handleChange('message', event.target.value)}
              placeholder="Describe the customer's requirements..."
              maxLength={2000}
              rows={6}
              required
              disabled={submitting}
              aria-invalid={Boolean(error && !values.message.trim())}
            />

            <span className="character-count" aria-live="polite">
              {values.message.length}/2000 characters
            </span>
          </div>
        </div>

        {error && (
          <div className="form-error" role="alert">
            <strong>
              Unable to {isEditing ? 'update' : 'create'} lead
            </strong>
            <p>{error}</p>
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting
              ? isEditing
                ? 'Saving...'
                : 'Creating...'
              : isEditing
                ? 'Save Changes'
                : 'Create Lead'}
          </button>
        </div>
      </form>
    </section>
  );
}
