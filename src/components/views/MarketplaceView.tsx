import React, { useState } from 'react';
import { CAR_PERFORMANCE_MODS } from '../../data/chaosData';
import { DEALERSHIPS, LICENSES_CATALOG } from '../../data/careersAndEventsData';
import { BANKS, SHOP_ITEMS, SMARTPHONES, VEHICLES_CATALOG } from '../../data/worldData';
import { installVehicleMod } from '../../engine/chaosEngine';
import {
  competeVehicleRace,
  pawnShopItem,
  repairVehicle,
  tuneVehicle,
} from '../../engine/expansionEngine';
import {
  buyShopItem,
  buySmartphone,
  buyVehicle,
  formatMoney,
  sellInventoryItem,
  sellVehicle,
  serviceVehicle,
} from '../../engine/simulationEngine';
import { GameState } from '../../types/game';
import { VehicleArtwork } from '../VehicleArtwork';
import { Car, Flame, Gauge, KeyRound, Package, ShoppingBag, Smartphone, Trophy, Users, Wrench } from 'lucide-react';

interface Props {
  state: GameState;
  onUpdate: (next: GameState) => void;
  onToast: (msg: string, isError?: boolean) => void;
  initialTab?: 'phones' | 'vehicles' | 'lifestyle' | 'owned';
  lockedSection?: boolean;
}

export const MarketplaceView: React.FC<Props> = ({
  state,
  onUpdate,
  onToast,
  initialTab,
  lockedSection = false,
}) => {
  const [tab, setTab] = useState<'phones' | 'vehicles' | 'lifestyle' | 'owned'>(initialTab ?? 'phones');
  const [paySource, setPaySource] = useState(state.accounts[0]?.id ?? '');
  const [tradeIn, setTradeIn] = useState(true);
  const [financeCar, setFinanceCar] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState<string>('all');

  const sourceId = paySource || state.accounts[0]?.id || '';
  const ownedLicenses = state.character.licenses ?? [];
  const activeDealer = DEALERSHIPS.find((d) => d.id === selectedDealer);
  const visibleVehicles =
    selectedDealer === 'all'
      ? VEHICLES_CATALOG
      : VEHICLES_CATALOG.filter((v) => v.dealershipId === selectedDealer);

  return (
    <div className="h-full flex flex-col gap-2.5 overflow-hidden">
      <div
        className={`flex flex-col sm:flex-row sm:items-center ${
          lockedSection ? 'sm:justify-end' : 'sm:justify-between'
        } gap-2 bg-white rounded-2xl border border-slate-200/90 p-2 shrink-0`}
      >
        {!lockedSection && (
          <div className="flex gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto no-scrollbar">
            {[
              { id: 'phones' as const, label: 'Phones', icon: <Smartphone className="w-3.5 h-3.5" /> },
              { id: 'vehicles' as const, label: `Cars (${VEHICLES_CATALOG.length})`, icon: <Car className="w-3.5 h-3.5" /> },
              { id: 'lifestyle' as const, label: 'Items', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
              { id: 'owned' as const, label: `Owned (${state.inventory.length + state.ownedVehicles.length})`, icon: <Package className="w-3.5 h-3.5" /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 px-2.5 sm:px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap flex-1 sm:flex-none ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs shrink-0">
          <span className="text-slate-500 font-medium">Pay From:</span>
          <select
            value={sourceId}
            onChange={(e) => setPaySource(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium flex-1 sm:flex-none sm:max-w-[190px]"
          >
            {state.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.bankName} ({formatMoney(a.balance)})
              </option>
            ))}
            {state.creditCards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({formatMoney(c.limit - c.balance)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll pr-1">
        {tab === 'phones' && (
          <div className="space-y-3">
            {state.phone.ownedPhone && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-slate-500">Current Device:</span>{' '}
                  <strong className="text-slate-900">
                    {state.phone.ownedPhone.brand} {state.phone.ownedPhone.model} ({state.phone.ownedPhone.os})
                  </strong>{' '}
                  · Battery Health {state.phone.batteryHealth}% · Condition {Math.round(state.phone.condition)}%
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={tradeIn} onChange={(e) => setTradeIn(e.target.checked)} />
                  Trade in current device
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SMARTPHONES.map((ph) => {
                const isOwned = state.phone.ownedPhone?.id === ph.id;
                return (
                  <div key={ph.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{ph.tier} · {ph.os}</span>
                        <span className="font-mono-num">{ph.storageGB} GB</span>
                      </div>
                      <div className="text-base font-bold text-slate-900 mt-1">
                        {ph.brand} {ph.model}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{ph.description}</p>
                      <div className="mt-3 text-xs font-mono-num text-slate-700">
                        Perf {ph.performanceScore}/100 · {ph.cameraMP}MP · {ph.isFoldable ? 'Foldable Dual-Display' : ph.osVersion}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-slate-900 font-mono-num">{formatMoney(ph.price)}</span>
                      <button
                        type="button"
                        disabled={isOwned}
                        onClick={() => {
                          const res = buySmartphone(state, ph, sourceId, tradeIn);
                          if (!res.ok) return onToast(res.error || 'Purchase failed', true);
                          onUpdate(res.state);
                          onToast(`Activated ${ph.model} running ${ph.os}!`);
                        }}
                        className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {isOwned ? 'Active Phone' : 'Buy Phone'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'vehicles' && (
          <div className="space-y-3">
            {/* Dealership Selector & Finance Option */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <label htmlFor="dealership-select" className="text-xs font-semibold text-slate-600 shrink-0">
                    Dealership:
                  </label>
                  <select
                    id="dealership-select"
                    value={selectedDealer}
                    onChange={(e) => setSelectedDealer(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 flex-1 sm:max-w-xs"
                  >
                    <option value="all">All Dealerships ({VEHICLES_CATALOG.length} vehicles)</option>
                    {DEALERSHIPS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.tier})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer shrink-0">
                  <input type="checkbox" checked={financeCar} onChange={(e) => setFinanceCar(e.target.checked)} />
                  Auto Finance (15% Down, 48 mo)
                </label>
              </div>

              {activeDealer ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-xs">
                  <div className="font-bold text-slate-900">
                    {activeDealer.name} · {activeDealer.tier} Showroom
                  </div>
                  <div className="text-slate-600 mt-0.5">{activeDealer.tagline}</div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-500">
                  Vehicles require an active license matching the class. Compare horsepower, 0–60 mph, top speed, reliability, and upkeep below.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleVehicles.map((veh) => {
                const dealer = DEALERSHIPS.find((d) => d.id === veh.dealershipId);
                const reqLic = veh.requiredLicense;
                const hasLicense = !reqLic || ownedLicenses.includes(reqLic);
                const licName = reqLic ? LICENSES_CATALOG.find((l) => l.id === reqLic)?.name : null;

                return (
                  <div key={veh.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <VehicleArtwork
                        bodyType={veh.bodyType}
                        colorHex={veh.colorHex}
                        fuelType={veh.fuelType}
                      />

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{veh.category} · {veh.brand}</span>
                          <span className="font-mono-num">Prestige {veh.prestige}/10</span>
                        </div>
                        <div className="text-base font-bold text-slate-900 mt-0.5">{veh.model}</div>
                        {dealer && <div className="text-[11px] font-medium text-sky-700">{dealer.name}</div>}
                      </div>

                      {/* Automotive Performance & Spec Grid */}
                      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 border border-slate-200/70 p-2 text-center font-mono-num">
                        <div>
                          <div className="text-[10px] text-slate-500">Power</div>
                          <div className="text-xs font-bold text-slate-900">{veh.horsepower ?? 140} hp</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Top Speed</div>
                          <div className="text-xs font-bold text-slate-900">{veh.topSpeedMph ?? 115} mph</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">0–60 mph</div>
                          <div className="text-xs font-bold text-slate-900">{veh.zeroToSixtySec ?? 8.0}s</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Reliability</div>
                          <div className="text-xs font-bold text-emerald-700">{veh.reliability ?? 84}%</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Seats</div>
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-center gap-0.5">
                            <Users className="w-3 h-3 text-slate-400" />
                            <span>{veh.seats ?? 5}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Economy</div>
                          <div className="text-[11px] font-bold text-slate-900 truncate">
                            {veh.fuelEconomyLabel ?? '32 MPG'}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-mono-num text-slate-600 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-slate-400" />
                          <span>Fuel {formatMoney(veh.monthlyFuelCost)}/mo</span>
                        </span>
                        <span>Upkeep {formatMoney(veh.monthlyInsurance + veh.monthlyMaintenance)}/mo</span>
                      </div>

                      {licName && (
                        <div className={`text-[11px] font-semibold flex items-center gap-1 ${hasLicense ? 'text-emerald-700' : 'text-rose-600'}`}>
                          <KeyRound className="w-3 h-3 shrink-0" />
                          <span>{hasLicense ? `Licensed (${licName})` : `Requires ${licName}`}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-slate-900 font-mono-num">{formatMoney(veh.price)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const res = buyVehicle(state, veh, financeCar, BANKS[1].id, sourceId);
                          if (!res.ok) return onToast(res.error || 'Cannot purchase vehicle', true);
                          onUpdate(res.state);
                          onToast(`Purchased ${veh.model}!`);
                        }}
                        className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        {financeCar ? 'Finance' : 'Buy'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'lifestyle' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SHOP_ITEMS.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{item.category}</span>
                    <span>{item.brand}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{item.name}</div>
                  <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                  <div className="text-xs text-emerald-700 mt-2 font-medium">
                    +{item.happinessBoost} Happiness
                    {item.looksBoost > 0 ? ` · +${item.looksBoost} Appearance` : ''}
                    {item.furnishingBoost ? ` · +${item.furnishingBoost}% Furnishing` : ''}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900 font-mono-num">{formatMoney(item.price)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const res = buyShopItem(state, item, sourceId);
                      if (!res.ok) return onToast(res.error || 'Purchase failed', true);
                      onUpdate(res.state);
                      onToast(`Ordered ${item.name}!`);
                    }}
                    className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Purchase
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'owned' && (
          <div className="space-y-4">
            {state.ownedVehicles.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Garage ({state.ownedVehicles.length})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {state.ownedVehicles.map((v) => {
                    const ageDep = Math.max(0.25, 1 - v.mileage / 180000);
                    const estValue = Math.round(v.price * ageDep * (v.condition / 100) * 0.85);
                    return (
                      <div key={v.instanceId} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
                        <VehicleArtwork
                          bodyType={v.bodyType}
                          colorHex={v.colorHex}
                          fuelType={v.fuelType}
                        />
                        <div className="flex justify-between items-center gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 truncate">
                              {v.model} {(v.tuningLevel ?? 0) > 0 ? `(Stage ${v.tuningLevel})` : ''}
                            </div>
                            <div className="text-xs text-slate-500 font-mono-num">
                              {v.mileage.toLocaleString()} mi · Cond {Math.round(v.condition)}% · {v.horsepower ?? 140} hp · {v.topSpeedMph ?? 115} mph
                            </div>
                            <div className="text-xs font-semibold text-emerald-700 font-mono-num mt-0.5">
                              Resale {formatMoney(estValue)} · Races Won {v.racesWon ?? 0}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdate(sellVehicle(state, v.instanceId));
                              onToast(`Sold ${v.model} for ${formatMoney(estValue)}!`);
                            }}
                            className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            Sell Car
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono-num">
                            <span className="text-slate-500">Mechanical Condition</span>
                            <span className={v.condition < 70 ? 'font-bold text-rose-600' : 'font-semibold text-slate-800'}>
                              {Math.round(v.condition)}% {v.condition < 70 ? '· Service Due' : ''}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                v.condition < 55 ? 'bg-rose-600' : v.condition < 75 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(0, Math.min(100, v.condition))}%` }}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => {
                              const res = competeVehicleRace(state, v.instanceId, 'track_day', sourceId);
                              onUpdate(res.state);
                              if (!res.ok) return onToast(res.error || 'Track entry failed', true);
                              onToast(res.message || 'Track day complete!');
                            }}
                            className="h-9 px-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Trophy className="w-3 h-3" /> Track ($250)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = competeVehicleRace(state, v.instanceId, 'street_race', sourceId);
                              onUpdate(res.state);
                              if (!res.ok) return onToast(res.error || 'Race issue', true);
                              onToast(res.message || 'Street race finished!');
                            }}
                            className="h-9 px-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Flame className="w-3 h-3" /> Street ($500)
                          </button>
                          <button
                            type="button"
                            disabled={v.condition >= 95}
                            onClick={() => {
                              const res = serviceVehicle(state, v.instanceId, sourceId);
                              if (!res.ok) return onToast(res.error || 'Service failed', true);
                              onUpdate(res.state);
                              onToast(res.message || 'Oil & tune-up complete!');
                            }}
                            className="h-9 px-2 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold font-mono-num flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                          >
                            Oil ($160)
                          </button>
                          <button
                            type="button"
                            disabled={v.condition >= 98}
                            onClick={() => {
                              const res = repairVehicle(state, v.instanceId, sourceId);
                              if (!res.ok) return onToast(res.error || 'Repair failed', true);
                              onUpdate(res.state);
                              onToast(res.message || 'Repaired!');
                            }}
                            className="h-9 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                          >
                            <Wrench className="w-3 h-3" /> Repair
                          </button>
                          <button
                            type="button"
                            disabled={(v.tuningLevel ?? 0) >= 3}
                            onClick={() => {
                              const res = tuneVehicle(state, v.instanceId, sourceId);
                              if (!res.ok) return onToast(res.error || 'Tune failed', true);
                              onUpdate(res.state);
                              onToast(res.message || 'Tuned!');
                            }}
                            className="h-9 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 col-span-2 sm:col-span-1"
                          >
                            {(v.tuningLevel ?? 0) >= 3 ? 'Max Tuned' : `Tune (+HP)`}
                          </button>
                        </div>
                        <div className="pt-1 border-t border-slate-100 flex flex-wrap gap-1.5">
                          {CAR_PERFORMANCE_MODS.map((mod) => {
                            const hasMod = (v.installedMods ?? []).includes(mod.id);
                            return (
                              <button
                                key={mod.id}
                                type="button"
                                disabled={hasMod}
                                onClick={() => {
                                  const res = installVehicleMod(state, v.instanceId, mod.id, sourceId);
                                  if (!res.ok) return onToast(res.error || 'Mod install failed', true);
                                  onUpdate(res.state);
                                  onToast(res.message || 'Mod installed!');
                                }}
                                className={`h-8 px-2 rounded-lg text-[10px] font-semibold font-mono-num cursor-pointer ${
                                  hasMod
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                                }`}
                              >
                                {hasMod ? `✓ ${mod.name.split(' ')[0]}` : `+ ${mod.name.split(' ')[0]} (${formatMoney(mod.cost)})`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Owned Goods &amp; Second-Hand Resale</h3>
              {state.inventory.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                  No lifestyle items owned yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {state.inventory.map((item) => (
                    <div key={item.instanceId} className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Resale {formatMoney(item.price * 0.55)} · Pawn {formatMoney(item.price * 0.48)}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const res = pawnShopItem(state, item.instanceId);
                            if (!res.ok) return onToast(res.error || 'Pawn failed', true);
                            onUpdate(res.state);
                            onToast(res.message || 'Pawned item!');
                          }}
                          className="h-8 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          Pawn
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdate(sellInventoryItem(state, item.instanceId));
                            onToast(`Sold ${item.name} second-hand!`);
                          }}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                        >
                          Sell
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
