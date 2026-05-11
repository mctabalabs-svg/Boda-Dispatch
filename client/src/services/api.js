import axios from "axios";

const http = axios.create({
  baseURL: "http://localhost:5000/api",
});

// ---------------------------------------------------
// Deliveries
// ---------------------------------------------------

export async function listDeliveries({
  search = "",
  status = "",
  page = 1,
} = {}) {
  const { data } = await http.get(
    "/deliveries",
    {
      params: {
        search,
        status,
        page,
        pageSize: 25,
      },
    }
  );

  return data;
}

export async function getDelivery(id) {
  const { data } = await http.get(
    `/deliveries/${id}`
  );

  return data;
}

export async function updateDelivery(
  id,
  patch
) {
  const { data } = await http.patch(
    `/deliveries/${id}`,
    patch
  );

  return data;
}

// ---------------------------------------------------
// Stats
// ---------------------------------------------------

export async function getStats() {
  const { data } = await http.get(
    "/stats"
  );

  return data;
}