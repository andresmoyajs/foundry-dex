import { useCallback, useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { NavLink } from 'react-router-dom'

const FAUCET_ADDRESS = import.meta.env.VITE_FAUCET_ADDRESS ?? '0x1275D096B9DBf2347bD2a131Fb6BDaB0B4882487'
const RPC_URL = import.meta.env.VITE_RPC_URL ?? 'http://127.0.0.1:8545'
const CHAIN_ID = 31337
const faucetAbi = ['function requestTokenA() external', 'function requestTokenB() external', 'function getFaucetBalance() external view returns (uint256, uint256)', 'function MAX_TOKENS() external view returns (uint256)']
type Token = 'A' | 'B'
type WalletProvider = ethers.Eip1193Provider & {
  on?: (event: string, listener: (...args: unknown[]) => void) => void
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void
}
type EthereumWindow = Window & { ethereum?: WalletProvider }

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`
function friendlyError(error: unknown) {
  if (!error || typeof error !== 'object') return 'No se pudo completar la operación.'
  const value = error as { code?: string | number; shortMessage?: string; message?: string }
  if (value.code === 4001 || value.code === 'ACTION_REJECTED') return 'La transacción fue rechazada en la wallet.'
  if (value.shortMessage?.includes('insufficient funds')) return 'La cuenta no tiene ETH suficiente para pagar gas.'
  if (value.shortMessage?.includes('execution reverted')) return 'El faucet no tiene saldo suficiente para entregar tokens.'
  if (value.message?.includes('could not coalesce')) return 'MetaMask rechazó o no pudo procesar la transacción.'
  return value.shortMessage ?? 'No se pudo completar la operación.'
}

function Faucet() {
  const [account, setAccount] = useState('')
  const [balances, setBalances] = useState<[bigint, bigint]>([0n, 0n])
  const [claimAmount, setClaimAmount] = useState(10n * 10n ** 18n)
  const [loadingBalances, setLoadingBalances] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [pendingToken, setPendingToken] = useState<Token | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const formattedClaim = useMemo(() => ethers.formatUnits(claimAmount, 18), [claimAmount])

  const refreshBalances = useCallback(async () => {
    setLoadingBalances(true)
    try {
      const contract = new ethers.Contract(FAUCET_ADDRESS, faucetAbi, new ethers.JsonRpcProvider(RPC_URL))
      const [available, amount] = await Promise.all([contract.getFaucetBalance() as Promise<[bigint, bigint]>, contract.MAX_TOKENS() as Promise<bigint>])
      setBalances([available[0], available[1]])
      setClaimAmount(amount)
    } catch {
      setNotice({ type: 'error', text: 'No se pudo conectar con Anvil. Confirma que esté ejecutándose en el puerto 8545.' })
    } finally { setLoadingBalances(false) }
  }, [])

  const connectWallet = useCallback(async () => {
    const ethereum = (window as EthereumWindow).ethereum
    if (!ethereum) { setNotice({ type: 'error', text: 'No encontramos MetaMask. Instálalo para continuar.' }); return null }
    setConnecting(true); setNotice(null)
    try {
      const provider = new ethers.BrowserProvider(ethereum)
      const accounts = await provider.send('eth_requestAccounts', []) as string[]
      if (Number((await provider.getNetwork()).chainId) !== CHAIN_ID) {
        try { await provider.send('wallet_switchEthereumChain', [{ chainId: '0x7A69' }]) }
        catch (error) {
          if ((error as { code?: number }).code !== 4902) throw error
          await provider.send('wallet_addEthereumChain', [{ chainId: '0x7A69', chainName: 'Anvil Local', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: [RPC_URL] }])
        }
      }
      setAccount(accounts[0]); return new ethers.BrowserProvider(ethereum)
    } catch (error) { setNotice({ type: 'error', text: friendlyError(error) }); return null }
    finally { setConnecting(false) }
  }, [])

  const requestToken = async (token: Token) => {
    setNotice(null)
    const ethereum = (window as EthereumWindow).ethereum
    const provider = account && ethereum ? new ethers.BrowserProvider(ethereum) : await connectWallet()
    if (!provider) return
    setPendingToken(token)
    try {
      const contract = new ethers.Contract(FAUCET_ADDRESS, faucetAbi, await provider.getSigner())
      const transaction = token === 'A' ? await contract.requestTokenA() : await contract.requestTokenB()
      await transaction.wait()
      setNotice({ type: 'success', text: `${formattedClaim} Token ${token} enviados correctamente a tu wallet.` })
      await refreshBalances()
    } catch (error) { setNotice({ type: 'error', text: friendlyError(error) }) }
    finally { setPendingToken(null) }
  }

  useEffect(() => {
    const refreshTimer = window.setTimeout(() => void refreshBalances(), 0)
    const ethereum = (window as EthereumWindow).ethereum
    const handleAccounts = (...args: unknown[]) => {
      const accounts = args[0] as string[]
      setAccount(accounts?.[0] ?? '')
    }
    const handleChain = () => void refreshBalances()
    if (ethereum?.request) void ethereum.request({ method: 'eth_accounts' }).then((result) => handleAccounts(result))
    ethereum?.on?.('accountsChanged', handleAccounts)
    ethereum?.on?.('chainChanged', handleChain)
    return () => {
      window.clearTimeout(refreshTimer)
      ethereum?.removeListener?.('accountsChanged', handleAccounts)
      ethereum?.removeListener?.('chainChanged', handleChain)
    }
  }, [refreshBalances])

  return <div className="app-shell">
    <header className="topbar">
      <NavLink to="/" className="brand"><span className="brand-mark">F</span><span>Foundry<span className="brand-muted">Dex</span></span></NavLink>
      <nav className="nav-links"><NavLink to="/" end>Faucet</NavLink><NavLink to="/pool">Pool</NavLink><NavLink to="/events">Events</NavLink><NavLink to="/guide">Guide</NavLink></nav>
      <button className="wallet-button" onClick={() => void connectWallet()} disabled={connecting}><span className={`status-dot ${account ? 'online' : ''}`} />{connecting ? 'Conectando…' : account ? shortAddress(account) : 'Conectar wallet'}</button>
    </header>
    <main className="faucet-main">
      <section className="hero-copy"><div className="eyebrow"><span className="pulse-dot" /> Anvil testnet faucet</div><h1>Tokens de prueba,<br /><span>sin fricción.</span></h1><p>Obtén Token A y Token B para probar el pool local. Cada solicitud envía {formattedClaim} tokens directamente a tu wallet.</p></section>
      <section className="faucet-card">
        <div className="card-header"><div><h2>Solicitar tokens</h2><p>Selecciona un activo para continuar.</p></div><button className="icon-button" aria-label="Actualizar balances" onClick={() => void refreshBalances()} disabled={loadingBalances}>↻</button></div>
        <div className="token-list">{(['A', 'B'] as Token[]).map((token, index) => <article className="token-row" key={token}>
          <div className={`token-icon token-${token.toLowerCase()}`}>{token}</div><div className="token-info"><strong>Token {token}</strong><span>TKN{token} · ERC-20</span></div>
          <div className="token-balance"><span>Disponible</span><strong>{loadingBalances ? '—' : Number(ethers.formatEther(balances[index])).toLocaleString('en-US', { maximumFractionDigits: 2 })}</strong></div>
          <button className="claim-button" onClick={() => void requestToken(token)} disabled={pendingToken !== null}>{pendingToken === token ? <><span className="spinner" /> Confirmando</> : `Recibir ${formattedClaim}`}</button>
        </article>)}</div>
        {notice && <div className={`notice ${notice.type}`} role="status"><span>{notice.type === 'success' ? '✓' : '!'}</span>{notice.text}</div>}
        <div className="card-footer"><span><i className="network-dot" /> Anvil · Chain ID {CHAIN_ID}</span><code title={FAUCET_ADDRESS}>{shortAddress(FAUCET_ADDRESS)}</code></div>
      </section>
      <section className="steps"><div><span>01</span><strong>Conecta tu wallet</strong><p>Usa MetaMask en la red local de Anvil.</p></div><div><span>02</span><strong>Elige un token</strong><p>Selecciona Token A o Token B.</p></div><div><span>03</span><strong>Confirma</strong><p>Firma la transacción y empieza a probar.</p></div></section>
    </main>
  </div>
}
export default Faucet
