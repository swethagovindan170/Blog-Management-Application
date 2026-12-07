"use client";
import { useRouter } from "next/navigation";
import PostForm from "@/components/PostForm";
import { createPost } from "@/lib/api";

export default function NewPost() {
  const router = useRouter();
  return (
    <>
      <h1 className="page-title">New Post</h1>
      <PostForm
        submitLabel="Publish"
        onSubmit={async (fd) => {
          const post = await createPost(fd);
          router.push(`/posts/${post.id}`);
        }}
      />
    </>
  );
}
