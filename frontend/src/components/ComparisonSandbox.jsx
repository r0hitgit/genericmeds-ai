import React, { useState, useEffect } from 'react';
import {
  Trash2,
  AlertCircle,
  TrendingDown
} from 'lucide-react';
import { api } from '../services/api';

export default function ComparisonSandbox({
  sandboxItems,
  onRemoveFromSandbox,
  onClearSandbox,
  onAddMedicine,
  language = 'en',
}) {
  const [comparing, setComparing] = useState(false);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [error, setError] = useState(null);
  const isHindi = language === 'hi';

  useEffect(() => {
    if (sandboxItems.length < 2) {
      return;
    }

    let ignore = false;
    const fetchComparison = async () => {
      setComparing(true);
      setError(null);
      try {
        const ids = sandboxItems.map((i) => i.id);
        const res = await api.comparePrices(ids);
        if (!ignore) {
          setComparisonResult(res);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || (isHindi ? 'तुलना करने में त्रुटि हुई।' : 'Comparison failed.'));
        }
      } finally {
        if (!ignore) {
          setComparing(false);
        }
      }
    };

    fetchComparison();
    return () => {
      ignore = true;
    };
  }, [sandboxItems, isHindi]);

  const activeComparison = sandboxItems.length >= 2 ? comparisonResult : null;

  const loadPreset = async (queryTerm) => {
    try {
      setComparing(true);
      const res = await api.searchMedicines(queryTerm, 4, 0, false);
      if (res.items.length >= 2) {
        onClearSandbox();
        res.items.slice(0, 3).forEach((m) => onAddMedicine(m));
      }
    } catch (err) {
      setError((isHindi ? 'प्रीसेट दवाएं लोड करने में विफल: ' : 'Could not load preset medicines: ') + err.message);
    } finally {
      setComparing(false);
    }
  };

  return (
    <section className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            {isHindi ? 'दवा मूल्य तुलना सैंडबॉक्स' : 'Price Comparison Sandbox'}
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
            {isHindi
              ? 'प्रति-टैबलेट मानक इकाई मूल्यों की तुलना करें और कई दवाओं में संभावित बचत की गणना करें।'
              : 'Compare normalized per-tablet unit prices and calculate potential savings across multiple products.'}
          </p>
        </div>

        {sandboxItems.length > 0 && (
          <button
            onClick={onClearSandbox}
            className="btn-secondary"
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.85rem' }}
          >
            <Trash2 size={13} />
            <span>{isHindi ? `सैंडबॉक्स खाली करें (${sandboxItems.length})` : `Clear Sandbox (${sandboxItems.length})`}</span>
          </button>
        )}
      </div>

      {/* Preset Buttons */}
      <div style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '10px',
        padding: '0.75rem 1rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {isHindi ? 'त्वरित प्रीसेट:' : 'Quick presets:'}
        </span>
        <button
          onClick={() => loadPreset('Paracetamol')}
          className="btn-secondary"
          style={{ padding: '0.35rem 0.75rem', fontSize: '0.76rem' }}
        >
          Paracetamol 650 (Dolo vs PMBJP)
        </button>
        <button
          onClick={() => loadPreset('Amoxicillin Clavulanic')}
          className="btn-secondary"
          style={{ padding: '0.35rem 0.75rem', fontSize: '0.76rem' }}
        >
          Augmentin 625 Duo vs Generic
        </button>
        <button
          onClick={() => loadPreset('Metformin')}
          className="btn-secondary"
          style={{ padding: '0.35rem 0.75rem', fontSize: '0.76rem' }}
        >
          Glycomet 500 SR vs Generic
        </button>
      </div>

      {/* Error alert */}
      {error && (
        <div style={{
          padding: '1rem',
          background: 'var(--disclaimer-bg)',
          border: '1px solid var(--disclaimer-border)',
          borderRadius: '8px',
          color: 'var(--terracotta-700)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.82rem',
        }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Selected Items Tray */}
      {sandboxItems.length === 0 ? (
        <div style={{
          padding: '3rem 1.5rem',
          textAlign: 'center',
          background: 'var(--bg-surface)',
          borderRadius: '12px',
          border: '1px dashed var(--border-medium)',
        }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 0.4rem' }}>
            {isHindi ? 'आपका तुलना सैंडबॉक्स खाली है' : 'Your comparison sandbox is empty'}
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto' }}>
            {isHindi
              ? 'मूल्य अंतर और बचत देखने के लिए किसी भी दवा कार्ड पर "+ सैंडबॉक्स" क्लिक करें या ऊपर दिए गए त्वरित प्रीसेट चुनें।'
              : 'Click "+ Sandbox" on any medicine card or choose one of the quick presets above to calculate price differences.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '1rem' }}>
            {sandboxItems.map((med) => (
              <div
                key={med.id}
                className="clean-card"
                style={{
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  position: 'relative',
                }}
              >
                <button
                  onClick={() => onRemoveFromSandbox(med.id)}
                  title={isHindi ? 'हटाएं' : 'Remove'}
                  style={{
                    position: 'absolute',
                    top: '0.75rem',
                    right: '0.75rem',
                    color: 'var(--text-dim)',
                    padding: '2px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={14} />
                </button>

                <div>
                  <span className={med.is_jan_aushadhi ? 'badge badge-generic' : 'badge badge-brand'}>
                    {med.is_jan_aushadhi ? (isHindi ? 'जन औषधि केंद्र' : 'PMBJP Jan Aushadhi') : (isHindi ? 'ब्रांडेड एमआरपी' : 'Branded MRP')}
                  </span>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.35rem', marginBottom: '0.15rem' }}>
                    {med.brand_name}
                  </h4>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {med.dosage_form} • {med.pack_size} {med.pack_unit}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem' }}>
                  <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {med.latest_price ? `₹${med.latest_price.amount_inr}` : (isHindi ? 'मूल्य अप्रमाणित' : 'Unverified')}
                  </span>
                  {med.latest_price?.unit_price_inr && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      ₹{med.latest_price.unit_price_inr} / {isHindi ? 'इकाई' : 'unit'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {sandboxItems.length < 2 && (
            <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: '8px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              {isHindi
                ? 'मूल्य अंतर और इकाई बचत की गणना करने के लिए कृपया कम से कम एक और दवा जोड़ें।'
                : 'Please add at least one more medicine to compute the price difference and unit savings.'}
            </div>
          )}
        </div>
      )}

      {/* Comparison Calculation Matrix */}
      {!comparing && activeComparison && (
        <div className="clean-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                {isHindi ? 'इकाई मूल्य व बचत मैट्रिक्स' : 'Unit Price & Savings Matrix'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.15rem 0 0' }}>
                {isHindi ? 'मानकीकृत प्रति-इकाई वैधानिक मूल्य तुलना' : 'Normalized per-unit statutory comparison'}
              </p>
            </div>
            {activeComparison.max_savings_percentage && (
              <span className="badge badge-savings" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>
                <TrendingDown size={14} />
                <span>{isHindi ? `अधिकतम बचत: ${activeComparison.max_savings_percentage}%` : `Max Savings: ${activeComparison.max_savings_percentage}%`}</span>
              </span>
            )}
          </div>

          {/* Mobile Comparison Cards View */}
          <div className="mobile-card-list">
            {activeComparison.items && activeComparison.items.map((item, idx) => (
              <div
                key={item.medicine_id || item.product_id || idx}
                style={{
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-main)' }}>
                    {item.brand_name}
                  </div>
                  <span className={item.is_jan_aushadhi ? 'badge badge-generic' : 'badge badge-brand'} style={{ fontSize: '0.68rem' }}>
                    {item.is_jan_aushadhi ? (isHindi ? 'पीएमबीजेपी जेनेरिक' : 'PMBJP Generic') : (isHindi ? 'ब्रांडेड एमआरपी' : 'Branded MRP')}
                  </span>
                </div>

                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {item.pack_size} {item.pack_unit}
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.45rem' }}>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                      ₹{item.package_price_inr ?? item.listed_price_inr ?? '—'}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--terracotta-600)', marginLeft: '6px', fontWeight: 600 }}>
                      (₹{item.unit_price_inr ?? '—'} / {isHindi ? 'इकाई' : 'unit'})
                    </span>
                  </div>

                  {item.savings_vs_highest_pct ? (
                    <span style={{ color: 'var(--green-700)', fontWeight: 800, fontSize: '0.78rem' }}>
                      {isHindi ? `बचत ${item.savings_vs_highest_pct}%` : `Save ${item.savings_vs_highest_pct}%`}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.72rem' }}>
                      {isHindi ? 'आधारभूत' : 'Baseline'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Matrix Table */}
          <div className="desktop-table-view data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{isHindi ? 'दवा का नाम' : 'Medicine'}</th>
                  <th>{isHindi ? 'वर्गीकरण' : 'Classification'}</th>
                  <th>{isHindi ? 'पैक साइज़' : 'Pack Size'}</th>
                  <th>{isHindi ? 'पैक मूल्य' : 'Package Price'}</th>
                  <th>{isHindi ? 'मानक इकाई मूल्य' : 'Calculated Unit Price'}</th>
                  <th>{isHindi ? 'संभावित बचत' : 'Potential Savings'}</th>
                </tr>
              </thead>
              <tbody>
                {activeComparison.items && activeComparison.items.map((item, idx) => (
                  <tr key={item.medicine_id || item.product_id || idx}>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                      {item.brand_name}
                    </td>
                    <td>
                      <span className={item.is_jan_aushadhi ? 'badge badge-generic' : 'badge badge-brand'}>
                        {item.is_jan_aushadhi ? (isHindi ? 'पीएमबीजेपी जेनेरिक' : 'PMBJP Generic') : (isHindi ? 'ब्रांडेड एमआरपी' : 'Branded MRP')}
                      </span>
                    </td>
                    <td>{item.pack_size} {item.pack_unit}</td>
                    <td style={{ fontWeight: 700 }}>₹{item.package_price_inr ?? item.listed_price_inr ?? '—'}</td>
                    <td style={{ fontWeight: 700, color: 'var(--terracotta-600)' }}>
                      ₹{item.unit_price_inr ?? '—'} / {isHindi ? 'इकाई' : 'unit'}
                    </td>
                    <td>
                      {item.savings_vs_highest_pct ? (
                        <span style={{ color: 'var(--green-700)', fontWeight: 800 }}>
                          {isHindi
                            ? `बचत ${item.savings_vs_highest_pct}% (₹${item.unit_savings_vs_highest_inr}/इकाई)`
                            : `Save ${item.savings_vs_highest_pct}% (₹${item.unit_savings_vs_highest_inr}/unit)`}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)' }}>{isHindi ? 'आधारभूत (अधिकतम)' : 'Baseline (Highest)'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(activeComparison.cautionary_notice || activeComparison.safety_disclaimer) && (
            <div style={{
              padding: '0.75rem 1rem',
              background: 'var(--disclaimer-bg)',
              border: '1px solid var(--disclaimer-border)',
              borderRadius: '8px',
              color: 'var(--terracotta-700)',
              fontSize: '0.76rem',
              display: 'flex',
              gap: '0.4rem',
              alignItems: 'center',
            }}>
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{activeComparison.cautionary_notice || activeComparison.safety_disclaimer}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
