import { useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { NavLink } from 'react-router-dom'

const API = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3001'
type EventItem={id:string;queue:string;type:string;timestamp:number;user?:string;trader?:string;provider?:string;amount?:string;amountA?:string;amountB?:string}
type Filter='all'|'faucet'|'swaps'|'liquidity'
const short=(v?:string)=>v?`${v.slice(0,6)}...${v.slice(-4)}`:'—'
const amount=(v?:string)=>v?Number(ethers.formatEther(v)).toLocaleString('en-US',{maximumFractionDigits:4}):'—'
const details=(e:EventItem)=>{
  if(e.type==='TokensReceived')return `${amount(e.amount)} tokens recibidos`
  if(e.type==='LiquidityAdded')return `${amount(e.amountA)} TKA + ${amount(e.amountB)} TKB añadidos`
  if(e.type==='LiquidityRemoved')return `${amount(e.amountA)} TKA + ${amount(e.amountB)} TKB retirados`
  if(e.type==='SwappedAforB')return `${amount(e.amountA)} TKA → ${amount(e.amountB)} TKB`
  if(e.type==='SwappedBforA')return `${amount(e.amountB)} TKB → ${amount(e.amountA)} TKA`
  return e.type
}
const label=(type:string)=>({TokensReceived:'Faucet',LiquidityAdded:'Liquidez añadida',LiquidityRemoved:'Liquidez retirada',SwappedAforB:'Swap A → B',SwappedBforA:'Swap B → A'}[type]??type)

function Events(){
 const[events,setEvents]=useState<EventItem[]>([]),[filter,setFilter]=useState<Filter>('all'),[connected,setConnected]=useState(false),[error,setError]=useState('')
 useEffect(()=>{let active=true;fetch(`${API}/api/events`).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{if(active)setEvents(data)}).catch(()=>{if(active)setError('No se pudo conectar con el backend de eventos.')});const stream=new EventSource(`${API}/api/events/stream`);stream.onopen=()=>{setConnected(true);setError('')};stream.onmessage=message=>{const event=JSON.parse(message.data) as EventItem;setEvents(current=>[event,...current.filter(item=>item.id!==event.id)].slice(0,100))};stream.onerror=()=>{setConnected(false);setError('Conexión perdida. Intentando reconectar…')};return()=>{active=false;stream.close()}},[])
 const visible=useMemo(()=>filter==='all'?events:events.filter(e=>e.queue===filter),[events,filter])
 const counts=useMemo(()=>({faucet:events.filter(e=>e.queue==='faucet').length,swaps:events.filter(e=>e.queue==='swaps').length,liquidity:events.filter(e=>e.queue==='liquidity').length}),[events])
 return <div className="app-shell"><header className="topbar"><NavLink to="/" className="brand"><span className="brand-mark">F</span><span>Foundry<span className="brand-muted">Dex</span></span></NavLink><nav className="nav-links"><NavLink to="/" end>Faucet</NavLink><NavLink to="/pool">Pool</NavLink><NavLink to="/events">Events</NavLink><NavLink to="/guide">Guide</NavLink></nav><div className={`live-badge ${connected?'connected':''}`}><span/>{connected?'En vivo':'Desconectado'}</div></header>
 <main className="events-main"><section className="events-heading"><div><div className="eyebrow"><span className="pulse-dot"/> RabbitMQ event stream</div><h1>Actividad on-chain.</h1><p>Eventos del Faucet y del Pool procesados en tiempo real.</p></div><div className="event-total"><strong>{events.length}</strong><span>eventos en sesión</span></div></section>
 <section className="event-stats"><div><span className="stat-icon purple">↓</span><p>Faucet</p><strong>{counts.faucet}</strong></div><div><span className="stat-icon cyan">⇄</span><p>Swaps</p><strong>{counts.swaps}</strong></div><div><span className="stat-icon green">＋</span><p>Liquidez</p><strong>{counts.liquidity}</strong></div></section>
 <section className="events-card"><div className="events-toolbar"><div><h2>Últimos eventos</h2><p>Hasta 100 mensajes recientes consumidos desde RabbitMQ.</p></div><div className="filter-tabs">{(['all','faucet','swaps','liquidity'] as Filter[]).map(value=><button key={value} className={filter===value?'active':''} onClick={()=>setFilter(value)}>{value==='all'?'Todos':value==='swaps'?'Swaps':value==='faucet'?'Faucet':'Liquidez'}</button>)}</div></div>
 {error&&<div className="stream-warning"><span>!</span>{error}</div>}
 <div className="event-list">{visible.length===0?<div className="empty-events"><span>⌁</span><h3>Aún no hay eventos</h3><p>Solicita tokens, añade liquidez o realiza un swap para ver actividad aquí.</p></div>:visible.map(event=><article className="event-row" key={event.id}><span className={`event-kind ${event.queue}`}>{event.queue==='faucet'?'↓':event.queue==='swaps'?'⇄':'＋'}</span><div className="event-copy"><div><strong>{label(event.type)}</strong><span className={`queue-tag ${event.queue}`}>{event.queue}</span></div><p>{details(event)}</p></div><div className="event-address"><span>{event.user?'Usuario':event.trader?'Trader':'Proveedor'}</span><code>{short(event.user??event.trader??event.provider)}</code></div><time dateTime={new Date(event.timestamp).toISOString()}>{new Date(event.timestamp).toLocaleTimeString('es-EC',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time></article>)}</div>
 <footer className="events-footer"><span><i className={`network-dot ${connected?'':'offline'}`}/> {connected?'RabbitMQ conectado':'Esperando backend'}</span><code>{API}</code></footer></section></main></div>
}
export default Events
