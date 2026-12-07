"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getPost, deletePost, fmtDate } from "@/lib/api";

export default function PostDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getPost(id).then(setPost).catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!confirm("Delete this post?")) return;
    try {
      await deletePost(id);
      router.push("/");
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="alert">{error} <Link href="/">Back home</Link></div>;
  if (!post) return <p className="muted">Loading...</p>;

  return (
    <article className="card detail">
      <img className="cover" src={post.image_url} alt={post.title} />
      <div className="body">
        <span className="muted">{fmtDate(post.publish_date)}</span>
        <h1>{post.title}</h1>
        <p className="full">{post.description}</p>
        <div className="actions">
          <Link className="btn" href="/">← Back</Link>
          <Link className="btn" href={`/posts/${post.id}/edit`}>Edit</Link>
          <button className="btn danger" onClick={remove}>Delete</button>
        </div>
      </div>
    </article>
  );
}
