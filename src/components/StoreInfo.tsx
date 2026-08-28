import { storeSettings } from '@/lib/catalog';
import { formatPrice } from '@/lib/format';

/** Cada dado tem rótulo próprio — nunca números soltos e ambíguos. */
export default function StoreInfo() {
  return (
    <dl className="store-info">
      <div className="store-info__item">
        <dt>Entrega estimada</dt>
        <dd>{storeSettings.deliveryTimeMin} a {storeSettings.deliveryTimeMax} min</dd>
      </div>
      <div className="store-info__item">
        <dt>Pedido mínimo</dt>
        <dd>{formatPrice(storeSettings.minimumOrder)}</dd>
      </div>
      <div className="store-info__item">
        <dt>Taxa de entrega</dt>
        <dd>{storeSettings.deliveryFee > 0 ? formatPrice(storeSettings.deliveryFee) : 'Grátis'}</dd>
      </div>
    </dl>
  );
}
