const STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",

  assigned: "bg-blue-100 text-blue-800",

  picked_up: "bg-purple-100 text-purple-800",

  delivered: "bg-green-100 text-green-800",

  cancelled: "bg-red-100 text-red-800",
};

export default function DeliveriesTable({
  deliveries,
  onSelect,
}) {
  if (deliveries.length === 0) {
    return (
      <div className="text-center text-gray-500 py-12 bg-white rounded-lg shadow">
        No deliveries yet. Message your
        WhatsApp number to create one.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600 text-left">
          <tr>
            <th className="px-4 py-3">
              Reference
            </th>

            <th className="px-4 py-3">
              Pickup
            </th>

            <th className="px-4 py-3">
              Drop-off
            </th>

            <th className="px-4 py-3">
              Recipient
            </th>

            <th className="px-4 py-3">
              Rider
            </th>

            <th className="px-4 py-3">
              Status
            </th>

            <th className="px-4 py-3">
              Received
            </th>
          </tr>
        </thead>

        <tbody>
          {deliveries.map((delivery) => (
            <tr
              key={delivery.id}
              className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
              onClick={() =>
                onSelect(delivery)
              }
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                {
                  delivery.reference_code
                }
              </td>

              <td className="px-4 py-3 text-gray-700">
                {
                  delivery.pickup_location
                }
              </td>

              <td className="px-4 py-3 text-gray-700">
                {
                  delivery.dropoff_location
                }
              </td>

              <td className="px-4 py-3 text-gray-700">
                {
                  delivery.recipient_name
                }
              </td>

              <td className="px-4 py-3 text-gray-700">
                {delivery.assigned_rider ||
                  "-"}
              </td>

              <td className="px-4 py-3">
                <span
                  className={
                    "px-2 py-1 rounded-full text-xs font-medium " +
                    (STATUS_STYLES[
                      delivery.status
                    ] ||
                      "bg-gray-100 text-gray-700")
                  }
                >
                  {delivery.status}
                </span>
              </td>

              <td className="px-4 py-3 text-gray-500">
                {new Date(
                  delivery.created_at.replace(
                    " ",
                    "T"
                  ) + "Z"
                ).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}