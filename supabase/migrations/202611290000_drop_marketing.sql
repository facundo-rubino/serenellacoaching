-- Removes the shelved marketing autopilot (applied out of band on 2026-08-23; code archived
-- in local branch archive/marketing-autopilot). Idempotent: safe if parts never existed.
-- The 'marketing-assets' storage bucket must be emptied and deleted from the dashboard
-- (Supabase blocks direct SQL deletes on storage tables).

drop policy if exists "Public can read marketing assets" on storage.objects;
drop policy if exists "Admins can upload marketing assets" on storage.objects;
drop policy if exists "Admins can update marketing assets" on storage.objects;
drop policy if exists "Admins can delete marketing assets" on storage.objects;

drop table if exists
  public.marketing_canva_connections,
  public.marketing_webhook_events,
  public.marketing_logs,
  public.marketing_scheduled_jobs,
  public.marketing_publications,
  public.marketing_approvals,
  public.marketing_email_contacts,
  public.marketing_social_accounts,
  public.marketing_assets,
  public.marketing_templates,
  public.marketing_content_variants,
  public.marketing_campaign_items,
  public.marketing_campaigns,
  public.brand_examples,
  public.brand_profiles,
  public.marketing_workspaces
cascade;

drop function if exists public.claim_due_marketing_jobs(integer);
drop function if exists public.owns_marketing_workspace(uuid);
