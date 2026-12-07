export const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Request failed");
    err.fields = data.errors || {};
    throw err;
  }
  return data;
}

export const getPosts = () => fetch(`${API}/posts`, { cache: "no-store" }).then(handle);
export const getPost = (id) => fetch(`${API}/posts/${id}`, { cache: "no-store" }).then(handle);
export const createPost = (form) => fetch(`${API}/posts`, { method: "POST", body: form }).then(handle);
export const updatePost = (id, form) => {
  form.append("_method", "PUT");
  return fetch(`${API}/posts/${id}`, { method: "POST", body: form }).then(handle);
};
export const deletePost = (id) => fetch(`${API}/posts/${id}`, { method: "DELETE" }).then(handle);

export const fmtDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
