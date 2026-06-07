import React from 'react';
import { Database, Lock } from 'lucide-react';
import './AssetsView.css';

function AssetsView({ assets }) {
  if (!assets?.length) {
    return (
      <div className="assets-view">
        <p className="assets-view__empty">لا توجد أصول مسجلة.</p>
      </div>
    );
  }

  return (
    <div className="assets-view">
      <div className="assets-view__grid">
        {assets.map((asset) => (
          <article
            key={asset.id}
            className="assets-view__card"
            aria-labelledby={`asset-${asset.id}-name`}
          >
            <div className="assets-view__card-header">
              <Database className="assets-view__icon" size={24} aria-hidden />
              <h3 id={`asset-${asset.id}-name`} className="assets-view__card-title">
                {asset.name}
              </h3>
            </div>
            <dl className="assets-view__meta">
              <div className="assets-view__meta-row">
                <dt>السرية (C)</dt>
                <dd>{asset.c}</dd>
              </div>
              <div className="assets-view__meta-row">
                <dt>النزاهة (I)</dt>
                <dd>{asset.i}</dd>
              </div>
              <div className="assets-view__meta-row">
                <dt>التوفر (A)</dt>
                <dd>{asset.a}</dd>
              </div>
            </dl>
            <div className="assets-view__badge">
              <Lock size={14} aria-hidden />
              أصل حرج
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default AssetsView;
