import { useState } from 'react';
import { BookIcon, BrandMarkIcon, ShieldLockIcon } from './Icons';

export function AppHeader() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <BrandMarkIcon className="brand-icon" />
          <div className="brand-text">
            <span className="brand-name">EntityCheck</span>
            <span className="brand-tag">MCA Identifier Utility</span>
          </div>
        </div>

        <div className="header-actions">
          <div className="privacy-pill" title="All validation runs deterministically in your browser">
            <ShieldLockIcon className="privacy-pill-icon" />
            <span>Processed locally in browser</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-expanded={isGuideOpen}
            aria-controls="format-guide-panel"
            onClick={() => setIsGuideOpen((prev) => !prev)}
          >
            <BookIcon />
            <span>{isGuideOpen ? 'Hide Format Guide' : 'Format Guide'}</span>
          </button>
        </div>
      </div>

      {isGuideOpen && (
        <section
          id="format-guide-panel"
          className="format-guide"
          aria-label="CIN and LLPIN format reference"
        >
          <div className="container format-guide-grid">
            <div className="guide-block">
              <div className="guide-heading">
                <h2>CIN — Corporate Identification Number (21 characters)</h2>
                <code className="guide-example">L · 17110 · MH · 1973 · PLC · 019786</code>
              </div>
              <dl className="segment-list">
                <div className="segment-item">
                  <dt>Pos 1</dt>
                  <dd>
                    <strong>Listing Status:</strong> <code>L</code> (Listed) or <code>U</code> (Unlisted)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 2–6</dt>
                  <dd>
                    <strong>NIC Industry Code:</strong> 5 numeric digits (leading zeros preserved)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 7–8</dt>
                  <dd>
                    <strong>State / RoC Code:</strong> 2-letter MCA jurisdiction code (includes historical
                    <code>OR</code>, <code>TG</code>, <code>UR</code>, regional <code>PN</code>,{' '}
                    <code>TZ</code>, and 2026 split RoC codes <code>DC</code>, <code>ME</code>,{' '}
                    <code>MR</code>, <code>UW</code>, <code>WR</code>)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 9–12</dt>
                  <dd>
                    <strong>Incorporation Year:</strong> 4-digit calendar year (1850 to current Indian year)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 13–15</dt>
                  <dd>
                    <strong>Company Type:</strong> 12 recognized MCA codes (<code>PTC</code>,{' '}
                    <code>PLC</code>, <code>OPC</code>, <code>NPL</code>, <code>FLC</code>,{' '}
                    <code>FTC</code>, <code>GOI</code>, <code>SGC</code>, <code>GAP</code>,{' '}
                    <code>GAT</code>, <code>ULL</code>, <code>ULT</code>)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 16–21</dt>
                  <dd>
                    <strong>RoC Registration No.:</strong> 6-digit sequential number
                  </dd>
                </div>
              </dl>
            </div>

            <div className="guide-block">
              <div className="guide-heading">
                <h2>LLPIN — LLP Identification Number (8 characters)</h2>
                <code className="guide-example">AAA - 1234</code>
              </div>
              <dl className="segment-list">
                <div className="segment-item">
                  <dt>Pos 1–3</dt>
                  <dd>
                    <strong>Series Prefix:</strong> 3 uppercase ASCII letters (<code>A–Z</code>)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 4</dt>
                  <dd>
                    <strong>Separator:</strong> Single standard ASCII hyphen (<code>-</code>)
                  </dd>
                </div>
                <div className="segment-item">
                  <dt>Pos 5–8</dt>
                  <dd>
                    <strong>Sequence No.:</strong> 4 numeric digits (<code>0000–9999</code>)
                  </dd>
                </div>
              </dl>
              <p className="guide-note">
                LLPINs are assigned sequentially and do not embed state, incorporation year, listing
                status, or industry metadata. Lowercase ASCII input and outer whitespace are
                normalized; internal formatting issues are flagged rather than silently altered.
              </p>
            </div>
          </div>
        </section>
      )}
    </header>
  );
}
