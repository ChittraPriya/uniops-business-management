import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from './ui/Modal';
import { useOperations } from '../context/OperationsContext';
import { BRAND_ASSETS, ORDER_CATEGORIES } from '../data/mockOperations';

export default function NewOrderModal({ open, onClose }) {
  const { customers, products, addOrder } = useOperations();
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [category, setCategory] = useState(ORDER_CATEGORIES[0]);
  const [priority, setPriority] = useState('Normal');
  const [scheduled, setScheduled] = useState('Dec 22, 10:00 AM');
  const [rep, setRep] = useState('Karthik Sundaram');
  const [lineItems, setLineItems] = useState([
    { productId: products[0]?.id || '', qty: 20 },
  ]);

  const computedTotal = useMemo(() => {
    return lineItems.reduce((sum, line) => {
      const prod = products.find((p) => p.id === line.productId);
      return sum + (prod ? prod.wholesalePrice * Number(line.qty || 0) : 0);
    }, 0);
  }, [lineItems, products]);

  const handleAddLine = () => {
    setLineItems((prev) => [...prev, { productId: products[0]?.id || '', qty: 10 }]);
  };

  const handleRemoveLine = (index) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const customer = customers.find((c) => c.id === customerId) || customers[0];
    const items = lineItems
      .map((line) => {
        const prod = products.find((p) => p.id === line.productId);
        if (!prod || !line.qty) return null;
        return {
          sku: prod.sku,
          name: prod.name,
          qty: Number(line.qty),
          unitPrice: prod.wholesalePrice,
        };
      })
      .filter(Boolean);

    if (!customer || items.length === 0) return;

    const repAvatar =
      rep === 'Divya Natarajan'
        ? BRAND_ASSETS.avatars.divya
        : rep === 'Senthil Kumar'
          ? BRAND_ASSETS.avatars.senthil
          : BRAND_ASSETS.avatars.karthik;

    const nextNum = 4828 + Math.floor(Math.random() * 60);
    addOrder({
      id: `SO-${nextNum}`,
      customerId: customer.id,
      customer: customer.name,
      category,
      region: customer.region,
      address: customer.address,
      scheduled,
      scheduledWindow: '10:00 AM – 12:00 PM',
      rep,
      repAvatar,
      status: 'Scheduled',
      priority,
      amount: computedTotal,
      taxRate: 0.0825,
      deliveryFee: 65.0,
      items,
      checklist: [
        { id: 'c1', label: 'Credit limit verified against account ledger', done: false },
        { id: 'c2', label: 'Warehouse pallets picked & batch-scanned', done: false },
        { id: 'c3', label: 'Load manifest signed by dock supervisor', done: false },
        { id: 'c4', label: 'Proof of delivery & store stamp captured', done: false },
      ],
      notes: [],
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Sales Order"
      subtitle="Add wholesale line items to preview order scheduling locally."
      widthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Customer</span>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13.5px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.region})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Primary Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13.5px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
            >
              {ORDER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Scheduled Dispatch</span>
            <input
              type="text"
              value={scheduled}
              onChange={(e) => setScheduled(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Sales Rep</span>
              <select
                value={rep}
                onChange={(e) => setRep(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-2.5 text-[13px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
              >
                <option>Karthik Sundaram</option>
                <option>Divya Natarajan</option>
                <option>Senthil Kumar</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-2.5 text-[13px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
              >
                <option>Low</option>
                <option>Normal</option>
                <option>High</option>
              </select>
            </label>
          </div>
        </div>

        <div className="border-t border-[#E2E8E6] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#253746]">Order Line Items</span>
            <button
              type="button"
              onClick={handleAddLine}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] px-2.5 py-1.5 text-[12px] font-medium text-[#123E3A] hover:bg-[#F3F6F5]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add SKU
            </button>
          </div>

          <div className="space-y-2.5">
            {lineItems.map((line, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={line.productId}
                  onChange={(e) =>
                    setLineItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, productId: e.target.value } : row))
                    )
                  }
                  className="h-10 flex-1 rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13px] text-[#253746] focus:border-[#123E3A] focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} (${p.wholesalePrice.toFixed(2)})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={line.qty}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, qty: e.target.value } : row))
                      )
                    }
                    aria-label="Case quantity"
                    className="h-10 w-24 rounded-lg border border-[#DCE3E1] px-3 text-[13px] text-[#253746] tabular-nums focus:border-[#123E3A] focus:outline-none"
                  />
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(idx)}
                      aria-label="Remove line item"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#82929E] hover:bg-[#FCEAEA] hover:text-[#B9382C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E2E8E6] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12px] text-[#5A6B78]">Estimated Subtotal (excl. tax & delivery)</p>
            <p className="font-display text-[20px] font-bold text-[#123E3A] tabular-nums">
              ${computedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13.5px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#E87524] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#D46517]"
            >
              Create Order
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
