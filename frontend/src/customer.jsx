import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, errorText, run, useFetch, Status, Table } from './api'

export const Home = () => <div className="text-center py-5">
  <h1>Good food, ordered easily</h1>
  <p className="lead">Browse the menu, place your order and track it.</p>
  <Link className="btn btn-danger btn-lg" to="/menu">See the menu</Link>
</div>

function AddButton({ food, user }) {
  const nav = useNavigate()
  const [added, setAdded] = useState(false)
  if (user?.is_staff) return null
  const add = () => user ? run(api.post('/cart/', { food: food.id }), () => setAdded(true)) : nav('/login')
  return <button className="btn btn-danger btn-sm" onClick={add}>{added ? 'Added. Add one more' : 'Add to cart'}</button>
}

export function Menu({ user }) {
  const foods = useFetch('/foods/')
  const cats = useFetch('/categories/')
  const [cat, setCat] = useState('')
  if (!foods.data) return <Status {...foods} />
  return <>
    <select className="form-select mb-3" value={cat} onChange={e => setCat(e.target.value)}>
      <option value="">All categories</option>
      {cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
    <div className="row g-3">{foods.data.filter(f => !cat || f.category == cat).map(f =>
      <div className="col-12 col-sm-6 col-lg-4" key={f.id}><div className="card h-100">
        {f.image && <img src={f.image} alt={f.name} className="card-img-top object-fit-cover" height="180" />}
        <div className="card-body">
          <h5><Link to={`/foods/${f.id}`}>{f.name}</Link></h5>
          <p>{f.category_name}, ৳{f.price}</p>
          <AddButton food={f} user={user} />
        </div>
      </div></div>)}
    </div>
  </>
}

export function FoodDetails({ user }) {
  const q = useFetch(`/foods/${useParams().id}/`)
  const f = q.data
  if (!f) return <Status {...q} />
  return <div className="col-md-7 mx-auto">
    {f.image && <img src={f.image} alt={f.name} className="img-fluid rounded mb-3" />}
    <h2>{f.name}</h2><p>{f.description}</p><p className="fw-bold">৳{f.price}</p>
    <AddButton food={f} user={user} />
  </div>
}

export function Auth({ register }) {
  const [form, setForm] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      if (register) await api.post('/register/', form)
      const { data } = await api.post('/login/', form)
      localStorage.setItem('token', data.access); location.href = '/'
    } catch (err) { setError(errorText(err)); setBusy(false) }
  }
  return <form onSubmit={submit} className="col-md-5 mx-auto" key={String(register)}>
    <h2>{register ? 'Register' : 'Login'}</h2>
    {error && <div className="alert alert-danger">{error}</div>}
    {['username', ...(register ? ['email'] : []), 'password'].map(n =>
      <input key={n} className="form-control mb-2" placeholder={n} required
        type={n === 'username' ? 'text' : n} onChange={e => setForm({ ...form, [n]: e.target.value })} />)}
    <button className="btn btn-danger w-100" disabled={busy}>{register ? 'Register' : 'Login'}</button>
  </form>
}

const total = items => items.reduce((s, i) => s + Number(i.subtotal), 0).toFixed(2)

export function Cart() {
  const q = useFetch('/cart/')
  if (!q.data) return <Status {...q} />
  const change = (i, quantity) => run(quantity
    ? api.patch(`/cart/${i.id}/`, { quantity }) : api.delete(`/cart/${i.id}/`), q.reload)
  return <>
    <h2>Cart</h2>
    <Table head={['Food', 'Price', 'Quantity', 'Subtotal', '']} rows={q.data.map(i => [i.id,
      <>{i.name} {!i.available && <span className="badge text-bg-warning">Unavailable</span>}</>, i.price,
      <div className="btn-group btn-group-sm">
        <button className="btn btn-outline-secondary" disabled={i.quantity < 2} onClick={() => change(i, i.quantity - 1)}>−</button>
        <span className="btn">{i.quantity}</span>
        <button className="btn btn-outline-secondary" onClick={() => change(i, i.quantity + 1)}>+</button>
      </div>, i.subtotal,
      <button className="btn btn-sm btn-outline-danger" onClick={() => change(i, 0)}>Remove</button>])} />
    {q.data.length > 0 && <><h4>Total: ৳{total(q.data)}</h4><Link className="btn btn-danger" to="/checkout">Checkout</Link></>}
  </>
}

export function Checkout() {
  const q = useFetch('/cart/')
  const [method, setMethod] = useState('Cash')
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()
  if (!q.data) return <Status {...q} />
  const order = () => {
    setBusy(true)
    run(api.post('/orders/', { payment_method: method }).finally(() => setBusy(false)), r => nav(`/orders/${r.data.id}`))
  }
  return <div className="col-md-6 mx-auto">
    <h2>Checkout</h2><p>Total: ৳{total(q.data)}</p>
    <select className="form-select mb-3" value={method} onChange={e => setMethod(e.target.value)}>
      {['Cash', 'Card', 'Mobile Banking'].map(m => <option key={m}>{m}</option>)}
    </select>
    <button className="btn btn-danger" disabled={busy || !q.data.length} onClick={order}>Place order</button>
  </div>
}

export function MyOrders() {
  const q = useFetch('/orders/')
  if (!q.data) return <Status {...q} />
  return <><h2>My Orders</h2>
    <Table head={['Order', 'Date', 'Total', 'Status']} rows={q.data.map(o => [o.id,
      <Link to={`/orders/${o.id}`}>{o.number}</Link>, new Date(o.created_at).toLocaleString(), o.total, o.status])} />
  </>
}

export function OrderDetails() {
  const q = useFetch(`/orders/${useParams().id}/`)
  const o = q.data
  if (!o) return <Status {...q} />
  return <>
    <h2>Bill: {o.number}</h2>
    <p>{o.customer_name}, {new Date(o.created_at).toLocaleString()}<br />
      Status: <b>{o.status}</b><br />Payment: {o.payment_method} ({o.payment_status})</p>
    <Table head={['Food', 'Unit price', 'Qty', 'Subtotal']}
      rows={o.items.map(i => [i.id, i.food_name, i.unit_price, i.quantity, i.subtotal])} />
    <h4>Total: ৳{o.total}</h4>
    <button className="btn btn-outline-secondary me-2" onClick={q.reload}>Refresh status</button>
    <button className="btn btn-outline-secondary" onClick={() => print()}>Print bill</button>
  </>
}

export function Profile() {
  const q = useFetch('/me/')
  const [saved, setSaved] = useState(false)
  if (!q.data) return <Status {...q} />
  const save = e => {
    e.preventDefault()
    run(api.patch('/me/', Object.fromEntries(new FormData(e.target))), () => setSaved(true))
  }
  return <form onSubmit={save} className="col-md-5 mx-auto">
    <h2>{q.data.username}</h2>
    <label className="form-label">Name</label><input name="first_name" className="form-control mb-2" defaultValue={q.data.first_name} />
    <label className="form-label">Email</label><input name="email" type="email" className="form-control mb-3" defaultValue={q.data.email} />
    <button className="btn btn-danger">Save profile</button> {saved && <span>Saved</span>}
  </form>
}
