import { storeSettings, enabledPaymentMethods } from '@/lib/catalog';
import { weekdayName } from '@/lib/hours';

export default function Footer() {
  const methods = enabledPaymentMethods();
  const hours = storeSettings.openingHours.filter((day) => day.ranges.length > 0);

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__col">
          <h3 className="footer__title">{storeSettings.name}</h3>
          {storeSettings.address && <p>{storeSettings.address}</p>}
          {storeSettings.phone && <p>{storeSettings.phone}</p>}
        </div>

        {hours.length > 0 && (
          <div className="footer__col">
            <h3 className="footer__title">Horários</h3>
            <ul className="footer__list">
              {hours.map((day) => (
                <li key={day.weekday}>
                  <span>{weekdayName(day.weekday)}</span>
                  <span>{day.ranges.join(' · ')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {methods.length > 0 && (
          <div className="footer__col">
            <h3 className="footer__title">Formas de pagamento</h3>
            <p>{methods.map((method) => method.label).join(' · ')}</p>
          </div>
        )}
      </div>
      <div className="container footer__legal">
        <span>© {new Date().getFullYear()} {storeSettings.name}</span>
        <a href="/privacidade">Política de privacidade</a>
      </div>
    </footer>
  );
}
