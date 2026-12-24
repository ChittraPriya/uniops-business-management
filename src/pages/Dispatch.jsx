import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Truck } from 'lucide-react';
import { listShipments, createShipment, updateShipmentStatus } from '../services/shipmentService.js';
import { listOrders } from '../services/orderService.js';
import { getApiErrorMessage } from '../services/api.js';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

function fmtDate(d){ if(!d) return '-'; const dt=new Date(d); return Number.isNaN(dt.getTime())?'-':dt.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }
const NEXT = { PENDING:['PACKED','DISPATCHED','CANCELLED'], PACKED:['DISPATCHED','CANCELLED'], DISPATCHED:['IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'], IN_TRANSIT:['OUT_FOR_DELIVERY','DELIVERED'], OUT_FOR_DELIVERY:['DELIVERED'], DELIVERED:[], CANCELLED:[] };

export default function Dispatch() {
  const { notify } = useOperations();
  const [rows, setRows] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({ orderId:'', carrierName:'', driverName:'', driverPhone:'', vehicleNumber:'', notes:'' });
  const [busyId, setBusyId] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [sRes, oRes] = await Promise.all([listShipments({ limit: 100 }), listOrders({ limit: 100 })]);
      setRows(sRes.data || []); setOrders(oRes.data || []);
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load shipments.')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const eligibleOrders = orders.filter((o) => ['CONFIRMED','PROCESSING','PACKED','SHIPPED'].includes(o.status));

  const openCreate = () => { setForm({ orderId: eligibleOrders[0]?._id || '', carrierName:'', driverName:'', driverPhone:'', vehicleNumber:'', notes:'' }); setFormError(''); setModalOpen(true); };

  const create = async (e) => {
    e.preventDefault(); if (saving) return;
    if (!form.orderId) { setFormError('Select an order.'); return; }
    setSaving(true); setFormError('');
    try {
      await createShipment({ orderId: form.orderId, deliveryPartner: { carrierName: form.carrierName, driverName: form.driverName, driverPhone: form.driverPhone, vehicleNumber: form.vehicleNumber }, notes: form.notes || undefined });
      notify('Shipment created'); setModalOpen(false); await load();
    } catch (err) { setFormError(getApiErrorMessage(err, 'Unable to create shipment.')); }
    finally { setSaving(false); }
  };

  const move = async (s, status) => {
    if (busyId) return;
    setBusyId(s._id);
    try { await updateShipmentStatus(s._id, { status }); notify(`Shipment ${s.trackingNumber} updated`); await load(); }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to update shipment.'), 'info'); }
    finally { setBusyId(''); }
  };

  return (
    <div>
      <PageHeader title="Dispatch & Delivery" subtitle="Track shipments and delivery status for confirmed orders." actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} disabled={loading} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE3E1] bg-white px-3 py-2.5 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</button>
          <button type="button" onClick={openCreate} className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E87524] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"><Plus className="h-4 w-4" />Create Shipment</button>
        </div>
      } />
      {error && <div className="mb-4 rounded-xl border border-[#F2C7C3] bg-[#FCEAEA] px-4 py-3 text-[13px] text-[#9C2F25]">{error}</div>}
      <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-[13.5px]">
            <thead><tr className="border-b border-[#E2E8E6] bg-[#F9FBFA] text-[12px] font-semibold text-[#5A6B78]">
              <th className="px-4 py-3">Tracking #</th><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Driver / Vehicle</th><th className="px-3 py-3">Est. Delivery</th><th className="px-3 py-3">Status</th><th className="px-4 py-3 text-right">Next Action</th>
            </tr></thead>
            <tbody className="divide-y divide-[#EDF2F0]">
              {loading ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]">Loading shipments...</td></tr>
              : rows.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-[#5A6B78]"><div className="flex flex-col items-center gap-2"><Truck className="h-6 w-6 text-[#82929E]" /><span>No shipments found.</span></div></td></tr>
              : rows.map((s) => (
                <tr key={s._id} className="hover:bg-[#F7FAF9]">
                  <td className="px-4 py-3.5 font-mono text-[12.5px] font-semibold text-[#123E3A]">{s.trackingNumber}</td>
                  <td className="px-3 py-3.5 font-mono text-[12px] text-[#5A6B78]">{s.orderId?.orderNumber || '—'}</td>
                  <td className="px-3 py-3.5 text-[#253746]">{s.customerId?.businessName || '—'}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{s.deliveryPartner?.driverName || '—'}{s.deliveryPartner?.vehicleNumber ? ` • ${s.deliveryPartner.vehicleNumber}` : ''}</td>
                  <td className="px-3 py-3.5 text-[#5A6B78]">{fmtDate(s.estimatedDeliveryDate)}</td>
                  <td className="px-3 py-3.5"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {(NEXT[s.status] || []).slice(0,2).map((n) => (
                        <button key={n} type="button" disabled={busyId===s._id} onClick={()=>move(s,n)} className="cursor-pointer rounded-lg border border-[#DCE3E1] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">{busyId===s._id?'...':n.replace(/_/g,' ')}</button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} onClose={()=>!saving && setModalOpen(false)} title="Create Shipment" subtitle="Create a shipment for a confirmed order.">
        <form onSubmit={create} className="space-y-4">
          {formError && <p className="rounded-lg border border-[#F2C7C3] bg-[#FCEAEA] px-3 py-2 text-[12.5px] text-[#9C2F25]">{formError}</p>}
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Order</span>
            <select value={form.orderId} onChange={(e)=>setForm((f)=>({...f,orderId:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] focus:border-[#123E3A] focus:outline-none">
              <option value="">Select confirmed order</option>
              {eligibleOrders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} - {o.customerId?.businessName || ''} ({o.status})</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Carrier</span><input value={form.carrierName} onChange={(e)=>setForm((f)=>({...f,carrierName:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Driver Name</span><input value={form.driverName} onChange={(e)=>setForm((f)=>({...f,driverName:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Driver Phone</span><input value={form.driverPhone} onChange={(e)=>setForm((f)=>({...f,driverPhone:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
            <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Vehicle Number</span><input value={form.vehicleNumber} onChange={(e)=>setForm((f)=>({...f,vehicleNumber:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          </div>
          <label className="block"><span className="text-[12.5px] font-medium text-[#253746]">Notes</span><input value={form.notes} onChange={(e)=>setForm((f)=>({...f,notes:e.target.value}))} className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13px] focus:border-[#123E3A] focus:outline-none" /></label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={()=>setModalOpen(false)} disabled={saving} className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5] disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving} className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517] disabled:opacity-60">{saving ? 'Creating...' : 'Create Shipment'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
