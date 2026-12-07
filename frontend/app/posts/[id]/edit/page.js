"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PostForm from "@/components/PostForm";
import { getPost, updatePost } from "@/lib/api";

export default function EditPost() {
  const { id } = useParams();
  const router = useRouter();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getPost(id).then(setPost).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="alert">{error}</div>;
  if (!post) return <p className="muted">Loading...</p>;

  return (
    <>
      <h1 className="page-title">Edit Post</h1>
      <PostForm
        initial={post}
        submitLabel="Save changes"
        onSubmit={async (fd) => {
          await updatePost(id, fd);
          router.push(`/posts/${id}`);
        }}
      />
    </>
  );
}
