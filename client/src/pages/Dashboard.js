// client/src/pages/Dashboard.js

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { listDeliveries } from "../services/api";

import StatsCards from "../components/StatsCards";

import DeliveriesTable from "../components/DeliveriesTable";

import DeliveryDetail from "../components/DeliveryDetail";

const STATUS_OPTIONS = [
  {
    value: "",
    label: "All statuses",
  },

  {
    value: "pending",
    label: "Pending",
  },

  {
    value: "assigned",
    label: "Assigned",
  },

  {
    value: "picked_up",
    label: "Picked Up",
  },

  {
    value: "delivered",
    label: "Delivered",
  },

  {
    value: "cancelled",
    label: "Cancelled",
  },
];

export default function Dashboard() {
  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState("");

  const [deliveries, setDeliveries] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [selectedId, setSelectedId] =
    useState(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const fetchDeliveries =
    useCallback(async () => {
      try {
        setError(null);

        const data =
          await listDeliveries({
            search,
            status,
          });

        setDeliveries(data.deliveries);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.message
        );
      } finally {
        setLoading(false);
      }
    }, [search, status]);

  // Re-fetch when filters change
  useEffect(() => {
    fetchDeliveries();
  }, [
    fetchDeliveries,
    refreshKey,
  ]);

  // Poll every 10 seconds
  // IMPORTANT:
  // cleanup prevents timer leaks
  useEffect(() => {
    const id = setInterval(() => {
      setRefreshKey((k) => k + 1);
    }, 10000);

    return () => clearInterval(id);
  }, []);

  // Needs attention section
  const needsAttention =
    deliveries.filter(
      (d) =>
        d.status === "pending" &&
        !d.assigned_rider
    );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-black text-white">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <h1 className="text-2xl font-bold">
            Boda Dispatch
          </h1>

          <p className="text-sm text-gray-300">
            WhatsApp Delivery Request CRM
            — Nairobi
          </p>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Stats */}
        <StatsCards
          refreshKey={refreshKey}
        />

        {/* Search + Filter */}
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) =>
              setSearch(
                e.target.value
              )
            }
            placeholder="Search pickup, drop-off, recipient, phone..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />

          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value
              )
            }
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white"
          >
            {STATUS_OPTIONS.map(
              (opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                >
                  {opt.label}
                </option>
              )
            )}
          </select>
        </div>

        {/* Needs Attention */}
        <section className="bg-white rounded-lg shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Needs Attention
            </h2>

            <span className="text-sm text-gray-500">
              {
                needsAttention.length
              }{" "}
              pending
            </span>
          </div>

          {needsAttention.length ===
          0 ? (
            <div className="text-sm text-gray-500">
              No pending unassigned
              deliveries.
            </div>
          ) : (
            <div className="space-y-3">
              {needsAttention.map(
                (d) => (
                  <div
                    key={d.id}
                    onClick={() =>
                      setSelectedId(
                        d.id
                      )
                    }
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-gray-900">
                          {
                            d.reference_code
                          }
                        </div>

                        <div className="text-sm text-gray-600 mt-1">
                          {
                            d.pickup_location
                          }{" "}
                          →{" "}
                          {
                            d.dropoff_location
                          }
                        </div>

                        <div className="text-sm text-gray-500 mt-1">
                          Recipient:{" "}
                          {
                            d.recipient_name
                          }
                        </div>
                      </div>

                      <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded-full">
                        pending
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </section>

        {/* Errors */}
        {error && (
          <div className="text-sm text-red-600">
            Error: {error}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-gray-500 text-sm">
            Loading deliveries...
          </div>
        ) : (
          <DeliveriesTable
            deliveries={
              deliveries
            }
            onSelect={(
              delivery
            ) =>
              setSelectedId(
                delivery.id
              )
            }
          />
        )}
      </main>

      {/* Slide-out Detail Panel */}
      <DeliveryDetail
        deliveryId={selectedId}
        onClose={() =>
          setSelectedId(null)
        }
        onUpdated={() =>
          setRefreshKey(
            (k) => k + 1
          )
        }
      />
    </div>
  );
}