import { useCallback, useEffect, useState } from 'react'
import { ethers } from 'ethers'
import { NavLink } from 'react-router-dom'

const POOL = import.meta.env.VITE_POOL_ADDRESS ?? '0xbCF26943C0197d2eE0E5D05c716Be60cc2761508'
const RPC = import.meta.env.VITE_RPC_URL ?? 'http://127.0.0.1:8545'
const poolAbi = ['function tokenA() view returns(address)', 'function tokenB() view returns(address)', 'function getReserves() view returns(uint256,uint256)', 'function getLPTokenBalance(address) view returns(uint256)', 'function addLiquidity(uint256,uint256)', 'function removeLiquidity(uint256)', 'function swapAforB(uint256)', 'function swapBforA(uint256)', 'function simulateSwapAforB(uint256) view returns(uint256)', 'function simulateSwapBforA(uint256) view returns(uint256)']
const erc20Abi = ['function balanceOf(address) view returns(uint256)', 'function allowance(address,address) view returns(uint256)', 'function approve(address,uint256) returns(bool)']
type Mode = 'swap' | 'add' | 'remove'; type Direction = 'AtoB' | 'BtoA'
type WalletProvider = ethers.Eip1193Provider & { on?: (event: string, listener: (...args: unknown[]) => void) => void; removeListener?: (event: string, listener: (...args: unknown[]) => void) => void }
type EthWindow = Window & { ethereum?: WalletProvider }
const fmt = (v: bigint, d = 4) => Number(ethers.formatEther(v)).toLocaleString('en-US', { maximumFractionDigits: d })
const short = (v: string) => `${v.slice(0, 6)}...${v.slice(-4)}`
const message = (e: unknown) => { const x = e as { code?: number | string; shortMessage?: string }; if (x?.code === 4001 || x?.code === 'ACTION_REJECTED') return 'Operación rechazada en MetaMask.'; if (x?.shortMessage?.includes('execution reverted')) return 'El contrato rechazó la operación. Revisa tus saldos y la liquidez.'; return x?.shortMessage ?? 'No se pudo completar la transacción.' }

function Pool() {
  const [mode, setMode] = useState<Mode>('swap'), [direction, setDirection] = useState<Direction>('AtoB'), [account, setAccount] = useState('')
  const [reserves, setReserves] = useState<[bigint, bigint]>([0n, 0n]), [balances, setBalances] = useState<[bigint, bigint]>([0n, 0n]), [lp, setLp] = useState(0n), [tokens, setTokens] = useState<[string, string]>(['', ''])
  const [input, setInput] = useState(''), [output, setOutput] = useState(''), [amountA, setAmountA] = useState(''), [amountB, setAmountB] = useState(''), [remove, setRemove] = useState('')
  const [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const read = useCallback(async (wallet?: string) => { setLoading(true); try { const p = new ethers.JsonRpcProvider(RPC), c = new ethers.Contract(POOL, poolAbi, p); const [r, a, b] = await Promise.all([c.getReserves() as Promise<[bigint, bigint]>, c.tokenA() as Promise<string>, c.tokenB() as Promise<string>]); setReserves([r[0], r[1]]); setTokens([a, b]); const w = wallet ?? account; if (w) { const ca = new ethers.Contract(a, erc20Abi, p), cb = new ethers.Contract(b, erc20Abi, p); const [ba, bb, l] = await Promise.all([ca.balanceOf(w) as Promise<bigint>, cb.balanceOf(w) as Promise<bigint>, c.getLPTokenBalance(w) as Promise<bigint>]); setBalances([ba, bb]); setLp(l) } } catch { setNotice({ type: 'error', text: 'No se pudo leer el pool. Confirma que Anvil y el despliegue estén activos.' }) } finally { setLoading(false) } }, [account])
  const connect = useCallback(async () => { const eth = (window as EthWindow).ethereum; if (!eth) { setNotice({ type: 'error', text: 'MetaMask es necesario para interactuar con el pool.' }); return null } try { const p = new ethers.BrowserProvider(eth), accounts = await p.send('eth_requestAccounts', []) as string[]; if (Number((await p.getNetwork()).chainId) !== 31337) { try { await p.send('wallet_switchEthereumChain', [{ chainId: '0x7A69' }]) } catch (e) { if ((e as { code?: number }).code !== 4902) throw e; await p.send('wallet_addEthereumChain', [{ chainId: '0x7A69', chainName: 'Anvil Local', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: [RPC] }]) } } setAccount(accounts[0]); await read(accounts[0]); return new ethers.BrowserProvider(eth) } catch (e) { setNotice({ type: 'error', text: message(e) }); return null } }, [read])
  const provider = async () => { const eth = (window as EthWindow).ethereum; return account && eth ? new ethers.BrowserProvider(eth) : connect() }
  const approve = async (address: string, value: bigint, signer: ethers.Signer) => { const c = new ethers.Contract(address, erc20Abi, signer); if ((await c.allowance(await signer.getAddress(), POOL) as bigint) < value) { setNotice({ type: 'success', text: 'Confirma la aprobación del token en MetaMask.' }); await (await c.approve(POOL, value)).wait() } }
  const execute = async (action: Mode) => { setBusy(true); setNotice(null); try { const p = await provider(); if (!p) return; const s = await p.getSigner(), c = new ethers.Contract(POOL, poolAbi, s); if (action === 'swap') { const v = ethers.parseEther(input || '0'); if (v <= 0n) throw Error('amount'); const i = direction === 'AtoB' ? 0 : 1; await approve(tokens[i], v, s); await (await (direction === 'AtoB' ? c.swapAforB(v) : c.swapBforA(v))).wait(); setInput(''); setOutput('') } else if (action === 'add') { const a = ethers.parseEther(amountA || '0'), b = ethers.parseEther(amountB || '0'); if (a <= 0n || b <= 0n) throw Error('amount'); await approve(tokens[0], a, s); await approve(tokens[1], b, s); await (await c.addLiquidity(a, b)).wait(); setAmountA(''); setAmountB('') } else { const v = ethers.parseEther(remove || '0'); if (v <= 0n) throw Error('amount'); await (await c.removeLiquidity(v)).wait(); setRemove('') } setNotice({ type: 'success', text: 'Transacción confirmada correctamente.' }); await read(await s.getAddress()) } catch (e) { setNotice({ type: 'error', text: e instanceof Error && e.message === 'amount' ? 'Ingresa una cantidad mayor que cero.' : message(e) }) } finally { setBusy(false) } }
  useEffect(() => {
    const eth = (window as EthWindow).ethereum
    const restore = async () => {
      if (!eth?.request) { await read(); return }
      try {
        const accounts = await eth.request({ method: 'eth_accounts' }) as string[]
        setAccount(accounts[0] ?? '')
        await read(accounts[0])
      } catch { await read() }
    }
    const accountsChanged = (...args: unknown[]) => {
      const accounts = args[0] as string[]
      setAccount(accounts?.[0] ?? '')
      void read(accounts?.[0])
    }
    const chainChanged = () => void read(account)
    const timer = window.setTimeout(() => void restore(), 0)
    eth?.on?.('accountsChanged', accountsChanged)
    eth?.on?.('chainChanged', chainChanged)
    return () => {
      window.clearTimeout(timer)
      eth?.removeListener?.('accountsChanged', accountsChanged)
      eth?.removeListener?.('chainChanged', chainChanged)
    }
  }, [read, account])
  useEffect(() => { const t = setTimeout(async () => { if (!input || Number(input) <= 0 || reserves[0] === 0n || reserves[1] === 0n) { setOutput(''); return } try { const c = new ethers.Contract(POOL, poolAbi, new ethers.JsonRpcProvider(RPC)), v = ethers.parseEther(input), o = direction === 'AtoB' ? await c.simulateSwapAforB(v) : await c.simulateSwapBforA(v); setOutput(ethers.formatEther(o)) } catch { setOutput('') } }, 250); return () => clearTimeout(t) }, [input, direction, reserves])
  const from = direction === 'AtoB' ? 0 : 1, to = from === 0 ? 1 : 0
  return <div className="app-shell"><header className="topbar"><NavLink to="/" className="brand"><span className="brand-mark">F</span><span>Foundry<span className="brand-muted">Dex</span></span></NavLink><nav className="nav-links"><NavLink to="/" end>Faucet</NavLink><NavLink to="/pool">Pool</NavLink><NavLink to="/events">Events</NavLink><NavLink to="/guide">Guide</NavLink></nav><button className="wallet-button" onClick={() => void connect()}><span className={`status-dot ${account ? 'online' : ''}`} />{account ? short(account) : 'Conectar wallet'}</button></header>
    <main className="pool-main"><section className="pool-heading"><div><div className="eyebrow"><span className="pulse-dot" /> Liquidity protocol</div><h1>Intercambia y aporta liquidez.</h1><p>Opera con Token A y Token B directamente en tu pool local.</p></div><div className="reserve-summary"><span>Liquidez total</span><strong>{fmt(reserves[0] + reserves[1], 2)}</strong><small>TKA + TKB</small></div></section>
      <div className="pool-layout"><section className="trade-card"><div className="mode-tabs"><button className={mode === 'swap' ? 'active' : ''} onClick={() => setMode('swap')}>Swap</button><button className={mode === 'add' ? 'active' : ''} onClick={() => setMode('add')}>Añadir</button><button className={mode === 'remove' ? 'active' : ''} onClick={() => setMode('remove')}>Retirar</button></div>
        {mode === 'swap' && <div className="trade-form"><TokenInput label="Pagas" token={from ? 'TKB' : 'TKA'} value={input} set={setInput} balance={balances[from]} max /><button className="flip-button" onClick={() => { setDirection(v => v === 'AtoB' ? 'BtoA' : 'AtoB'); setInput(output); setOutput(input) }}>⇅</button><TokenInput label="Recibes (estimado)" token={to ? 'TKB' : 'TKA'} value={output} balance={balances[to]} readOnly /><div className="trade-detail"><span>Fee del pool</span><strong>0.30%</strong></div><button className="primary-action" disabled={busy} onClick={() => void execute('swap')}>{busy ? 'Confirmando…' : account ? 'Intercambiar' : 'Conectar e intercambiar'}</button></div>}
        {mode === 'add' && <div className="trade-form"><TokenInput label="Token A" token="TKA" value={amountA} set={setAmountA} balance={balances[0]} max /><TokenInput label="Token B" token="TKB" value={amountB} set={setAmountB} balance={balances[1]} max /><button className="primary-action" disabled={busy} onClick={() => void execute('add')}>{busy ? 'Confirmando…' : 'Añadir liquidez'}</button></div>}
        {mode === 'remove' && <div className="trade-form"><TokenInput label="LP Tokens a retirar" token="LPT" value={remove} set={setRemove} balance={lp} max /><div className="percentage-row">{[25, 50, 75, 100].map(p => <button key={p} onClick={() => setRemove(ethers.formatEther(lp * BigInt(p) / 100n))}>{p}%</button>)}</div><button className="primary-action" disabled={busy || lp === 0n} onClick={() => void execute('remove')}>{busy ? 'Confirmando…' : 'Retirar liquidez'}</button></div>}
        {notice && <div className={`notice pool-notice ${notice.type}`}><span>{notice.type === 'success' ? '✓' : '!'}</span>{notice.text}</div>}</section>
        <aside className="pool-sidebar"><h2>Estado del pool</h2><div className="reserve-row"><span><i className="token-mini a">A</i>Token A</span><strong>{loading ? '—' : fmt(reserves[0], 2)} TKA</strong></div><div className="reserve-row"><span><i className="token-mini b">B</i>Token B</span><strong>{loading ? '—' : fmt(reserves[1], 2)} TKB</strong></div><div className="sidebar-divider" /><div className="stat-row"><span>Tu posición LP</span><strong>{fmt(lp)} LPT</strong></div><div className="stat-row"><span>Contrato</span><code>{short(POOL)}</code></div><div className="pool-status"><i className="network-dot" /> Anvil · Chain ID 31337</div></aside></div></main></div>
}
function TokenInput({ label, token, value, set, balance, max, readOnly }: { label: string; token: string; value: string; set?: (v: string) => void; balance: bigint; max?: boolean; readOnly?: boolean }) { return <div className="token-input"><div className="input-meta"><label>{label}</label><span>Balance: {fmt(balance)} {max && <button onClick={() => set?.(ethers.formatEther(balance))}>MAX</button>}</span></div><div><input inputMode="decimal" placeholder="0.0" value={value} readOnly={readOnly} onChange={e => set?.(e.target.value.replace(/[^0-9.]/g, ''))} /><span className={`asset-pill ${token === 'TKB' ? 'cyan' : ''}`}>{token}</span></div></div> }
export default Pool
