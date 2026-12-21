import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Home,
  Minus,
  Plus,
  Route,
  Users,
} from 'lucide-react';
import { useOperations } from '../context/OperationsContext';
import PageHeader from '../components/ui/PageHeader';
import Avatar from '../components/ui/Avatar';
import Modal from '../components/ui/Modal';

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const DATES = ['Sun, Dec 20, 2026', 'Mon, Dec 21, 2026', 'Tue, Dec 22, 2026'];

function formatHour(h) {
  if (h === 12) return '12:00 PM';
  if (h > 12) return `${h - 12}:00 PM`;
  return `${h}:00 AM`;
}

const BLOCK_STYLES = {
  teal: 'bg-[#D6EEEC] border-[#A6D9D4] text-[#123E3A]',
  amber: 'bg-[#FCEAD6] border-[#F0CCA2] text-[#7A3F0D]',
  slate: 'bg-[#E2EDF5] border-[#BBD2E4] text-[#1B4A6E]',
};

export default function Dispatch() {
  const { drivers, customers, addDispatchStop, optimizeDriverRoute, notify } = useOperations();
  const [dateIndex, setDateIndex] = useState(1);
  const [scheduleMode, setScheduleMode] = useState('Day');
  const [rightTab, setRightTab] = useState('Route Map');
  const [selectedDriverId, setSelectedDriverId] = useState(drivers[0]?.id || '');
  const [zoom, setZoom] = useState(1);
  const [assignOpen, setAssignOpen] = useState(false);

  const [newStop, setNewStop] = useState({
    driverId: drivers[0]?.id || '',
    customer: customers[0]?.name || '',
    startHour: 11,
    window: '11:00 AM – 12:30 PM',
  });

  const selectedDriver = useMemo(
    () => drivers.find((d) => d.id === selectedDriverId) || drivers[0],
    [drivers, selectedDriverId]
  );

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    if (!newStop.driverId || !newStop.customer) return;
    addDispatchStop(newStop.driverId, {
      id: `st-${Date.now()}`,
      orderId: `SO-${4835 + Math.floor(Math.random() * 40)}`,
      customer: newStop.customer,
      startHour: Number(newStop.startHour),
      duration: 1.75,
      window: newStop.window,
      tone: 'teal',
      x: 25 + Math.floor(Math.random() * 55),
      y: 25 + Math.floor(Math.random() * 50),
    });
    setSelectedDriverId(newStop.driverId);
    setAssignOpen(false);
  };

  const depot = { x: 14, y: 56 };
  const routePoints = selectedDriver
    ? [depot, ...selectedDriver.stops.map((s) => ({ x: s.x, y: s.y }))]
    : [depot];

  const polylineStr = routePoints.map((pt) => `${pt.x},${pt.y}`).join(' ');

  return (
    <div>
      <PageHeader
        title="Dispatch & Delivery"
        subtitle="Schedule truck runs, assign drivers, and optimize regional FMCG routes."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScheduleMode('Day')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#123E3A] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#184E49]"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setScheduleMode('Team')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Drivers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedDriver) optimizeDriverRoute(selectedDriver.id);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE3E1] bg-white px-3.5 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
            >
              <Route className="h-3.5 w-3.5 text-[#123E3A]" />
              <span>Route Optimizer</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewStop((prev) => ({ ...prev, driverId: selectedDriver?.id || drivers[0]?.id || '' }));
                setAssignOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              <span>Assign Delivery</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)] xl:col-span-8">
          <div className="flex flex-col gap-3 border-b border-[#E2E8E6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8E6] bg-[#F9FBFA] px-2 py-1">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => setDateIndex((i) => Math.max(0, i - 1))}
                className="cursor-pointer rounded p-1 text-[#5A6B78] hover:bg-white hover:text-[#253746]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[140px] text-center text-[13px] font-semibold text-[#253746]">
                {DATES[dateIndex]}
              </span>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => setDateIndex((i) => Math.min(DATES.length - 1, i + 1))}
                className="cursor-pointer rounded p-1 text-[#5A6B78] hover:bg-white hover:text-[#253746]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-[#DCE3E1] bg-[#F6F8F7] p-0.5">
              {['Day', 'Week', 'Team'].map((mode) => {
                const active = scheduleMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setScheduleMode(mode)}
                    className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#123E3A] text-white'
                        : 'text-[#5A6B78] hover:text-[#253746]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-[190px_1fr] border-b border-[#E2E8E6] bg-[#F9FBFA]">
                <div className="px-4 py-2.5 text-[12px] font-semibold text-[#5A6B78]">
                  Driver &amp; Vehicle
                </div>
                <div className="grid grid-cols-10 divide-x divide-[#EEF2F0]">
                  {HOURS.map((hr) => (
                    <div
                      key={hr}
                      className="px-1 py-2.5 text-center text-[11px] font-medium text-[#5A6B78] tabular-nums"
                    >
                      {formatHour(hr)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#EDF2F0]">
                {drivers.map((driver) => {
                  const isSelected = selectedDriver?.id === driver.id;
                  return (
                    <div
                      key={driver.id}
                      onClick={() => setSelectedDriverId(driver.id)}
                      className={`grid cursor-pointer grid-cols-[190px_1fr] transition-colors ${
                        isSelected ? 'bg-[#F0F7F6]' : 'hover:bg-[#F9FBFA]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 border-r border-[#EEF2F0] px-4 py-4">
                        <Avatar src={driver.avatar} name={driver.name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#253746]">
                            {driver.name}
                          </p>
                          <p className="truncate text-[11px] text-[#5A6B78]">
                            {driver.zone}
                          </p>
                        </div>
                      </div>

                      <div className="relative h-[78px] bg-[linear-gradient(to_right,#F0F4F2_1px,transparent_1px)] bg-[length:10%_100%]">
                        {driver.stops.map((stop) => {
                          const leftPct = Math.max(0, ((stop.startHour - 8) / 10) * 100);
                          const widthPct = Math.min(100 - leftPct, (stop.duration / 10) * 100);
                          const blockTone = BLOCK_STYLES[stop.tone] || BLOCK_STYLES.teal;

                          return (
                            <button
                              key={stop.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDriverId(driver.id);
                              }}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              className={`absolute top-2.5 bottom-2.5 flex cursor-pointer flex-col justify-center overflow-hidden rounded-lg border px-2.5 text-left transition-transform hover:scale-[1.01] ${blockTone}`}
                            >
                              <span className="truncate font-mono text-[11px] font-bold">
                                {stop.orderId}
                              </span>
                              <span className="truncate text-[11.5px] font-semibold">
                                {stop.customer}
                              </span>
                              <span className="truncate text-[10.5px] opacity-80 tabular-nums">
                                {stop.window}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8E6] bg-[#F9FBFA] px-4 py-2.5 text-[12px] text-[#5A6B78]">
            <span>Showing {scheduleMode.toLowerCase()} dispatch view · Click a driver row to inspect route stops.</span>
            <button
              type="button"
              onClick={() => notify('Dispatch sheet exported as local summary preview')}
              className="cursor-pointer font-semibold text-[#123E3A] hover:underline"
            >
              Print Run Sheet
            </button>
          </div>
        </section>

        <section className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8E6] bg-white shadow-[0_1px_2px_rgba(18,62,58,0.03)] xl:col-span-4">
          <div className="flex items-center gap-1 border-b border-[#E2E8E6] p-2">
            {['Route Map', 'Route Details'].map((tab) => {
              const active = rightTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRightTab(tab)}
                  className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#123E3A] text-white'
                      : 'text-[#5A6B78] hover:bg-[#F3F6F5] hover:text-[#253746]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {rightTab === 'Route Map' ? (
            <div className="relative h-[220px] overflow-hidden bg-[#E7EFE9]">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="h-full w-full transition-transform duration-200"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                aria-label="Schematic regional route map"
              >
                <rect x="0" y="0" width="100" height="100" fill="#EDF2EE" />
                <path d="M0 18 Q28 24 45 8 T100 22 L100 0 L0 0 Z" fill="#DCE9DF" />
                <path d="M0 78 Q35 68 62 84 T100 72 L100 100 L0 100 Z" fill="#D9E8DE" />
                <path d="M18 0 C22 30 6 58 26 100" stroke="#CBE1EC" strokeWidth="4.5" fill="none" />
                <path d="M0 44 L100 40" stroke="#FFFFFF" strokeWidth="2.6" fill="none" />
                <path d="M46 0 L52 100" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
                <path d="M0 72 L100 62" stroke="#FFFFFF" strokeWidth="1.7" fill="none" />
                <path d="M74 0 L68 100" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />

                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="#E87524"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                <g transform={`translate(${depot.x}, ${depot.y})`}>
                  <circle r="4.8" fill="#123E3A" stroke="#FFFFFF" strokeWidth="1.2" />
                  <circle r="1.8" fill="#FFFFFF" />
                </g>

                {selectedDriver?.stops.map((stop, idx) => (
                  <g key={stop.id} transform={`translate(${stop.x}, ${stop.y})`}>
                    <circle r="4.8" fill="#E87524" stroke="#FFFFFF" strokeWidth="1.2" />
                    <text
                      y="1.6"
                      textAnchor="middle"
                      fontSize="4.6"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {idx + 1}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-lg border border-[#DCE3E1] bg-white shadow-sm">
                <button
                  type="button"
                  aria-label="Zoom in map"
                  onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center border-b border-[#E2E8E6] text-[#253746] hover:bg-[#F3F6F5]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out map"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center text-[#253746] hover:bg-[#F3F6F5]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="border-b border-[#E2E8E6] bg-[#F9FBFA] p-4 text-[13px] text-[#253746]">
              <p className="font-semibold">Vehicle Assignment</p>
              <p className="mt-1 text-[#5A6B78]">{selectedDriver?.vehicle}</p>
              <p className="mt-2 font-semibold">Coverage Zone</p>
              <p className="mt-1 text-[#5A6B78]">{selectedDriver?.zone}</p>
            </div>
          )}

          {selectedDriver && (
            <div className="flex-1 p-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#EDF2F0] pb-3">
                <p className="text-[13.5px] font-bold text-[#253746]">
                  {selectedDriver.name}{' '}
                  <span className="font-normal text-[#5A6B78]">
                    ({selectedDriver.stops.length} Stops)
                  </span>
                </p>
                <span className="text-[12px] font-semibold text-[#5A6B78] tabular-nums">
                  Est. {selectedDriver.estDuration}
                </span>
              </div>

              <ol className="mt-3 space-y-2.5 text-[12.5px]">
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium text-[#253746]">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E6F2F0] text-[#123E3A]">
                      <Home className="h-3 w-3" />
                    </span>
                    Start — Central Depot
                  </span>
                  <span className="font-mono text-[11.5px] text-[#5A6B78] tabular-nums">
                    8:00 AM
                  </span>
                </li>

                {selectedDriver.stops.map((stop, idx) => (
                  <li key={stop.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E87524] text-[11px] font-bold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="truncate font-medium text-[#253746]">
                        {stop.orderId} — {stop.customer}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-[#5A6B78] tabular-nums">
                      {stop.window.split('–')[0]}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Delivery Stop"
        subtitle="Schedule a wholesale stop onto a driver's regional run."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Driver</span>
            <select
              value={newStop.driverId}
              onChange={(e) => setNewStop((s) => ({ ...s, driverId: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.zone})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#253746]">Customer Stop</span>
            <select
              value={newStop.customer}
              onChange={(e) => setNewStop((s) => ({ ...s, customer: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] bg-white px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} — {c.region}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Start Hour (24h)</span>
              <input
                type="number"
                min="8"
                max="16"
                step="0.5"
                value={newStop.startHour}
                onChange={(e) => setNewStop((s) => ({ ...s, startHour: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] tabular-nums focus:border-[#123E3A] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-[#253746]">Window Label</span>
              <input
                type="text"
                value={newStop.window}
                onChange={(e) => setNewStop((s) => ({ ...s, window: e.target.value }))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#DCE3E1] px-3 text-[13.5px] focus:border-[#123E3A] focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignOpen(false)}
              className="cursor-pointer rounded-lg border border-[#DCE3E1] px-4 py-2 text-[13px] font-medium text-[#253746] hover:bg-[#F3F6F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#E87524] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#D46517]"
            >
              Add to Route
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
