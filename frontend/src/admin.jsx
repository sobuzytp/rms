import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, run, useFetch, Status, Table } from './api'

export function Dashboard() {
  const q = useFetch('/dashboard/')
  const d = q.data
  if (!d) return <Status {...q} />
  const cards = { 'Food items': d.food_items, Categories: d.categories, Customers: d.customers,
    'Total orders': d.total_orders, "Today's orders": d.todays_orders, 'Total sales (৳)': d.total_sales }
  return <>
    <div className="row g-3 mb-4">{Object.entries(cards).map(([k, v]) =>
      <div className="col-6 col-md-4" key={k}><div className="card card-body"><small>{k}</small><h3>{v}</h3></div></div>)}
    </div>
    <h4>Recent orders</h4>
    <Table head={['Order', 'Customer', 'Total', 'Status']} rows={d.recent_orders.map(o =>
      [o.id, <Link to={`/orders/${o.id}`}>{o.number}</Link>, o.customer_name, o.total, o.status])} />
  </>
}

const FIELDS = {
  categories: [['name']],
  foods: [['name'], ['description'], ['price', 'number'], ['category', 'category'],
    ['is_available', ['true', 'false']], ['image', 'file']],
  tables: [['number', 'number'], ['capacity', 'number'], ['status', ['Available', 'Reserved', 'Occupied']]],
}

export function Manage({ kind }) {
  const q = useFetch(`/${kind}/`)
  const cats = useFetch('/categories/')
  const [edit, setEdit] = useState(null)
  if (!q.data) return <Status {...q} />
  const fields = FIELDS[kind]
  const save = e => {
    e.preventDefault()
    const body = new FormData(e.target)
    if (kind === 'foods' && !body.get('image').size) body.delete('image')
    run(edit?.id ? api.patch(`/${kind}/${edit.id}/`, body) : api.post(`/${kind}/`, body),
      () => { setEdit(null); e.target.reset(); q.reload() })
  }
  const remove = id => confirm('Delete this item?') && run(api.delete(`/${kind}/${id}/`), q.reload)
  const show = (item, [name]) => name === 'category' ? item.category_name
    : name === 'image' ? item.image && <img src={item.image} alt="" width="50" /> : String(item[name])
  return <>
    <h2 className="text-capitalize">{kind}</h2>
    <form key={edit?.id || 'new'} onSubmit={save} className="row g-2 mb-4">
      {fields.map(([n, type = 'text']) => <div className="col-sm-6 col-lg-4" key={n}>
        <label className="form-label text-capitalize">{n.replace('is_', '')}</label>
        {Array.isArray(type) || type === 'category'
          ? <select name={n} className="form-select" defaultValue={String(edit?.[n] ?? '')} required>
              {type === 'category'
                ? <><option value="">Choose</option>{cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</>
                : type.map(o => <option key={o}>{o}</option>)}
            </select>
          : <input name={n} type={type} className="form-control" required={type !== 'file'}
              step={n === 'price' ? '0.01' : undefined} defaultValue={type === 'file' ? undefined : edit?.[n]} />}
      </div>)}
      <div className="col-12">
        <button className="btn btn-danger me-2">{edit ? 'Save changes' : 'Add'}</button>
        {edit && <button type="button" className="btn btn-secondary" onClick={() => setEdit(null)}>Cancel</button>}
      </div>
    </form>
    <Table head={[...fields.map(f => f[0].replace('is_', '')), 'Actions']} rows={q.data.map(item => [item.id,
      ...fields.map(f => show(item, f)),
      <div className="btn-group btn-group-sm">
        <button className="btn btn-outline-primary" onClick={() => setEdit(item)}>Edit</button>
        <button className="btn btn-outline-danger" onClick={() => remove(item.id)}>Delete</button>
      </div>])} />
  </>
}

export function Customers() {
  const q = useFetch('/customers/')
  if (!q.data) return <Status {...q} />
  return <><h2>Customers</h2>
    <Table head={['Username', 'Name', 'Email', 'Account']} rows={q.data.map(u => [u.id, u.username, u.first_name, u.email,
      <button className="btn btn-sm btn-outline-secondary"
        onClick={() => run(api.patch(`/customers/${u.id}/`, { is_active: !u.is_active }), q.reload)}>
        {u.is_active ? 'Deactivate' : 'Activate'}</button>])} />
  </>
}

export function Orders({ payments }) {
  const q = useFetch('/orders/')
  if (!q.data) return <Status {...q} />
  const field = payments ? 'payment' : 'status'
  const options = payments ? ['Pending', 'Paid'] : ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled']
  return <><h2>{payments ? 'Payments' : 'Orders'}</h2>
    <button className="btn btn-sm btn-outline-secondary mb-2" onClick={q.reload}>Refresh</button>
    <Table head={['Order', 'Customer', 'Total', payments ? 'Method' : 'Date', payments ? 'Payment' : 'Status']}
      rows={q.data.map(o => [o.id, <Link to={`/orders/${o.id}`}>{o.number}</Link>, o.customer_name, o.total,
        payments ? o.payment_method : new Date(o.created_at).toLocaleString(),
        <select className="form-select form-select-sm" value={payments ? o.payment_status : o.status}
          onChange={e => run(api.patch(`/orders/${o.id}/${field}/`, { status: e.target.value }), q.reload)}>
          {options.map(s => <option key={s}>{s}</option>)}
        </select>])} />
  </>
}

export function Reports() {
  const q = useFetch('/dashboard/')
  if (!q.data) return <Status {...q} />
  return <><h2>Sales Report</h2><p>Completed orders only. Total: ৳{q.data.total_sales}</p>
    <Table head={['Date', 'Sales (৳)']} rows={q.data.sales_by_day.map(r => [r.date, r.date, r.total])} />
  </>
}
