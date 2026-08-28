'use client';

import Image from 'next/image';
import { useState } from 'react';
import { storeSettings } from '@/lib/catalog';
import StoreStatus from './StoreStatus';
import StoreInfo from './StoreInfo';

export default function Header() {
  const [showInfo, setShowInfo] = useState(false);
  const whatsappHref = storeSettings.whatsapp
    ? `https://wa.me/${storeSettings.whatsapp.replace(/\D/g, '')}`
    : null;

  return (
    <header className="header">
      <div className="header__bar container">
        <div className="header__identity">
          <span className="header__logo">
            <Image
              src={storeSettings.logo}
              alt={storeSettings.name}
              width={44}
              height={44}
              priority
            />
          </span>
          <span className="header__names">
            <h1 className="header__title">{storeSettings.name}</h1>
            <span className="header__tagline">{storeSettings.tagline}</span>
          </span>
        </div>
        <div className="header__actions">
          <button
            type="button"
            className="icon-btn tap"
            aria-label="Informações da loja"
            aria-expanded={showInfo}
            onClick={() => setShowInfo((v) => !v)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
            </svg>
          </button>
          {whatsappHref && (
            <a
              className="icon-btn tap"
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label="Falar no WhatsApp"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 12a9 9 0 0 1-13.4 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z" strokeLinejoin="round" />
              </svg>
            </a>
          )}
        </div>
      </div>
      <div className="header__status container">
        <StoreStatus />
      </div>
      {showInfo && (
        <div className="header__panel container">
          <StoreInfo />
          {storeSettings.address && <p className="header__address">{storeSettings.address}</p>}
        </div>
      )}
    </header>
  );
}
