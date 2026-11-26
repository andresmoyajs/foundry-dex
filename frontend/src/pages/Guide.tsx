import { NavLink } from 'react-router-dom'

const steps = [
  { id: '01', title: 'Inicia la blockchain local', text: 'Anvil crea una red EVM local con cuentas financiadas. Déjalo ejecutándose durante toda la sesión.', code: `anvil`, note: 'RPC: http://127.0.0.1:8545 · Chain ID: 31337' },
  { id: '02', title: 'Compila los contratos', text: 'Foundry compila TokenA, TokenB, Faucet y LiquidityPool y genera sus artefactos en contracts/out.', code: `cd contracts\nforge build\nforge test` },
  { id: '03', title: 'Despliega y fondea', text: 'El script crea ambos tokens, despliega Faucet y Pool, y transfiere automáticamente la mitad del suministro de TKA y TKB al Faucet.', code: `forge script script/Deploy.s.sol:Deploy \\\n  --rpc-url http://127.0.0.1:8545 \\\n  --broadcast --unlocked \\\n  --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`, note: 'Guarda las direcciones TOKEN_A, TOKEN_B, FAUCET y POOL mostradas al finalizar.' },
  { id: '04', title: 'Sincroniza las direcciones', text: 'Copia las direcciones nuevas después de cada reinicio y despliegue de Anvil.', code: `# frontend/.env\nVITE_RPC_URL=http://127.0.0.1:8545\nVITE_FAUCET_ADDRESS=<FAUCET>\nVITE_POOL_ADDRESS=<POOL>\n\n# backend/.env\nRPC_URL=http://127.0.0.1:8545\nFAUCET=<FAUCET>\nPOOL=<POOL>` },
  { id: '05', title: 'Configura MetaMask', text: 'Agrega la red Anvil Local y conecta una de las cuentas mostradas por Anvil. En desarrollo puedes importar una de sus claves privadas de prueba.', code: `Nombre: Anvil Local\nRPC URL: http://127.0.0.1:8545\nChain ID: 31337\nSímbolo: ETH`, note: 'Nunca uses las claves privadas de Anvil en una red pública.' },
  { id: '06', title: 'Solicita tokens', text: 'Conecta MetaMask en Faucet y solicita TKA y TKB. El contrato transfiere 10 tokens por solicitud desde su propio saldo.', link: { to: '/', label: 'Abrir Faucet' } },
  { id: '07', title: 'Aprobaciones ERC-20', text: 'Antes de añadir liquidez o intercambiar, el Pool necesita permiso para mover tus tokens. La interfaz revisa allowance y solicita approve automáticamente.', code: `TKA.approve(POOL_ADDRESS, amountA)\nTKB.approve(POOL_ADDRESS, amountB)`, note: 'MetaMask puede pedir una aprobación y luego una segunda firma para ejecutar la operación.' },
  { id: '08', title: 'Añade liquidez y haz swaps', text: 'En Añadir deposita ambos activos para recibir LPT. Después podrás intercambiar TKA ↔ TKB o retirar tu posición usando LPT.', link: { to: '/pool', label: 'Abrir Pool' } },
  { id: '09', title: 'Activa RabbitMQ y eventos', text: 'RabbitMQ transporta los eventos emitidos por los contratos. Inicia RabbitMQ, luego el backend y finalmente el frontend.', code: `rabbitmq-server\n\n# otra terminal\ncd backend && npm start\n\n# otra terminal\ncd frontend && npm run dev`, link: { to: '/events', label: 'Ver Events' } },
]

function Guide() {
  return <div className="app-shell guide-shell">
    <header className="topbar"><NavLink to="/" className="brand"><span className="brand-mark">F</span><span>Foundry<span className="brand-muted">Dex</span></span></NavLink><nav className="nav-links"><NavLink to="/" end>Faucet</NavLink><NavLink to="/pool">Pool</NavLink><NavLink to="/events">Events</NavLink><NavLink to="/guide">Guide</NavLink></nav><div className="docs-badge">Docs</div></header>
    <main className="guide-main">
      <section className="guide-hero"><div className="eyebrow"><span className="pulse-dot"/> Getting started</div><h1>De cero a tu primer swap.</h1><p>Todo lo necesario para levantar FoundryDex, desplegar los contratos y completar el flujo de liquidez local.</p></section>
      <section className="architecture" aria-label="Arquitectura"><div><span>01</span><strong>Solidity</strong><small>Contratos</small></div><b>→</b><div><span>02</span><strong>Anvil</strong><small>Blockchain</small></div><b>→</b><div><span>03</span><strong>RabbitMQ</strong><small>Eventos</small></div><b>→</b><div><span>04</span><strong>React</strong><small>Interfaz</small></div></section>
      <section className="guide-content"><aside className="guide-index"><strong>En esta guía</strong>{steps.map(step=><a key={step.id} href={`#step-${step.id}`}>{step.id}<span>{step.title}</span></a>)}</aside><div className="guide-steps">{steps.map(step=><article id={`step-${step.id}`} className="guide-step" key={step.id}><div className="step-number">{step.id}</div><div className="step-body"><h2>{step.title}</h2><p>{step.text}</p>{step.code&&<pre><code>{step.code}</code></pre>}{step.note&&<div className="guide-note"><span>i</span>{step.note}</div>}{step.link&&<NavLink className="guide-link" to={step.link.to}>{step.link.label}<span>→</span></NavLink>}</div></article>)}</div></section>
      <section className="reset-warning"><span>!</span><div><strong>Anvil no conserva el estado</strong><p>Cada vez que reinicias Anvil debes desplegar nuevamente y actualizar las direcciones en ambos archivos <code>.env</code>. Después reinicia backend y frontend.</p></div></section>
    </main>
  </div>
}
export default Guide
