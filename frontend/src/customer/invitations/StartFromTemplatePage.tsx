import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { customerApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { buttonClasses } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';

/**
 * "Customize design" landing route: creates the customer's own invitation website
 * from the template (pre-filled with its sample content) and opens the editor.
 */
export function StartFromTemplatePage() {
  const { templateId = '' } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // StrictMode runs effects twice in dev: create only once
    started.current = true;
    customerApi.createInvitationFromTemplate(templateId)
      .then((inv) => navigate(`/customer/invitations/${inv.id}/edit`, { replace: true }))
      .catch((e) => setError(toApiError(e).message));
  }, [templateId, navigate]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <Alert tone="error" title="Couldn’t start your website">{error}</Alert>
        <Link to="/customer/templates" className={buttonClasses('secondary', false, 'mt-6')}>Back to templates</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-beige border-t-brand" aria-hidden="true" />
      <p className="font-heading text-xl text-cocoa">Preparing your invitation website…</p>
      <p className="text-sm text-muted">We’re copying the template so you can make it your own.</p>
    </div>
  );
}
