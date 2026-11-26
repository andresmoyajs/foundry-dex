# FoundryDex — Material para portafolio

FoundryDex es una aplicación descentralizada de intercambio construida como proyecto educativo full-stack. Permite obtener tokens de prueba, aportar y retirar liquidez, intercambiar activos y visualizar eventos blockchain en tiempo real.

## Resumen del proyecto

- Faucet para distribuir Token A (TKA) y Token B (TKB).
- Pool de liquidez TKA/TKB.
- Swaps bidireccionales con comisión del 0.3%.
- Emisión de LP Tokens (LPT) para representar posiciones de liquidez.
- Aprobaciones ERC-20 automáticas desde la interfaz.
- Integración con MetaMask y red local Anvil.
- Procesamiento de eventos mediante RabbitMQ.
- API REST y streaming en tiempo real con Server-Sent Events.
- Interfaz responsive inspirada en shadcn/ui.
- Guía integrada de instalación y uso.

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

## Tecnologías utilizadas

### Frontend

- React 19
- TypeScript
- Vite 8
- React Router DOM
- ethers.js 6
- CSS responsive personalizado
- Server-Sent Events mediante `EventSource`
- MetaMask / proveedor EIP-1193

### Smart contracts y blockchain

- Solidity 0.8.x
- Foundry
- Forge para compilación, pruebas y despliegue
- Anvil como blockchain EVM local
- OpenZeppelin Contracts
- Estándar ERC-20
- Scripts Solidity con `forge script`

### Backend y mensajería

- Node.js
- Express 5
- ethers.js
- RabbitMQ
- amqplib
- API REST
- Server-Sent Events (SSE)
- CORS
- dotenv

### Herramientas y prácticas

- npm
- ESLint
- TypeScript strict checks
- Variables de entorno
- Arquitectura dirigida por eventos
- Diseño responsive desktop/mobile
- Separación entre frontend, backend y contratos

## Contratos

### TokenA y TokenB

Tokens ERC-20 utilizados como activos de prueba. El suministro se crea durante el despliegue y una parte se transfiere al Faucet.

### Faucet

Mantiene reservas de TKA y TKB y entrega una cantidad fija a cada usuario mediante `requestTokenA()` y `requestTokenB()`.

### LiquidityPool

Administra reservas de ambos activos y permite:

- `addLiquidity()`
- `removeLiquidity()`
- `swapAforB()`
- `swapBforA()`
- `simulateSwapAforB()`
- `simulateSwapBforA()`

### LPToken

Token ERC-20 emitido al aportar liquidez. Representa la participación del usuario en el Pool y se quema al retirarla.

## Flujo funcional

1. Anvil inicia una red EVM local.
2. El script despliega TKA, TKB, Faucet, Pool y LPT.
3. Parte del suministro se transfiere al Faucet.
4. El usuario conecta MetaMask y solicita tokens.
5. La interfaz solicita las aprobaciones ERC-20 necesarias.
6. El usuario aporta liquidez y recibe LPT.
7. Los usuarios intercambian TKA y TKB usando las reservas.
8. Los contratos emiten eventos on-chain.
9. El backend escucha y publica esos eventos en RabbitMQ.
10. Un consumidor los expone por REST y SSE a la página Events.

## Capturas desktop

### Faucet

![Faucet desktop](01-faucet-desktop.png)

### Pool — Swap

![Pool desktop](02-pool-desktop.png)

### Eventos en tiempo real

![Events desktop](03-events-desktop.png)

### Guía de uso

![Guide desktop](04-guide-desktop.png)

### Añadir liquidez

![Añadir liquidez](09-pool-add-liquidity.png)

### Retirar liquidez

![Retirar liquidez](10-pool-remove-liquidity.png)

## Capturas móviles

### Faucet móvil

![Faucet mobile](05-faucet-mobile.png)

### Pool móvil

![Pool mobile](06-pool-mobile.png)

### Events móvil

![Events mobile](07-events-mobile.png)

### Guide móvil

![Guide mobile](08-guide-mobile.png)

## Aspectos técnicos destacables

- Integración directa de React con contratos Solidity mediante ethers.js.
- Restauración automática de la sesión autorizada de MetaMask.
- Manejo de cambios de cuenta y red.
- Lectura de reservas, balances, allowances y posiciones LP.
- Aprobaciones ERC-20 previas a depósitos y swaps.
- Estados de transacción y mensajes de error comprensibles.
- Pipeline de eventos desacoplado mediante RabbitMQ.
- Streaming SSE con reconexión automática del navegador.
- Despliegue reproducible de contratos con Foundry.
- Diseño consistente y adaptable a diferentes tamaños de pantalla.

## Descripción corta para portafolio

> FoundryDex es una dApp full-stack para experimentar con conceptos DeFi. Incluye contratos ERC-20, Faucet, pool de liquidez, LP Tokens, swaps con comisión, conexión con MetaMask y una arquitectura de eventos en tiempo real basada en RabbitMQ, Express y SSE. Fue desarrollada con Solidity, Foundry, React, TypeScript, Vite, ethers.js y Node.js.

## Posibles mejoras futuras

- Despliegue en una testnet pública como Sepolia.
- Fórmula AMM de producto constante más completa.
- Protección de slippage y cantidades mínimas de salida.
- Uso de `SafeERC20` y protección contra reentrancia.
- Persistencia de eventos en PostgreSQL o MongoDB.
- Pruebas end-to-end del frontend.
- Despliegue público del frontend, backend y RabbitMQ administrado.
