import type { BlogPost } from './types'

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'what-is-a-defindex-vault',
    publishedAt: '2026-06-04',
    readingTimeMinutes: 6,
    category: 'vault',
    audience: 'investor',
    tags: ['defindex', 'vault', 'usdc', 'yield', 'stellar'],
    en: {
      title: 'What Is a DeFindex Vault? A Plain-Language Guide',
      description:
        'Learn what a DeFindex vault is, how it holds your USDC, and why Mercato uses one — explained without crypto jargon.',
      excerpt:
        'Think of a vault as a shared, rule-based savings pool that puts idle dollars to work while you stay in control of your wallet.',
      sections: [
        {
          type: 'paragraph',
          text: 'If you have ever wondered why Mercato offers a “vault” alongside deal investing, you are not alone. Most people in supply chain finance have never touched crypto — and they should not need to in order to understand where their money sits and what it is doing.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'The simple idea',
        },
        {
          type: 'paragraph',
          text: 'A DeFindex vault is a smart, automated pool that holds stablecoins (in Mercato’s case, USDC — digital dollars pegged to $1) and allocates them across pre-approved lending strategies on the Stellar network. You deposit USDC, receive vault shares (dfTokens) that represent your portion of the pool, and can withdraw when you need liquidity.',
        },
        {
          type: 'callout',
          title: 'No crypto degree required',
          text: 'You do not “trade” inside the vault. You deposit dollars, earn yield while they sit idle, and withdraw when you are ready to fund a deal or move cash back to your wallet.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'How is this different from a bank savings account?',
        },
        {
          type: 'list',
          items: [
            'Transparency — balances and rules live on a public ledger anyone can audit.',
            'Non-custodial — Mercato never holds your private keys; you sign deposits and withdrawals from your own wallet.',
            'Programmable — the vault only moves funds according to its coded rules and approved strategies.',
            'To fund an order, use available USDC in your wallet after withdrawing from the vault.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Why Mercato uses a vault',
        },
        {
          type: 'paragraph',
          text: 'Between orders, investors can deposit USDC in the vault and track the value of their shares. To use those funds for a purchase order, they first request a withdrawal. The amount available depends on liquidity.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'What you actually own',
        },
        {
          type: 'paragraph',
          text: 'When you deposit $1,000 USDC, the vault mints dfTokens to your wallet. Those tokens are your receipt — they track your share of the total pool. If the pool grows from yield, your share is worth more USDC when you withdraw. If other investors also deposit, the pool is larger but your percentage share reflects exactly what you contributed.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Is my money locked forever?',
              answer:
                'No. You can withdraw your share from the Mercato vault when liquidity is available. Withdrawals are initiated from your wallet, just like deposits.',
            },
            {
              question: 'Can Mercato take my funds?',
              answer:
                'Mercato cannot move vault funds on your behalf. Only your wallet signature authorizes deposits and withdrawals. The vault contract enforces the rules on-chain.',
            },
            {
              question: 'Is this the same as investing in a deal?',
              answer:
                'The vault pools deposits across strategies. A deal funds one purchase order with its own repayment term and expected return.',
            },
          ],
        },
      ],
    },
    es: {
      title: '¿Qué es un vault DeFindex? Guía en lenguaje claro',
      description:
        'Qué es un vault DeFindex, cómo guarda tu USDC y por qué Mercato lo usa — sin jerga crypto.',
      excerpt:
        'Un vault es un fondo compartido con reglas claras que pone dólares ociosos a trabajar mientras tú mantienes el control de tu billetera.',
      sections: [
        {
          type: 'paragraph',
          text: 'Si alguna vez te preguntaste por qué Mercato ofrece un “vault” además de invertir en órdenes, no estás solo. La mayoría de quienes operan en cadena de suministro nunca ha usado crypto — y no deberían necesitarlo para entender dónde está su dinero.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'La idea simple',
        },
        {
          type: 'paragraph',
          text: 'Un vault DeFindex es un fondo automatizado que guarda stablecoins (en Mercato, USDC — dólares digitales anclados a $1) y las asigna a estrategias de préstamo aprobadas en Stellar. Depositas USDC, recibes participaciones del vault (dfTokens) y puedes retirar cuando necesites liquidez.',
        },
        {
          type: 'callout',
          title: 'Sin ser experto en crypto',
          text: 'No “operas” dentro del vault. Depositas dólares, ganas rendimiento mientras esperas, y retiras cuando quieras financiar una orden o volver a tu billetera.',
        },
        {
          type: 'heading',
          level: 2,
          text: '¿En qué se diferencia de una cuenta de ahorro?',
        },
        {
          type: 'list',
          items: [
            'Transparencia — saldos y reglas en un libro público auditable.',
            'No custodial — Mercato no guarda tus claves; tú firmas depósitos y retiros.',
            'Programable — el vault solo mueve fondos según reglas y estrategias aprobadas.',
            'Para financiar una orden, usa los USDC disponibles en tu billetera después de retirar del vault.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Por qué Mercato usa un vault',
        },
        {
          type: 'paragraph',
          text: 'Entre órdenes, los inversionistas pueden depositar USDC en el vault y consultar el valor de sus participaciones. Para usar esos fondos en una orden, primero solicitan un retiro. El monto disponible depende de la liquidez.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Mi dinero queda bloqueado para siempre?',
              answer:
                'No. Puedes retirar tu participación cuando haya liquidez. Los retiros se inician desde tu billetera, igual que los depósitos.',
            },
            {
              question: '¿Mercato puede tomar mis fondos?',
              answer:
                'Mercato no puede mover fondos del vault por ti. Solo tu firma autoriza depósitos y retiros.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'why-vaults-earn-yield',
    publishedAt: '2026-06-04',
    readingTimeMinutes: 7,
    category: 'vault',
    audience: 'investor',
    tags: ['yield', 'apy', 'defindex', 'lending', 'usdc'],
    en: {
      title: 'Why Do You Earn More Money in a Vault?',
      description:
        'Understand where vault yield comes from, why APY changes, and what risks non-crypto investors should know.',
      excerpt:
        'Vault yield is not magic — it is interest paid by borrowers who use the liquidity your USDC provides.',
      sections: [
        {
          type: 'paragraph',
          text: '“Why am I earning more just for parking money in the vault?” That is the right question. The answer is the same economic idea as a money-market fund or savings account — but with blockchain transparency and without a bank sitting in the middle.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Where the yield comes from',
        },
        {
          type: 'paragraph',
          text: 'When you deposit USDC into the Mercato DeFindex vault, the vault allocates that liquidity to approved DeFi lending strategies on Stellar. Borrowers pay interest to access that liquidity. A portion of that interest flows back to vault depositors — that is your yield.',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'You deposit USDC and receive dfTokens (your share of the pool).',
            'The vault deploys pooled USDC into lending markets via DeFindex strategies.',
            'Borrowers pay interest; the vault balance grows over time.',
            'Your dfTokens represent a larger USDC value when you withdraw.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Why APY goes up and down',
        },
        {
          type: 'paragraph',
          text: 'The displayed APY (Annual Percentage Yield) is an estimate based on recent strategy performance. It is not a guaranteed fixed rate like a CD. When demand to borrow USDC rises, rates tend to rise; when markets are quiet, rates fall. Mercato shows the current vault APY so you can compare idle cash vs. deal investments.',
        },
        {
          type: 'callout',
          title: 'Yield vs. deal returns',
          text: 'Vault returns depend on the underlying strategies. In a deal, repayment is tied to a specific purchase order and the buyer’s ability to repay.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'What about risk?',
        },
        {
          type: 'paragraph',
          text: 'No yield product is risk-free. Vault strategies carry smart-contract risk, market liquidity risk, and strategy-specific risk. DeFindex vaults use audited contracts and diversified strategies, but you should treat vault yield as incremental return on cash you already hold in USDC — not as a substitute for due diligence on deal investments.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Do I need to claim yield manually?',
              answer:
                'No. Yield accrues inside the vault. Your share value increases; you realize gains when you withdraw USDC.',
            },
            {
              question: 'Why is my balance slightly different from what I deposited?',
              answer:
                'Small differences can reflect accrued yield, rounding, or timing between deposit and the next strategy rebalance. Your My Positions tab shows your current vault value and share of the pool.',
            },
            {
              question: 'Can I lose money?',
              answer:
                'Yes, in extreme scenarios (strategy failure, smart-contract exploit, or illiquidity). Mercato selects established DeFindex infrastructure, but all on-chain finance carries residual risk.',
            },
          ],
        },
      ],
    },
    es: {
      title: '¿Por qué ganas más dinero en un vault?',
      description:
        'De dónde sale el rendimiento del vault, por qué cambia el APY y qué riesgos debe conocer un inversionista sin experiencia crypto.',
      excerpt:
        'El rendimiento no es magia — es interés pagado por quienes piden prestada la liquidez que aporta tu USDC.',
      sections: [
        {
          type: 'paragraph',
          text: '“¿Por qué gano más solo por dejar dinero en el vault?” Es la pregunta correcta. La respuesta es la misma lógica que un fondo de mercado monetario — pero con transparencia blockchain y sin un banco intermediario.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'De dónde sale el rendimiento',
        },
        {
          type: 'paragraph',
          text: 'Al depositar USDC en el vault DeFindex de Mercato, el fondo asigna esa liquidez a estrategias de préstamo aprobadas en Stellar. Los prestatarios pagan interés; parte vuelve a los depositantes — ese es tu rendimiento.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Por qué el APY sube y baja',
        },
        {
          type: 'paragraph',
          text: 'El APY mostrado es una estimación según el rendimiento reciente de las estrategias. No es una tasa fija garantizada. Cuando aumenta la demanda de préstamos en USDC, las tasas suelen subir; cuando el mercado está quieto, bajan.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Debo reclamar el rendimiento manualmente?',
              answer:
                'No. El rendimiento se acumula dentro del vault. Tu participación vale más en USDC al retirar.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'how-mercato-vault-fits-your-investing',
    publishedAt: '2026-06-04',
    readingTimeMinutes: 5,
    category: 'guides',
    audience: 'investor',
    tags: ['mercato', 'investors', 'vault', 'deals', 'portfolio'],
    en: {
      title: 'How the Mercato Vault Fits Your Investing Workflow',
      description:
        'Track your share of the vault, understand the available balance and follow a purchase order through repayment.',
      excerpt:
        'Use the vault as your liquid staging area — earn on idle USDC, then deploy into deals without leaving Mercato.',
      sections: [
        {
          type: 'paragraph',
          text: 'Mercato investors typically juggle two questions: “Where should idle USDC sit?” and “Which deal should I fund next?” The vault answers the first. Deal marketplace answers the second.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'A simple workflow',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'On-ramp or transfer USDC to your Mercato-linked Stellar wallet.',
            'Deposit a portion into the Mercato vault to earn baseline yield.',
            'Monitor My Positions — see your vault value, share of the pool, and deposit history.',
            'When you choose an order, use available wallet USDC or withdraw from the vault before funding the deal.',
            'At repayment, principal and yield return to your wallet — optionally redeposit to the vault.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Reading “My Positions”',
        },
        {
          type: 'paragraph',
          text: 'The My Positions tab shows three things non-crypto users care about: how much is yours, how much belongs to other depositors in the same vault, and a ledger of your deposits and withdrawals. You always know what fraction of the pool you own — important when the vault holds capital from many investors.',
        },
        {
          type: 'callout',
          title: 'Shared pool, clear ownership',
          text: 'The vault TVL (total value locked) is the sum of everyone’s USDC. Your contribution and percentage are displayed separately so you never confuse pool size with personal balance.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'When the vault is not enough',
        },
        {
          type: 'paragraph',
          text: 'The marketplace lists individual orders, each with its own buyer, supplier and repayment terms. On a direct deal, the investor pays the supplier. The buyer repays the investor through escrow after delivery.',
        },
        {
          type: 'paragraph',
          text: 'Open the vault in your dashboard to check your balance and the amount available to withdraw.',
        },
      ],
    },
    es: {
      title: 'Cómo encaja el vault de Mercato en tu forma de invertir',
      description:
        'Consulta tu participación en el vault, revisa el saldo disponible y sigue una orden hasta su devolución.',
      excerpt:
        'Usa el vault como área de espera líquida — gana con USDC ocioso y luego despliega en órdenes sin salir de Mercato.',
      sections: [
        {
          type: 'paragraph',
          text: 'Los inversionistas en Mercato suelen preguntarse: “¿Dónde dejo USDC ocioso?” y “¿Qué orden financio después?”. El vault responde lo primero; el marketplace, lo segundo.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Flujo simple',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Recibe USDC en tu billetera Stellar vinculada a Mercato.',
            'Deposita una parte en el vault de Mercato para rendimiento base.',
            'Revisa My Positions — valor, participación en el fondo e historial.',
            'Al elegir una orden, usa los USDC disponibles en tu billetera o retira del vault antes de financiarla.',
            'Al reembolso, vuelve capital a tu billetera — opcionalmente redeposita.',
          ],
        },
        {
          type: 'paragraph',
          text: '¿Listo? Conecta tu billetera, abre Vaults en el panel y prueba con un depósito pequeño.',
        },
      ],
    },
  },
  {
    slug: 'how-to-create-your-first-deal-on-mercato',
    publishedAt: '2026-06-12',
    readingTimeMinutes: 6,
    category: 'platform',
    audience: 'pyme',
    tags: ['pyme', 'deals', 'create-deal', 'escrow', 'getting-started'],
    en: {
      title: 'How to Create Your First Deal on Mercato',
      description:
        'Choose a supplier, enter your order, review the repayment terms and publish a deal on Mercato.',
      excerpt:
        'Start with a supplier quote. In four steps, turn the products, quantities and prices into a request for funding.',
      sections: [
        {
          type: 'paragraph',
          text: 'Imagine you run a café and need 20 bags of coffee. Your supplier has quoted a price per bag. A Mercato deal tells investors exactly what you want to buy, what it costs and when you plan to repay.',
        },
        {
          type: 'callout',
          title: 'Before you start',
          text: 'Have the quote, the supplier’s company name and your target repayment date handy. Connect your wallet before submitting the order.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 1. Choose the supplier',
        },
        {
          type: 'paragraph',
          text: 'Open Create a deal from your dashboard. Search for the company named on the quote and select it. You can also start from the supplier’s public profile. The supplier must be set up to receive payments.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 2. Describe the order',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Enter the product name and the unit you’re buying, such as a bag of roasted coffee.',
            'Enter the quantity and the price per unit. For 20 bags at 15 USDC each, the order total is 300 USDC.',
            'Add any details that explain the purchase, such as bag size or delivery arrangements.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 3. Set the timing',
        },
        {
          type: 'paragraph',
          text: 'The funding window is how long the order stays open to investors. The repayment term is how long you have to pay back the financing. Check both numbers and the estimated repayment total.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 4. Review and publish',
        },
        {
          type: 'paragraph',
          text: 'Compare the supplier, order total and terms with your quote. Go back to correct any field, then submit. The deal appears in the marketplace awaiting funding. For a direct deal, the investor pays the supplier when they fund it. Repayment escrow comes later, after you confirm delivery.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Do I pay anything to create a deal?',
              answer:
                'Publishing the order only saves the request. It doesn’t transfer funds or deploy an escrow contract.',
            },
            {
              question: 'What if no investor funds my deal?',
              answer:
                'The order stays unfunded. Check its status and funding window on the deal page.',
            },
            {
              question: 'Can I edit a published deal?',
              answer:
                'Open the order and choose Edit while it is still eligible for changes. Editing closes once the order is funded.',
            },
          ],
        },
      ],
    },
    es: {
      title: 'Cómo crear tu primera orden en Mercato',
      description:
        'Elige un proveedor, carga el pedido, revisa las condiciones de pago y publica una orden en Mercato.',
      excerpt:
        'Con la cotización de tu proveedor, convierte los productos, las cantidades y los precios en una solicitud de financiamiento en cuatro pasos.',
      sections: [
        {
          type: 'paragraph',
          text: 'Imagina que tienes una cafetería y necesitas 20 bolsas de café. Tu proveedor ya te cotizó el precio por bolsa. Una orden en Mercato les muestra a los inversionistas qué quieres comprar, cuánto cuesta y cuándo planeas devolver el dinero.',
        },
        {
          type: 'callout',
          title: 'Antes de empezar',
          text: 'Ten a mano la cotización, el nombre de la empresa proveedora y la fecha en que planeas pagar. Conecta tu billetera antes de enviar la orden.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 1. Elige el proveedor',
        },
        {
          type: 'paragraph',
          text: 'Abre Crear orden desde tu panel. Busca la empresa que figura en la cotización y selecciónala. También puedes empezar desde el perfil público del proveedor. El proveedor debe estar habilitado para recibir pagos.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 2. Describe el pedido',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Indica el producto y la unidad de compra, por ejemplo una bolsa de café tostado.',
            'Ingresa la cantidad y el precio por unidad. Para 20 bolsas de 15 USDC cada una, el total es de 300 USDC.',
            'Agrega detalles sobre la compra, como el peso de las bolsas o las condiciones de entrega.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 3. Define los plazos',
        },
        {
          type: 'paragraph',
          text: 'El plazo de financiamiento indica cuánto tiempo estará disponible la orden para los inversionistas. El plazo de devolución indica cuánto tiempo tendrás para pagar. Revisa ambos plazos y el total estimado que devolverás.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 4. Revisa y publica',
        },
        {
          type: 'paragraph',
          text: 'Compara los datos del proveedor, el total y las condiciones con la cotización. Vuelve atrás para corregir cualquier campo y envía la orden. Aparecerá en el mercado a la espera de financiamiento. En una orden directa, el inversionista paga al proveedor al financiarla. El contrato de devolución se crea después de que confirmas la entrega.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Pago algo por crear una orden?',
              answer:
                'Al publicar la orden solo se guarda la solicitud. No se transfieren fondos ni se crea un contrato de garantía.',
            },
            {
              question: '¿Qué pasa si ningún inversionista financia mi orden?',
              answer:
                'La orden queda sin financiar. Revisa su estado y el plazo de financiamiento en la página de la orden.',
            },
            {
              question: '¿Puedo editar una orden publicada?',
              answer:
                'Abre la orden y elige Editar mientras admita cambios. Cuando se financia, ya no puedes editarla.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'what-is-purchase-order-financing',
    publishedAt: '2026-06-11',
    readingTimeMinutes: 6,
    category: 'platform',
    audience: 'pyme',
    tags: ['pyme', 'po-financing', 'working-capital', 'sme', 'cash-flow'],
    en: {
      title: 'What Is Purchase Order Financing and How Does It Help Your Business?',
      description:
        'A plain-language explainer of purchase order (PO) financing for SME owners — what it is, when to use it, and how it frees up cash flow.',
      excerpt:
        'PO financing lets you accept and fulfill orders you could not otherwise afford to stock — without draining your cash or taking on a traditional loan.',
      sections: [
        {
          type: 'paragraph',
          text: 'Many small and medium businesses lose orders not because demand is missing, but because they cannot front the cash to buy inventory before they get paid by their own customers. Purchase order financing solves exactly that gap.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'The core idea',
        },
        {
          type: 'paragraph',
          text: 'Purchase order financing is short-term working capital tied to a specific purchase you need to make from a supplier. Instead of borrowing against your balance sheet, the funding is attached to one clear transaction: buy this inventory now, sell it, then repay from the proceeds.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'How it helps a PyME',
        },
        {
          type: 'list',
          items: [
            'You can accept larger orders without waiting to save up the full purchase cost.',
            'Your cash stays available for payroll, rent, and day-to-day operations.',
            'Repayment is aligned to your sales cycle — typically 30 to 90 days — instead of an open-ended debt.',
            'Terms are agreed up front, so there are no moving targets.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'How Mercato does it differently',
        },
        {
          type: 'paragraph',
          text: 'In a direct deal, an investor pays the supplier for the order. After you confirm receipt, an administrator sets up a repayment escrow. You fund it in USDC, and the investor receives payments as milestones are released.',
        },
        {
          type: 'callout',
          title: 'Check the two totals',
          text: 'The order total is what your supplier receives. The repayment total also accounts for the investor’s return and applicable fees.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Is PO financing the same as a bank loan?',
              answer:
                'No. A bank loan is usually tied to your overall creditworthiness and balance sheet. PO financing is tied to one specific purchase and repaid from the sales it enables.',
            },
            {
              question: 'When should I use it?',
              answer:
                'When you have a confirmed need to buy inventory and a clear path to repay after your sales cycle, but you do not want to drain your cash reserves to do it.',
            },
            {
              question: 'What does it cost me?',
              answer:
                'The review step shows the repayment estimate before you publish the deal. Check the term, return and fees in the breakdown.',
            },
          ],
        },
      ],
    },
    es: {
      title: '¿Qué es el financiamiento de órdenes de compra y cómo ayuda a tu negocio?',
      description:
        'Explicación en lenguaje claro del financiamiento de órdenes de compra para dueños de PyMEs — qué es, cuándo usarlo y cómo libera tu flujo de caja.',
      excerpt:
        'El financiamiento de órdenes de compra te permite aceptar y surtir pedidos que de otro modo no podrías costear — sin agotar tu efectivo ni pedir un préstamo tradicional.',
      sections: [
        {
          type: 'paragraph',
          text: 'Muchas pequeñas y medianas empresas pierden pedidos no por falta de demanda, sino porque no pueden adelantar el efectivo para comprar inventario antes de que sus propios clientes les paguen. El financiamiento de órdenes de compra resuelve justamente ese hueco.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'La idea central',
        },
        {
          type: 'paragraph',
          text: 'El financiamiento de órdenes de compra es capital de trabajo de corto plazo ligado a una compra específica que necesitas hacer a un proveedor. En lugar de endeudarte contra tu balance, el financiamiento se ata a una transacción clara: compra este inventario ahora, véndelo y paga con lo recaudado.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Cómo ayuda a una PyME',
        },
        {
          type: 'list',
          items: [
            'Puedes aceptar pedidos más grandes sin esperar a ahorrar todo el costo de compra.',
            'Tu efectivo queda disponible para nómina, renta y operación diaria.',
            'El pago se alinea a tu ciclo de ventas — típicamente de 30 a 90 días — en vez de una deuda abierta.',
            'Los términos se acuerdan por adelantado, así que no hay sorpresas.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Cómo lo hace distinto Mercato',
        },
        {
          type: 'paragraph',
          text: 'En una orden directa, el inversionista paga al proveedor. Cuando confirmas la recepción, un administrador crea el contrato de devolución. Depositas USDC en él y el inversionista cobra al liberarse los hitos.',
        },
        {
          type: 'callout',
          title: 'Compara los dos totales',
          text: 'El total de la orden es lo que recibe tu proveedor. El total a devolver también incluye el rendimiento del inversionista y las comisiones aplicables.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Es lo mismo que un préstamo bancario?',
              answer:
                'No. Un préstamo bancario suele atarse a tu historial crediticio y tu balance general. El financiamiento de órdenes se ata a una compra específica y se paga con las ventas que habilita.',
            },
            {
              question: '¿Cuándo debo usarlo?',
              answer:
                'Cuando tienes una necesidad confirmada de comprar inventario y un camino claro para pagar tras tu ciclo de ventas, pero no quieres agotar tus reservas de efectivo para lograrlo.',
            },
            {
              question: '¿Cuánto me cuesta?',
              answer:
                'En la revisión verás la devolución estimada antes de publicar la orden. Consulta el plazo, el rendimiento y las comisiones en el desglose.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'what-does-blockchain-escrow-mean-for-your-business',
    publishedAt: '2026-06-10',
    readingTimeMinutes: 5,
    category: 'platform',
    audience: 'pyme',
    tags: ['pyme', 'escrow', 'trustless-work', 'stellar', 'trust'],
    en: {
      title: 'What Does Blockchain Escrow Mean for Your Business?',
      description:
        'Why Mercato uses a smart-contract escrow instead of a traditional bank transfer — and what that means for a PyME in practical terms.',
      excerpt:
        'Follow a buyer’s repayment from the first deposit to the last release. See what you can check on Stellar along the way.',
      sections: [
        {
          type: 'paragraph',
          text: 'The word “blockchain” can sound intimidating, but the escrow behind a Mercato deal does something very familiar: it holds money in the middle until agreed conditions are met. The difference is that the rules are enforced by code on a public ledger, not by a bank’s back office.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'What escrow means here',
        },
        {
          type: 'paragraph',
          text: 'For a direct Mercato deal, the supplier receives payment at funding. After the buyer confirms delivery, an administrator creates a Trustless Work contract on Stellar to manage repayment to the investor.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Who does what?',
        },
        {
          type: 'list',
          items: [
            'The buyer deposits USDC into the repayment escrow.',
            'The contract records the balance and the amount assigned to each milestone.',
            'An administrator approves and releases funded milestones.',
            'The investor receives each payment at the wallet address associated with the deal.',
          ],
        },
        {
          type: 'callout',
          title: 'Deposits and releases',
          text: 'A deposit increases the escrow balance. A release sends funds to the investor. The deal page tracks these events separately.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'What you actually have to do',
        },
        {
          type: 'paragraph',
          text: 'Open the deal after the goods arrive. Confirm delivery, then look for the repayment schedule once the escrow is ready. Connect a compatible wallet to fund the escrow and check the remaining amount after each deposit.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Can Mercato take the funds in escrow?',
              answer:
                'No. The escrow is non-custodial. Funds move only according to the contract’s milestone rules, authorized by the right signatures — not by Mercato unilaterally.',
            },
            {
              question: 'What is USDC?',
              answer:
                'USDC is a digital dollar pegged to $1. Deals settle in USDC on Stellar so values stay stable and transfers are fast and low-cost.',
            },
          ],
        },
      ],
    },
    es: {
      title: '¿Qué significa el escrow en blockchain para tu negocio?',
      description:
        'Por qué Mercato usa un escrow con contrato inteligente en vez de una transferencia bancaria tradicional — y qué significa para una PyME en términos prácticos.',
      excerpt:
        'Sigue la devolución desde el primer depósito hasta la última liberación y descubre qué puedes verificar en Stellar.',
      sections: [
        {
          type: 'paragraph',
          text: 'La palabra “blockchain” puede sonar intimidante, pero el escrow detrás de una orden en Mercato hace algo muy familiar: retiene el dinero en medio hasta que se cumplen las condiciones acordadas. La diferencia es que las reglas las hace cumplir el código en un libro público, no el área administrativa de un banco.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Qué significa escrow aquí',
        },
        {
          type: 'paragraph',
          text: 'En una orden directa de Mercato, el proveedor cobra al financiarse la compra. Cuando la PyME confirma la entrega, un administrador crea un contrato de Trustless Work en Stellar para gestionar la devolución al inversionista.',
        },
        {
          type: 'heading',
          level: 2,
          text: '¿Quién hace qué?',
        },
        {
          type: 'list',
          items: [
            'La PyME deposita USDC en el contrato de devolución.',
            'El contrato registra el saldo y el monto de cada hito.',
            'Un administrador aprueba y libera los hitos con fondos suficientes.',
            'El inversionista recibe cada pago en la dirección de billetera asociada a la orden.',
          ],
        },
        {
          type: 'callout',
          title: 'Depósitos y liberaciones',
          text: 'Un depósito aumenta el saldo del contrato. Una liberación envía fondos al inversionista. La página de la orden muestra estos eventos por separado.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Qué tienes que hacer en realidad',
        },
        {
          type: 'paragraph',
          text: 'Abre la orden cuando llegue la mercadería. Confirma la entrega y consulta el cronograma cuando el contrato esté listo. Conecta una billetera compatible para depositar y revisa el saldo pendiente después de cada pago.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Mercato puede tomar los fondos del escrow?',
              answer:
                'No. El escrow es no custodial. Los fondos se mueven solo según las reglas de hitos del contrato, autorizadas por las firmas correctas — no por Mercato de forma unilateral.',
            },
            {
              question: '¿Qué es USDC?',
              answer:
                'USDC es un dólar digital anclado a $1. Las órdenes se liquidan en USDC sobre Stellar para que los valores se mantengan estables y las transferencias sean rápidas y de bajo costo.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'how-to-set-up-your-supplier-profile-on-mercato',
    publishedAt: '2026-06-15',
    readingTimeMinutes: 2,
    category: 'platform',
    audience: 'supplier',
    tags: ['supplier', 'proveedor', 'profile', 'categories', 'verification'],
    en: {
      title: 'How to Set Up Your Supplier Profile on Mercato',
      description:
        'Set up your company profile, choose business categories and check how buyers see you in the supplier directory.',
      excerpt:
        'A buyer with your quote should be able to find the right company in a few seconds. Start with your business name and logo.',
      sections: [
        {
          type: 'paragraph',
          text: 'A coffee roaster has a quote for 50 bags of beans and needs to finance the order. If two suppliers have similar names, how will the buyer know which one to choose? Your public profile can help.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 1 — Complete your public profile',
        },
        {
          type: 'paragraph',
          text: 'Open your dashboard and go to Supplier Profile. Fill in your company name, a clear description of what you supply, your location, and the categories you serve. Write for a buyer who has never heard of you: what do you make, for whom, and why are you reliable?',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 2 — Upload your logo',
        },
        {
          type: 'paragraph',
          text: 'Add your company logo. A recognizable logo makes your profile look established and helps PyMEs remember you when they compare suppliers side by side. Use a square, high-contrast image so it renders cleanly across the app.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 3 — Choose your business categories',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Open the company that issued the quote.',
            'Select the categories that best describe what this company supplies.',
            'Use the bio to explain where you deliver and the kinds of orders you handle.',
            'Save your changes. If you operate several companies, review each profile separately.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 4 — Review your public listing',
        },
        {
          type: 'paragraph',
          text: 'Find your company by name in the supplier directory. Check your logo, country and description. Try a category filter to see whether buyers can find you that way too.',
        },
        {
          type: 'callout',
          title: 'Before the buyer submits an order',
          text: 'Give the buyer the exact company name shown in the directory. The buyer enters the item, quantity and unit price from your quote when creating the deal.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Is my profile public?',
              answer:
                'Yes — that is the point. PyMEs browse supplier profiles to decide who to work with, so make yours clear, accurate, and complete.',
            },
            {
              question: 'How often should I update it?',
              answer:
                'Update your profile when you change your business name, service area or the types of goods you supply.',
            },
          ],
        },
      ],
    },
    es: {
      title: 'Cómo configurar tu perfil de proveedor en Mercato',
      description:
        'Configura tu empresa, elige categorías y revisa cómo te ven los compradores en el directorio de proveedores.',
      excerpt:
        'Ayuda a quien ya tiene tu cotización a encontrar la empresa correcta. Empieza por el nombre comercial y el logo.',
      sections: [
        {
          type: 'paragraph',
          text: 'Una tostadora tiene una cotización por 50 sacos de café y busca financiar el pedido. Si dos proveedores tienen nombres parecidos, ¿cómo sabrá a cuál elegir? Tu perfil público puede ayudar.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 1 — Completa tu perfil público',
        },
        {
          type: 'paragraph',
          text: 'Abre tu panel y entra a Perfil de Proveedor. Llena el nombre de tu empresa, una descripción clara de lo que ofreces, tu ubicación y las categorías que atiendes. Escribe pensando en un comprador que nunca te ha oído: ¿qué fabricas, para quién y por qué eres confiable?',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 2 — Sube tu logo',
        },
        {
          type: 'paragraph',
          text: 'Agrega el logo de tu empresa. Un logo reconocible hace que tu perfil se vea establecido y ayuda a que las PyMEs te recuerden al comparar proveedores. Usa una imagen cuadrada y de alto contraste para que se vea limpia en toda la app.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 3 — Elige las categorías de tu empresa',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Abre el perfil de la empresa que emitió la cotización.',
            'Selecciona las categorías que mejor describen lo que ofrece esa empresa.',
            'Explica en la descripción dónde entregas y qué tipo de pedidos atiendes.',
            'Guarda los cambios. Si manejas varias empresas, revisa cada perfil por separado.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 4 — Revisa tu perfil público',
        },
        {
          type: 'paragraph',
          text: 'Busca tu empresa por nombre en el directorio de proveedores. Revisa el logo, el país y la descripción. Prueba el filtro de categoría para comprobar que los compradores puedan encontrarte.',
        },
        {
          type: 'callout',
          title: 'Antes de que la PyME publique la orden',
          text: 'Comparte el nombre exacto que aparece en el directorio. Al crear la orden, la PyME ingresa el producto, la cantidad y el precio unitario de tu cotización.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Mi perfil es público?',
              answer:
                'Sí — ese es el punto. Las PyMEs navegan perfiles de proveedores para decidir con quién trabajar, así que haz el tuyo claro, preciso y completo.',
            },
            {
              question: '¿Cada cuánto debo actualizarlo?',
              answer:
                'Actualiza tu perfil cuando cambien el nombre de tu empresa, la zona de entrega o los tipos de productos que ofreces.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'how-to-showcase-your-products-to-attract-pyme-buyers',
    publishedAt: '2026-06-14',
    readingTimeMinutes: 2,
    category: 'platform',
    audience: 'supplier',
    tags: ['supplier', 'proveedor', 'products', 'quotes', 'best-practices'],
    en: {
      title: 'How to Prepare a Quote for a PyME Purchase Order',
      description:
        'Describe the goods, units, prices and delivery terms a PyME needs to create a deal on Mercato.',
      excerpt:
        'Does “50 coffee” mean 50 bags or 50 kilos? A precise quote helps your buyer enter the right quantity and price.',
      sections: [
        {
          type: 'paragraph',
          text: 'The buyer uses your quote to create a purchase order on Mercato. Include the same company name you use in the supplier directory and give the buyer a clear description of each item.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Write descriptions a buyer can act on',
        },
        {
          type: 'list',
          items: [
            'Lead with what the product is and who it is for, in one sentence.',
            'Include the specifics that matter: materials, dimensions, capacity, certifications, minimum order quantity.',
            'Avoid vague claims like “best quality” — state facts a buyer can verify.',
            'Note lead times and whether you can scale volume, since that shapes a PyME’s deal.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Specify the unit',
        },
        {
          type: 'paragraph',
          text: 'For a coffee order, write “50 bags of green coffee, 60 kg per bag”. If you quote a price per bag, the quantity on the order should be 50. A price per kilogram would require a quantity of 3,000.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Price with clarity',
        },
        {
          type: 'paragraph',
          text: 'At 200 USDC per bag, 50 bags cost 10,000 USDC. State whether freight is included and when the quote expires.',
        },
        {
          type: 'callout',
          title: 'Check the order together',
          text: 'Ask the buyer to compare the supplier name, goods, quantity, unit price and total with your quote before publishing the deal.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'Where should I send the quote?',
              answer:
                'Share it directly with the buyer through your usual business channel. The buyer enters the agreed details on Mercato.',
            },
            {
              question: 'Should I show my lowest price?',
              answer:
                'Quote the price you can honor for the agreed quantity. Explain any volume discounts separately.',
            },
          ],
        },
      ],
    },
    es: {
      title: 'Cómo preparar una cotización para la orden de compra de una PyME',
      description:
        'Detalla la mercadería, las unidades, los precios y los plazos de entrega que necesita una PyME para crear una orden en Mercato.',
      excerpt:
        '¿“50 de café” significa 50 sacos o 50 kilos? Una cotización precisa ayuda a tu comprador a ingresar la cantidad y el precio correctos.',
      sections: [
        {
          type: 'paragraph',
          text: 'La PyME usa tu cotización para crear una orden de compra en Mercato. Incluye el mismo nombre de empresa que usas en el directorio y describe cada producto con claridad.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Escribe descripciones sobre las que un comprador pueda actuar',
        },
        {
          type: 'list',
          items: [
            'Empieza diciendo qué es el producto y para quién, en una sola frase.',
            'Incluye lo que importa: materiales, dimensiones, capacidad, certificaciones, pedido mínimo.',
            'Evita frases vagas como “la mejor calidad” — da datos que el comprador pueda verificar.',
            'Indica tiempos de entrega y si puedes escalar volumen, porque eso define la orden de una PyME.',
          ],
        },
        {
          type: 'heading',
          level: 2,
          text: 'Especifica la unidad',
        },
        {
          type: 'paragraph',
          text: 'Para un pedido de café, escribe “50 sacos de café verde de 60 kg cada uno”. Si cotizas por saco, la cantidad de la orden será 50. Si cotizas por kilo, será 3.000.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Pon precios con claridad',
        },
        {
          type: 'paragraph',
          text: 'A 200 USDC por saco, 50 sacos cuestan 10.000 USDC. Aclara si el envío está incluido y hasta cuándo es válida la cotización.',
        },
        {
          type: 'callout',
          title: 'Revisen juntos la orden',
          text: 'Antes de publicar, pide a la PyME que compare el nombre del proveedor, la mercadería, la cantidad, el precio unitario y el total con tu cotización.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Dónde envío la cotización?',
              answer:
                'Compártela directamente con la PyME por el canal comercial habitual. El comprador ingresa los datos acordados en Mercato.',
            },
            {
              question: '¿Debo mostrar mi precio más bajo?',
              answer:
                'Cotiza el precio que puedes mantener para la cantidad acordada. Explica por separado los descuentos por volumen.',
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'how-purchase-order-deals-work-supplier-perspective',
    publishedAt: '2026-06-13',
    readingTimeMinutes: 6,
    category: 'platform',
    audience: 'supplier',
    tags: ['supplier', 'proveedor', 'deals', 'milestones', 'escrow'],
    en: {
      title: 'How Purchase Order Deals Work — A Supplier’s Perspective',
      description:
        'A supplier’s guide to payment, shipment tracking and delivery confirmation for direct deals on Mercato.',
      excerpt:
        'Learn when you receive the invoice amount, where to add tracking and what happens after your buyer confirms delivery.',
      sections: [
        {
          type: 'paragraph',
          text: 'You have an order ready to pack. The buyer is waiting for financing. What tells you it’s time to ship? Here’s how a direct deal moves from a request to a paid invoice.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 1. The buyer places an order',
        },
        {
          type: 'paragraph',
          text: 'The buyer selects your company, lists the goods and sets repayment terms. Check the product, quantity and total against your quote. An order awaiting funding is still a request.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 2. The investor pays your invoice',
        },
        {
          type: 'paragraph',
          text: 'On a direct deal, the investor transfers the invoice amount to your Stellar address in USDC. The investor pays the platform fee separately. Check the deal status and the payment in your wallet.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Step 3. Track the shipment',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Open the funded order in your supplier dashboard.',
            'Check that the shipment matches the order.',
            'Ship the goods and add the tracking details.',
            'Keep your shipping receipt until the buyer confirms delivery.',
          ],
        },
        {
          type: 'callout',
          title: 'If the order uses a funding pool',
          text: 'Individual contributions can arrive over time. Your payment is made when the pool reaches its target and the order settles.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'What happens after delivery?',
        },
        {
          type: 'paragraph',
          text: 'The buyer confirms that the goods arrived. The repayment milestones that follow concern the buyer and investor. Your invoice has already been paid.',
        },
        {
          type: 'faq',
          items: [
            {
              question: 'When do I actually get paid?',
              answer:
                'When a direct deal is funded, you receive the full invoice amount in USDC.',
            },
            {
              question: 'What if there is a dispute?',
              answer:
                'Keep the purchase order, shipping receipt and tracking details together. They help you and the buyer check what was sent and when it arrived.',
            },
            {
              question: 'Do I need crypto experience?',
              answer:
                'You need a Stellar address that can receive USDC. You can manage shipments from your supplier dashboard.',
            },
          ],
        },
      ],
    },
    es: {
      title: 'Cómo funcionan las órdenes de compra — la perspectiva del proveedor',
      description:
        'Guía para proveedores sobre el cobro, el seguimiento del envío y la confirmación de entrega en órdenes directas de Mercato.',
      excerpt:
        'Descubre cuándo cobras la factura, dónde agregar el seguimiento y qué ocurre cuando el comprador confirma la entrega.',
      sections: [
        {
          type: 'paragraph',
          text: 'Tienes un pedido listo para preparar y el comprador espera el financiamiento. ¿Cómo sabes que llegó el momento de enviarlo? Así pasa una orden directa de solicitud a factura pagada.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 1. La PyME crea la orden',
        },
        {
          type: 'paragraph',
          text: 'La PyME selecciona tu empresa, indica la mercadería y define las condiciones de devolución. Compara el producto, la cantidad y el total con tu cotización. Una orden a la espera de financiamiento sigue siendo una solicitud.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 2. El inversionista paga tu factura',
        },
        {
          type: 'paragraph',
          text: 'En una orden directa, el inversionista transfiere el importe de la factura en USDC a tu dirección de Stellar. Paga la comisión de la plataforma por separado. Revisa el estado de la orden y el pago en tu billetera.',
        },
        {
          type: 'heading',
          level: 2,
          text: 'Paso 3. Registra el envío',
        },
        {
          type: 'list',
          ordered: true,
          items: [
            'Abre la orden financiada en tu panel de proveedor.',
            'Comprueba que el envío coincida con el pedido.',
            'Despacha la mercadería y agrega los datos de seguimiento.',
            'Conserva el comprobante hasta que la PyME confirme la entrega.',
          ],
        },
        {
          type: 'callout',
          title: 'Si la orden usa un fondo colectivo',
          text: 'Los aportes pueden llegar en distintos momentos. Recibes el pago cuando se alcanza la meta y se liquida la orden.',
        },
        {
          type: 'heading',
          level: 2,
          text: '¿Qué sucede después de la entrega?',
        },
        {
          type: 'paragraph',
          text: 'La PyME confirma que recibió la mercadería. Los hitos de devolución corresponden a la PyME y al inversionista. Tu factura ya está pagada.',
        },
        {
          type: 'faq',
          items: [
            {
              question: '¿Cuándo cobro realmente?',
              answer:
                'Al financiarse una orden directa, recibes el total de la factura en USDC.',
            },
            {
              question: '¿Qué pasa si hay una disputa?',
              answer:
                'Guarda la orden, el comprobante y los datos de seguimiento. Sirven para revisar con el comprador qué se envió y cuándo llegó.',
            },
            {
              question: '¿Necesito experiencia en crypto?',
              answer:
                'Necesitas una dirección de Stellar que pueda recibir USDC. Puedes gestionar los envíos desde tu panel de proveedor.',
            },
          ],
        },
      ],
    },
  },
]

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug)
}

export function getAllBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  )
}

export function getBlogPostSlugs(): string[] {
  return BLOG_POSTS.map((post) => post.slug)
}
