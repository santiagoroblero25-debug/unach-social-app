import type { User as SupabaseUser } from "@supabase/supabase-js";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
};

export type Post = {
  id: string;
  user_id: string;
  group_id: string | null;
  content: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
};

export type PostImage = {
  id: string;
  post_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
};

export type Like = {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
};

export type Conversation = {
  id: string;
  created_at: string;
  updated_at: string;
};

export type ConversationParticipant = {
  conversation_id: string;
  user_id: string;
  joined_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type Group = {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
};

export type GroupMember = {
  group_id: string;
  user_id: string;
  role: "member" | "admin";
  joined_at: string;
};

export type PostWithAuthor = Post & {
  author: Profile;
  images: PostImage[];
  liked_by_me?: boolean;
};

export type CommentWithAuthor = Comment & {
  author: Profile;
  replies?: CommentWithAuthor[];
};

export type ConversationWithPeer = Conversation & {
  peer: Profile;
  last_message?: Message | null;
  unread_count?: number;
};

export type AuthUser = SupabaseUser;
