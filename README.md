# FoundryDex

> DEX educativo full-stack sobre una red EVM local, con faucet, pool de liquidez, swaps y eventos blockchain en tiempo real.

![FoundryDex — Pool](imagenes/portfolio/02-pool-desktop.png)

## Datos para publicar en GitHub

- **Nombre del repositorio:** `foundry-dex`
- **Título:** FoundryDex — DEX full-stack con Solidity, Foundry y React
- **Descripción:** dApp educativa DeFi con tokens ERC-20, faucet, pool de liquidez, LP tokens, swaps con comisión y eventos en tiempo real mediante RabbitMQ, Express y SSE.
- **Topics sugeridos:** `solidity`, `foundry`, `defi`, `dex`, `react`, `typescript`, `ethers`, `anvil`, `rabbitmq`, `web3`

## Descripción

FoundryDex es una aplicación descentralizada creada para practicar el ciclo completo de una dApp DeFi. Incluye contratos inteligentes para dos tokens ERC-20, un faucet y un pool de liquidez; una interfaz responsive conectada a MetaMask; y un backend que escucha eventos on-chain, los procesa con RabbitMQ y los transmite al navegador mediante Server-Sent Events.

El proyecto está diseñado para ejecutarse localmente con Anvil. No utiliza dinero real ni está preparado para producción.

## Funcionalidades

- Entrega de tokens de prueba TKA y TKB desde un faucet.
- Aporte y retiro de liquidez.
- Emisión y quema de LP Tokens (LPT).
- Swaps TKA ↔ TKB con comisión del 0,3 %.
- Aprobaciones ERC-20 desde la interfaz.
- Conexión con MetaMask y restauración de sesión.
- Historial y streaming de eventos en tiempo real.
- Interfaz adaptable a escritorio y móvil.
- Guía de uso incluida en la aplicación.

## Arquitectura

```text
React + Vite
    │
    ├── ethers.js ──► MetaMask ──► Anvil
    │                                │
    │                         Smart contracts
    │                                │
    └── EventSource ◄── Express ◄── RabbitMQ
                              ▲         ▲
                              └── ethers.js listeners
```

## Tecnologías

- **Contratos:** Solidity, Foundry, Forge, Anvil y OpenZeppelin.
- **Frontend:** React, TypeScript, Vite, ethers.js, React Router y Material UI.
- **Backend:** Node.js, Express, ethers.js, RabbitMQ, REST y SSE.
- **Wallet:** MetaMask o cualquier proveedor compatible con EIP-1193.

## Requisitos

- Git
- Node.js 20 o superior y npm
- [Foundry](https://getfoundry.sh/)
- RabbitMQ 4 o superior, instalado localmente o mediante Docker
- MetaMask

## Réplica local paso a paso

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/TU_USUARIO/foundry-dex.git
cd foundry-dex

cd contracts
forge install foundry-rs/forge-std@v1.17.0 --no-git
forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git
cd ../frontend && npm install
cd ../backend && npm install
cd ..
```

### 2. Iniciar Anvil

En una terminal independiente:

```bash
anvil
```

La red local queda disponible en `http://127.0.0.1:8545`, con Chain ID `31337`. Mantén esta terminal abierta.

### 3. Compilar, probar y desplegar los contratos

En una segunda terminal:

```bash
cd contracts
forge build
forge test
forge script script/Deploy.s.sol:Deploy \
  --rpc-url http://127.0.0.1:8545 \
  --broadcast \
  --unlocked \
  --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

Al finalizar, copia las direcciones impresas como `TOKEN_A`, `TOKEN_B`, `FAUCET` y `POOL`.

### 4. Configurar las variables de entorno

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Edita `frontend/.env`:

```dotenv
VITE_RPC_URL=http://127.0.0.1:8545
VITE_API_URL=http://127.0.0.1:3001
VITE_FAUCET_ADDRESS=<DIRECCION_FAUCET>
VITE_POOL_ADDRESS=<DIRECCION_POOL>
```

Edita `backend/.env`:

```dotenv
PORT=3001
RPC_URL=http://127.0.0.1:8545
FAUCET=<DIRECCION_FAUCET>
POOL=<DIRECCION_POOL>
RABBITMQ_URL=amqp://localhost
```

No subas archivos `.env` ni claves privadas al repositorio.

### 5. Iniciar RabbitMQ

Con una instalación local:

```bash
rabbitmq-server
```

O con Docker:

```bash
docker run --rm --name foundry-dex-rabbitmq \
  -p 5672:5672 -p 15672:15672 \
  rabbitmq:4-management
```

### 6. Iniciar backend y frontend

En terminales separadas:

```bash
cd backend
npm start
```

```bash
cd frontend
npm run dev
```

Abre la URL que muestre Vite, normalmente `http://localhost:5173`.

### 7. Configurar MetaMask

Agrega una red manual con estos datos:

```text
Nombre: Anvil Local
RPC URL: http://127.0.0.1:8545
Chain ID: 31337
Símbolo: ETH
```

Importa únicamente para desarrollo una de las cuentas de prueba que Anvil muestra al iniciar. Nunca utilices esas claves en una red pública.

## Uso

1. Conecta MetaMask en la sección **Faucet**.
2. Solicita TKA y TKB.
3. En **Pool**, añade liquidez para recibir LPT.
4. Realiza swaps entre TKA y TKB o retira tu posición.
5. Consulta **Events** para ver los eventos procesados en tiempo real.

## API de eventos

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado del backend y RabbitMQ |
| `GET` | `/api/events` | Historial en memoria, hasta 100 eventos |
| `GET` | `/api/events/stream` | Flujo SSE de nuevos eventos |

## Capturas

### Escritorio

| Faucet | Pool |
|---|---|
| ![Faucet en escritorio](imagenes/portfolio/01-faucet-desktop.png) | ![Pool en escritorio](imagenes/portfolio/02-pool-desktop.png) |

| Eventos | Guía |
|---|---|
| ![Eventos en escritorio](imagenes/portfolio/03-events-desktop.png) | ![Guía en escritorio](imagenes/portfolio/04-guide-desktop.png) |

| Añadir liquidez | Retirar liquidez |
|---|---|
| ![Añadir liquidez](imagenes/portfolio/09-pool-add-liquidity.png) | ![Retirar liquidez](imagenes/portfolio/10-pool-remove-liquidity.png) |

### Móvil

| Faucet | Pool | Eventos | Guía |
|---|---|---|---|
| ![Faucet móvil](imagenes/portfolio/05-faucet-mobile.png) | ![Pool móvil](imagenes/portfolio/06-pool-mobile.png) | ![Eventos móvil](imagenes/portfolio/07-events-mobile.png) | ![Guía móvil](imagenes/portfolio/08-guide-mobile.png) |

## Estructura del proyecto

```text
foundry-dex/
├── contracts/   # Contratos, pruebas y script de despliegue
├── backend/     # Listeners, RabbitMQ, API REST y SSE
├── frontend/    # Interfaz React + TypeScript
└── imagenes/    # Capturas para documentación y portafolio
```

## Reinicio del entorno

Anvil no conserva el estado entre ejecuciones. Después de reiniciarlo debes volver a desplegar los contratos, actualizar las direcciones en ambos archivos `.env` y reiniciar el backend y el frontend.

## Aviso

Proyecto educativo y experimental. Los contratos no han sido auditados y no deben desplegarse con fondos reales.
