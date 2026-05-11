// client/src/components/DeliveryDetail.js

import { useEffect, useState } from "react";

import {
  getDelivery,
  updateDelivery,
} from "../services/api";

const STATUSES = [
  "pending",
  "assigned",
  "picked_up",
  "delivered",
  "cancelled",
];

export default function DeliveryDetail({
  deliveryId,
  onClose,
  onUpdated,
}) {
  const [delivery, setDelivery] =
    useState(null);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [rider, setRider] =
    useState("");

  useEffect(() => {
    if (!deliveryId) return;

    let cancelled = false;

    setDelivery(null);

    setError(null);

    getDelivery(deliveryId)
      .then((data) => {
        if (cancelled) return;

        setDelivery(data);

        setRider(
          data.delivery
            .assigned_rider || ""
        );
      })
      .catch(
        (err) =>
          !cancelled &&
          setError(err.message)
      );

    return () => {
      cancelled = true;
    };
  }, [deliveryId]);

  // Close on Escape
  useEffect(() => {
    if (!deliveryId) return;

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener(
      "keydown",
      onKey
    );

    return () =>
      window.removeEventListener(
        "keydown",
        onKey
      );
  }, [deliveryId, onClose]);

  async function changeStatus(
    status
  ) {
    setSaving(true);

    setError(null);

    try {
      await updateDelivery(
        deliveryId,
        { status }
      );

      const fresh =
        await getDelivery(deliveryId);

      setDelivery(fresh);

      onUpdated?.();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message
      );
    } finally {
      setSaving(false);
    }
  }

  async function assignRider() {
    setSaving(true);

    setError(null);

    try {
      await updateDelivery(
        deliveryId,
        {
          assigned_rider: rider,
        }
      );

      const fresh =
        await getDelivery(deliveryId);

      setDelivery(fresh);

      onUpdated?.();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message
      );
    } finally {
      setSaving(false);
    }
  }

  if (!deliveryId) return null;

  return (
    <div className="fixed inset-0 z-40 flex">
      <div
        className="flex-1 bg-black/30"
        onClick={onClose}
      />

      <aside className="w-full max-w-xl bg-white shadow-xl p-6 overflow-y-auto">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {
                delivery?.delivery
                  ?.reference_code
              }
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Delivery Request
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800"
          >
            Close
          </button>
        </div>

        {error && (
          <div className="mt-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {delivery && (
          <>
            {/* Delivery Info */}
            <div className="mt-5 space-y-2 text-sm">
              <div>
                <span className="text-gray-500">
                  Pickup:
                </span>{" "}
                {
                  delivery.delivery
                    .pickup_location
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Drop-off:
                </span>{" "}
                {
                  delivery.delivery
                    .dropoff_location
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Recipient:
                </span>{" "}
                {
                  delivery.delivery
                    .recipient_name
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Recipient Phone:
                </span>{" "}
                {
                  delivery.delivery
                    .recipient_phone
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Package:
                </span>{" "}
                {
                  delivery.delivery
                    .package_description
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Urgency:
                </span>{" "}
                {
                  delivery.delivery
                    .urgency
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Customer WhatsApp:
                </span>{" "}
                +
                {
                  delivery.delivery
                    .wa_phone
                }
              </div>

              <div>
                <span className="text-gray-500">
                  Created:
                </span>{" "}
                {
                  delivery.delivery
                    .created_at
                }
              </div>
            </div>

            {/* Rider Assignment */}
            <div className="mt-6">
              <div className="text-sm text-gray-500 mb-2">
                Assign Rider
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={rider}
                  onChange={(e) =>
                    setRider(
                      e.target.value
                    )
                  }
                  placeholder="Rider name"
                  className="flex-1 border rounded-lg px-3 py-2 text-sm"
                />

                <button
                  onClick={assignRider}
                  disabled={saving}
                  className="bg-black text-white px-4 py-2 rounded-lg text-sm"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Status Buttons */}
            <div className="mt-6">
              <div className="text-sm text-gray-500 mb-2">
                Update Status
              </div>

              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    disabled={
                      saving ||
                      delivery.delivery
                        .status === s
                    }
                    onClick={() =>
                      changeStatus(s)
                    }
                    className={
                      "px-3 py-1 rounded-full text-xs font-medium border " +
                      (delivery.delivery
                        .status === s
                        ? "bg-black text-white border-black"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50")
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* WhatsApp Button */}
            <div className="mt-6">
              <a
                href={`https://wa.me/${delivery.delivery.wa_phone}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-green-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-700"
              >
                Message Customer via
                WhatsApp
              </a>
            </div>

            {/* Conversation */}
            <div className="mt-8">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                WhatsApp Conversation
              </h3>

              <div className="space-y-2">
                {delivery.messages.map(
                  (m) => (
                    <div
                      key={m.id}
                      className={
                        "rounded-lg px-3 py-2 text-sm max-w-[85%] " +
                        (m.direction ===
                        "inbound"
                          ? "bg-gray-100 text-gray-900"
                          : "bg-blue-600 text-white ml-auto")
                      }
                    >
                      <div>
                        {m.body}
                      </div>

                      <div
                        className={
                          "text-[10px] mt-1 " +
                          (m.direction ===
                          "inbound"
                            ? "text-gray-500"
                            : "text-blue-100")
                        }
                      >
                        {
                          m.created_at
                        }
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}