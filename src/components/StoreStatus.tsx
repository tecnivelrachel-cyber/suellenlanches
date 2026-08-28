'use client';

import { useEffect, useState } from 'react';
import { storeSettings } from '@/lib/catalog';
import { getStoreStatus, weekdayName } from '@/lib/hours';

export function useStoreStatus() {
  const [status, setStatus] = useState(() => getStoreStatus(storeSettings, new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setStatus(getStoreStatus(storeSettings, new Date())), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return status;
}

export default function StoreStatus() {
  const status = useStoreStatus();
  const [showHours, setShowHours] = useState(false);
  const hasHours = storeSettings.openingHours.some((day) => day.ranges.length > 0);

  return (
    <div className="store-status">
      <span className={`store-status__badge ${status.open ? 'is-open' : 'is-closed'}`}>
        <span className="store-status__dot" aria-hidden="true" />
        {status.open ? 'Aberto agora' : 'Estamos fechados no momento'}
      </span>
      {!status.open && status.nextOpeningLabel && (
        <span className="store-status__next">Abre {status.nextOpeningLabel}</span>
      )}
      {hasHours && (
        <button type="button" className="store-status__link" onClick={() => setShowHours((v) => !v)}>
          {showHours ? 'Ocultar horários' : 'Ver horários'}
        </button>
      )}
      {showHours && (
        <ul className="store-status__hours">
          {storeSettings.openingHours.map((day) => (
            <li key={day.weekday}>
              <span>{weekdayName(day.weekday)}</span>
              <span>{day.ranges.length ? day.ranges.join(' · ') : 'Fechado'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
