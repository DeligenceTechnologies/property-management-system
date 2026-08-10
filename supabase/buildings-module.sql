-- Buildings module migration for Property Management System
-- Run this in Supabase SQL Editor after your existing profiles, documents, and notifications setup.

-- Add tenant property fields if they are missing from earlier profile work.
alter table public.profiles
  add column if not exists building_id text,
  add column if not exists floor text,
  add column if not exists flat_number text;

-- Add missing building document columns without deleting existing data.
alter table public.documents
  add column if not exists scope text not null default 'personal',
  add column if not exists target_all_buildings boolean not null default false;

-- Building-wide documents do not belong to one tenant, so tenant_id must allow null.
alter table public.documents
  alter column tenant_id drop not null;

-- Add missing building notification column without deleting existing data.
alter table public.notifications
  add column if not exists target_all_buildings boolean not null default false;

-- Keep existing personal rows clean before adding constraints.
update public.documents
set scope = 'personal',
    target_all_buildings = false
where scope is null;

update public.notifications
set target_all_buildings = false
where target_all_buildings is null;

-- Helper checks whether the logged-in user is a manager.
create or replace function public.is_manager(user_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where profiles.id = user_id
      and profiles.role = 'manager'
  );
$$;

-- Helper returns the building id for the logged-in tenant.
create or replace function public.get_user_building_id(user_id uuid)
returns text
language sql
security definer
set search_path = public
as $$
  select profiles.building_id
  from public.profiles
  where profiles.id = user_id;
$$;

-- Helper returns all tenants for manager dropdowns.
drop function if exists public.get_tenant_profiles_for_manager();

create function public.get_tenant_profiles_for_manager()
returns table (
  id uuid,
  full_name text,
  role text,
  building_id text,
  floor text,
  flat_number text
)
language sql
security definer
set search_path = public
as $$
  select
    profiles.id,
    profiles.full_name,
    profiles.role,
    profiles.building_id,
    profiles.floor,
    profiles.flat_number
  from public.profiles
  where profiles.role = 'tenant'
    and public.is_manager(auth.uid())
  order by profiles.full_name asc;
$$;

grant execute on function public.is_manager(uuid) to authenticated;
grant execute on function public.get_user_building_id(uuid) to authenticated;
grant execute on function public.get_tenant_profiles_for_manager() to authenticated;

-- Replace document scope constraint so one row can target all buildings.
alter table public.documents
  drop constraint if exists documents_scope_target_check;

alter table public.documents
  add constraint documents_scope_target_check
  check (
    (
      scope = 'personal'
      and tenant_id is not null
      and target_all_buildings = false
    )
    or
    (
      scope = 'building'
      and tenant_id is null
      and building_id is not null
      and target_all_buildings = false
    )
    or
    (
      scope = 'building'
      and tenant_id is null
      and building_id is null
      and target_all_buildings = true
    )
  );

-- Replace notification scope constraint so one row can target all buildings.
alter table public.notifications
  drop constraint if exists notifications_scope_target_check;

alter table public.notifications
  add constraint notifications_scope_target_check
  check (
    (
      scope = 'personal'
      and tenant_id is not null
      and building_id is null
      and target_all_buildings = false
    )
    or
    (
      scope = 'building'
      and tenant_id is null
      and building_id is not null
      and target_all_buildings = false
    )
    or
    (
      scope = 'building'
      and tenant_id is null
      and building_id is null
      and target_all_buildings = true
    )
  );

-- Make sure RLS is enabled on the affected tables.
alter table public.documents enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;

-- Document read policy for tenants: own personal docs plus building docs for their building or all buildings.
drop policy if exists "Tenant can read own documents" on public.documents;
drop policy if exists "Tenant can read visible documents" on public.documents;

create policy "Tenant can read visible documents"
on public.documents
for select
to authenticated
using (
  visible_to_tenant = true
  and (
    (
      scope = 'personal'
      and tenant_id = auth.uid()
    )
    or
    (
      scope = 'building'
      and (
        target_all_buildings = true
        or building_id = public.get_user_building_id(auth.uid())
      )
    )
  )
);

-- Document insert policy for tenants: tenants can only upload their own personal documents.
drop policy if exists "Tenant can upload own documents" on public.documents;

create policy "Tenant can upload own documents"
on public.documents
for insert
to authenticated
with check (
  scope = 'personal'
  and tenant_id = auth.uid()
  and uploaded_by = auth.uid()
  and target_all_buildings = false
);

-- Document manager policies: managers can see and control personal and building documents.
drop policy if exists "Manager can read all documents" on public.documents;
drop policy if exists "Manager can upload documents" on public.documents;
drop policy if exists "Manager can update documents" on public.documents;
drop policy if exists "Manager can delete documents" on public.documents;

create policy "Manager can read all documents"
on public.documents
for select
to authenticated
using (public.is_manager(auth.uid()));

create policy "Manager can upload documents"
on public.documents
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and public.is_manager(auth.uid())
  and (
    scope = 'building'
    or exists (
      select 1
      from public.profiles
      where profiles.id = documents.tenant_id
        and profiles.role = 'tenant'
    )
  )
);

create policy "Manager can update documents"
on public.documents
for update
to authenticated
using (public.is_manager(auth.uid()))
with check (public.is_manager(auth.uid()));

create policy "Manager can delete documents"
on public.documents
for delete
to authenticated
using (public.is_manager(auth.uid()));

-- Notification read policy for tenants: personal, matching building, and all-buildings notifications.
drop policy if exists "Tenant can read visible notifications" on public.notifications;

create policy "Tenant can read visible notifications"
on public.notifications
for select
to authenticated
using (
  visible_to_tenant = true
  and (
    (
      scope = 'personal'
      and tenant_id = auth.uid()
    )
    or
    (
      scope = 'building'
      and (
        target_all_buildings = true
        or building_id = public.get_user_building_id(auth.uid())
      )
    )
  )
);

-- Notification manager policies: managers can create, edit, and delete notifications.
drop policy if exists "Manager can read all notifications" on public.notifications;
drop policy if exists "Manager can insert notifications" on public.notifications;
drop policy if exists "Manager can update notifications" on public.notifications;
drop policy if exists "Manager can delete notifications" on public.notifications;

create policy "Manager can read all notifications"
on public.notifications
for select
to authenticated
using (public.is_manager(auth.uid()));

create policy "Manager can insert notifications"
on public.notifications
for insert
to authenticated
with check (
  created_by = auth.uid()
  and public.is_manager(auth.uid())
);

create policy "Manager can update notifications"
on public.notifications
for update
to authenticated
using (public.is_manager(auth.uid()))
with check (public.is_manager(auth.uid()));

create policy "Manager can delete notifications"
on public.notifications
for delete
to authenticated
using (public.is_manager(auth.uid()));

-- Notification read-status policy for tenants, including all-building notifications.
drop policy if exists "Tenant can read own notification read status" on public.notification_reads;
drop policy if exists "Tenant can mark own notifications read" on public.notification_reads;
drop policy if exists "Tenant can update own notification read status" on public.notification_reads;

create policy "Tenant can read own notification read status"
on public.notification_reads
for select
to authenticated
using (tenant_id = auth.uid());

create policy "Tenant can mark own notifications read"
on public.notification_reads
for insert
to authenticated
with check (
  tenant_id = auth.uid()
  and exists (
    select 1
    from public.notifications
    where notifications.id = notification_reads.notification_id
      and notifications.visible_to_tenant = true
      and (
        (
          notifications.scope = 'personal'
          and notifications.tenant_id = auth.uid()
        )
        or
        (
          notifications.scope = 'building'
          and (
            notifications.target_all_buildings = true
            or notifications.building_id = public.get_user_building_id(auth.uid())
          )
        )
      )
  )
);

create policy "Tenant can update own notification read status"
on public.notification_reads
for update
to authenticated
using (tenant_id = auth.uid())
with check (tenant_id = auth.uid());

-- Storage policy so tenants can download visible personal, building, and all-building files.
drop policy if exists "Tenant can read visible document files" on storage.objects;
drop policy if exists "Authenticated users can upload document files" on storage.objects;

create policy "Authenticated users can upload document files"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'documents');

create policy "Tenant can read visible document files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'documents'
  and exists (
    select 1
    from public.documents
    where documents.storage_path = storage.objects.name
      and documents.visible_to_tenant = true
      and (
        (
          documents.scope = 'personal'
          and documents.tenant_id = auth.uid()
        )
        or
        (
          documents.scope = 'building'
          and (
            documents.target_all_buildings = true
            or documents.building_id = public.get_user_building_id(auth.uid())
          )
        )
      )
  )
);
