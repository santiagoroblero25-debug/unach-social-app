-- UNACH Threads — schema (run in Supabase SQL editor or CLI)
-- Global posts: posts.group_id IS NULL
-- Group posts: posts.group_id IS NOT NULL (see view group_posts)

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Profiles (linked to auth.users)
-- ---------------------------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

create index idx_users_username on public.users (username);

-- ---------------------------------------------------------------------------
-- Groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index idx_groups_created_at on public.groups (created_at desc);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index idx_group_members_user on public.group_members (user_id);

-- ---------------------------------------------------------------------------
-- Posts (global + group; group_posts view below)
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  content text not null default '',
  likes_count int not null default 0 check (likes_count >= 0),
  comments_count int not null default 0 check (comments_count >= 0),
  created_at timestamptz not null default now()
);

create index idx_posts_feed on public.posts (created_at desc, id desc)
  where group_id is null;

create index idx_posts_group_feed on public.posts (group_id, created_at desc, id desc)
  where group_id is not null;

create index idx_posts_user on public.posts (user_id, created_at desc);

create or replace view public.group_posts as
select * from public.posts where group_id is not null;

-- ---------------------------------------------------------------------------
-- Post images
-- ---------------------------------------------------------------------------
create table public.post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  storage_path text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index idx_post_images_post on public.post_images (post_id, sort_order);

-- ---------------------------------------------------------------------------
-- Likes (one per user per post)
-- ---------------------------------------------------------------------------
create table public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

create index idx_likes_post on public.likes (post_id);

-- ---------------------------------------------------------------------------
-- Comments (nested via parent_id)
-- ---------------------------------------------------------------------------
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index idx_comments_post on public.comments (post_id, created_at);
create index idx_comments_parent on public.comments (parent_id);

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index idx_conv_part_user on public.conversation_participants (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.users (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index idx_messages_conversation on public.messages (conversation_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Counters & auth helpers
-- ---------------------------------------------------------------------------
create or replace function public.increment_post_likes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  return new;
end;
$$;

create or replace function public.decrement_post_likes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  return old;
end;
$$;

create trigger trg_likes_insert after insert on public.likes
for each row execute procedure public.increment_post_likes();

create trigger trg_likes_delete after delete on public.likes
for each row execute procedure public.decrement_post_likes();

create or replace function public.increment_post_comments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  return new;
end;
$$;

create or replace function public.decrement_post_comments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
  return old;
end;
$$;

create trigger trg_comments_insert after insert on public.comments
for each row execute procedure public.increment_post_comments();

create trigger trg_comments_delete after delete on public.comments
for each row execute procedure public.decrement_post_comments();

create or replace function public.touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations set updated_at = now() where id = new.conversation_id;
  return new;
end;
$$;

create trigger trg_messages_touch after insert on public.messages
for each row execute procedure public.touch_conversation();

-- Direct messages: create conversation + both participants (bypasses RLS via SECURITY DEFINER)
create or replace function public.get_or_create_dm(other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  conv_id uuid;
begin
  if me is null or other_user_id is null or me = other_user_id then
    raise exception 'invalid conversation';
  end if;
  select c.id into conv_id
  from public.conversations c
  where (
    select count(*)::int from public.conversation_participants p where p.conversation_id = c.id
  ) = 2
  and exists (
    select 1 from public.conversation_participants p1
    where p1.conversation_id = c.id and p1.user_id = me
  )
  and exists (
    select 1 from public.conversation_participants p2
    where p2.conversation_id = c.id and p2.user_id = other_user_id
  )
  limit 1;
  if conv_id is not null then
    return conv_id;
  end if;
  insert into public.conversations default values returning id into conv_id;
  insert into public.conversation_participants (conversation_id, user_id) values
    (conv_id, me),
    (conv_id, other_user_id);
  return conv_id;
end;
$$;

grant execute on function public.get_or_create_dm(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Email domain (@unach.mx) — server-side enforcement
-- ---------------------------------------------------------------------------
create or replace function public.enforce_unach_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is not null and lower(new.email) not like '%@unach.mx' then
    raise exception 'Email must be from @unach.mx';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_unach on auth.users;
create trigger trg_enforce_unach
  before insert on auth.users
  for each row execute procedure public.enforce_unach_email();

-- Profile bootstrap
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  uname text;
  suffix int := 0;
begin
  base_name := split_part(lower(coalesce(new.email, 'user')), '@', 1);
  base_name := regexp_replace(base_name, '[^a-z0-9_]', '_', 'g');
  if length(base_name) < 2 then
    base_name := 'user';
  end if;
  uname := base_name;
  while exists (select 1 from public.users where username = uname) loop
    suffix := suffix + 1;
    uname := base_name || '_' || suffix::text;
  end loop;
  insert into public.users (id, username, display_name)
  values (new.id, uname, initcap(split_part(coalesce(new.email, ''), '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.posts enable row level security;
alter table public.post_images enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;

-- Users: read all authenticated; update own
create policy "users_select_authenticated" on public.users
  for select using (auth.role() = 'authenticated');
create policy "users_update_own" on public.users
  for update using (auth.uid() = id);

-- Groups
create policy "groups_select_all" on public.groups for select using (true);
create policy "groups_insert_auth" on public.groups
  for insert with check (auth.uid() = created_by);
create policy "groups_update_creator" on public.groups
  for update using (auth.uid() = created_by);
create policy "groups_delete_creator" on public.groups
  for delete using (auth.uid() = created_by);

-- Group members
create policy "gm_select" on public.group_members for select using (true);
create policy "gm_insert_self_or_admin" on public.group_members
  for insert with check (
    auth.uid() = user_id
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = group_members.group_id
        and gm.user_id = auth.uid()
        and gm.role = 'admin'
    )
  );
create policy "gm_delete_self_or_admin" on public.group_members
  for delete using (
    auth.uid() = user_id
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = group_members.group_id
        and gm.user_id = auth.uid()
        and gm.role = 'admin'
    )
  );
create policy "gm_update_admin" on public.group_members
  for update using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = group_members.group_id
        and gm.user_id = auth.uid()
        and gm.role = 'admin'
    )
  );

-- Posts
create policy "posts_select_visible" on public.posts for select using (
  group_id is null
  or exists (
    select 1 from public.group_members gm
    where gm.group_id = posts.group_id and gm.user_id = auth.uid()
  )
);
create policy "posts_insert_auth" on public.posts
  for insert with check (
    auth.uid() = user_id
    and (
      group_id is null
      or exists (
        select 1 from public.group_members gm
        where gm.group_id = posts.group_id and gm.user_id = auth.uid()
      )
    )
  );
create policy "posts_update_own" on public.posts
  for update using (auth.uid() = user_id);
create policy "posts_delete_own" on public.posts
  for delete using (auth.uid() = user_id);

-- Post images
create policy "pi_select" on public.post_images for select using (
  exists (select 1 from public.posts p where p.id = post_images.post_id)
);
create policy "pi_insert_owner" on public.post_images
  for insert with check (
    exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())
  );
create policy "pi_delete_owner" on public.post_images
  for delete using (
    exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())
  );

-- Likes
create policy "likes_select" on public.likes for select using (true);
create policy "likes_insert_own" on public.likes
  for insert with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.likes
  for delete using (auth.uid() = user_id);

-- Comments
create policy "comments_select" on public.comments for select using (
  exists (select 1 from public.posts p where p.id = comments.post_id)
);
create policy "comments_insert_auth" on public.comments
  for insert with check (auth.uid() = user_id);
create policy "comments_delete_own" on public.comments
  for delete using (auth.uid() = user_id);

-- Conversations: participants only
create policy "conv_select_participant" on public.conversations for select using (
  exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = conversations.id and cp.user_id = auth.uid()
  )
);

create policy "cp_select_participant" on public.conversation_participants for select using (
  exists (
    select 1 from public.conversation_participants x
    where x.conversation_id = conversation_participants.conversation_id
      and x.user_id = auth.uid()
  )
);

-- Messages: participants only
create policy "msg_select" on public.messages for select using (
  exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
  )
);
create policy "msg_insert" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
    )
  );

-- Storage (create bucket "post-images" in dashboard, then:)
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

create policy "Public read post images"
on storage.objects for select
using (bucket_id = 'post-images');

create policy "Auth upload post images"
on storage.objects for insert
with check (
  bucket_id = 'post-images'
  and auth.role() = 'authenticated'
);

create policy "Owner update post images"
on storage.objects for update
using (bucket_id = 'post-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Owner delete post images"
on storage.objects for delete
using (bucket_id = 'post-images' and auth.uid()::text = (storage.foldername(name))[1]);
