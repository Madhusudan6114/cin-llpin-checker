import { InfoIcon } from './Icons';

export function DisclaimerBanner() {
  return (
    <aside className="disclaimer-banner" role="note" aria-label="Validation scope disclaimer">
      <InfoIcon className="disclaimer-icon" />
      <p>
        <strong>Structural validation only:</strong> This utility checks MCA identifier syntax and
        decodes embedded CIN segments offline. It does <strong>not</strong> query the live MCA21
        database or verify legal existence, entity name, active/strike-off status, or filing
        compliance.
      </p>
    </aside>
  );
}
