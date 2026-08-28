import { storeSettings } from '@/lib/catalog';

export const metadata = { title: `Política de privacidade | ${storeSettings.name}` };

export default function Privacidade() {
  return (
    <main className="container prose">
      <h1>Política de privacidade</h1>
      <p>
        Os dados informados no pedido (nome, WhatsApp e endereço de entrega) são usados
        exclusivamente para preparar e entregar o seu pedido no {storeSettings.name}.
      </p>
      <p>
        O carrinho fica salvo apenas no seu próprio navegador. Não compartilhamos seus dados
        com terceiros para fins de publicidade.
      </p>
      <p>
        Para solicitar a exclusão dos seus dados, fale com a loja pelos canais de contato
        informados no rodapé.
      </p>
      <p><a href="/">← Voltar ao cardápio</a></p>
    </main>
  );
}
