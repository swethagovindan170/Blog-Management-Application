"use client";
import { useState } from "react";

const today = () => new Date().toISOString().slice(0, 10);

export default function PostForm({ initial, onSubmit, submitLabel }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [date, setDate] = useState(initial?.publish_date || today());
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(initial?.image_url || null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  function pickFile(e) {
    const f = e.target.files[0];
    setFile(f || null);
    if (!f) return setPreview(initial?.image_url || null);
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type))
      return setErrors((x) => ({ ...x, image: "Only JPG, PNG, WEBP or GIF images are allowed." }));
    if (f.size > 2 * 1024 * 1024) return setErrors((x) => ({ ...x, image: "Image must be 2MB or smaller." }));
    setErrors((x) => ({ ...x, image: undefined }));
    setPreview(URL.createObjectURL(f));
  }

  function validate() {
    const e = {};
    if (title.trim().length < 3 || title.trim().length > 150) e.title = "Title must be 3-150 characters.";
    if (description.trim().length < 10) e.description = "Description must be at least 10 characters.";
    if (!date) e.publish_date = "Publish date is required.";
    if (!file && !initial) e.image = "Image is required.";
    if (errors.image && file) e.image = errors.image;
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    const fd = new FormData();
    fd.append("title", title.trim());
    fd.append("description", description.trim());
    fd.append("publish_date", date);
    if (file) fd.append("image", file);
    setBusy(true);
    try {
      await onSubmit(fd);
    } catch (err) {
      setErrors({ ...err.fields, form: err.message });
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      {errors.form && <div className="alert">{errors.form}</div>}

      <label>Title</label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="Post title" />
      {errors.title && <p className="err">{errors.title}</p>}

      <label>Description</label>
      <textarea rows={7} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Write your post..." />
      {errors.description && <p className="err">{errors.description}</p>}

      <label>Publish date</label>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      {errors.publish_date && <p className="err">{errors.publish_date}</p>}

      <label>Image {initial && <span className="muted">(leave empty to keep current)</span>}</label>
      <input type="file" accept="image/*" onChange={pickFile} />
      {errors.image && <p className="err">{errors.image}</p>}
      {preview && <img className="preview" src={preview} alt="Preview" />}

      <button className="btn primary" disabled={busy}>{busy ? "Saving..." : submitLabel}</button>
    </form>
  );
}
