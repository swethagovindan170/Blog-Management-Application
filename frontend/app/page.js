"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getPosts, deletePost, fmtDate } from "@/lib/api";

export default function Home() {
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getPosts().then(setPosts).catch((e) => setError(e.message));
  }, []);

  async function remove(id) {
    if (!confirm("Delete this post?")) return;
    try {
      await deletePost(id);
      setPosts((p) => p.filter((x) => x.id !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Stories, ideas &amp; updates</h1>
        <p>Create, edit and manage all of your blog posts in one place.</p>
        {posts && <span className="count">{posts.length} {posts.length === 1 ? "post" : "posts"}</span>}
      </section>

      {error && <div className="alert">{error}</div>}

      {!posts && !error && (
        <div className="grid"><div className="skel" /><div className="skel" /><div className="skel" /></div>
      )}

      {posts && posts.length === 0 && (
        <div className="card empty">
          <div className="big">📝</div>
          <h3>No posts yet</h3>
          <p>Write your first post to get started.</p>
          <Link className="btn primary" href="/posts/new">+ New Post</Link>
        </div>
      )}

      <div className="grid">
        {posts?.map((p) => (
          <article className="card post" key={p.id}>
            <Link href={`/posts/${p.id}`} className="thumb">
              <img src={p.image_url} alt={p.title} />
              <span className="chip">{fmtDate(p.publish_date)}</span>
            </Link>
            <div className="body">
              <h3><Link href={`/posts/${p.id}`}>{p.title}</Link></h3>
              <p className="excerpt">{p.description}</p>
              <div className="actions">
                <Link className="btn" href={`/posts/${p.id}`}>Read</Link>
                <Link className="btn" href={`/posts/${p.id}/edit`}>Edit</Link>
                <button className="btn danger" onClick={() => remove(p.id)}>Delete</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
